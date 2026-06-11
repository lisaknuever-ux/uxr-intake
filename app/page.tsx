'use client'

import { useState } from 'react'
import { QUESTION_MAP, FIRST_QUESTION_ID } from '@/data/questions'
import { Answers } from '@/types'
import QuestionStep from '@/components/QuestionStep'
import SummaryScreen from '@/components/SummaryScreen'
import BriefScreen from '@/components/BriefScreen'

type AppState = 'questions' | 'summary' | 'brief'

export default function Home() {
  const [currentId, setCurrentId] = useState(FIRST_QUESTION_ID)
  const [history, setHistory] = useState<string[]>([])
  const [answers, setAnswers] = useState<Answers>({})
  const [appState, setAppState] = useState<AppState>('questions')

  const handleAnswer = (questionId: string, answer: string, nextId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }))
    if (nextId === 'DONE') {
      setAppState('summary')
    } else {
      setHistory((prev) => [...prev, currentId])
      setCurrentId(nextId)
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
    if (history.length === 0) return
    const prev = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    setCurrentId(prev)
  }

  if (appState === 'brief') {
    return <BriefScreen answers={answers} onBack={handleBack} />
  }

  if (appState === 'summary') {
    return (
      <SummaryScreen
        answers={answers}
        onBack={handleBack}
        onSubmit={() => setAppState('brief')}
      />
    )
  }

  const currentQuestion = QUESTION_MAP[currentId]

  return (
    <QuestionStep
      key={currentId}
      question={currentQuestion}
      savedAnswer={answers[currentId]}
      onAnswer={handleAnswer}
      onBack={history.length > 0 ? handleBack : undefined}
    />
  )
}
