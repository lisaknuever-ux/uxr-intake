'use client'

import { Answers } from '@/types'
import { QUESTION_MAP } from '@/data/questions'

interface Props {
  answers: Answers
  onBack: () => void
  onSubmit: () => void
}

const SUMMARY_IDS = [
  'q1_topic',
  'q1_decision',
  'q2_analytics',
  'q2_analytics_finding',
  'q2_support_finding',
  'q2_previous_finding',
  'q3_audience',
  'q3_criteria_detail',
  'q3_panel_detail',
  'q4_type',
  'q4_qual_detail',
  'q4_quant_detail',
  'q5_background',
  'q5_objective',
  'q6_deadline',
  'q6_stakeholders',
]

const SHORT_LABELS: Record<string, string> = {
  q1_topic: 'Research question',
  q1_decision: 'Decision to be made',
  q2_analytics: 'Analytics checked',
  q2_analytics_finding: 'Analytics finding',
  q2_support_finding: 'Support tickets finding',
  q2_previous_finding: 'Previous research finding',
  q3_audience: 'Target audience',
  q3_criteria_detail: 'Recruitment criteria',
  q3_panel_detail: 'Existing contacts',
  q4_type: 'Type of insight',
  q4_qual_detail: 'Qualitative focus',
  q4_quant_detail: 'Success metric',
  q5_background: 'Context & urgency',
  q5_objective: 'Business objective',
  q6_deadline: 'Timeline',
  q6_stakeholders: 'Stakeholders',
}

export default function SummaryScreen({ answers, onBack, onSubmit }: Props) {
  const items = SUMMARY_IDS
    .filter((id) => answers[id])
    .map((id) => ({ id, label: SHORT_LABELS[id] || QUESTION_MAP[id]?.question || id, value: answers[id] }))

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
            onClick={onSubmit}
            className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
          >
            Generate Research Brief →
          </button>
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
