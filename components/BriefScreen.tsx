'use client'

import { useState } from 'react'
import { Answers } from '@/types'
import { generateBriefText, generateBriefSections } from '@/lib/brief'

interface Props {
  answers: Answers
  onBack: () => void
}

const NOTION_ROADMAP_URL =
  'https://www.notion.so/UXR-Roadmap-352d894dd22a81a4a524df11c0248d30'

const SECTION_LABELS: Record<string, string> = {
  researchQuestion: '📌 Research Question',
  decision: '🎯 Decision to be made',
  existingKnowledge: '📊 Existing Knowledge',
  targetAudience: '👥 Target Audience',
  insightType: '🔍 Type of Insight',
  background: '💡 Background & Context',
  timeline: '⏱ Timeline & Stakeholders',
}

export default function BriefScreen({ answers, onBack }: Props) {
  const [copied, setCopied] = useState(false)

  const briefText = generateBriefText(answers)
  const sections = generateBriefSections(answers)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(briefText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-xl">
        <div className="p-8 pb-6">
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

        <div className="px-8 pb-7 border-t border-gray-50 pt-4">
          <button onClick={onBack} className="text-sm text-gray-400 hover:text-gray-600 transition-colors">
            ← Edit answers
          </button>
        </div>
      </div>
    </div>
  )
}
