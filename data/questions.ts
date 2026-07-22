import { Question, Answers, ChoiceOption } from '@/types'

export const TOTAL_STEPS = 6
export const FIRST_QUESTION_ID = 'q1_topic'

function short(text: string | undefined, max = 60): string {
  if (!text) return ''
  return text.length > max ? text.substring(0, max) + '…' : text
}

export const QUESTIONS: Question[] = [

  // ─── Step 1: Research Question ───────────────────────────────────────────────
  {
    id: 'q1_topic',
    step: 1,
    stepTitle: 'Research Question',
    coaching: "Describe your research request in one or two sentences — be as specific as you can. Don't worry about framing it perfectly; we'll refine it together.",
    question: 'What is your research request?',
    placeholder: 'e.g. "We want to understand why Wellpass members stop using the workout tracker after the first week." or "We need to know which filters gym-finders actually use when searching for a gym."',
    type: 'text',
    next: 'q1_user_problem',
    minLength: 20,
    isKeyQuestion: true,
  },

  {
    id: 'q1_user_problem',
    step: 1,
    stepTitle: 'Research Question',
    coaching: (answers: Answers) => {
      const topic = short(answers['q1_topic'], 60)
      return topic
        ? `For "${topic}" — what is the actual problem users are experiencing? Think from their perspective, not the product's. This grounds the research in a real need, not just a business question.`
        : `What problem are users running into? Framing the research in terms of user needs — not product goals — makes findings far more actionable.`
    },
    question: (answers: Answers) => {
      const topic = short(answers['q1_topic'], 45)
      return topic
        ? `What underlying user problem is driving this research on "${topic}"?`
        : 'What underlying user problem is this research addressing?'
    },
    placeholder: 'e.g. "Members want to stay active but struggle to find gyms near their workplace during lunch breaks — their membership goes unused." or "Trainers have no structured way to track member progress, so coaching feels generic and impersonal."',
    type: 'text',
    next: 'q1_role',
    minLength: 20,
  },

  {
    id: 'q1_role',
    step: 1,
    stepTitle: 'Research Question',
    coaching: "This calibrates the coaching throughout the form. Different roles have different blind spots when it comes to research.",
    question: 'What is your role?',
    type: 'choice',
    next: 'q1_decision',
    options: [
      {
        label: 'Product Manager',
        value: 'pm',
        next: 'q1_decision',
        note: "I'll flag PM-specific pitfalls — like framing research as 'test if users like X' (confirmation bias) or confusing stakeholder feedback with user research.",
      },
      {
        label: 'Designer',
        value: 'designer',
        next: 'q1_decision',
        note: "I'll flag designer-specific pitfalls — like validating a design concept before the underlying problem is understood.",
      },
      {
        label: 'Other / Mixed',
        value: 'other',
        next: 'q1_decision',
      },
    ],
  },

  {
    id: 'q1_decision',
    step: 1,
    stepTitle: 'Research Question',
    coaching: (answers: Answers) => {
      const role = answers['q1_role'] ?? ''
      const topic = answers['q1_topic']
      const topicShort = short(topic)
      if (role === 'Product Manager') {
        return `PM guardrail: don't frame this as "test if users like X" — that's confirmation bias. Instead: what go/no-go or feature direction decision will the findings unlock? For "${topicShort}", what specifically changes in your roadmap based on what you learn?`
      }
      if (role === 'Designer') {
        return `Designer guardrail: "validate my design" is not a research goal. The question is what specific design decision the research informs — and whether you're testing understanding vs. testing preference.`
      }
      return `Research without a concrete decision attached is hard to prioritize and often goes unused. What specifically changes in the product or roadmap based on what you learn?`
    },
    question: 'What will change if you learn this?',
    type: 'choice',
    next: 'q1_product',
    isKeyQuestion: true,
    options: [
      {
        label: 'Go / no-go on a feature or product bet',
        value: 'go_nogo',
        next: 'q1_product',
        note: 'High stakes — the research outcome directly decides whether to build or not.',
      },
      {
        label: 'Feature direction — which approach, design, or scope',
        value: 'direction',
        next: 'q1_product',
        note: 'The feature is happening; research shapes how.',
      },
      {
        label: 'Prioritization — helps rank competing ideas or backlog items',
        value: 'prioritization',
        next: 'q1_product',
      },
      {
        label: 'General learning — no specific decision yet',
        value: 'learning',
        next: 'q1_product',
        note: '⚠ This often leads to research that sits unused. Can you tie it to a concrete decision?',
      },
    ],
  },

  {
    id: 'q1_product',
    step: 1,
    stepTitle: 'Research Question',
    coaching: (answers: Answers) => {
      const decision = answers['q1_decision'] ?? ''
      return decision.toLowerCase().includes('general learning')
        ? `Worth double-checking: is there a specific decision in this product area that the research could connect to, even informally?`
        : `Which product area is this for? This helps the UXR team route the request and search for related prior studies.`
    },
    question: 'Which product or feature area?',
    type: 'choice',
    next: 'q2_sources',
    options: [
      { label: 'Wellpass — member-facing app & marketplace', value: 'wellpass', next: 'q2_sources' },
      { label: 'Genius Core — gym management platform', value: 'genius_core', next: 'q2_sources' },
      { label: 'Smart Strength — connected equipment & training', value: 'smart_strength', next: 'q2_sources' },
      { label: 'Cross-product / other', value: 'other', next: 'q2_sources' },
    ],
  },

  // ─── Step 2: Existing Knowledge ─────────────────────────────────────────────
  {
    id: 'q2_sources',
    step: 2,
    stepTitle: 'Existing Knowledge',
    coaching: (answers: Answers) => {
      const topic = short(answers['q1_topic'])
      const product = answers['q1_product'] || ''
      const hint = product === 'wellpass'
        ? 'For Wellpass topics, check Mixpanel retention events, NPS verbatims, and the UXR repo for any member experience studies.'
        : product === 'genius_core'
        ? 'For Genius Core, check support tickets and prior operator research in the UXR repo first.'
        : 'Check the UXR repository, analytics dashboards, and support feedback before starting new research.'
      return `Before new research: what do you already know? ${hint} This avoids duplicating effort and sharpens exactly what still needs to be answered for "${topic}".`
    },
    question: 'Which of these have you already checked?',
    type: 'multi_choice',
    next: 'q2_findings',
    options: [
      { label: 'Product analytics (Mixpanel, Tableau, dashboards)', value: 'analytics', next: 'q2_findings' },
      { label: 'Customer feedback (Zendesk, NPS, Productboard)', value: 'support', next: 'q2_findings' },
      { label: 'UXR repository / previous research reports', value: 'uxr_repo', next: 'q2_findings' },
      { label: 'Session recordings or usability studies', value: 'sessions', next: 'q2_findings' },
      { label: 'Competitor or market research', value: 'market', next: 'q2_findings' },
      { label: 'None yet — starting from scratch', value: 'none', next: 'q3_audience' },
    ],
  },

  {
    id: 'q2_findings',
    step: 2,
    stepTitle: 'Existing Knowledge',
    coaching: `Good — you have existing data to work with. Summarize what you found. The more specific, the better we can identify what's already answered vs. what still needs new research.`,
    question: 'What did you find? Paste key findings, raw data, or upload a file.',
    placeholder: 'e.g. "Mixpanel shows 40% drop-off at filter step. Support tickets mention confusion about filter labels. A 2023 study found members prefer fewer, broader categories…"',
    type: 'text',
    next: 'q3_audience',
    canPaste: true,
    canUpload: true,
  },

  // ─── Step 3: Target Audience ─────────────────────────────────────────────────
  {
    id: 'q3_audience',
    step: 3,
    stepTitle: 'Target Audience',
    coaching: (answers: Answers) => {
      const role = answers['q1_role'] ?? ''
      const topic = short(answers['q1_topic'])
      const decisionCat = (answers['q1_decision'] ?? '').toLowerCase()
      const isLearning = decisionCat.includes('general learning')
      if (role === 'Product Manager') {
        return `PM guardrail: "all users" is not a valid target. For "${topic}" — which segment specifically? Active members vs. churned? A specific feature user group? The narrower the audience, the more actionable the findings.`
      }
      if (role === 'Designer') {
        return isLearning
          ? `Who has the most relevant experience with "${topic}"? Be specific — internal colleagues can give early feedback, but they can't replace the actual user perspective.`
          : `Designer guardrail: are you planning to test with real target users or internal colleagues? For "${topic}", make sure the audience matches the actual product users, not proxies.`
      }
      return `For "${topic}" — who specifically needs to be in the room (or the study) to get answers you can actually act on? Be as specific as possible about segment and behavior.`
    },
    question: (answers: Answers) => {
      const topic = short(answers['q1_topic'], 45)
      const decisionCat = (answers['q1_decision'] ?? '').toLowerCase()
      const isWorkshop = decisionCat.includes('direction') || decisionCat.includes('general learning')
      return topic
        ? isWorkshop
          ? `Who should be in the room for research on "${topic}"?`
          : `For "${topic}" — who do you need to learn from?`
        : 'Who are you trying to learn from?'
    },
    type: 'multi_choice',
    next: 'q3_access',
    isKeyQuestion: true,
    options: [
      { label: 'Wellpass Members (active)', value: 'wp_member', next: 'q3_access' },
      { label: 'Non-members / prospects', value: 'non_member', next: 'q3_access' },
      { label: 'Trainers / fitness professionals', value: 'trainers', next: 'q3_access' },
      { label: 'HR / Corporate clients (B2B)', value: 'hr_cse', next: 'q3_access' },
      { label: 'Gym operators / partners', value: 'partner_operator', next: 'q3_access' },
      { label: 'Internal team / employees', value: 'internal', next: 'q3_access' },
      { label: 'Other', value: 'other', next: 'q3_access', allowText: true },
    ],
  },

  {
    id: 'q3_access',
    step: 3,
    stepTitle: 'Target Audience',
    coaching: (answers: Answers) => {
      const audience = (answers['q3_audience'] || '').toLowerCase()
      const isInternal = audience === 'internal team / employees'
      const isSpecialized = audience.includes('trainer') || audience.includes('operator') || audience.includes('b2b') || audience.includes('corporate')
      if (isInternal) {
        return `For internal sessions, the question is about facilitation — do you need UXR to help structure the session, or will you run it yourselves? This affects how the UXR team plans their involvement.`
      }
      if (isSpecialized) {
        return `Heads up: for specialized audiences like trainers, operators, or B2B contacts, recruitment usually requires the UXR panel or partner contacts — self-serve recruiting is typically not possible here.`
      }
      return `Access to your target users directly affects what research approach is possible. If you can't reach them yourself, the UXR team handles recruitment.`
    },
    question: (answers: Answers) => {
      const audience = (answers['q3_audience'] || '').toLowerCase()
      const audienceLabel = short(answers['q3_audience'], 40)
      const isInternal = audience === 'internal team / employees'
      if (isInternal) {
        return 'How will you run the sessions — independently or with UXR support?'
      }
      return audienceLabel
        ? `Can you access ${audienceLabel} for research?`
        : 'Can you access your target group for research?'
    },
    type: 'choice',
    next: 'q4_type',
    getDynamicOptions: (answers: Answers): ChoiceOption[] => {
      const audience = (answers['q3_audience'] || '').toLowerCase()
      const isInternal = audience === 'internal team / employees'
      if (isInternal) {
        return [
          { label: "I'll organize it myself — team is available", value: 'yes_easy', next: 'q4_type', note: 'You handle scheduling and facilitation; UXR reviews the brief and gives guidance.' },
          { label: 'I need UXR support for facilitation or structure', value: 'yes_help', next: 'q4_type', note: 'UXR co-facilitates or designs the session structure — especially useful for workshops.' },
          { label: 'Not sure yet', value: 'unsure', next: 'q4_type' },
        ]
      }
      return [
        { label: 'Yes — I can recruit them directly (our panel, tools, network)', value: 'yes_easy', next: 'q4_type' },
        { label: 'Yes, but I need support (UXR panel, HR contacts, partner list)', value: 'yes_help', next: 'q4_type' },
        { label: 'No — I have no way to reach this audience', value: 'no', next: 'q4_type' },
        { label: 'Not sure yet', value: 'unsure', next: 'q4_type' },
      ]
    },
  },

  // ─── Step 4: Research Approach ───────────────────────────────────────────────
  {
    id: 'q4_type',
    step: 4,
    stepTitle: 'Research Approach',
    coaching: (answers: Answers) => {
      const audience = answers['q3_audience'] || ''
      const topic = answers['q1_topic'] || ''
      return audience && topic
        ? `For "${short(topic)}" with ${audience}: Qualitative → understand WHY (interviews, observation). Quantitative → measure HOW MANY or rank options (surveys, preference tests). Workshop → generate ideas together (ideation, co-design). Pick what the research needs to produce.`
        : 'Qualitative uncovers the "why" behind behavior. Quantitative tells you "how many" or "which option wins". Workshop sessions generate new ideas or directions together.'
    },
    question: 'What type of insight do you primarily need?',
    type: 'choice',
    next: 'q5_impact',
    getDynamicOptions: (answers: Answers): ChoiceOption[] => {
      const topic = (answers['q1_topic'] ?? '').toLowerCase()
      const decision = (answers['q1_decision'] ?? '').toLowerCase()
      const combined = `${topic} ${decision}`
      const topicRaw = answers['q1_topic'] ?? ''

      const hasIdeation = ['ideation', 'workshop', 'co-design', 'co-creation', 'brainstorm', 'generate idea', 'neue ideen', 'ideen generier', 'konzept generier', 'participatory', 'design sprint', 'kreativ'].some(s => combined.includes(s))
      const hasWhy = ['why', 'reason', 'motivat', 'barrier', 'cause', 'attitude', 'perception', 'mental model', 'journey', 'behavior', 'behaviour'].some(s => combined.includes(s))
      const hasDiscovery = ['what', 'which type', 'what kind', 'expect', 'need', 'want', 'discover', 'explore', 'find out', 'understand'].some(s => combined.includes(s))
      const hasPrioritize = ['which', 'rank', 'priorit', 'most important', 'most relevant', 'decide which', 'choose', 'compar', 'prefer', 'filter'].some(s => combined.includes(s))
      const hasValidation = ['confirm', 'validat', 'how many', 'how often', 'measur', 'frequen', 'percentage', 'metric', 'scale', 'large sample'].some(s => combined.includes(s))

      const decisionCat = (answers['q1_decision'] ?? '').toLowerCase()
      const isPrioritization = decisionCat.includes('prioriti')

      type Rec = 'qualitative' | 'quantitative' | 'both' | 'workshop' | null
      let rec: Rec = null
      let recNote = ''

      if (!topicRaw) {
        rec = null
      } else if (hasIdeation) {
        rec = 'workshop'
        recNote = `Your question is about generating ideas or directions together — a workshop or co-design session fits much better than interviews or surveys here.`
      } else if (isPrioritization || (hasPrioritize && !hasWhy)) {
        rec = 'quantitative'
        recNote = `You're choosing between known options — you need statistical confidence. A preference test, ranking survey, or first-click test fits here.`
      } else if (hasWhy && !hasPrioritize && !hasValidation) {
        rec = 'qualitative'
        recNote = `Your question is about understanding "why" — motivations, mental models, barriers. Qualitative sessions will surface what numbers can't capture.`
      } else if ((hasDiscovery || hasWhy) && (hasPrioritize || hasValidation || isPrioritization)) {
        rec = 'both'
        const phase1 = hasWhy ? 'Start with qualitative sessions to understand the underlying context.' : 'Start with open qualitative sessions to map what users actually expect.'
        const phase2 = hasPrioritize || isPrioritization ? 'Then follow with a survey or ranking exercise to find out which options matter most at scale.' : 'Then validate key themes with a survey to see what holds across a broader audience.'
        recNote = `Two-phase approach: ${phase1} ${phase2}`
      } else if (hasValidation) {
        rec = 'quantitative'
        recNote = `You want to validate at scale — you need a large enough sample to be statistically meaningful. A survey or preference test fits here.`
      } else if (hasDiscovery) {
        rec = 'both'
        recNote = `Discovery questions benefit from a two-step approach: qualitative first to map the space, then quantitative to validate which findings hold at scale.`
      } else {
        rec = 'qualitative'
        recNote = `When the research space is still open, qualitative research helps you understand what's there before you try to measure it.`
      }

      return [
        {
          label: 'Qualitative — understand WHY users think or do something',
          value: 'qualitative',
          next: 'q4_qual_detail',
          recommended: rec === 'qualitative',
          note: rec === 'qualitative' ? recNote : 'Interviews, usability observation, contextual sessions. Best for open "why" questions and unexplored topics.',
        },
        {
          label: 'Quantitative — numbers, metrics, statistical confidence',
          value: 'quantitative',
          next: 'q4_quant_detail',
          recommended: rec === 'quantitative',
          note: rec === 'quantitative' ? recNote : 'Surveys, preference tests, ranking. Best for validation and measuring at scale.',
        },
        {
          label: 'Workshop / Co-design — generate ideas or directions together',
          value: 'workshop',
          next: 'q4_workshop_detail',
          recommended: rec === 'workshop',
          note: rec === 'workshop' ? recNote : 'Ideation sessions, participatory design, concept generation. Best when you need new directions, not just validation.',
        },
        {
          label: 'Both — explore first, then validate at scale',
          value: 'both',
          next: 'q4_qual_detail',
          recommended: rec === 'both',
          note: rec === 'both' ? recNote : 'Two-phase: qualitative to discover, quantitative to validate. More effort, fuller picture.',
        },
        {
          label: 'Not sure yet — help me decide',
          value: 'unsure',
          next: 'q5_impact',
          note: topicRaw ? `Based on "${short(topicRaw, 55)}" — the UXR team will recommend the right approach after reviewing your brief.` : undefined,
        },
      ]
    },
  },

  {
    id: 'q4_qual_detail',
    step: 4,
    stepTitle: 'Research Approach',
    coaching: (answers: Answers) => {
      const topic = short(answers['q1_topic'])
      const isBoth = (answers['q4_type'] ?? '').toLowerCase().includes('both')
      if (isBoth) return topic ? `For "${topic}" — what's the qualitative side: which specific behavior, mental model, or friction point should the exploratory sessions uncover first?` : null
      return topic ? `For "${topic}" — what specific behavior, mental model, or friction point do you need to understand? This shapes the research focus and session structure.` : null
    },
    question: 'What specific behavior, motivation, or pain point are you trying to understand?',
    placeholder: "e.g. \"Why members open the app but don't complete a gym booking\" or \"What mental model trainers have about auto-generated training plans\"",
    type: 'text',
    next: 'q5_impact',
  },

  {
    id: 'q4_quant_detail',
    step: 4,
    stepTitle: 'Research Approach',
    coaching: (answers: Answers) => {
      const topic = short(answers['q1_topic'])
      return topic ? `For "${topic}" — what number or threshold would actually change your product decision? This is the difference between "nice to know" and "actionable research".` : null
    },
    question: 'What metric or threshold would change your product decision?',
    placeholder: 'e.g. "If fewer than 40% of users select location as their top filter, we will rethink the filter hierarchy."',
    type: 'text',
    next: 'q5_impact',
  },

  {
    id: 'q4_workshop_detail',
    step: 4,
    stepTitle: 'Research Approach',
    coaching: (answers: Answers) => {
      const topic = short(answers['q1_topic'])
      return topic ? `For "${topic}" — what should participants walk away with? This determines the session format and facilitation approach.` : null
    },
    question: 'What is the primary goal of the workshop or co-design session?',
    type: 'choice',
    next: 'q5_impact',
    options: [
      {
        label: 'Generate new ideas or directions',
        value: 'ideation',
        next: 'q5_impact',
        note: 'Divergent phase — open-ended exploration, how-might-we, ideation formats. Output: a set of new directions to evaluate.',
      },
      {
        label: 'Refine and prioritize existing concepts',
        value: 'refinement',
        next: 'q5_impact',
        note: 'Convergent phase — narrowing down a set of options with user input. Output: ranked or selected directions.',
      },
      {
        label: 'Map journeys or mental models together',
        value: 'journey_mapping',
        next: 'q5_impact',
        note: 'Collaborative journey or empathy mapping. Output: a shared understanding of the user experience.',
      },
      {
        label: 'Test early concepts or prototypes together',
        value: 'concept_testing',
        next: 'q5_impact',
        note: 'Co-evaluation of rough ideas before formal usability testing. Output: early signal on what resonates.',
      },
    ],
  },

  // ─── Step 5: Decision & Urgency ───────────────────────────────────────────────
  {
    id: 'q5_impact',
    step: 5,
    stepTitle: 'Decision & Urgency',
    coaching: (answers: Answers) => {
      const decisionCat = (answers['q1_decision'] ?? '').toLowerCase()
      const isLearning = decisionCat.includes('general learning')
      if (isLearning) {
        return `Even for exploratory research, it helps to articulate what you'd do differently based on what you learn. This doesn't need to be a hard decision — but "we would explore X further" or "we'd deprioritize Y" is enough to make the findings actionable.`
      }
      const decisionLabel = decisionCat.includes('go') && decisionCat.includes('no') ? 'the go/no-go decision'
        : decisionCat.includes('direction') ? 'the feature direction choice'
        : decisionCat.includes('prioriti') ? 'the prioritization call'
        : 'the decision'
      return `These two questions let the UXR team score your request in the weekly prioritization sync. Be concrete about ${decisionLabel} — what specifically changes in the roadmap or design based on what you learn?`
    },
    question: (answers: Answers) => {
      const topic = short(answers['q1_topic'], 45)
      const audience = short(answers['q3_audience'], 30)
      const decisionCat = (answers['q1_decision'] ?? '').toLowerCase()
      const isLearning = decisionCat.includes('general learning')
      if (isLearning && topic) {
        return `What would you do differently based on what you learn about "${topic}"?`
      }
      if (topic && audience) {
        return `After learning from ${audience} about "${topic}" — what exactly will you decide?`
      }
      if (topic) {
        return `Based on what you learn about "${topic}" — what exactly will you decide?`
      }
      return 'What exactly will you decide based on the research results?'
    },
    placeholder: "e.g. \"We will decide whether to add a price filter to the gym search in v1, or launch without it. Without research, we'd be guessing based on one loud customer complaint.\"",
    type: 'text',
    next: 'q5_urgency',
    minLength: 30,
    isKeyQuestion: true,
  },

  {
    id: 'q5_urgency',
    step: 5,
    stepTitle: 'Decision & Urgency',
    coaching: (answers: Answers) => {
      const decisionCat = (answers['q1_decision'] ?? '').toLowerCase()
      const isLearning = decisionCat.includes('general learning')
      const impact = short(answers['q5_impact'], 70)
      if (isLearning) {
        return `For exploratory research, there's often no hard deadline — that's fine. But even a rough timing expectation ("we'd want this before Q4 planning") helps the UXR team prioritize.`
      }
      return impact
        ? `For "${impact}" — is there a hard external deadline (launch, sprint, stakeholder review)? What's the concrete cost of a 1-month delay? Be factual, not aspirational.`
        : `Is there a hard external deadline linked to this research? What's the concrete cost of a one-month delay?`
    },
    question: (answers: Answers) => {
      const decisionCat = (answers['q1_decision'] ?? '').toLowerCase()
      const isLearning = decisionCat.includes('general learning')
      const impact = short(answers['q5_impact'], 50)
      if (isLearning) {
        return 'Is there any timing context — or is this open-ended exploration?'
      }
      if (impact) {
        return `For the decision about "${impact}" — is there a hard deadline?`
      }
      return 'Is there a hard deadline, and what does a 1-month delay cost?'
    },
    placeholder: (answers: Answers) => {
      const decisionCat = (answers['q1_decision'] ?? '').toLowerCase()
      const isLearning = decisionCat.includes('general learning')
      if (isLearning) {
        return 'e.g. "No hard deadline — exploratory for now, but ideally before Q4 planning in October." OR "We have a strategy review in 6 weeks where this could inform direction."'
      }
      return 'e.g. "Feature is planned for Q3 release in 8 weeks, dev is already running. A month delay means we ship without validation." OR "No hard deadline — this is exploratory."'
    },
    type: 'text',
    next: 'q6_stakeholders',
    minLength: 20,
  },

  // ─── Step 6: Stakeholders ────────────────────────────────────────────────────
  {
    id: 'q6_stakeholders',
    step: 6,
    stepTitle: 'Stakeholders',
    coaching: (answers: Answers) => {
      const topic = short(answers['q1_topic'], 45)
      const decisionCat = (answers['q1_decision'] ?? '').toLowerCase()
      const isGoNogo = decisionCat.includes('go') && decisionCat.includes('no')
      return isGoNogo
        ? `For a go/no-go on "${topic}": who has the authority to make that call, and who implements it if you proceed? Those are your primary stakeholders.`
        : `Almost done. Who specifically needs to act on findings from "${topic}"? Knowing this helps the UXR team frame insights in terms that drive action — and avoids last-minute scope creep.`
    },
    question: (answers: Answers) => {
      const topic = short(answers['q1_topic'], 45)
      return topic
        ? `Who needs to see and act on findings from "${topic}"?`
        : 'Who needs to see and act on the research findings?'
    },
    placeholder: 'e.g. "Product lead Maria (go/no-go decision), iOS team lead (implementation), Head of Growth (OKR owner)"',
    type: 'text',
    next: 'DONE',
  },
]

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  QUESTIONS.map((q) => [q.id, q])
)
