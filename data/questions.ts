import { Question, Answers, ChoiceOption } from '@/types'

export const TOTAL_STEPS = 7
export const FIRST_QUESTION_ID = 'q0_role'

function short(text: string | undefined, max = 60): string {
  if (!text) return ''
  return text.length > max ? text.substring(0, max) + '…' : text
}

export const QUESTIONS: Question[] = [
  // ─── Step 1: About You ───────────────────────────────────────────────────────
  {
    id: 'q0_role',
    step: 1,
    stepTitle: 'About You',
    coaching:
      "This helps us calibrate the guidance — designers often already have design-research instincts; PMs sometimes have less formal UXR training. Either way, the tips below adjust accordingly.",
    question: 'Are you a Product Manager or a Product Designer?',
    type: 'choice',
    next: 'q1_topic',
    detailField: true,
    detailFieldPlaceholder: 'If "Other": your role, e.g. "UX Writer", "Engineer"…',
    options: [
      { label: 'Product Manager', value: 'pm', next: 'q1_topic' },
      { label: 'Product Designer', value: 'designer', next: 'q1_topic' },
      { label: 'Other', value: 'other', next: 'q1_topic' },
    ],
  },

  // ─── Step 2: Research Question & Decision ───────────────────────────────────
  {
    id: 'q1_topic',
    step: 2,
    stepTitle: 'Research Question',
    coaching:
      "Research without a clear decision attached is hard to prioritize. Let's start with what you're trying to learn.",
    question: 'What do you want to find out?',
    placeholder:
      'e.g. "We want to understand why users stop using the workout tracking feature after the first week."',
    type: 'text',
    next: 'q1_decision',
    minLength: 30,
    isKeyQuestion: true,
  },
  {
    id: 'q1_decision',
    step: 2,
    stepTitle: 'Research Question',
    coaching: (answers: Answers) => {
      const topic = answers['q1_topic']
      return topic
        ? `You want to find out: "${short(topic)}". Now connect it to a concrete decision. Without one, findings are hard to prioritize and often go unused.`
        : 'This is the most important question. Without a concrete decision, research findings often go unused.'
    },
    question: 'What specific product or design decision will be made based on the outcome?',
    placeholder:
      'e.g. "We will decide whether to redesign the onboarding flow" or "We will decide if we build feature X at all."',
    type: 'text',
    next: 'q2_sources',
    minLength: 30,
    isKeyQuestion: true,
  },

  // ─── Step 3: Existing Knowledge ─────────────────────────────────────────────
  {
    id: 'q2_sources',
    step: 3,
    stepTitle: 'Existing Knowledge',
    coaching: (answers: Answers) => {
      const decision = answers['q1_decision']
      return decision
        ? `Before starting new research: check what already exists. This avoids duplicating effort and helps scope exactly what data can't yet answer about "${short(decision)}".`
        : 'Before starting new research, check what data and insights already exist. This saves time and sharpens the research focus.'
    },
    question: 'Which of these have you already checked?',
    type: 'multi_choice',
    next: 'q2_findings',
    options: [
      { label: 'Product analytics (Mixpanel, Tableau, …)', value: 'analytics', next: 'q2_findings' },
      { label: 'Customer support / feedback (Zendesk, Productboard, NPS, …)', value: 'support', next: 'q2_findings' },
      { label: 'UXR Repository / previous research reports', value: 'uxr_repo', next: 'q2_findings' },
      { label: 'Session recordings or usability studies (Maze, UserTesting, …)', value: 'sessions', next: 'q2_findings' },
      { label: 'Competitor or market research', value: 'market', next: 'q2_findings' },
      { label: 'None yet — this is the starting point', value: 'none', next: 'q3_audience' },
    ],
  },
  {
    id: 'q2_findings',
    step: 3,
    stepTitle: 'Existing Knowledge',
    coaching: (answers: Answers) => {
      const sources = answers['q2_sources'] ?? ''
      if (!sources || sources === 'None yet — this is the starting point') return null
      return `Great — you have some existing data to work with. Summarize the key findings below. The more context you share, the better Claude can scope the research and avoid duplicating what you already know.`
    },
    question: 'What did you find? Paste a summary, copy in raw data, or upload a file.',
    placeholder: 'e.g. "Mixpanel shows 40% drop-off at the filter step. Zendesk tickets mention confusion about filter labels. Previous UXR study on search found users prefer fewer, broader categories…"',
    type: 'text',
    next: 'q3_audience',
    canPaste: true,
    canUpload: true,
  },

  // ─── Step 4: Audience & Readiness ────────────────────────────────────────────
  {
    id: 'q3_audience',
    step: 4,
    stepTitle: 'Audience & Readiness',
    coaching: (answers: Answers) => {
      const topic = answers['q1_topic']
      return topic
        ? `Your research is about "${short(topic)}". Who specifically should we involve? Defining the right audience is critical — "all users" is not a valid target.`
        : '"All users" is not a valid target audience. Specific criteria help us recruit the right participants and make findings actionable.'
    },
    question: 'Who exactly should we talk to or observe?',
    type: 'multi_choice',
    next: 'q3_product_area',
    isKeyQuestion: true,
    options: [
      { label: 'WP Member', value: 'wp_member', next: 'q3_product_area' },
      { label: 'Non-member', value: 'non_member', next: 'q3_product_area' },
      { label: 'HR / CSE', value: 'hr_cse', next: 'q3_product_area' },
      { label: 'Partner / Operator', value: 'partner_operator', next: 'q3_product_area' },
      { label: 'Other', value: 'other', next: 'q3_product_area', allowText: true },
    ],
  },
  {
    id: 'q3_product_area',
    step: 4,
    stepTitle: 'Audience & Readiness',
    coaching: 'This helps us tag the request correctly and check for related past studies in the same area.',
    question: 'What product or feature area is this about?',
    type: 'choice',
    next: 'q3_access',
    detailField: true,
    detailFieldPlaceholder: 'If "Other": which area, e.g. "Trainer App", "Recharge"…',
    options: [
      { label: 'Genius Core', value: 'genius_core', next: 'q3_access' },
      { label: 'Smart Strength', value: 'smart_strength', next: 'q3_access' },
      { label: 'Wellpass', value: 'wellpass', next: 'q3_access' },
      { label: 'Business Suite', value: 'business_suite', next: 'q3_access' },
      { label: 'Other', value: 'other', next: 'q3_access' },
    ],
  },
  {
    id: 'q3_access',
    step: 4,
    stepTitle: 'Audience & Readiness',
    coaching: 'This is one of the biggest predictors of whether research can actually happen on your timeline.',
    question: 'Can you access this target user group?',
    type: 'choice',
    next: 'q3_hypothesis',
    options: [
      { label: 'Yes, easily', value: 'yes_easily', next: 'q3_hypothesis' },
      { label: 'Yes, with some help', value: 'yes_with_help', next: 'q3_hypothesis' },
      { label: 'No', value: 'no', next: 'q3_hypothesis' },
      { label: 'Unsure', value: 'unsure', next: 'q3_hypothesis' },
    ],
  },
  {
    id: 'q3_hypothesis',
    step: 4,
    stepTitle: 'Audience & Readiness',
    coaching: 'Knowing whether you already have a hunch — or are still exploring — shapes which method fits best.',
    question: 'Do you already have a hypothesis, or are you exploring?',
    type: 'choice',
    next: 'q4_type',
    options: [
      { label: 'Clear hypothesis', value: 'clear_hypothesis', next: 'q4_type' },
      { label: 'Exploratory — still forming the question', value: 'exploratory', next: 'q4_type' },
      { label: 'Testing a built solution', value: 'testing_solution', next: 'q4_type' },
    ],
  },

  // ─── Step 5: Type of Insight ─────────────────────────────────────────────────
  {
    id: 'q4_type',
    step: 5,
    stepTitle: 'Type of Insight',
    coaching: (answers: Answers) => {
      const audience = answers['q3_audience']
      const topic = answers['q1_topic']
      if (audience && topic) {
        return `Researching "${short(topic)}" with ${audience}. Qualitative research uncovers the "why" behind behaviour; quantitative tells us "how many" or "how often". This determines the method.`
      }
      return 'Qualitative research uncovers the "why" behind behavior. Quantitative tells us "how many" or "how often". This determines the method.'
    },
    question: 'What type of insight do you primarily need?',
    type: 'choice',
    next: 'q5_priority',
    dynamicRecommendation: true,
    getDynamicOptions: (answers: Answers): ChoiceOption[] => {
      const topic = (answers['q1_topic'] ?? '').toLowerCase()
      const decision = (answers['q1_decision'] ?? '').toLowerCase()
      const combined = `${topic} ${decision}`
      const topicRaw = answers['q1_topic'] ?? ''

      // Four orthogonal signal dimensions — presence matters, not count
      const hasWhy        = ['why', 'reason', 'motivat', 'barrier', 'cause', 'attitude', 'perception', 'mental model', 'journey', 'behavior', 'behaviour'].some(s => combined.includes(s))
      const hasDiscovery  = ['what', 'which type', 'what kind', 'expect', 'need', 'want', 'discover', 'explore', 'find out', 'understand'].some(s => combined.includes(s))
      const hasPrioritize = ['which', 'rank', 'priorit', 'most important', 'most relevant', 'primary', 'secondary', 'decide which', 'choose', 'compar', 'prefer'].some(s => combined.includes(s))
      const hasValidation = ['confirm', 'validat', 'how many', 'how often', 'measur', 'frequen', 'percentage', 'metric', 'scale', 'large sample', 'statistic'].some(s => combined.includes(s))

      type Rec = 'qualitative' | 'quantitative' | 'both' | null
      let rec: Rec = null
      let recNote = ''

      if (!topic) {
        rec = null
      } else if (hasWhy && !hasPrioritize && !hasValidation) {
        // Pure "why/how" question — needs depth
        rec = 'qualitative'
        recNote = `Your question is about understanding the "why" — motivations, mental models, barriers. Interviews or observation sessions will surface what numbers alone can't capture.`
      } else if ((hasDiscovery || hasWhy) && (hasPrioritize || hasValidation)) {
        // Discovery + Prioritization: two-phase approach
        rec = 'both'
        const phase1 = hasWhy
          ? 'Start with short interviews or open-ended questions to understand the underlying needs and context.'
          : 'Start with an open qualitative session (think-aloud, open questions) to map out what users actually expect — don\'t assume the options upfront.'
        const phase2 = hasPrioritize
          ? 'Then follow with a card sorting or ranking exercise with a larger sample to find out which options matter most.'
          : 'Then validate the key themes with a quantitative survey or test to see what holds across a broader audience.'
        recNote = `Two-phase approach recommended: ${phase1} ${phase2}`
      } else if (hasPrioritize || hasValidation) {
        // Clear prioritization or validation with known options
        rec = 'quantitative'
        recNote = `You're choosing between known options or validating at scale — you need a large enough sample for the result to be statistically meaningful. A preference test, ranking survey, or first-click test fits well here.`
      } else if (hasDiscovery) {
        // Open discovery, space is still unknown → start qual, likely both
        rec = 'both'
        recNote = `Discovery questions benefit from a two-step approach: qualitative first to map the space and uncover the real options, then quantitative to validate which findings hold across a larger group.`
      } else {
        // No keyword signal matched (this heuristic only recognizes English trigger words —
        // it will also miss non-English input, unusual phrasing, or genuinely novel topics).
        // Defaulting to a specific recommendation here would be presumptuous and misleading,
        // so show no "recommended" badge at all and let the requester decide. The real,
        // content-based judgment happens later in /api/analyze via Claude.
        rec = null
      }

      const topicShort = short(topicRaw, 55)
      const qualDefault = `Best for: open "why" questions, usability issues, mental models, unexplored topics.`
      const quantDefault = `Best for: preference testing, ranking, measuring frequency, validating a hypothesis at scale.`
      const bothDefault  = `Combines qualitative discovery with quantitative validation — more effort, fuller picture.`

      return [
        {
          label: 'Qualitative — understand WHY users do something',
          value: 'qualitative',
          next: 'q4_qual_detail',
          recommended: rec === 'qualitative',
          note: rec === 'qualitative'
            ? recNote
            : rec
            ? qualDefault
            : `Uncovers the "why" behind behaviour — interviews, observation, think-alouds.`,
        },
        {
          label: 'Quantitative — numbers, metrics, statistical confidence',
          value: 'quantitative',
          next: 'q4_quant_detail',
          recommended: rec === 'quantitative',
          note: rec === 'quantitative'
            ? recNote
            : rec
            ? quantDefault
            : `Measures at scale — surveys, preference tests, analytics.`,
        },
        {
          label: 'Both — I need depth and breadth',
          value: 'both',
          next: 'q5_priority',
          recommended: rec === 'both',
          note: rec === 'both'
            ? recNote
            : rec
            ? bothDefault
            : `When you need to first explore, then validate — takes more time but gives the full picture.`,
        },
        {
          label: 'Not sure yet — help me decide',
          value: 'unsure',
          next: 'q5_priority',
          note: topicRaw
            ? `Based on "${topicShort}" — if you're unsure, the UXR team will recommend the right approach after reviewing your brief.`
            : undefined,
        },
      ]
    },
  },
  {
    id: 'q4_qual_detail',
    step: 5,
    stepTitle: 'Type of Insight',
    coaching: null,
    question: 'What specific behavior, motivation, or pain point are you trying to understand?',
    type: 'text',
    dynamicPlaceholder: true,
    next: 'q5_priority',
  },
  {
    id: 'q4_quant_detail',
    step: 5,
    stepTitle: 'Type of Insight',
    coaching: null,
    question: 'What metric or threshold would change your product decision?',
    placeholder: 'e.g. "If less than 30% of users complete this step, we will redesign it."',
    dynamicPlaceholder: true,
    type: 'text',
    next: 'q5_priority',
  },

  // ─── Step 6: Priority & Impact ───────────────────────────────────────────────
  {
    id: 'q5_priority',
    step: 6,
    stepTitle: 'Priority & Impact',
    coaching: (answers: Answers) => {
      const decision = answers['q1_decision']
      return decision
        ? `How urgent is this for the decision about "${short(decision)}"? Priority helps the UXR team plan capacity and ensures high-impact work gets done first.`
        : 'Priority helps the UXR team plan capacity and ensure high-impact research gets done first.'
    },
    question: 'How urgent is this research for your roadmap?',
    type: 'choice',
    hasDateField: true,
    next: 'q5_gut_decision',
    options: [
      { label: '🔴 High — blocks a roadmap decision in the next 4 weeks', value: 'high', next: 'q5_gut_decision' },
      { label: '🟡 Medium — needed for next quarter planning', value: 'medium', next: 'q5_gut_decision' },
      { label: '🟢 Low — exploratory, no hard deadline', value: 'low', next: 'q5_gut_decision' },
      { label: '💡 Already on the roadmap — needs validation before build', value: 'roadmap', next: 'q5_gut_decision' },
    ],
  },
  // The next three questions ask for verifiable facts, not a self-rated importance —
  // deliberately, so the requester can't inflate their own topic. The AI derives the
  // Decision Impact / Urgency scores from these answers, not from asking "how important
  // is this?" directly.
  {
    id: 'q5_gut_decision',
    step: 6,
    stepTitle: 'Priority & Impact',
    coaching: 'This tells us what\'s actually at stake if research doesn\'t happen — not how important it feels.',
    question: 'What would you decide if you had to go with your gut, without this research?',
    placeholder: 'e.g. "We\'d probably keep the current filter list as-is and just add the two most-requested ones."',
    type: 'text',
    next: 'q5_reversibility',
  },
  {
    id: 'q5_reversibility',
    step: 6,
    stepTitle: 'Priority & Impact',
    coaching: 'A wrong reversible decision costs little to fix. A wrong irreversible one doesn\'t.',
    question: 'Is this decision reversible, or does it commit you long-term?',
    type: 'choice',
    next: 'q5_parallel_work',
    options: [
      { label: 'Reversible — easy to change later', value: 'reversible', next: 'q5_parallel_work' },
      { label: 'Long-term commitment (e.g. hardware, contracts, major re-design)', value: 'long_term', next: 'q5_parallel_work' },
      { label: 'Not sure', value: 'unsure', next: 'q5_parallel_work' },
    ],
  },
  {
    id: 'q5_parallel_work',
    step: 6,
    stepTitle: 'Priority & Impact',
    coaching: 'If a team is already building against this, the cost of waiting is concrete, not hypothetical.',
    question: 'Is development or investment already running in parallel that depends on this research?',
    type: 'choice',
    next: 'q5_objective',
    options: [
      { label: 'Yes — it\'s currently blocking that work', value: 'yes_blocking', next: 'q5_objective' },
      { label: 'Yes — running in parallel, but not blocking', value: 'yes_parallel', next: 'q5_objective' },
      { label: 'No', value: 'no', next: 'q5_objective' },
    ],
  },
  {
    id: 'q5_objective',
    step: 6,
    stepTitle: 'Priority & Impact',
    coaching: (answers: Answers) => {
      const decision = answers['q1_decision']
      return decision
        ? `Connecting research to a business objective helps the UXR team frame findings in terms of what matters for "${short(decision)}".`
        : 'Connecting research to a business objective helps the UXR team frame findings in terms of what matters.'
    },
    question: 'Which business objective does this research support?',
    type: 'choice',
    detailField: true,
    detailFieldPlaceholder: 'e.g. "Reach NPS 40 by Q3" or specific KPI target…',
    next: 'q6_stakeholders',
    options: [
      { label: 'User growth & acquisition', value: 'growth', note: 'MAU, new activations, sign-up rate', next: 'q6_stakeholders' },
      { label: 'Retention & engagement', value: 'retention', note: 'Reduce churn, increase session frequency', next: 'q6_stakeholders' },
      { label: 'Conversion & revenue', value: 'conversion', note: 'Bookings, paid conversions, upgrade rate', next: 'q6_stakeholders' },
      { label: 'Product quality & satisfaction', value: 'quality', note: 'NPS, CSAT, reduce support tickets', next: 'q6_stakeholders' },
      { label: 'Feature adoption & onboarding', value: 'adoption', note: 'Activation rate, feature drop-off reduction', next: 'q6_stakeholders' },
      { label: 'Strategic / OKR', value: 'strategic', note: 'Supports a company-level objective or annual plan', next: 'q6_stakeholders' },
    ],
  },

  // ─── Step 7: Stakeholders ─────────────────────────────────────────────────────
  {
    id: 'q6_stakeholders',
    step: 7,
    stepTitle: 'Stakeholders',
    coaching: (answers: Answers) => {
      const topic = answers['q1_topic']
      return topic
        ? `Almost done. Who needs to act on the findings from "${short(topic)}"? Knowing stakeholders helps us frame insights effectively.`
        : 'Almost done. Who needs to act on the findings? Knowing stakeholders helps the UXR team frame insights effectively.'
    },
    question: 'Who are the key stakeholders for this research? Who needs to act on the findings?',
    type: 'text',
    next: 'DONE',
  },
]

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  QUESTIONS.map((q) => [q.id, q])
)
