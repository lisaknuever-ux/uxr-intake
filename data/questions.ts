import { Question } from '@/types'

export const TOTAL_STEPS = 6
export const FIRST_QUESTION_ID = 'q1_topic'

export const QUESTIONS: Question[] = [
  // ─── Step 1: Research Question & Decision ───────────────────────────────────
  {
    id: 'q1_topic',
    step: 1,
    stepTitle: 'Research Question',
    coaching:
      "Research without a clear decision attached is hard to prioritize. Let's start with what you're trying to learn.",
    question: 'What do you want to find out?',
    placeholder:
      'e.g. "We want to understand why users stop using the workout tracking feature after the first week."',
    type: 'text',
    next: 'q1_decision',
  },
  {
    id: 'q1_decision',
    step: 1,
    stepTitle: 'Research Question',
    coaching:
      'This is the most important question. Without a concrete decision, research findings often go unused.',
    question: 'What specific product or design decision will be made based on the outcome?',
    placeholder:
      'e.g. "We will decide whether to redesign the onboarding flow" or "We will decide if we build feature X at all."',
    type: 'text',
    next: 'q2_analytics',
  },

  // ─── Step 2: Existing Knowledge ─────────────────────────────────────────────
  {
    id: 'q2_analytics',
    step: 2,
    stepTitle: 'Existing Knowledge',
    coaching:
      "Before starting new research, check what already exists. This saves time and helps us focus on what data can't answer.",
    question: 'Have you checked your product analytics (e.g. Mixpanel) for relevant data on this topic?',
    type: 'choice',
    options: [
      { label: 'Yes — found something relevant', value: 'yes_found', next: 'q2_analytics_finding' },
      { label: 'Yes — nothing relevant found', value: 'yes_nothing', next: 'q2_support' },
      { label: 'Not yet', value: 'not_yet', next: 'q2_support' },
    ],
  },
  {
    id: 'q2_analytics_finding',
    step: 2,
    stepTitle: 'Existing Knowledge',
    coaching: "Great — knowing what the data shows will help us focus research on what analytics can't explain.",
    question: 'What did the analytics show? Give a brief summary.',
    type: 'text',
    next: 'q2_support',
  },
  {
    id: 'q2_support',
    step: 2,
    stepTitle: 'Existing Knowledge',
    coaching: null,
    question: 'Have you checked customer support tickets or feedback logs related to this topic?',
    type: 'choice',
    options: [
      { label: 'Yes — found something relevant', value: 'yes_found', next: 'q2_support_finding' },
      { label: 'Yes — nothing relevant found', value: 'yes_nothing', next: 'q2_previous' },
      { label: 'Not yet', value: 'not_yet', next: 'q2_previous' },
    ],
  },
  {
    id: 'q2_support_finding',
    step: 2,
    stepTitle: 'Existing Knowledge',
    coaching: null,
    question: 'What did the support tickets reveal? Give a brief summary.',
    type: 'text',
    next: 'q2_previous',
  },
  {
    id: 'q2_previous',
    step: 2,
    stepTitle: 'Existing Knowledge',
    coaching: 'Previous UXR reports often have relevant findings. Check the UXR Repository before requesting new primary research.',
    question: 'Have you checked the UXR Repository for previous studies on this topic?',
    type: 'choice',
    options: [
      { label: 'Yes — found relevant research', value: 'yes_found', next: 'q2_previous_finding' },
      { label: 'Yes — nothing relevant found', value: 'yes_nothing', next: 'q3_audience' },
      { label: 'Not yet', value: 'not_yet', next: 'q3_audience' },
    ],
  },
  {
    id: 'q2_previous_finding',
    step: 2,
    stepTitle: 'Existing Knowledge',
    coaching: null,
    question: 'What did previous research say about this topic? How does it relate to your current question?',
    type: 'text',
    next: 'q3_audience',
  },

  // ─── Step 3: Target Audience ─────────────────────────────────────────────────
  {
    id: 'q3_audience',
    step: 3,
    stepTitle: 'Target Audience',
    coaching:
      '"All users" is not a valid target audience. Specific criteria help us recruit the right participants and make findings actionable.',
    question: 'Who exactly should we talk to or observe?',
    placeholder:
      'e.g. "Gym operators who have been active for 3+ months and use the reporting feature regularly"',
    type: 'text',
    next: 'q3_recruitment',
  },
  {
    id: 'q3_recruitment',
    step: 3,
    stepTitle: 'Target Audience',
    coaching: null,
    question: 'Do you have specific recruitment criteria or existing contacts we could use?',
    type: 'choice',
    options: [
      { label: 'Yes — I have specific criteria or filters', value: 'criteria', next: 'q3_criteria_detail' },
      { label: 'We have an existing panel or contacts', value: 'panel', next: 'q3_panel_detail' },
      { label: 'No specific criteria yet', value: 'none', next: 'q4_type' },
    ],
  },
  {
    id: 'q3_criteria_detail',
    step: 3,
    stepTitle: 'Target Audience',
    coaching: null,
    question: 'What are the specific recruitment criteria?',
    placeholder: 'e.g. usage frequency, gym segment, subscription type, demographics',
    type: 'text',
    next: 'q4_type',
  },
  {
    id: 'q3_panel_detail',
    step: 3,
    stepTitle: 'Target Audience',
    coaching: null,
    question: 'Who are the contacts, and how should we reach them?',
    type: 'text',
    next: 'q4_type',
  },

  // ─── Step 4: Type of Insight ─────────────────────────────────────────────────
  {
    id: 'q4_type',
    step: 4,
    stepTitle: 'Type of Insight',
    coaching:
      'Qualitative research uncovers the "why" behind behavior. Quantitative tells us "how many" or "how often". This determines the method.',
    question: 'What type of insight do you primarily need?',
    type: 'choice',
    options: [
      { label: 'Qualitative — understand WHY users do something', value: 'qualitative', next: 'q4_qual_detail' },
      { label: 'Quantitative — numbers, metrics, statistical confidence', value: 'quantitative', next: 'q4_quant_detail' },
      { label: 'Both — I need depth and breadth', value: 'both', next: 'q5_background' },
      { label: 'Not sure yet', value: 'unsure', next: 'q5_background' },
    ],
  },
  {
    id: 'q4_qual_detail',
    step: 4,
    stepTitle: 'Type of Insight',
    coaching: null,
    question: 'What specific behavior, motivation, or pain point are you trying to understand?',
    type: 'text',
    next: 'q5_background',
  },
  {
    id: 'q4_quant_detail',
    step: 4,
    stepTitle: 'Type of Insight',
    coaching: null,
    question: 'What metric or threshold would change your product decision?',
    placeholder: 'e.g. "If less than 30% of users complete this step, we will redesign it."',
    type: 'text',
    next: 'q5_background',
  },

  // ─── Step 5: Background & Context ────────────────────────────────────────────
  {
    id: 'q5_background',
    step: 5,
    stepTitle: 'Background & Context',
    coaching: 'The more context the UXR team has, the better we can scope the study and connect it to past findings.',
    question: 'What is happening right now that makes this research relevant or urgent?',
    type: 'text',
    next: 'q5_objective',
  },
  {
    id: 'q5_objective',
    step: 5,
    stepTitle: 'Background & Context',
    coaching: null,
    question: 'What business objective or KPI does this research directly support?',
    placeholder: 'e.g. "Increase monthly active users" or "Reach NPS target of 40"',
    type: 'text',
    next: 'q6_deadline',
  },

  // ─── Step 6: Timeline & Stakeholders ─────────────────────────────────────────
  {
    id: 'q6_deadline',
    step: 6,
    stepTitle: 'Timeline & Stakeholders',
    coaching: 'Research takes time. Knowing key deadlines and stakeholders helps us plan effectively.',
    question: 'When do you need insights by? Any specific milestone or deadline to keep in mind?',
    type: 'text',
    next: 'q6_stakeholders',
  },
  {
    id: 'q6_stakeholders',
    step: 6,
    stepTitle: 'Timeline & Stakeholders',
    coaching: null,
    question: 'Who are the key stakeholders for this research? Who needs to act on the findings?',
    type: 'text',
    next: 'DONE',
  },
]

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  QUESTIONS.map((q) => [q.id, q])
)
