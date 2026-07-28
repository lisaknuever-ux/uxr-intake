export type QuestionType = 'text' | 'choice' | 'multi_choice'

// When true on a choice question: clicking an option sets selection without auto-advancing;
// the question renders extra fields (date and/or detail text) + an explicit Continue button.

export interface RelatedStudy {
  title: string
  url: string | null
  method: string | null
  participants: string | null
  date: string | null
}

export interface AIAnalysis {
  routing: 'self_serve' | 'uxr_review'
  routingReason: string
  questionQuality: 'good' | 'needs_refinement'
  questionFeedback: string
  suggestedHypothesis: string | null
  missingContext: string[]
  relatedStudies: string[] | null
  /** Same studies as relatedStudies, enriched with links/method/participants — filled in by the API route. */
  relatedStudiesDetailed?: RelatedStudy[]
}

export interface ChoiceOption {
  label: string
  value: string
  next: string
  allowText?: boolean
  recommended?: boolean
  note?: string
}

export interface Question {
  id: string
  step: number
  stepTitle: string
  coaching?: string | ((answers: Answers) => string | null) | null
  question: string
  placeholder?: string
  type: QuestionType
  options?: ChoiceOption[]
  next?: string
  minLength?: number
  isKeyQuestion?: boolean
  canPaste?: boolean
  canUpload?: boolean
  hasDateField?: boolean
  detailField?: boolean
  detailFieldPlaceholder?: string
  getDynamicOptions?: (answers: Answers) => ChoiceOption[]
}

export type Answers = Record<string, string>
