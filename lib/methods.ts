import { Answers, AIAnalysis } from '@/types'

export type Effort = 'Low' | 'Medium' | 'High'

export interface Method {
  name: string
  /** One crisp sentence: when this method is (and isn't) the right choice. Used to let Claude pick a method by genuine reasoning, not keyword matching. */
  whenToUse: string
  tool: string
  effort: Effort
  timeToInsights: string
  participantCount: string
  why: (answers: Answers) => string
  steps: string[]
  dos: string[]
  donts: string[]
  tips: string[]
  screenerHint: (answers: Answers) => string
  biasWarning: string
}

export const METHODS: Record<string, Method> = {
  usability: {
    name: 'Lyssna: Unmoderated Usability Test',
    whenToUse: 'Use when you need to observe whether users can actually complete a specific task or flow in a prototype. Reveals usability friction and comprehension — not a good fit for measuring preference, first impressions, or IA/navigation questions in isolation.',
    tool: 'Lyssna (lyssna.com) + Figma prototype',
    effort: 'Medium',
    timeToInsights: '3–5 days',
    participantCount: '5–8 participants',
    why: (a) =>
      `An Unmoderated Usability Test lets you watch real users navigate your prototype without scheduling calls. Given that you want to ${a['q1_topic']?.toLowerCase() ?? 'answer your research question'}, this will surface friction points efficiently and without researcher bias.`,
    steps: [
      'Build a clickable prototype in Figma covering the key flow you want to test.',
      'Go to lyssna.com → create an Unmoderated Test → paste your Figma prototype link.',
      'Write 2–3 scenario-based tasks (e.g. "You want to book a Friday class — go ahead").',
      'Recruit 5–8 participants from your target audience and watch at least 3 sessions before drawing conclusions.',
    ],
    dos: [
      'Write tasks as realistic, goal-oriented scenarios — not instructions.',
      'Include a "think aloud" prompt: "Please narrate what you are thinking as you go."',
      'Watch sessions before reading the summary — direct observation reveals nuance the metrics miss.',
      'Note both where users succeed AND where they hesitate, even if they complete the task.',
    ],
    donts: [
      "Don't use more than 3 tasks per test — participant fatigue skews later task results.",
      "Don't describe the task using UI labels (e.g. avoid saying 'click Settings' if the button is labelled 'Settings').",
      "Don't draw conclusions after just 1–2 sessions — wait for at least 5 before identifying patterns.",
      "Don't test a wireframe if the flow relies on visual hierarchy — use a mid-fi or hi-fi prototype.",
    ],
    tips: [
      "5 participants uncover ~85% of usability issues (Nielsen's Law) — you rarely need more than 8.",
      "Lyssna's AI summary is a useful starting point, but always watch at least 3 full session recordings yourself.",
      'After each session, write 3 bullet points while it\'s fresh: what worked, what confused, what surprised you.',
    ],
    screenerHint: (a) =>
      `Based on your target audience ("${a['q3_audience'] ?? 'your audience'}"), ask screener questions like: "How often do you use [the product]?" and "Have you ever [completed the key task]?" to ensure participants represent real users.`,
    biasWarning:
      'Write tasks as realistic scenarios, not instructions. "You want to book a class — go ahead" is better than "Click the Booking button."',
  },

  '5_second': {
    name: 'Lyssna: 5-Second Test',
    whenToUse: 'Use only for first-impression / message-clarity questions — "what do people notice or understand at a glance". Not appropriate for usability, navigation, or anything requiring more than a glance.',
    tool: 'Lyssna (lyssna.com)',
    effort: 'Low',
    timeToInsights: '1–2 days',
    participantCount: '20–30 participants',
    why: (a) =>
      `A 5-Second Test is ideal for validating first impressions and checking if your core message is understood instantly. Given that you want to ${a['q1_topic']?.toLowerCase() ?? 'answer your research question'}, this tells you in minutes what users notice and remember at first glance — before any UX rationale kicks in.`,
    steps: [
      'Go to lyssna.com and create a free account.',
      'Upload your design, screen, or landing page (hi-fi only — wireframes mislead).',
      'Write 1–2 open-ended recall questions (e.g. "What do you think this screen is for?", "What did you notice first?").',
      'Share the test link with at least 20 participants and review the word clouds and responses.',
    ],
    dos: [
      'Write your own hypothesis first: "I think users will notice X." Then compare against results.',
      'Use a real, finished (or near-finished) design — rough wireframes produce misleading results.',
      'Ask open-ended questions like "What do you remember?" rather than multiple-choice.',
      'Aim for 20–30 responses to get stable, representative results.',
    ],
    donts: [
      "Don't test more than one screen per study — you want focused recall, not comparison.",
      "Don't ask leading questions like 'Did you notice the headline?' — this primes the answer.",
      "Don't use this method to evaluate usability or task completion — it only tests first impressions.",
      "Don't forget to vary participant backgrounds — first impressions differ significantly between new and experienced users.",
    ],
    tips: [
      'Run two versions simultaneously (A/B) to compare which version communicates more clearly.',
      "Look at what participants DON'T mention as much as what they do — missing mentions reveal gaps.",
      'The word cloud in Lyssna is a fast signal — if you see unexpected words dominating, investigate.',
    ],
    screenerHint: (a) =>
      `For a 5-Second Test, recruit people who have NEVER seen this design before. If testing with ${a['q3_audience'] ?? 'your target audience'}, add a screener: "Have you used [product/feature] before?" — separate new from returning users in your analysis.`,
    biasWarning:
      'Avoid priming participants with leading questions like "Did you notice the headline?" — use open-ended questions like "What do you remember?" or "What is this screen about?"',
  },

  preference: {
    name: 'Lyssna: Preference Test',
    whenToUse: 'Use when there are 2-3 concrete, already-designed variants and the decision is genuinely "which one" — not for open exploration, not for validating whether a single design works at all.',
    tool: 'Lyssna (lyssna.com)',
    effort: 'Low',
    timeToInsights: '1–2 days',
    participantCount: '20–50 participants',
    why: (a) =>
      `A Preference Test lets you settle design decisions with real user data instead of internal opinions. Given that you need to ${a['q1_decision']?.toLowerCase() ?? 'make a product decision'}, this gives you a fast, quantified answer — and the open-ended follow-up reveals the reasoning behind it.`,
    steps: [
      'Go to lyssna.com and create a Preference Test.',
      "Upload 2–3 design variants. Label them neutrally (e.g. Option A/B, not 'Old/New').",
      "Add an open-ended follow-up question: 'Why did you choose this one?' to capture the reasoning.",
      'Aim for at least 20 responses per variant for statistically meaningful results.',
    ],
    dos: [
      'Label variants neutrally (Option A / Option B) — never "old" vs "new" or "current" vs "improved".',
      'Add a qualitative follow-up ("Why did you choose this?") — the number tells you WHAT, the text tells you WHY.',
      'Test with your actual target audience, not just whoever is available.',
      'Use at least 20 responses before drawing conclusions — below that, results are unstable.',
    ],
    donts: [
      "Don't test more than 3 variants — beyond 3, users get decision fatigue and results become unreliable.",
      "Don't use very similar designs — if participants can't tell them apart, the test won't differentiate.",
      "Don't treat a preference as a usability signal — users may prefer a design they can't actually use.",
      "Don't skip the 'why' question — without it, you have a number but no direction.",
    ],
    tips: [
      'If you get a very even split (45/55%), treat it as "no clear preference" and choose based on other criteria.',
      "Run the test with both internal stakeholders AND real users — the gap between the two results is itself an insight.",
      'Lyssna randomises variant order by default — make sure you leave this on to avoid position bias.',
    ],
    screenerHint: (a) =>
      `Recruit participants who match your target audience: ${a['q3_audience'] ?? 'your defined audience'}. For visual preference, also consider filtering by device type — mobile users often prefer different layouts than desktop users.`,
    biasWarning:
      "Present designs in randomised order — Lyssna does this automatically. Don't override it and don't describe one variant as the 'current' or 'new' version.",
  },

  first_click: {
    name: 'Lyssna: First Click Test',
    whenToUse: 'Use specifically for navigation/findability — "where would users go to do X in an existing structure". Not for testing visual design, usability of a full task, or when the IA itself is still undecided (that\'s Card Sorting).',
    tool: 'Lyssna (lyssna.com)',
    effort: 'Low',
    timeToInsights: '1–2 days',
    participantCount: '20–30 participants',
    why: (a) =>
      `A First Click Test is perfect for evaluating navigation and information architecture. Since you want to understand ${a['q1_topic']?.toLowerCase() ?? 'your research question'}, this quickly shows you where users instinctively go to complete a task — no prototype needed, just a screenshot.`,
    steps: [
      'Go to lyssna.com and create a First Click test.',
      'Upload a screenshot of your UI (no interactivity needed — a static image is enough).',
      'Write ONE clear, scenario-based task (e.g. "Where would you go to find your workout history?").',
      'Recruit 20–30 participants and review both the click heatmap AND the time-to-first-click.',
    ],
    dos: [
      'Focus on one specific task per test — multiple tasks dilute the signal.',
      "Review BOTH where users click AND how long they hesitated before clicking — hesitation = uncertainty.",
      'Frame the task as a scenario ("You want to find…") rather than an instruction ("Click on…").',
      'Look at click dispersion: a tight cluster = clear IA; scattered clicks = confusing navigation.',
    ],
    donts: [
      "Don't use the exact words from the UI in your task description — this makes it trivially easy (e.g. if there's a 'History' button, don't say 'find your history').",
      "Don't test more than 2–3 screens per study — fatigue skews results on later tasks.",
      "Don't ignore the 'wrong' clicks — they reveal where users EXPECTED the feature to be.",
      "Don't use this for testing visual design — First Click is purely an IA and navigation tool.",
    ],
    tips: [
      "The 'wrong' clicks are often more valuable than the correct ones — they tell you what the mental model actually is.",
      'Run a second round with a revised design after the first test to validate your IA fix.',
      "Time-to-first-click above 10 seconds usually signals that users aren't sure where to start — investigate the page structure.",
    ],
    screenerHint: (a) =>
      `For navigation testing, recruit users who are familiar enough with the product to have formed a mental model. Ask: "How long have you been using [product]?" — at least 2–3 weeks of usage gives more realistic navigation behaviour. Target audience: ${a['q3_audience'] ?? 'your defined audience'}.`,
    biasWarning:
      "Don't use the exact UI labels in your task description. If the screen shows a 'Settings' label, writing 'Go to Settings' in the task makes it trivially easy and invalidates the test.",
  },

  interview: {
    name: 'Moderated User Interview',
    whenToUse: 'Use when the core question is "why" — motivations, mental models, unmet needs, foundational/exploratory topics with no clear prior scope. The default for discovery-heavy or first-time-exploring-a-space requests.',
    tool: 'Google Meet or Zoom + a simple note-taking doc',
    effort: 'High',
    timeToInsights: '1–2 weeks',
    participantCount: '5–8 participants',
    why: (a) => {
      const topic = a['q1_topic']?.toLowerCase() ?? 'your research question'
      const isBoth = (a['q4_type'] ?? '').toLowerCase().includes('both')
      if (isBoth) {
        return `Since you need both qualitative and quantitative insights about "${topic}", start with moderated interviews (5–8 sessions) to map out the full space — what users actually expect, what their mental model is, which options they instinctively reach for. Then follow up with a survey or preference test to validate which of those findings hold across a larger group.`
      }
      return `Moderated interviews are the best tool for understanding the "why" behind user behaviour. Since your research is about "${topic}", you need depth and the ability to follow up in the moment — which only a live conversation can give you.`
    },
    steps: [
      "Write 5–7 open-ended interview questions. Start broad ('Tell me about how you use…'), then narrow down.",
      'Recruit 5–8 participants from your target audience (see your audience criteria above).',
      'Schedule 45-minute sessions via Google Meet. Have a note-taking doc open and ask permission to record.',
      'After each session, write 3 key takeaways immediately — before the next session.',
    ],
    dos: [
      'Start every interview with a warm-up question unrelated to the topic ("Tell me about your role") — it builds rapport.',
      'Use the "5 Whys" technique: when you get an answer, ask "why?" up to 5 times to get to the root.',
      'Leave silences — people often add the most valuable information after a pause.',
      'Ask about past behaviour, not future hypotheticals: "Tell me about the last time you…" not "Would you ever…?"',
    ],
    donts: [
      "Don't ask yes/no questions — they close conversations down.",
      "Don't validate your assumptions: instead of 'So you find this confusing, right?', ask 'How did that feel?'",
      "Don't interview more than 8 people — qualitative saturation usually happens around 5–6 for homogeneous groups.",
      "Don't skip the synthesis step — raw notes are not insights. Cluster them into themes after all sessions are done.",
    ],
    tips: [
      '"Think-aloud" is powerful: ask participants to narrate what they are doing/thinking as they interact with a product.',
      'Record with permission and use the transcript — you will miss things in the moment.',
      "One hour after the last interview, write your 'most surprising finding' before memory degrades.",
      'Invite one observer (silent) to take notes — it frees you to focus on the conversation.',
    ],
    screenerHint: (a) =>
      `For interviews, recruit people who have recently experienced the problem you are researching. Ask screener questions like: "In the last 4 weeks, have you [done X]?" — recency ensures vivid, reliable recall. Target audience: ${a['q3_audience'] ?? 'your defined audience'}.`,
    biasWarning:
      "Don't confirm your own assumptions. Instead of 'So you find this confusing, right?', ask 'How did that feel to you?' or 'Can you tell me more about that moment?'",
  },

  survey: {
    name: 'Survey',
    whenToUse: 'Use to validate a hypothesis or quantify opinions/behavior at scale, especially for ranking or prioritization across many options. Not a good fit when the space is still unclear — that needs qualitative discovery first.',
    tool: 'Qualtrics or Google Forms',
    effort: 'Medium',
    timeToInsights: '1–2 weeks',
    participantCount: '50–200+ participants',
    why: (a) => {
      const topic = a['q1_topic']?.toLowerCase() ?? 'your research question'
      const hasPrioritize = ['which', 'rank', 'priorit', 'most important', 'most relevant', 'most needed'].some(s => topic.includes(s))
      if (hasPrioritize) {
        return `A survey lets you systematically rank and prioritize options across a large, representative sample. Since you want to find out "${topic}", you need enough responses to draw statistically meaningful conclusions — a ranking or Likert-scale question will surface clear priorities that wouldn't be visible in a handful of interviews.`
      }
      return `A survey is the right tool when you need to validate a hypothesis at scale or quantify behaviour. Since you want to ${a['q1_decision']?.toLowerCase() ?? 'make a product decision'}, a well-designed survey gives you statistically meaningful answers across many users quickly.`
    },
    steps: [
      'Define your 3–5 key hypotheses. Every survey question should test exactly one hypothesis.',
      'Build the survey in Qualtrics or Google Forms. Keep it under 10 questions to reduce drop-off.',
      'Pilot test with 3 colleagues to catch confusing wording before sending it widely.',
      'Send to at least 50 participants from your target audience. Analyse aggregate results first, then segment.',
    ],
    dos: [
      'Define what a "meaningful result" looks like BEFORE you run the survey (e.g. "If >60% say X, we will do Y").',
      'Pilot with 3–5 people first — they will catch wording issues you missed.',
      'Use consistent Likert scale direction (1=strongly disagree to 5=strongly agree) throughout.',
      'Include one open-ended question at the end: "Is there anything else you want to share?" — it often surfaces unexpected insights.',
    ],
    donts: [
      "Don't ask about future hypothetical behaviour ('Would you use X?') — people are poor at predicting their own actions.",
      "Don't ask double-barreled questions ('Is it useful AND easy?') — split them into two questions.",
      "Don't make every question required — force-answering irrelevant questions creates garbage data.",
      "Don't send without piloting — one ambiguous question can invalidate your entire dataset.",
    ],
    tips: [
      "Response rate drops sharply after question 10. If your survey is longer, ruthlessly cut anything that doesn't directly address your hypotheses.",
      'Randomise answer order on multiple-choice questions to avoid position bias.',
      "Segment your results — the overall average often hides the most interesting signal (e.g. new vs. experienced users).",
    ],
    screenerHint: (a) =>
      `Add screening questions at the start of your survey to filter for your target audience: ${a['q3_audience'] ?? 'your defined audience'}. Example: "How long have you been using [product]? Less than 1 month / 1–6 months / 6+ months." Use skip logic to exit non-qualifying respondents early.`,
    biasWarning:
      "Avoid double-barreled and leading questions. 'Is this feature useful and easy to use?' should be two separate questions. 'How much do you love this feature?' is leading — use neutral framing instead.",
  },

  quick_poll: {
    name: 'Quick Poll',
    whenToUse: 'Use only for a fast, simple yes/no or single-metric directional answer to settle one specific disagreement quickly. Never for anything requiring nuance, reasoning, or exploration.',
    tool: 'Slack poll, Typeform, or Lyssna Quick Poll',
    effort: 'Low',
    timeToInsights: '1–3 days',
    participantCount: '100–500 participants',
    why: (a) =>
      `A Quick Poll is the fastest way to get a directional yes/no or single-metric answer at scale. Since you want to ${a['q1_topic']?.toLowerCase() ?? 'answer your research question'}, a one-question poll gets you a statistically usable signal in days, not weeks — ideal when the question is simple and binary rather than exploratory.`,
    steps: [
      'Write ONE clear yes/no or single-choice question — no follow-ups, no branching.',
      'Send it via Slack poll (internal audiences), Typeform, or a Lyssna Quick Poll (external users).',
      'Add one optional open-text field for "anything else?" to catch unexpected nuance.',
      'Aim for at least 100 responses before treating the split as meaningful; let it run 2–3 days.',
    ],
    dos: [
      'Keep it to exactly one question — polls with multiple questions turn into a mini-survey and hurt completion rates.',
      'Phrase the question neutrally — avoid "Don\'t you agree that…" framing.',
      "Decide your threshold for action BEFORE sending it (e.g. \"if >65% say yes, we proceed\").",
      'Segment results by audience if you can (e.g. new vs. existing users) — the aggregate number can hide the real story.',
    ],
    donts: [
      "Don't use a poll for anything requiring nuance or reasoning — that's what interviews are for.",
      "Don't stack multiple questions into one poll — pick the single most important one.",
      "Don't treat a 55/45 split as a clear answer — that's noise, not signal.",
      "Don't skip defining your audience — polling the wrong group invalidates the result.",
    ],
    tips: [
      'Quick Polls are best used to settle a specific disagreement, not to explore a new space.',
      'Pair the numeric result with a couple of verbatim open-text responses when sharing back — numbers alone rarely convince stakeholders.',
      'If the result is close to 50/50, that itself is the finding — no clear preference — don\'t force a conclusion.',
    ],
    screenerHint: (a) =>
      `Keep screening minimal for a poll — one qualifying question is usually enough (e.g. "Have you used [feature] in the last 30 days?"). Target audience: ${a['q3_audience'] ?? 'your defined audience'}.`,
    biasWarning:
      'Avoid leading or loaded phrasing ("Wouldn\'t it be great if…?"). State the question neutrally and let people choose freely, including a genuine "not sure" option where relevant.',
  },

  card_sorting: {
    name: 'Card Sorting',
    whenToUse: 'Use specifically when information architecture or naming/taxonomy is unclear — how users mentally group or label concepts. Not appropriate once the structure is already decided (that\'s validation, not discovery).',
    tool: 'Lyssna (lyssna.com) — Card Sort tool',
    effort: 'Medium',
    timeToInsights: '1 week',
    participantCount: '20–50 participants',
    why: (a) =>
      `Card Sorting reveals how users mentally group and label concepts — exactly what you need when the question is about information architecture or naming, not visual design. Since you want to ${a['q1_topic']?.toLowerCase() ?? 'understand how users organize this'}, this shows you the structure that makes sense to users instead of the one that makes sense internally.`,
    steps: [
      'List 15–30 items (features, content types, or menu labels) that need to be organized.',
      'Go to lyssna.com → create a Card Sort (open, closed, or hybrid depending on whether you have candidate categories already).',
      'Write a one-line instruction: "Group these items the way that makes sense to you, and name each group."',
      'Recruit 20–50 participants from your target audience and review the resulting dendrogram / similarity matrix.',
    ],
    dos: [
      'Use an open sort if you have no candidate structure yet, and a closed sort if you want to validate an existing one.',
      'Keep card labels short and jargon-free — if participants don\'t understand a label, the result reflects that confusion, not the IA.',
      'Look at the similarity matrix, not just the group names — items grouped together consistently matter more than what people called the group.',
      'Run a follow-up closed sort (tree test) once you have a candidate structure, to validate people can actually navigate it.',
    ],
    donts: [
      "Don't use card sorting once the structure is already decided — it's a discovery tool, not a validation stamp on a finished IA.",
      "Don't include more than ~30 cards — participants lose focus and start grouping arbitrarily.",
      "Don't mix unrelated content types in one sort (e.g. features and blog categories together) — split into separate sorts.",
      "Don't over-interpret a single participant's group names — look for patterns across the full sample.",
    ],
    tips: [
      'An open card sort (no predefined categories) is best early; a closed sort (fixed categories) is best for validating a structure you already drafted.',
      "Lyssna's similarity matrix and dendrogram view make cluster patterns much easier to read than raw group lists.",
      'Follow up ambiguous clusters with a couple of quick interviews — the "why" behind a grouping is often more useful than the grouping itself.',
    ],
    screenerHint: (a) =>
      `Recruit people who actually use the area being restructured, not just anyone — familiarity affects how they group things. Target audience: ${a['q3_audience'] ?? 'your defined audience'}.`,
    biasWarning:
      "Don't pre-suggest category names in an open sort — that anchors participants to your existing mental model instead of revealing their own.",
  },

  workshop: {
    name: 'Ideation / Co-Creation Workshop',
    whenToUse: 'Use when you need to generate new ideas or align stakeholders and users together on direction — a generative format, not for validating a decision that\'s already been made.',
    tool: 'Miro + Google Meet (or in-person)',
    effort: 'High',
    timeToInsights: '1–3 days after the session',
    participantCount: '4–8 participants',
    why: (a) =>
      `A co-creation workshop is the right format when you need to generate new ideas or solve a complex problem together. Since ${a['q1_topic']?.toLowerCase() ?? 'your research question'} calls for generative thinking, bringing users or stakeholders in early surfaces ideas that surveys and interviews can't produce.`,
    steps: [
      'Define the workshop goal and invite 4–8 participants — mix target users with key internal stakeholders.',
      'Set up a Miro board: a "How Might We…" warm-up, then an idea-generation phase, then dot-voting to prioritise.',
      'Facilitate 90 minutes: 20 min context-setting, 50 min ideation (silent first, then share), 20 min prioritisation.',
      'Share a synthesis doc with the top 3 ideas and next steps within 24 hours.',
    ],
    dos: [
      'Send a short pre-read (max 1 page) before the session — participants generate better ideas with context.',
      'Use silent individual ideation BEFORE group sharing — it prevents the loudest voice from dominating.',
      'Timebox each exercise strictly — open-ended time leads to tangents.',
      'Document everything in Miro in real time — synthesis after the fact is slow and lossy.',
    ],
    donts: [
      "Don't facilitate AND participate at the same time — you can't do both well.",
      "Don't skip the synthesis step — a wall of sticky notes is not an insight.",
      "Don't invite more than 8 people — larger groups fragment into side conversations.",
      "Don't evaluate ideas during ideation — defer judgment until the voting phase.",
    ],
    tips: [
      'The "Worst Possible Idea" warm-up gets people comfortable with creative thinking — ask for deliberately terrible ideas first, then flip them.',
      "Assign a note-taker who is NOT facilitating — you will miss things while facilitating.",
      'Follow up with a 1-page summary within 24 hours — momentum decays quickly after workshops.',
    ],
    screenerHint: (a) =>
      `For a workshop, you want participants with direct experience of the problem. Screener: "Have you encountered [the problem] in the last 3 months?" — and aim for a mix of power users and occasional users to get both depth and breadth. Target audience: ${a['q3_audience'] ?? 'your defined audience'}.`,
    biasWarning:
      "The loudest voice dominates workshops. Use silent sticky-note ideation (everyone writes alone first) before any group sharing — this ensures all perspectives surface, not just the most confident ones.",
  },
}

/**
 * DEGRADED-MODE FALLBACK ONLY. This is a crude keyword/substring heuristic — it does not
 * genuinely analyze the request the way a researcher would, and should never be the primary
 * path. It exists solely for when the Claude call in /api/analyze fails or is unavailable.
 * The real recommendation should come from `resolveMethod()`, which prefers Claude's
 * `analysis.recommendedMethod` (backed by actual reasoning over the full request) and only
 * falls back to this heuristic as a last resort.
 */
export function selectMethod(answers: Answers): Method {
  const topic = (answers['q1_topic'] ?? '').toLowerCase()
  const decision = (answers['q1_decision'] ?? '').toLowerCase()
  const combined = `${topic} ${decision}`
  const insightType = (answers['q4_type'] ?? '').toLowerCase()

  const isQual  = insightType.includes('qualitative')
  const isQuant = insightType.includes('quantitative')
  const isBoth  = insightType.includes('both')

  // Signal detection on research question + decision text
  const hasWhy       = ['why', 'reason', 'motivat', 'barrier', 'attitude', 'perception', 'mental model', 'experience', 'feel'].some(s => combined.includes(s))
  const hasTask      = ['prototype', 'flow', 'task', 'complete', 'booking', 'checkout', 'sign up', 'onboard'].some(s => combined.includes(s))
  const hasTaxonomy  = ['categor', 'organiz', 'organis', 'group these', 'taxonomy', 'naming', 'menu structure', 'how users mentally'].some(s => combined.includes(s))
  const hasNavigation= ['navigate', 'click', 'find', 'where', 'menu', 'information architecture'].some(s => combined.includes(s)) && !hasTaxonomy
  const hasImpression= ['impression', 'message', 'headline', 'understand', 'first look', 'clarity'].some(s => combined.includes(s))
  const hasChoice    = ['prefer', 'choose between', 'option a', 'option b', 'variant', 'a/b', 'which design'].some(s => combined.includes(s))
  const hasPrioritize= ['which', 'rank', 'priorit', 'most important', 'most relevant', 'most needed', 'expected'].some(s => combined.includes(s))
  const hasIdeation  = ['idea', 'concept', 'generate', 'ideation', 'brainstorm', 'explore what'].some(s => combined.includes(s))
  const hasBinaryPoll= ['poll', 'yes or no', 'should we', 'is it worth', 'quick check', 'gut check'].some(s => combined.includes(s))

  if (isQual) {
    if (hasTaxonomy)          return METHODS['card_sorting']
    if (hasTask && !hasWhy)   return METHODS['usability']
    if (hasNavigation)        return METHODS['first_click']
    if (hasIdeation)          return METHODS['workshop']
    return METHODS['interview']
  }

  if (isQuant) {
    if (hasBinaryPoll)  return METHODS['quick_poll']
    if (hasTaxonomy)    return METHODS['card_sorting']
    if (hasNavigation)  return METHODS['first_click']
    if (hasImpression)  return METHODS['5_second']
    if (hasChoice)      return METHODS['preference']
    if (hasTask)        return METHODS['usability']
    return METHODS['survey']  // default for quant: ranking, scale, prioritization
  }

  if (isBoth) {
    // Two-phase: recommend qualitative first (interview or usability), note quant follow-up
    if (hasTaxonomy)  return METHODS['card_sorting']
    if (hasTask)      return METHODS['usability']
    if (hasIdeation)  return METHODS['workshop']
    return METHODS['interview']
  }

  // No type selected — infer from signals
  if (hasBinaryPoll)  return METHODS['quick_poll']
  if (hasTaxonomy)    return METHODS['card_sorting']
  if (hasWhy)         return METHODS['interview']
  if (hasNavigation)  return METHODS['first_click']
  if (hasImpression)  return METHODS['5_second']
  if (hasChoice)      return METHODS['preference']
  if (hasTask)        return METHODS['usability']
  if (hasIdeation)    return METHODS['workshop']
  if (hasPrioritize)  return METHODS['survey']

  return METHODS['interview']
}

export const EFFORT_COLORS: Record<Effort, string> = {
  Low: 'bg-green-100 text-green-700',
  Medium: 'bg-amber-100 text-amber-700',
  High: 'bg-red-100 text-red-700',
}

/** Formats the full method catalog (key + name + whenToUse) so Claude can reason over real options. */
export function getMethodCatalogForPrompt(): string {
  return Object.entries(METHODS)
    .map(([key, m]) => `- "${key}" — ${m.name}: ${m.whenToUse}`)
    .join('\n')
}

export function isValidMethodKey(key: string | undefined | null): key is string {
  return !!key && key in METHODS
}

function keyForMethod(method: Method): string {
  return Object.keys(METHODS).find((k) => METHODS[k] === method) ?? 'interview'
}

/**
 * The real entry point for picking a method. Prefers Claude's own reasoned pick
 * (analysis.recommendedMethod, backed by genuine analysis of the request in /api/analyze)
 * and only falls back to the crude keyword heuristic (selectMethod) if no analysis is
 * available yet or Claude returned something unusable.
 */
export function resolveMethod(answers: Answers, analysis?: Pick<AIAnalysis, 'recommendedMethod'> | null): Method {
  if (analysis?.recommendedMethod && isValidMethodKey(analysis.recommendedMethod)) {
    return METHODS[analysis.recommendedMethod]
  }
  return selectMethod(answers)
}

export function resolveMethodKey(answers: Answers, analysis?: Pick<AIAnalysis, 'recommendedMethod'> | null): string {
  if (analysis?.recommendedMethod && isValidMethodKey(analysis.recommendedMethod)) {
    return analysis.recommendedMethod
  }
  return keyForMethod(selectMethod(answers))
}
