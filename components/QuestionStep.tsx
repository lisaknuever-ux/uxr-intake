'use client'

import { useState, useEffect, useRef } from 'react'
import { Question, ChoiceOption, Answers } from '@/types'
import { TOTAL_STEPS } from '@/data/questions'
import type { MethodRecommendation } from '@/app/api/recommend-method/route'

function isTooShort(value: string, minLength?: number) {
  return !!minLength && value.trim().length > 0 && value.trim().length < minLength
}

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

function looksLikeNonsense(value: string): boolean {
  const v = value.trim().toLowerCase()
  if (v.length < 4) return false

  // Only flag single-word inputs — any real answer has multiple words
  if (v.includes(' ')) return false

  // Keyboard row mashing (qwert, asdf, …)
  if (KEYBOARD_ROWS.some((row) => v.split('').every((c) => row.includes(c)))) return true

  // Sequential alphabet (abcde, bcdef, …)
  if (v.length >= 4) {
    let sequential = true
    for (let i = 1; i < v.length; i++) {
      if (v.charCodeAt(i) !== v.charCodeAt(i - 1) + 1) { sequential = false; break }
    }
    if (sequential) return true
  }

  // Heavily repeated single char or near-repeat (aaaaa, ababab)
  const unique = new Set(v).size
  if (v.length >= 5 && unique <= 2) return true

  return false
}

interface Props {
  question: Question
  answers: Answers
  savedAnswer?: string
  onAnswer: (questionId: string, answer: string, nextId: string, extras?: Record<string, string>) => void
  onBack?: () => void
  aiCoaching?: string
  researchQuestion?: string
  methodRec?: MethodRecommendation | null
  metricSuggestions?: string[]
}

export default function QuestionStep({ question, answers, savedAnswer, onAnswer, onBack, aiCoaching, researchQuestion, methodRec, metricSuggestions }: Props) {
  const [textValue, setTextValue] = useState(savedAnswer || '')
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)
  const [selectedChoices, setSelectedChoices] = useState<Set<string>>(new Set())
  const [otherText, setOtherText] = useState('')
  const [pasteValue, setPasteValue] = useState('')
  const [showPaste, setShowPaste] = useState(false)
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; chars: number }>>([])
  const [choiceDate, setChoiceDate] = useState('')
  const [choiceDetail, setChoiceDetail] = useState('')
  const [showShortWarning, setShowShortWarning] = useState(false)
  const [showNonsenseWarning, setShowNonsenseWarning] = useState(false)
  const [showSkipWarning, setShowSkipWarning] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setTextValue(savedAnswer || '')
    setSelectedChoice(null)
    setSelectedChoices(new Set())
    setOtherText('')
    setPasteValue('')
    setShowPaste(false)
    setUploadedFiles([])
    setChoiceDate('')
    setChoiceDetail('')
    setShowShortWarning(false)
    setShowNonsenseWarning(false)
    setShowSkipWarning(false)
    if (question.type === 'text') {
      setTimeout(() => textareaRef.current?.focus(), 50)
    }
  }, [question.id, savedAnswer, question.type])

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    files.forEach((file) => {
      const reader = new FileReader()
      reader.onload = (ev) => {
        const content = ev.target?.result as string
        setPasteValue((prev) =>
          prev.trim() ? `${prev}\n\n--- ${file.name} ---\n${content}` : `--- ${file.name} ---\n${content}`
        )
        setUploadedFiles((prev) => [...prev, { name: file.name, chars: content.length }])
      }
      reader.readAsText(file)
    })
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const requiresExplicitContinue = !!(question.hasDateField || question.detailField)

  const rawOptions: ChoiceOption[] = question.getDynamicOptions
    ? question.getDynamicOptions(answers)
    : question.options ?? []

  // If Claude returned a method recommendation for this step, override JS-based recommendations
  const options: ChoiceOption[] = (methodRec && question.id === 'q4_type')
    ? rawOptions.map((opt) => {
        if (opt.value === 'qualitative') return { ...opt, recommended: methodRec.recommended === 'qualitative', note: methodRec.recommended === 'qualitative' ? `✨ ${methodRec.reason}` : methodRec.qualNote }
        if (opt.value === 'quantitative') return { ...opt, recommended: methodRec.recommended === 'quantitative', note: methodRec.recommended === 'quantitative' ? `✨ ${methodRec.reason}` : methodRec.quantNote }
        if (opt.value === 'both') return { ...opt, recommended: methodRec.recommended === 'both', note: methodRec.recommended === 'both' ? `✨ ${methodRec.reason}` : methodRec.bothNote }
        if (opt.value === 'workshop') return { ...opt, recommended: methodRec.recommended === 'workshop', note: methodRec.recommended === 'workshop' ? `✨ ${methodRec.reason}` : methodRec.workshopNote }
        return opt
      })
    : rawOptions

  const questionText = typeof question.question === 'function'
    ? question.question(answers)
    : question.question

  const placeholderText = typeof question.placeholder === 'function'
    ? question.placeholder(answers)
    : question.placeholder

  const coachingText = question.coaching
    ? typeof question.coaching === 'function'
      ? question.coaching(answers)
      : question.coaching
    : null

  // ── Skip ──────────────────────────────────────────────────────────────────
  const doSkip = () => {
    const dest = question.next ?? options[options.length - 1]?.next
    if (!dest) return
    const extras = pasteValue.trim() ? { [question.id + '_raw']: pasteValue.trim() } : undefined
    onAnswer(question.id, '', dest, extras)
  }

  const handleSkip = () => {
    if (question.isKeyQuestion && !showSkipWarning) {
      setShowSkipWarning(true)
      return
    }
    doSkip()
  }

  // ── Choice ────────────────────────────────────────────────────────────────
  const handleChoice = (option: ChoiceOption) => {
    setSelectedChoice(option.value)
    if (!requiresExplicitContinue) {
      setTimeout(() => onAnswer(question.id, option.label, option.next), 200)
    }
  }

  const handleChoiceContinue = () => {
    const option = options.find((o) => o.value === selectedChoice)
    if (!option) return
    const extras: Record<string, string> = {}
    if (question.hasDateField && choiceDate) extras[question.id + '_date'] = choiceDate
    if (question.detailField && choiceDetail.trim()) extras[question.id + '_detail'] = choiceDetail.trim()
    onAnswer(question.id, option.label, option.next, Object.keys(extras).length ? extras : undefined)
  }

  // ── Multi-choice ──────────────────────────────────────────────────────────
  const toggleChoice = (option: ChoiceOption) => {
    setShowSkipWarning(false)
    setSelectedChoices((prev) => {
      const next = new Set(prev)
      if (next.has(option.value)) next.delete(option.value)
      else next.add(option.value)
      return next
    })
  }

  const handleMultiChoiceSubmit = () => {
    if (selectedChoices.size === 0) return
    const selected = options.filter((opt) => selectedChoices.has(opt.value))
    const labels = selected.map((opt) => {
      if (opt.allowText && selectedChoices.has(opt.value) && otherText.trim()) return `Other: ${otherText.trim()}`
      return opt.label
    })
    // If only "none" selected, use that option's next directly to skip the findings step
    const onlyNone = selected.length === 1 && selected[0].value === 'none'
    const dest = onlyNone ? (selected[0].next ?? question.next!) : question.next!
    onAnswer(question.id, labels.join(', '), dest)
  }

  // ── Text ──────────────────────────────────────────────────────────────────
  const handleTextSubmit = () => {
    const trimmed = textValue.trim()
    if (!trimmed) return
    if (looksLikeNonsense(trimmed) && !showNonsenseWarning) {
      setShowNonsenseWarning(true)
      setShowShortWarning(false)
      return
    }
    if (isTooShort(trimmed, question.minLength) && !showShortWarning) {
      setShowShortWarning(true)
      setShowNonsenseWarning(false)
      return
    }
    setShowShortWarning(false)
    setShowNonsenseWarning(false)
    const extras = pasteValue.trim() ? { [question.id + '_raw']: pasteValue.trim() } : undefined
    onAnswer(question.id, trimmed, question.next!, extras)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleTextSubmit()
    }
  }

  const progress = ((question.step - 1) / TOTAL_STEPS) * 100
  const hasOtherSelected = options.some((o) => o.allowText && selectedChoices.has(o.value))

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-xl">

        {/* Progress bar */}
        <div className="px-8 pt-7 pb-0">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
              Step {question.step} of {TOTAL_STEPS} — {question.stepTitle}
            </span>
          </div>
          <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all duration-500"
              style={{ width: `${progress + (1 / TOTAL_STEPS) * 100}%` }}
            />
          </div>
        </div>

        {/* Research question reminder — shown on steps 2–6 */}
        {researchQuestion && question.step > 1 && (
          <div className="mx-8 mt-4 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 flex items-start gap-2.5">
            <span className="text-xs text-gray-400 shrink-0 mt-0.5">🎯</span>
            <p className="text-xs text-gray-500 leading-relaxed">
              <span className="font-semibold text-gray-600">You want to find out: </span>
              {researchQuestion.length > 120 ? researchQuestion.slice(0, 120) + '…' : researchQuestion}
            </p>
          </div>
        )}

        {/* Body */}
        <div className="p-8">
          {/* AI coaching takes priority — static coaching only shown while AI hasn't arrived yet */}
          {!aiCoaching && !methodRec && coachingText && (
            <div className="mb-4 bg-blue-50 border-l-4 border-blue-400 rounded-r-xl px-4 py-3">
              <p className="text-sm text-blue-800 leading-relaxed">{coachingText}</p>
            </div>
          )}

          {/* AI coaching banner — shown once available, replaces static coaching */}
          {aiCoaching && !methodRec && (
            <div className="mb-6 bg-violet-50 border border-violet-200 rounded-xl px-4 py-3 flex gap-3">
              <span className="text-base shrink-0 mt-0.5">✨</span>
              <div>
                <p className="text-xs font-semibold text-violet-600 mb-0.5">Based on your research question</p>
                <p className="text-sm text-violet-900 leading-relaxed">{aiCoaching}</p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 leading-snug flex-1">
              {questionText}
            </h2>
            {question.isKeyQuestion && (
              <span className="shrink-0 mt-0.5 text-xs font-semibold bg-amber-100 text-amber-700 px-2 py-1 rounded-lg">
                ⭐ Key question
              </span>
            )}
          </div>

          {/* Text input */}
          {question.type === 'text' && (
            <div className="space-y-2">
              {/* Metric suggestions — shown as clickable chips on q4_quant_detail */}
              {metricSuggestions && metricSuggestions.length > 0 && (
                <div className="mb-3 space-y-2">
                  <p className="text-xs font-semibold text-indigo-600">✨ Suggestions based on your research question — click to use:</p>
                  {metricSuggestions.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => { setTextValue(s); setShowShortWarning(false) }}
                      className="w-full text-left text-xs text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 hover:border-indigo-400 rounded-xl px-3 py-2.5 leading-relaxed transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
              <textarea
                ref={textareaRef}
                rows={3}
                className={`w-full border rounded-xl p-4 text-gray-800 text-sm resize-none focus:outline-none focus:ring-2 focus:border-transparent placeholder:text-gray-400 leading-relaxed transition-colors ${
                  showNonsenseWarning
                    ? 'border-red-300 focus:ring-red-300'
                    : showShortWarning
                    ? 'border-amber-300 focus:ring-amber-300'
                    : 'border-gray-200 focus:ring-indigo-300'
                }`}
                placeholder={placeholderText || 'Type your answer here…'}
                value={textValue}
                onChange={(e) => { setTextValue(e.target.value); setShowShortWarning(false); setShowNonsenseWarning(false) }}
                onKeyDown={handleKeyDown}
              />
              {showNonsenseWarning ? (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  ✋ This doesn't look like a meaningful answer — we couldn't make sense of it. Please write a full sentence. Press Continue again if you really meant this.
                </p>
              ) : showShortWarning ? (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  💡 This looks quite short — the more detail you add, the better your recommendations will be. Press Continue again to proceed anyway.
                </p>
              ) : (
                <p className="text-xs text-gray-400">
                  Press <kbd className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-500 font-mono text-xs">⌘ Enter</kbd> to continue
                </p>
              )}

              {/* Upload + Paste area */}
              {question.canUpload ? (
                <div className="mt-2 border border-dashed border-indigo-200 rounded-xl p-4 bg-indigo-50/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-indigo-700">📎 Attach data or paste content</p>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-indigo-400">txt · csv · md · json · tsv</span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs bg-indigo-100 hover:bg-indigo-200 text-indigo-700 font-semibold px-3 py-1.5 rounded-lg transition-colors"
                      >
                        + Upload file
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="hidden"
                        accept=".txt,.csv,.md,.json,.tsv,.log"
                        multiple
                        onChange={handleFileUpload}
                      />
                    </div>
                  </div>
                  {uploadedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {uploadedFiles.map((f, i) => (
                        <span key={i} className="inline-flex items-center gap-1.5 text-xs bg-white border border-indigo-200 text-indigo-700 rounded-lg px-2.5 py-1">
                          📄 <span className="font-medium">{f.name}</span>
                          <span className="text-indigo-400">{f.chars.toLocaleString()} chars</span>
                        </span>
                      ))}
                    </div>
                  )}
                  <textarea
                    rows={pasteValue ? 6 : 3}
                    className="w-full border border-indigo-200 rounded-xl p-3 text-xs text-gray-700 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white placeholder:text-gray-400 leading-relaxed"
                    placeholder="Or paste content directly — analytics exports, support ticket excerpts, research snippets, table data, Notion pages…"
                    value={pasteValue}
                    onChange={(e) => setPasteValue(e.target.value)}
                  />
                  {pasteValue.trim() && (
                    <p className="text-xs text-indigo-600">
                      ✓ {pasteValue.length.toLocaleString()} characters — Claude will read and analyze this content.
                    </p>
                  )}
                </div>
              ) : question.canPaste ? (
                <div className="mt-1">
                  <button
                    onClick={() => setShowPaste(!showPaste)}
                    className="text-xs text-indigo-500 hover:text-indigo-700 font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <span className="text-base leading-none">{showPaste ? '▾' : '▸'}</span>
                    📎 {showPaste ? 'Hide' : 'Attach existing content (optional)'}
                  </button>
                  {showPaste && (
                    <div className="mt-2 space-y-1.5">
                      <textarea
                        rows={4}
                        className="w-full border border-indigo-200 rounded-xl p-3 text-xs text-gray-700 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-indigo-50/40 placeholder:text-gray-400"
                        placeholder="Paste raw content here — e.g. analytics export, support ticket excerpts, or research report snippet."
                        value={pasteValue}
                        onChange={(e) => setPasteValue(e.target.value)}
                      />
                      {pasteValue.trim() && (
                        <p className="text-xs text-indigo-600">✓ Content saved — it will be included in your research brief.</p>
                      )}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Choice input */}
          {question.type === 'choice' && (
            <div className="flex flex-col gap-2.5">
              {options.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleChoice(option)}
                  className={`text-left px-5 py-4 rounded-xl border transition-all ${
                    selectedChoice === option.value
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                      : option.recommended
                      ? 'border-indigo-200 bg-indigo-50/50 text-gray-800 hover:border-indigo-400 hover:bg-indigo-50'
                      : 'border-gray-200 text-gray-800 hover:border-indigo-300 hover:bg-indigo-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium">{option.label}</span>
                    {option.recommended && (
                      <span className="shrink-0 text-xs font-semibold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-lg whitespace-nowrap">
                        ✨ Recommended
                      </span>
                    )}
                  </div>
                  {option.note && (
                    <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{option.note}</p>
                  )}
                </button>
              ))}

              {/* Date picker — shown when hasDateField */}
              {question.hasDateField && (
                <div className="mt-1 pt-3 border-t border-gray-100">
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    📅 When do you need insights by? <span className="font-normal text-gray-400">(optional)</span>
                  </label>
                  <input
                    type="date"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-transparent"
                    value={choiceDate}
                    onChange={(e) => setChoiceDate(e.target.value)}
                  />
                </div>
              )}

              {/* Detail text field — shown after a choice is selected when detailField */}
              {question.detailField && selectedChoice && (
                <div className="mt-1 pt-3 border-t border-gray-100">
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    ✏️ Anything more specific? <span className="font-normal text-gray-400">(optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    className="w-full border border-gray-200 rounded-xl p-3 text-sm text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-transparent placeholder:text-gray-400"
                    placeholder={question.detailFieldPlaceholder || 'Add more detail (optional)…'}
                    value={choiceDetail}
                    onChange={(e) => setChoiceDetail(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          {/* Multi-choice input */}
          {question.type === 'multi_choice' && (
            <div className="flex flex-col gap-2.5">
              {options.map((option) => (
                <div key={option.value}>
                  <button
                    onClick={() => toggleChoice(option)}
                    className={`w-full text-left px-5 py-4 rounded-xl border transition-all flex items-center gap-3 ${
                      selectedChoices.has(option.value)
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                        : 'border-gray-200 text-gray-800 hover:border-indigo-300 hover:bg-indigo-50'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                        selectedChoices.has(option.value)
                          ? 'border-indigo-500 bg-indigo-500'
                          : 'border-gray-300'
                      }`}
                    >
                      {selectedChoices.has(option.value) && (
                        <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 12 12" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2 6l3 3 5-5" />
                        </svg>
                      )}
                    </div>
                    <span className="text-sm font-medium">{option.label}</span>
                  </button>
                  {option.allowText && selectedChoices.has(option.value) && (
                    <div className="mt-1.5 ml-2">
                      <input
                        type="text"
                        autoFocus
                        className="w-full border border-indigo-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300 placeholder:text-gray-400"
                        placeholder="Please specify…"
                        value={otherText}
                        onChange={(e) => setOtherText(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              ))}
              <p className="text-xs text-gray-400 mt-1">Select all that apply</p>
            </div>
          )}
        </div>

        {/* Footer navigation */}
        <div className="px-8 pb-7 flex justify-between items-center">
          <div className="flex items-center gap-4">
            {onBack ? (
              <button
                onClick={onBack}
                className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
              >
                ← Back
              </button>
            ) : (
              <div />
            )}

            {/* Skip button */}
            {!showSkipWarning ? (
              <button
                onClick={handleSkip}
                className="text-xs text-gray-300 hover:text-gray-500 transition-colors"
              >
                Skip
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-amber-600 font-medium">⚠ Key question</span>
                <button
                  onClick={doSkip}
                  className="text-xs text-red-400 hover:text-red-600 font-medium transition-colors"
                >
                  Skip anyway
                </button>
                <button
                  onClick={() => setShowSkipWarning(false)}
                  className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div>
            {question.type === 'text' && (
              <button
                onClick={handleTextSubmit}
                disabled={!textValue.trim()}
                className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                Continue →
              </button>
            )}
            {question.type === 'choice' && requiresExplicitContinue && (
              <button
                onClick={handleChoiceContinue}
                disabled={!selectedChoice}
                className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                Continue →
              </button>
            )}
            {question.type === 'multi_choice' && (
              <button
                onClick={handleMultiChoiceSubmit}
                disabled={selectedChoices.size === 0 || (hasOtherSelected && !otherText.trim())}
                className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                Continue →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
