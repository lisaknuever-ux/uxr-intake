'use client'

import { useState } from 'react'
import { Answers, AIAnalysis } from '@/types'
import { QUESTION_MAP } from '@/data/questions'

interface Props {
  answers: Answers
  onBack: () => void
  onSubmit: (analysis: AIAnalysis | null) => void
}

const SUMMARY_IDS = [
  'q1_topic',
  'q1_user_problem',
  'q1_role',
  'q1_decision',
  'q1_product',
  'q2_sources',
  'q2_findings',
  'q3_audience',
  'q3_access',
  'q4_type',
  'q4_qual_detail',
  'q4_quant_detail',
  'q4_workshop_detail',
  'q5_impact',
  'q5_urgency',
  'q6_stakeholders',
]

const DECISION_CAT_LABELS: Record<string, string> = {
  go_nogo: 'Go/no-go on a feature or product bet',
  direction: 'Feature direction — which approach, design, or scope',
  prioritization: 'Prioritization — rank competing ideas',
  learning: 'General learning (no hard decision yet)',
}

const PRODUCT_DISPLAY: Record<string, string> = {
  wellpass: 'Wellpass — member app & marketplace',
  genius_core: 'Genius Core — gym management',
  smart_strength: 'Smart Strength — connected equipment',
  other: 'Cross-product / other',
}

const ACCESS_DISPLAY: Record<string, string> = {
  yes_easy: 'Yes — can recruit directly',
  yes_help: 'Yes — with UXR support',
  no: 'No user access',
  unsure: 'Not sure yet',
}

const ROLE_DISPLAY: Record<string, string> = {
  pm: 'Product Manager',
  designer: 'Designer',
  other: 'Other',
}

const SHORT_LABELS: Record<string, string> = {
  q1_topic: 'Research request',
  q1_user_problem: 'User problem',
  q1_role: 'Role',
  q1_decision: 'Decision type',
  q1_product: 'Product area',
  q2_sources: 'Sources checked',
  q2_findings: 'Key findings',
  q3_audience: 'Target audience',
  q3_access: 'User access',
  q4_type: 'Type of insight',
  q4_qual_detail: 'Qualitative focus',
  q4_quant_detail: 'Success metric',
  q4_workshop_detail: 'Workshop goal',
  q5_impact: 'Decision to be made',
  q5_urgency: 'Urgency & deadline',
  q6_stakeholders: 'Stakeholders',
}

export default function SummaryScreen({ answers, onBack, onSubmit }: Props) {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analyzeError, setAnalyzeError] = useState(false)

  const handleSubmit = async () => {
    setIsAnalyzing(true)
    setAnalyzeError(false)
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })
      if (!res.ok) throw new Error('API error')
      const analysis: AIAnalysis = await res.json()
      onSubmit(analysis)
    } catch {
      setAnalyzeError(true)
      setIsAnalyzing(false)
    }
  }

  const displayValue = (id: string, raw: string): string => {
    if (id === 'q1_decision') return DECISION_CAT_LABELS[raw] || raw
    if (id === 'q1_product') return PRODUCT_DISPLAY[raw] || raw
    if (id === 'q1_role') return ROLE_DISPLAY[raw] || raw
    if (id === 'q3_access') return ACCESS_DISPLAY[raw] || raw
    return raw
  }

  const items = SUMMARY_IDS
    .filter((id) => answers[id])
    .map((id) => {
      const q = QUESTION_MAP[id]?.question
      const qLabel = typeof q === 'function' ? q(answers) : q
      return { id, label: SHORT_LABELS[id] || qLabel || id, value: displayValue(id, answers[id]) }
    })

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-xl">
        <div className="p-8 pb-6">
          <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">Almost done</span>
          <h2 className="text-2xl font-bold text-gray-900 mt-1 mb-1">Review your request</h2>
          <p className="text-sm text-gray-500 mb-6">
            Review your answers. We'll generate a brief you can copy and paste into a new Notion ticket.
          </p>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-1 mb-6">
            {items.map((item) => (
              <div key={item.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">{item.label}</p>
                <p className="text-sm text-gray-800 leading-relaxed">{item.value}</p>
              </div>
            ))}
          </div>

          <button
            onClick={handleSubmit}
            disabled={isAnalyzing}
            className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {isAnalyzing ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Analyzing with Claude…
              </>
            ) : (
              'Analyze & Generate Brief →'
            )}
          </button>
          {analyzeError && (
            <p className="text-xs text-red-600 mt-2 text-center">
              Analysis failed — check your API key in .env.local and try again.
            </p>
          )}
        </div>

        <div className="px-8 pb-7 border-t border-gray-50 pt-4">
          <button onClick={onBack} className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
            ← Edit answers
          </button>
        </div>
      </div>
    </div>
  )
}
