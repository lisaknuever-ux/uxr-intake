'use client'

import { useState } from 'react'
import { QUESTION_MAP, FIRST_QUESTION_ID } from '@/data/questions'
import { Answers, AIAnalysis, Question } from '@/types'
import QuestionStep from '@/components/QuestionStep'
import SummaryScreen from '@/components/SummaryScreen'
import BriefScreen from '@/components/BriefScreen'
import type { MethodRecommendation } from '@/app/api/recommend-method/route'

type AppState = 'questions' | 'summary' | 'brief'

interface DynamicQuestion {
  question: string
  coaching: string | null
  next: string
}

export default function Home() {
  const [currentId, setCurrentId] = useState(FIRST_QUESTION_ID)
  const [history, setHistory] = useState<string[]>([])
  const [answers, setAnswers] = useState<Answers>({})
  const [appState, setAppState] = useState<AppState>('questions')
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null)
  const [pendingDynamic, setPendingDynamic] = useState<DynamicQuestion | null>(null)
  const [isRefining, setIsRefining] = useState(false)
  // AI-generated coaching notes for steps 2–6, keyed by question ID
  const [aiCoaching, setAiCoaching] = useState<Record<string, string>>({})
  // Claude-powered method recommendation (fetched after audience step)
  const [methodRec, setMethodRec] = useState<MethodRecommendation | null>(null)
  // Claude-powered metric suggestions for q4_quant_detail
  const [metricSuggestions, setMetricSuggestions] = useState<string[]>([])

  // Fire-and-forget: generate personalized coaching for all remaining steps
  const triggerCoachingGeneration = async (
    topic: string,
    decision: string,
    followUp?: string,
    audience?: string,
    existingKnowledge?: string,
    userProblem?: string
  ) => {
    try {
      const res = await fetch('/api/generate-coaching', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, decision, followUp, audience, existingKnowledge, userProblem }),
      })
      if (res.ok) {
        const notes = await res.json()
        setAiCoaching(notes)
      }
    } catch {
      // Silently fail — static coaching is still shown
    }
  }

  // Fire-and-forget: ask Claude which method (qual/quant/both) fits best
  const triggerMethodRecommendation = async (
    topic: string,
    decision: string,
    followUp: string | undefined,
    audience: string,
    existingKnowledge: string | undefined
  ) => {
    try {
      const res = await fetch('/api/recommend-method', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, decision, followUp, audience, existingKnowledge }),
      })
      if (res.ok) setMethodRec(await res.json())
    } catch {}
  }

  const handleAnswer = async (
    questionId: string,
    answer: string,
    nextId: string,
    extras?: Record<string, string>
  ) => {
    // Dynamic follow-up question answered — store and clear overlay
    if (questionId === 'q1_followup') {
      const newAnswers = { ...answers, q1_followup: answer }
      setAnswers(newAnswers)
      setPendingDynamic(null)
      // Now that we have topic + followUp context, generate coaching for all steps
      // (decision may not be answered yet, but we have enough context)
      triggerCoachingGeneration(
        answers['q1_topic'] ?? '',
        answers['q1_decision'] ?? '',
        answer
      )
      return
    }

    const newAnswers = { ...answers, [questionId]: answer, ...(extras ?? {}) }
    setAnswers(newAnswers)

    if (nextId === 'DONE') {
      setAppState('summary')
      return
    }

    setHistory((prev) => [...prev, currentId])
    setCurrentId(nextId)

    // After q1_topic: check for follow-up AND kick off coaching generation early
    if (questionId === 'q1_topic') {
      setIsRefining(true)
      try {
        const res = await fetch('/api/refine-question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic: answer }),
        })
        if (res.ok) {
          const data = await res.json()
          if (data.followUpQuestion) {
            setPendingDynamic({
              question: data.followUpQuestion,
              coaching: data.coaching ?? null,
              next: nextId,
            })
            setIsRefining(false)
            // Start coaching generation with topic only — update again after decision
            triggerCoachingGeneration(answer, '', undefined)
            return
          }
        }
      } catch {
        // Silently continue
      }
      setIsRefining(false)
      // No follow-up needed — start coaching generation immediately
      triggerCoachingGeneration(answer, '', undefined)
    }

    // After q1_decision (now a choice): refresh coaching with category context
    if (questionId === 'q1_decision') {
      const decisionLabels: Record<string, string> = {
        go_nogo: 'go/no-go decision on a feature or product bet',
        direction: 'feature direction — which approach or design to pursue',
        prioritization: 'prioritization — ranking competing ideas',
        learning: 'general learning with no specific decision yet',
      }
      triggerCoachingGeneration(
        newAnswers['q1_topic'] ?? '',
        decisionLabels[answer] ?? answer,
        newAnswers['q1_followup']
      )
    }

    // When navigating to q4_quant_detail: fetch metric suggestions
    if (nextId === 'q4_quant_detail') {
      const a = newAnswers
      fetch('/api/suggest-metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: a['q1_topic'] ?? '',
          decision: a['q5_impact'] ?? a['q1_decision'] ?? '',
          audience: a['q3_audience'],
          existingKnowledge: a['q2_findings'] ?? a['q2_findings_raw'],
        }),
      })
        .then((r) => r.ok ? r.json() : { suggestions: [] })
        .then((d) => setMetricSuggestions(d.suggestions ?? []))
        .catch(() => {})
    }

    // After q3_audience: refresh coaching with full context AND get Claude method recommendation
    if (questionId === 'q3_audience') {
      const topic = newAnswers['q1_topic'] ?? ''
      const decision = newAnswers['q1_decision'] ?? ''
      const followUp = newAnswers['q1_followup']
      const existingKnowledge = newAnswers['q2_findings'] ?? newAnswers['q2_findings_raw']
      const userProblem = newAnswers['q1_user_problem']
      triggerCoachingGeneration(topic, decision, followUp, answer, existingKnowledge, userProblem)
      triggerMethodRecommendation(topic, decision, followUp, answer, existingKnowledge)
    }
  }

  const handleBack = () => {
    if (appState === 'brief') {
      setAppState('summary')
      return
    }
    if (appState === 'summary') {
      setAppState('questions')
      return
    }
    // Back from dynamic follow-up → return to q1_topic
    if (pendingDynamic) {
      setPendingDynamic(null)
      const prev = history[history.length - 1]
      setHistory((h) => h.slice(0, -1))
      setCurrentId(prev)
      return
    }
    if (history.length === 0) return
    const prev = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    setCurrentId(prev)
  }

  if (appState === 'brief') {
    return <BriefScreen answers={answers} onBack={handleBack} analysis={analysis} />
  }

  if (appState === 'summary') {
    return (
      <SummaryScreen
        answers={answers}
        onBack={handleBack}
        onSubmit={(result) => {
          setAnalysis(result)
          setAppState('brief')
        }}
      />
    )
  }

  // Loading state while Claude reads the research question
  if (isRefining) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="bg-white rounded-2xl shadow-lg w-full max-w-xl p-10 text-center">
          <div className="flex justify-center mb-5">
            <div className="relative w-10 h-10">
              <svg className="w-10 h-10 animate-spin text-indigo-200" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              </svg>
              <svg
                className="w-10 h-10 animate-spin text-indigo-500 absolute inset-0"
                viewBox="0 0 24 24"
                fill="none"
                style={{ animationDuration: '0.8s' }}
              >
                <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </div>
          </div>
          <p className="text-sm font-semibold text-gray-700">Claude reads your question…</p>
          <p className="text-xs text-gray-400 mt-1.5">Checking if more context would sharpen the scope</p>
        </div>
      </div>
    )
  }

  // AI-generated follow-up question (overlays next static question)
  if (pendingDynamic) {
    const followUpQ: Question = {
      id: 'q1_followup',
      step: 1,
      stepTitle: 'Research Question',
      coaching: pendingDynamic.coaching
        ? `✨ One quick follow-up: ${pendingDynamic.coaching}`
        : '✨ One quick follow-up to sharpen the research scope.',
      question: pendingDynamic.question,
      type: 'text',
      next: pendingDynamic.next,
      minLength: 10,
      placeholder: 'Add a short answer to help scope the research…',
    }
    return (
      <QuestionStep
        key="q1_followup"
        question={followUpQ}
        answers={answers}
        onAnswer={handleAnswer}
        onBack={handleBack}
      />
    )
  }

  const currentQuestion = QUESTION_MAP[currentId]

  return (
    <QuestionStep
      key={currentId}
      question={currentQuestion}
      answers={answers}
      savedAnswer={answers[currentId]}
      onAnswer={handleAnswer}
      onBack={history.length > 0 ? handleBack : undefined}
      aiCoaching={aiCoaching[currentId]}
      researchQuestion={answers['q1_topic']}
      methodRec={currentId === 'q4_type' ? methodRec : undefined}
      metricSuggestions={currentId === 'q4_quant_detail' ? metricSuggestions : undefined}
    />
  )
}
