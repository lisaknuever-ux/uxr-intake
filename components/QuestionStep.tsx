'use client'

import { useState, useEffect, useRef } from 'react'
import { Question, ChoiceOption } from '@/types'
import { TOTAL_STEPS } from '@/data/questions'

interface Props {
  question: Question
  savedAnswer?: string
  onAnswer: (questionId: string, answer: string, nextId: string) => void
  onBack?: () => void
}

export default function QuestionStep({ question, savedAnswer, onAnswer, onBack }: Props) {
  const [textValue, setTextValue] = useState(savedAnswer || '')
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setTextValue(savedAnswer || '')
    setSelectedChoice(null)
    if (question.type === 'text') {
      setTimeout(() => textareaRef.current?.focus(), 50)
    }
  }, [question.id, savedAnswer, question.type])

  const handleChoice = (option: ChoiceOption) => {
    setSelectedChoice(option.value)
    setTimeout(() => onAnswer(question.id, option.label, option.next), 200)
  }

  const handleTextSubmit = () => {
    const trimmed = textValue.trim()
    if (!trimmed) return
    onAnswer(question.id, trimmed, question.next!)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleTextSubmit()
    }
  }

  const progress = ((question.step - 1) / TOTAL_STEPS) * 100

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-xl animate-in fade-in duration-200">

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

        {/* Body */}
        <div className="p-8">
          {/* Coaching callout */}
          {question.coaching && (
            <div className="mb-6 bg-blue-50 border-l-4 border-blue-400 rounded-r-xl px-4 py-3">
              <p className="text-sm text-blue-800 leading-relaxed">{question.coaching}</p>
            </div>
          )}

          {/* Question */}
          <h2 className="text-xl font-semibold text-gray-900 mb-6 leading-snug">
            {question.question}
          </h2>

          {/* Text input */}
          {question.type === 'text' && (
            <div className="space-y-2">
              <textarea
                ref={textareaRef}
                rows={3}
                className="w-full border border-gray-200 rounded-xl p-4 text-gray-800 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-transparent placeholder:text-gray-400 leading-relaxed"
                placeholder={question.placeholder || 'Type your answer here…'}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <p className="text-xs text-gray-400">
                Press <kbd className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-500 font-mono text-xs">⌘ Enter</kbd> to continue
              </p>
            </div>
          )}

          {/* Choice input */}
          {question.type === 'choice' && (
            <div className="flex flex-col gap-2.5">
              {question.options?.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleChoice(option)}
                  className={`text-left px-5 py-4 rounded-xl border transition-all text-sm font-medium ${
                    selectedChoice === option.value
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                      : 'border-gray-200 text-gray-800 hover:border-indigo-300 hover:bg-indigo-50'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer navigation */}
        <div className="px-8 pb-7 flex justify-between items-center">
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

          {question.type === 'text' && (
            <button
              onClick={handleTextSubmit}
              disabled={!textValue.trim()}
              className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              Continue →
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
