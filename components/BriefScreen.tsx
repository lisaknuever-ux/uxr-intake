'use client'

import { useState } from 'react'
import { Answers, AIAnalysis } from '@/types'
import { generateBriefText, generateBriefSections } from '@/lib/brief'
import { selectMethod, EFFORT_COLORS } from '@/lib/methods'

interface Props {
  answers: Answers
  onBack: () => void
  analysis: AIAnalysis | null
}

const NOTION_ROADMAP_URL =
  'https://www.notion.so/UXR-Roadmap-352d894dd22a81a4a524df11c0248d30'

const SECTION_LABELS: Record<string, string> = {
  researchQuestion: '📌 Research Question',
  decision: '🎯 Decision to be made',
  existingKnowledge: '📊 Existing Knowledge',
  targetAudience: '👥 Target Audience',
  insightType: '🔍 Type of Insight',
  background: '💡 Product Area',
  timeline: '⏰ Urgency & Stakeholders',
}

function ScoreDot({ value, max = 3 }: { value: number; max?: number }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          className={`w-2.5 h-2.5 rounded-full ${i < value ? 'bg-indigo-500' : 'bg-gray-200'}`}
        />
      ))}
    </div>
  )
}

export default function BriefScreen({ answers, onBack, analysis }: Props) {
  const [copied, setCopied] = useState(false)

  const briefText = generateBriefText(answers)
  const sections = generateBriefSections(answers)
  const method = selectMethod(answers)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(briefText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const ownership = analysis?.ownership ?? (analysis?.routing === 'uxr_review' ? 'uxr_led' : 'self_serve')

  const ownershipConfig = {
    self_serve: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      icon: '✅',
      titleColor: 'text-green-800',
      textColor: 'text-green-700',
      title: 'You can run this study yourself',
      note: null,
    },
    uxr_sparring: {
      bg: 'bg-violet-50',
      border: 'border-violet-200',
      icon: '🤝',
      titleColor: 'text-violet-800',
      textColor: 'text-violet-700',
      title: 'UXR Sparring recommended',
      note: 'The UXR team will coach you through this study — you run it, we help design it.',
    },
    uxr_led: {
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      icon: '🔬',
      titleColor: 'text-orange-800',
      textColor: 'text-orange-700',
      title: 'UXR-led study recommended',
      note: 'A Slack notification has been sent to the UXR team.',
    },
  }[ownership]

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-xl">
        <div className="p-8 pb-6">

          {/* Quality flag warning */}
          {analysis?.qualityFlag && analysis.qualityFlag !== 'solid' && (
            <div className={`mb-5 rounded-xl px-4 py-3 border ${
              analysis.qualityFlag === 'no_decision'
                ? 'bg-red-50 border-red-200'
                : 'bg-amber-50 border-amber-200'
            }`}>
              <p className={`text-xs font-semibold uppercase tracking-wide mb-1 ${
                analysis.qualityFlag === 'no_decision' ? 'text-red-700' : 'text-amber-700'
              }`}>
                {analysis.qualityFlag === 'no_decision' ? '⚠️ No decision attached' : '⚠️ Research question is vague'}
              </p>
              {analysis.qualityFlagNote && (
                <p className={`text-xs leading-relaxed ${
                  analysis.qualityFlag === 'no_decision' ? 'text-red-800' : 'text-amber-800'
                }`}>
                  {analysis.qualityFlagNote}
                </p>
              )}
            </div>
          )}

          {/* 3-way ownership banner */}
          {analysis && (
            <div className={`mb-5 rounded-xl px-4 py-3.5 border ${ownershipConfig.bg} ${ownershipConfig.border}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-base">{ownershipConfig.icon}</span>
                <p className={`text-sm font-semibold ${ownershipConfig.titleColor}`}>
                  {ownershipConfig.title}
                </p>
              </div>
              <p className={`text-xs leading-relaxed ${ownershipConfig.textColor}`}>
                {analysis.ownershipReason || analysis.routingReason}
              </p>
              {ownershipConfig.note && (
                <p className={`text-xs mt-1.5 font-medium ${ownershipConfig.textColor}`}>
                  {ownershipConfig.note}
                </p>
              )}
            </div>
          )}

          {/* Scores grid */}
          {analysis?.scores && (
            <div className="mb-5 grid grid-cols-3 gap-3">
              {([
                { key: 'decisionImpact', label: 'Decision impact', reasonKey: 'decisionImpactReason' },
                { key: 'urgency', label: 'Urgency', reasonKey: 'urgencyReason' },
                { key: 'confidenceGap', label: 'Knowledge gap', reasonKey: 'confidenceGapReason' },
              ] as const).map(({ key, label, reasonKey }) => {
                const score = analysis.scores[key] as number
                const reason = analysis.scores[reasonKey as keyof typeof analysis.scores] as string
                return (
                  <div key={key} className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-xs font-semibold text-slate-500 mb-2">{label}</p>
                    <ScoreDot value={score} />
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{reason}</p>
                  </div>
                )
              })}
            </div>
          )}

          {/* Related existing studies */}
          {analysis?.relatedStudies && analysis.relatedStudies.length > 0 && (
            <div className="mb-5 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
              <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">
                🔁 Related research already in Notion
              </p>
              <ul className="space-y-1">
                {analysis.relatedStudies.map((title, i) => (
                  <li key={i} className="text-xs text-blue-800 leading-relaxed">· {title}</li>
                ))}
              </ul>
              <p className="text-xs text-blue-600 mt-2">
                Review these before starting — you may be able to build on existing findings.
              </p>
            </div>
          )}

          {/* AI Question Feedback */}
          {analysis?.questionQuality === 'needs_refinement' && analysis.questionFeedback && (
            <div className="mb-5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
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
          <a
            href={NOTION_ROADMAP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center bg-slate-900 text-white py-3.5 rounded-xl font-semibold hover:bg-slate-800 transition-colors"
          >
            Open UXR Roadmap in Notion →
          </a>
          <p className="text-xs text-gray-400 text-center mt-2">
            Click "New", then paste the copied brief into the page.
          </p>
        </div>

        {ownership !== 'self_serve' ? (
          /* UXR Handoff block */
          <div className="mx-8 mb-8 bg-orange-50 border border-orange-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">{ownership === 'uxr_sparring' ? '🤝' : '📋'}</span>
              <h3 className="text-base font-bold text-orange-900">What happens next</h3>
            </div>
            <ol className="space-y-3">
              {ownership === 'uxr_sparring' ? (
                [
                  'Copy the brief above and open the UXR Roadmap in Notion.',
                  'Create a new ticket, paste the brief, and set the status to "Intake received".',
                  'A UXR researcher will schedule a sparring session to help you design and kick off the study.',
                  'You\'ll run the study — the UXR team reviews screener, guide, and findings.',
                ].map((step, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-orange-800">
                    <span className="shrink-0 w-5 h-5 bg-orange-200 text-orange-700 rounded-full flex items-center justify-center text-xs font-bold mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))
              ) : (
                [
                  'The UXR team has been notified via Slack.',
                  'Copy the brief above and open the UXR Roadmap in Notion.',
                  'Create a new ticket, paste the brief, and set the status to "Intake received".',
                  'A UXR researcher will review your request and follow up within 2 business days.',
                ].map((step, i) => (
                  <li key={i} className="flex gap-2.5 text-sm text-orange-800">
                    <span className="shrink-0 w-5 h-5 bg-orange-200 text-orange-700 rounded-full flex items-center justify-center text-xs font-bold mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))
              )}
            </ol>
            {analysis?.missingContext && analysis.missingContext.length > 0 && (
              <div className="bg-white border border-orange-100 rounded-xl px-4 py-3">
                <p className="text-xs font-semibold text-orange-700 uppercase tracking-wide mb-2">
                  💡 Add to your Notion ticket for a faster review
                </p>
                <ul className="space-y-1">
                  {analysis.missingContext.map((item, i) => (
                    <li key={i} className="text-xs text-orange-800 leading-relaxed">· {item}</li>
                  ))}
                </ul>
              </div>
            )}
            {analysis?.methodRecommendation && (
              <div className="bg-white border border-orange-100 rounded-xl px-4 py-4 space-y-3">
                <p className="text-xs font-semibold text-orange-700 uppercase tracking-wide">
                  🛠️ Likely method (for context)
                </p>
                <p className="text-sm font-bold text-gray-800">{analysis.methodRecommendation.methodName}</p>
                <p className="text-xs text-gray-600 leading-relaxed">{analysis.methodRecommendation.why}</p>
              </div>
            )}
          </div>
        ) : (
          /* DIY Action Plan */
          <div className="mx-8 mb-8 bg-indigo-50 border border-indigo-100 rounded-2xl p-6 space-y-5">
            {analysis?.methodRecommendation ? (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🛠️</span>
                    <h3 className="text-base font-bold text-indigo-900">Your Action Plan</h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-700">
                      {analysis.methodRecommendation.effort} effort
                    </span>
                    <span className="text-indigo-400">·</span>
                    <span className="text-indigo-600 font-medium">{analysis.methodRecommendation.timeToInsights}</span>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wide mb-1">Recommended Method</p>
                  <p className="text-sm font-bold text-indigo-900">{analysis.methodRecommendation.methodName}</p>
                  <p className="text-xs text-indigo-500 mt-0.5">Tool: {analysis.methodRecommendation.tool}</p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wide mb-1">Why this method?</p>
                  <p className="text-sm text-indigo-800 leading-relaxed">{analysis.methodRecommendation.why}</p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wide mb-2">Next Steps to Execute</p>
                  <ol className="space-y-2">
                    {analysis.methodRecommendation.steps.map((step, i) => (
                      <li key={i} className="flex gap-2.5 text-sm text-indigo-800">
                        <span className="shrink-0 w-5 h-5 bg-indigo-200 text-indigo-700 rounded-full flex items-center justify-center text-xs font-bold mt-0.5">
                          {i + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                  <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">⚠️ Bias to avoid</p>
                  <p className="text-sm text-amber-800 leading-relaxed">{analysis.methodRecommendation.biasWarning}</p>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🛠️</span>
                    <h3 className="text-base font-bold text-indigo-900">Your DIY Action Plan</h3>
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
                  <p className="text-sm text-indigo-800 leading-relaxed">{method.why(answers)}</p>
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
              </>
            )}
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
