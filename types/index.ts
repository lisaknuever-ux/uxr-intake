export type QuestionType = 'text' | 'choice'

export interface ChoiceOption {
  label: string
  value: string
  next: string
}

export interface Question {
  id: string
  step: number
  stepTitle: string
  coaching?: string | null
  question: string
  placeholder?: string
  type: QuestionType
  options?: ChoiceOption[]
  next?: string
}

export type Answers = Record<string, string>
