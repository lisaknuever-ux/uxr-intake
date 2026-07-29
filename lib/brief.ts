import { Answers, AIAnalysis } from '@/types'
import { resolveMethod } from '@/lib/methods'

function ans(answers: Answers, id: string): string {
  return answers[id] || '—'
}

/** For choice questions with an optional detailField (e.g. "Other: …"), append the detail text. */
function ansWithDetail(answers: Answers, id: string): string {
  const base = ans(answers, id)
  const detail = answers[id + '_detail']
  return detail ? `${base} (${detail})` : base
}

function choiceLine(answers: Answers, id: string, findingId?: string): string {
  const label = ans(answers, id)
  const finding = findingId && answers[findingId] ? ` — ${answers[findingId]}` : ''
  return label + finding
}

function rawLine(answers: Answers, id: string): string {
  const raw = answers[id + '_raw']
  return raw ? `\n   [Attached content]: ${raw.substring(0, 300)}${raw.length > 300 ? '…' : ''}` : ''
}

export function generateBriefText(answers: Answers, analysis?: AIAnalysis | null): string {
  const lines: string[] = [
    'RESEARCH REQUEST BRIEF',
    '────────────────────────────────────────',
    '',
    '🧑 Requester role',
    ansWithDetail(answers, 'q0_role'),
    '',
    '📌 Research Question',
    ans(answers, 'q1_topic'),
    '',
    '🎯 Decision to be made',
    ans(answers, 'q1_decision'),
    '',
    '📊 Existing Knowledge',
    `Sources checked: ${ans(answers, 'q2_sources')}`,
    ...(answers['q2_findings'] ? [`Key findings: ${answers['q2_findings']}`] : []),
    ...(answers['q2_findings_raw'] ? [`Attached data: ${answers['q2_findings_raw'].substring(0, 400)}${answers['q2_findings_raw'].length > 400 ? '…' : ''}`] : []),
    '',
    '👥 Target Audience',
    ans(answers, 'q3_audience'),
    `Product/feature area: ${ansWithDetail(answers, 'q3_product_area')}`,
    `Access to this user group: ${ans(answers, 'q3_access')}`,
    `Hypothesis stage: ${ans(answers, 'q3_hypothesis')}`,
  ]


  lines.push(
    '',
    '🔍 Type of Insight',
    ans(answers, 'q4_type'),
  )

  if (answers['q4_qual_detail']) lines.push(`Focus: ${answers['q4_qual_detail']}`)
  if (answers['q4_quant_detail']) lines.push(`Success metric: ${answers['q4_quant_detail']}`)

  lines.push(
    '',
    '🎯 Priority & Impact',
    `Priority: ${ans(answers, 'q5_priority')}`,
  )
  if (answers['q5_priority_date']) lines.push(`Needed by: ${answers['q5_priority_date']}`)
  lines.push(
    `Gut decision without research: ${ans(answers, 'q5_gut_decision')}`,
    `Reversibility: ${ans(answers, 'q5_reversibility')}`,
    `Parallel work depending on this: ${ans(answers, 'q5_parallel_work')}`,
  )
  lines.push(`Business objective: ${ans(answers, 'q5_objective')}`)
  if (answers['q5_objective_detail']) lines.push(`KPI / target: ${answers['q5_objective_detail']}`)
  lines.push(
    '',
    '👤 Stakeholders',
    ans(answers, 'q6_stakeholders'),
  )

  const method = resolveMethod(answers, analysis)
  lines.push(
    '',
    '────────────────────────────────────────',
    '🛠️ YOUR DIY ACTION PLAN',
    '────────────────────────────────────────',
    '',
    `Recommended Method: ${method.name}`,
    '',
    'Why this method?',
    analysis?.methodReasoning || method.why(answers),
    ...(analysis?.methodAlternativesConsidered ? ['', `Also considered: ${analysis.methodAlternativesConsidered}`] : []),
    '',
    `Tool to use: ${method.tool}`,
    '',
    'Next Steps to Execute:',
    ...method.steps.map((s, i) => `${i + 1}. ${s}`),
    '',
    `⚠️ Bias to avoid: ${method.biasWarning}`,
    '',
    '────────────────────────────────────────',
    'Submitted via UXR Intake App',
  )

  return lines.join('\n')
}

export function generateBriefSections(answers: Answers) {
  const existingParts: string[] = []
  if (answers['q2_sources']) existingParts.push(`Sources checked: ${answers['q2_sources']}`)
  if (answers['q2_findings']) existingParts.push(`Key findings: ${answers['q2_findings']}`)
  if (answers['q2_findings_raw']) existingParts.push(`Attached data (excerpt): ${answers['q2_findings_raw'].substring(0, 300)}${answers['q2_findings_raw'].length > 300 ? '…' : ''}`)
  if (existingParts.length === 0) existingParts.push('No existing data sources checked yet.')

  return {
    requesterRole: ansWithDetail(answers, 'q0_role'),
    researchQuestion: ans(answers, 'q1_topic'),
    decision: ans(answers, 'q1_decision'),
    existingKnowledge: existingParts.join('\n'),
    targetAudience: ans(answers, 'q3_audience') +
      `\nProduct/feature area: ${ansWithDetail(answers, 'q3_product_area')}` +
      `\nAccess to this user group: ${ans(answers, 'q3_access')}` +
      `\nHypothesis stage: ${ans(answers, 'q3_hypothesis')}`,
    insightType: ans(answers, 'q4_type') +
      (answers['q4_qual_detail'] ? `\nFocus: ${answers['q4_qual_detail']}` : '') +
      (answers['q4_quant_detail'] ? `\nSuccess metric: ${answers['q4_quant_detail']}` : ''),
    background: `Priority: ${ans(answers, 'q5_priority')}` +
      (answers['q5_priority_date'] ? `\nNeeded by: ${answers['q5_priority_date']}` : '') +
      `\nGut decision without research: ${ans(answers, 'q5_gut_decision')}` +
      `\nReversibility: ${ans(answers, 'q5_reversibility')}` +
      `\nParallel work depending on this: ${ans(answers, 'q5_parallel_work')}` +
      `\nBusiness objective: ${ans(answers, 'q5_objective')}` +
      (answers['q5_objective_detail'] ? `\nKPI / target: ${answers['q5_objective_detail']}` : ''),
    timeline: `Stakeholders: ${ans(answers, 'q6_stakeholders')}`,
  }
}
