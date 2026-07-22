export type QuestionType = 'text' | 'choice' | 'multi_choice'

export interface AIMethodRecommendation {
  methodName: string
  why: string
  steps: string[]
  tool: string
  effort: string
  timeToInsights: string
  biasWarning: string
}

export interface AIScores {
  decisionImpact: 1 | 2 | 3
  decisionImpactReason: string
  urgency: 1 | 2 | 3
  urgencyReason: string
  confidenceGap: 1 | 2 | 3
  confidenceGapReason: string
}

export interface AIAnalysis {
  // 3-way ownership (replaces binary routing)
  ownership: 'self_serve' | 'uxr_sparring' | 'uxr_led'
  ownershipReason: string
  // kept for backward compat with existing code paths
  routing: 'self_serve' | 'uxr_review'
  routingReason: string
  // scoring
  scores: AIScores
  // quality flag
  qualityFlag: 'solid' | 'vague' | 'no_decision'
  qualityFlagNote: string | null
  // existing fields
  questionQuality: 'good' | 'needs_refinement'
  questionFeedback: string
  suggestedHypothesis: string | null
  missingContext: string[]
  relatedStudies: string[] | null
  methodRecommendation?: AIMethodRecommendation | null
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
  question: string | ((answers: Answers) => string)
  placeholder?: string | ((answers: Answers) => string)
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
