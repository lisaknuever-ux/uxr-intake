'use client'

import { useState } from 'react'
import { Answers, AIAnalysis } from '@/types'
import { generateBriefText, generateBriefSections } from '@/lib/brief'
import { resolveMethod, EFFORT_COLORS } from '@/lib/methods'
import { computeReadinessChecklist } from '@/lib/readiness'
import { getRoleGuardrails } from '@/lib/guardrails'

interface Props {
  answers: Answers
  onBack: () => void
  analysis: AIAnalysis | null
  onSubmitted: (notionUrl: string | null) => void
}

const NOTION_ROADMAP_URL =
  'https://www.notion.so/UXR-Roadmap-352d894dd22a81a4a524df11c0248d30'

const OWNERSHIP_STYLE: Record<AIAnalysis['ownership'], {
  emoji: string
  bg: string
  border: string
  title: string
  text: string
  label: string
}> = {
  self_serve: {
    emoji: '✅',
    bg: 'bg-green-50',
    border: 'border-green-200',
    title: 'text-green-800',
    text: 'text-green-700',
    label: 'Self-Serve — you run it, with two UXR gates (method + quality check)',
  },
  uxr_sparring: {
    emoji: '🤝',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    title: 'text-amber-800',
    text: 'text-amber-700',
    label: 'UXR-Sparring recommended',
  },
  uxr_led: {
    emoji: '🔍',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    title: 'text-orange-800',
    text: 'text-orange-700',
    label: 'UXR-Led recommended',
  },
}

const SECTION_LABELS: Record<string, string> = {
  requesterRole: '🧑 Requester role',
  researchQuestion: '📌 Research Question',
  decision: '🎯 Decision to be made',
  existingKnowledge: '📊 Existing Knowledge',
  targetAudience: '👥 Target Audience',
  insightType: '🔍 Type of Insight',
  background: '💡 Background & Context',
  timeline: '⏱ Timeline & Stakeholders',
}

export default function BriefScreen({ answers, onBack, analysis, onSubmitted }: Props) {
  const [copied, setCopied] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(false)

  const briefText = generateBriefText(answers, analysis)
  const sections = generateBriefSections(answers)
  const method = resolveMethod(answers, analysis)
  const readiness = computeReadinessChecklist(answers)
  const guardrails = getRoleGuardrails(answers)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(briefText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const handleSubmitToNotion = async () => {
    setIsSubmitting(true)
    setSubmitError(false)
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, analysis }),
      })
      if (!res.ok) throw new Error('Submit failed')
      const { url } = (await res.json()) as { url: string | null }
      onSubmitted(url)
    } catch {
      setSubmitError(true)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-xl">
        <div className="p-8 pb-6">
          {/* Ownership recommendation banner */}
          {analysis && (() => {
            const style = OWNERSHIP_STYLE[analysis.ownership]
            return (
              <div className={`mb-4 rounded-xl px-4 py-3.5 border ${style.bg} ${style.border}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-base">{style.emoji}</span>
                  <p className={`text-sm font-semibold ${style.title}`}>{style.label}</p>
                </div>
                <p className={`text-xs leading-relaxed ${style.text}`}>{analysis.ownershipRationale}</p>
                {analysis.ownership !== 'self_serve' && (
                  <p className={`text-xs mt-1.5 font-medium ${style.text}`}>
                    A Slack notification will be sent to the UXR team once you submit.
                  </p>
                )}
              </div>
            )
          })()}

          {/* Scores + effort */}
          {analysis && (
            <div className="mb-6 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                📊 Scoring (no formula — read independently)
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-700">Decision Impact: {analysis.decisionImpact.score}/3</span>
                  <p className="text-slate-500">{analysis.decisionImpact.rationale}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Urgency: {analysis.urgency.score}/3</span>
                  <p className="text-slate-500">{analysis.urgency.rationale}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Confidence Gap: {analysis.confidenceGap.score}/3</span>
                  <p className="text-slate-500">{analysis.confidenceGap.rationale}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Effort: {analysis.effort}</span>
                  <p className="text-slate-500">{analysis.effortRationale}</p>
                </div>
              </div>
              {analysis.qualityFlags && analysis.qualityFlags.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-200">
                  <p className="text-xs font-semibold text-red-500 uppercase tracking-wide mb-1.5">🚩 Quality flags</p>
                  <ul className="space-y-1">
                    {analysis.qualityFlags.map((f, i) => (
                      <li key={i} className="text-xs text-red-700 leading-relaxed">
                        <span className="font-semibold">{f.field}:</span> {f.concern}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Related existing studies */}
          {((analysis?.relatedStudiesDetailed && analysis.relatedStudiesDetailed.length > 0) ||
            (analysis?.relatedStudies && analysis.relatedStudies.length > 0)) && (
            <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
              <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">
                🔁 Related research already in Notion
              </p>
              <ul className="space-y-1.5">
                {analysis?.relatedStudiesDetailed && analysis.relatedStudiesDetailed.length > 0
                  ? analysis.relatedStudiesDetailed.map((s, i) => (
                      <li key={i} className="text-xs text-blue-800 leading-relaxed">
                        ·{' '}
                        {s.url ? (
                          <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline font-medium">
                            {s.title}
                          </a>
                        ) : (
                          <span className="font-medium">{s.title}</span>
                        )}
                        {(s.method || s.participants || s.date) && (
                          <span className="text-blue-500">
                            {' '}
                            ({[s.method, s.participants, s.date].filter(Boolean).join(' · ')})
                          </span>
                        )}
                      </li>
                    ))
                  : analysis!.relatedStudies!.map((title, i) => (
                      <li key={i} className="text-xs text-blue-800 leading-relaxed">· {title}</li>
                    ))}
              </ul>
              <p className="text-xs text-blue-600 mt-2">
                Review these before starting — you may be able to build on existing findings.
              </p>
            </div>
          )}

          {/* Readiness checklist */}
          <div className="mb-6 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
              ✅ Readiness check
            </p>
            <ul className="space-y-1.5">
              {readiness.map((r, i) => (
                <li key={i} className="text-xs leading-relaxed flex gap-1.5">
                  <span className={r.passed ? 'text-green-600' : 'text-red-500'}>{r.passed ? '✓' : '✗'}</span>
                  <span className="text-slate-700">
                    <span className="font-medium">{r.label}.</span> {r.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Role-specific guardrails */}
          <div className="mb-6 bg-amber-50/60 border border-amber-200 rounded-xl px-4 py-3">
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-2">
              ⚠️ Watch out for ({guardrails.roleLabel})
            </p>
            <ul className="space-y-1.5">
              {guardrails.items.map((item, i) => (
                <li key={i} className="text-xs text-amber-800 leading-relaxed">· {item}</li>
              ))}
            </ul>
          </div>

          {/* AI Question Feedback */}
          {analysis?.questionQuality === 'needs_refinement' && analysis.questionFeedback && (
            <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">
                💡 Question refinement tip
              </p>
              <p className="text-xs text-amber-800 leading-relaxed">{analysis.questionFeedback}</p>
              {analysis.suggestedHypothesis && (
                <p className="text-xs text-amber-800 mt-2 leading-relaxed">
                  <span className="font-semibold">Suggested hypothesis:</span>{' '}
                  {analysis.suggestedHypothesis}
                </p>
              )}
            </div>
          )}

          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <span className="text-xs font-semibold text-green-600 uppercase tracking-wider">Done</span>
              <h2 className="text-2xl font-bold text-gray-900 mt-0.5">Your Research Brief</h2>
              <p className="text-sm text-gray-500 mt-1">
                Copy this brief and paste it into a new ticket in the UXR Roadmap.
              </p>
            </div>
            <button
              onClick={handleCopy}
              className={`ml-4 shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                copied
                  ? 'bg-green-100 text-green-700'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {copied ? (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy brief
                </>
              )}
            </button>
          </div>

          {/* Sections */}
          <div className="space-y-4 max-h-96 overflow-y-auto pr-1 mb-6">
            {(Object.entries(sections) as [string, string][]).map(([key, value]) => (
              <div key={key} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
                  {SECTION_LABELS[key]}
                </p>
                <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line">{value}</p>
              </div>
            ))}
          </div>

          {/* CTA */}
          <button
            onClick={handleSubmitToNotion}
            disabled={isSubmitting}
            className="w-full bg-slate-900 text-white py-3.5 rounded-xl font-semibold hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Creating draft ticket…
              </>
            ) : (
              'Create draft ticket in UXR Roadmap →'
            )}
          </button>
          {submitError && (
            <p className="text-xs text-red-600 mt-2 text-center">
              Couldn't create the ticket automatically. Use "Copy brief" above and paste it into a{' '}
              <a href={NOTION_ROADMAP_URL} target="_blank" rel="noopener noreferrer" className="underline">
                new ticket in the UXR Roadmap
              </a>{' '}
              instead.
            </p>
          )}
          <p className="text-xs text-gray-400 text-center mt-2">
            This creates a draft ticket (Phase: Intake) — a UXR researcher will review and re-triage it.
          </p>
        </div>

        {analysis?.ownership === 'uxr_led' ? (
          /* UXR-Led handoff block — UXR runs this one, no DIY plan */
          <div className="mx-8 mb-8 bg-orange-50 border border-orange-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">📋</span>
              <h3 className="text-base font-bold text-orange-900">What happens next</h3>
            </div>
            <ol className="space-y-3">
              {[
                'The UXR team has been notified via Slack.',
                'Your draft ticket has already been created in the UXR Roadmap (Phase: Intake).',
                'A UXR researcher will review your request, confirm priority and ownership in the weekly sync, and follow up with a start date.',
              ].map((step, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-orange-800">
                  <span className="shrink-0 w-5 h-5 bg-orange-200 text-orange-700 rounded-full flex items-center justify-center text-xs font-bold mt-0.5">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
            {analysis.missingContext.length > 0 && (
              <div className="bg-white border border-orange-100 rounded-xl px-4 py-3">
                <p className="text-xs font-semibold text-orange-700 uppercase tracking-wide mb-2">
                  💡 Would help the reviewing researcher
                </p>
                <ul className="space-y-1">
                  {analysis.missingContext.map((item, i) => (
                    <li key={i} className="text-xs text-orange-800 leading-relaxed">· {item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          /* Self-Serve or UXR-Sparring: show the DIY plan as a starting point either way */
          <div className="mx-8 mb-8 bg-indigo-50 border border-indigo-100 rounded-2xl p-6 space-y-5">
            {analysis?.ownership === 'uxr_sparring' && (
              <div className="bg-amber-100 border border-amber-200 rounded-xl px-4 py-3 -mt-1">
                <p className="text-xs font-semibold text-amber-800 mb-1">🤝 Bring this to UXR-Sparring first</p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  The plan below is a starting draft, not a green light — sparring with UXR before you scope
                  recruiting or write the final guide will save rework.
                </p>
              </div>
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">🛠️</span>
                <h3 className="text-base font-bold text-indigo-900">
                  {analysis?.ownership === 'uxr_sparring' ? 'Draft Action Plan' : 'Your DIY Action Plan'}
                </h3>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`font-semibold px-2.5 py-1 rounded-lg ${EFFORT_COLORS[method.effort]}`}>
                  {method.effort} effort
                </span>
                <span className="text-indigo-400">·</span>
                <span className="text-indigo-600 font-medium">{method.timeToInsights}</span>
                <span className="text-indigo-400">·</span>
                <span className="text-indigo-600 font-medium">{method.participantCount}</span>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wide mb-1">Recommended Method</p>
              <p className="text-sm font-bold text-indigo-900">{method.name}</p>
              <p className="text-xs text-indigo-500 mt-0.5">Tool: {method.tool}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wide mb-1">Why this method?</p>
              <p className="text-sm text-indigo-800 leading-relaxed">
                {analysis?.methodReasoning || method.why(answers)}
              </p>
              {analysis?.methodAlternativesConsidered && (
                <p className="text-xs text-indigo-500 mt-2 leading-relaxed">
                  <span className="font-semibold">Also considered:</span> {analysis.methodAlternativesConsidered}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wide mb-2">Next Steps to Execute</p>
              <ol className="space-y-2">
                {method.steps.map((step, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-indigo-800">
                    <span className="shrink-0 w-5 h-5 bg-indigo-200 text-indigo-700 rounded-full flex items-center justify-center text-xs font-bold mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-green-50 border border-green-100 rounded-xl p-3">
                <p className="text-xs font-bold text-green-700 mb-2">✅ Do</p>
                <ul className="space-y-1.5">
                  {method.dos.map((d, i) => (
                    <li key={i} className="text-xs text-green-800 leading-relaxed">· {d}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-red-50 border border-red-100 rounded-xl p-3">
                <p className="text-xs font-bold text-red-700 mb-2">❌ Don't</p>
                <ul className="space-y-1.5">
                  {method.donts.map((d, i) => (
                    <li key={i} className="text-xs text-red-800 leading-relaxed">· {d}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-white border border-indigo-100 rounded-xl p-4">
              <p className="text-xs font-bold text-indigo-700 mb-2">💡 Pro tips</p>
              <ul className="space-y-1.5">
                {method.tips.map((t, i) => (
                  <li key={i} className="text-xs text-indigo-800 leading-relaxed">· {t}</li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-indigo-100 rounded-xl p-4">
              <p className="text-xs font-bold text-indigo-700 mb-1">🔍 Screener question hint</p>
              <p className="text-xs text-indigo-800 leading-relaxed">{method.screenerHint(answers)}</p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">⚠️ Bias to avoid</p>
              <p className="text-sm text-amber-800 leading-relaxed">{method.biasWarning}</p>
            </div>
          </div>
        )}

        <div className="px-8 pb-7 border-t border-gray-50 pt-4">
          <button onClick={onBack} className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
            ← Edit answers
          </button>
        </div>
      </div>
    </div>
  )
}
