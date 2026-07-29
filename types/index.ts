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

/** Section 1.3 of the intake & prioritization process: three ownership tiers, not a binary. */
export type OwnershipTier = 'self_serve' | 'uxr_sparring' | 'uxr_led'

export type ScoreValue = 1 | 2 | 3

export interface ScoreDimension {
  score: ScoreValue
  /** Short, traceable rationale for this specific score — referencing the actual answers, not a template. */
  rationale: string
}

export interface QualityFlag {
  /** Which field/dimension this concerns, e.g. "Decision Impact", "Confidence Gap", "Research Question". */
  field: string
  /** e.g. "vague — no concrete decision named despite follow-up". */
  concern: string
}

export interface AIAnalysis {
  /** Self-Serve (designer-led, with UXR gates for method + quality) / UXR-Sparring / UXR-Led. */
  ownership: OwnershipTier
  /** One sentence justifying the ownership tier, referencing the four factors: method complexity, stakes, access, experience. */
  ownershipRationale: string
  questionQuality: 'good' | 'needs_refinement'
  questionFeedback: string
  suggestedHypothesis: string | null
  missingContext: string[]
  relatedStudies: string[] | null
  /** Same studies as relatedStudies, enriched with links/method/participants — filled in by the API route. */
  relatedStudiesDetailed?: RelatedStudy[]
  /**
   * Key into the METHODS catalog (lib/methods.ts), chosen by Claude reasoning over the actual
   * content of the request — not a keyword heuristic. See lib/methods.ts `resolveMethod()`.
   */
  recommendedMethod: string
  /** Claude's own analysis of why this specific method fits this specific request. */
  methodReasoning: string
  /** What other methods were considered and why they were ruled out — for transparency. */
  methodAlternativesConsidered?: string
  /** 1 = nice-to-know, 3 = a direct, business-critical decision depends on it. */
  decisionImpact: ScoreDimension
  /** 1 = no time pressure, 3 = external deadline, expensive if delayed. */
  urgency: ScoreDimension
  /** 1 = much already known/redundant, 3 = completely unclear. */
  confidenceGap: ScoreDimension
  /** Rough effort estimate as a capacity factor, not a priority signal. */
  effort: 'S' | 'M' | 'L'
  effortRationale: string
  /** Marks where the AI's own derived answers are shaky/vague, so a clean-looking brief doesn't hide thin substance. */
  qualityFlags: QualityFlag[]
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
  /** When true, QuestionStep fetches a Claude-generated example tailored to q1_topic instead of the static placeholder (which remains the fallback while loading / on error). */
  dynamicPlaceholder?: boolean
  /** When true, QuestionStep fetches a real Claude recommendation (via /api/recommend-insight-type) and overlays it onto the matching option's "recommended"/"note", replacing any static heuristic note. */
  dynamicRecommendation?: boolean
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
