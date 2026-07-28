'use client'

import { useState } from 'react'
import type { QuestionCheck } from '@/app/api/check-question/route'

const SCORE_CONFIG = {
  good: { label: 'Good question', color: 'text-green-700', bg: 'bg-green-50', border: 'border-green-200', dot: 'bg-green-500' },
  okay: { label: 'Needs minor tweaks', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-500' },
  needs_work: { label: 'Needs work', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', dot: 'bg-red-500' },
}

export default function CheckerPage() {
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState<QuestionCheck | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCheck() {
    if (!question.trim()) return
    setLoading(true)
    setResult(null)
    setError(null)

    try {
      const res = await fetch('/api/check-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      })
      if (!res.ok) throw new Error('Request failed')
      const data: QuestionCheck = await res.json()
      setResult(data)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const score = result ? SCORE_CONFIG[result.score] : null

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col items-center px-4 py-16">
      <div className="w-full max-w-2xl">
        <div className="mb-10">
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">Research Question Checker</h1>
          <p className="text-gray-500 text-sm">
            Paste your research question below. Claude will check if it&apos;s specific, actionable, neutral, and scoped.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <textarea
            className="w-full resize-none rounded-lg border border-gray-200 p-3 text-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-400"
            rows={4}
            placeholder='e.g. "Why do users drop off during onboarding in the mobile app?"'
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button
            onClick={handleCheck}
            disabled={loading || question.trim().length < 5}
            className="mt-3 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
          >
            {loading ? 'Checking…' : 'Check my question'}
          </button>
        </div>

        {error && (
          <p className="mt-4 text-red-600 text-sm text-center">{error}</p>
        )}

        {result && score && (
          <div className="mt-6 space-y-4">
            {/* Score banner */}
            <div className={`rounded-xl border p-4 flex items-start gap-3 ${score.bg} ${score.border}`}>
              <span className={`mt-1 w-3 h-3 rounded-full flex-shrink-0 ${score.dot}`} />
              <div>
                <p className={`font-semibold text-sm ${score.color}`}>{score.label}</p>
                <p className={`text-sm mt-0.5 ${score.color}`}>{result.summary}</p>
              </div>
            </div>

            {/* Criteria */}
            <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100 shadow-sm">
              {result.criteria.map((c) => (
                <div key={c.label} className="flex items-start gap-3 px-5 py-4">
                  <span className={`mt-0.5 text-base flex-shrink-0 ${c.passed ? 'text-green-500' : 'text-red-400'}`}>
                    {c.passed ? '✓' : '✗'}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{c.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{c.tip}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Improved version */}
            {result.improved && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
                <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-2">Suggested improvement</p>
                <p className="text-sm text-blue-900 italic">&ldquo;{result.improved}&rdquo;</p>
                <button
                  onClick={() => setQuestion(result.improved!)}
                  className="mt-3 text-xs text-blue-700 underline hover:text-blue-900"
                >
                  Use this version
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
