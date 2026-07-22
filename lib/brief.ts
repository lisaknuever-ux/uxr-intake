import { Answers } from '@/types'
import { selectMethod } from '@/lib/methods'

function ans(answers: Answers, id: string): string {
  return answers[id] || '—'
}

const PRODUCT_LABELS: Record<string, string> = {
  wellpass: 'Wellpass (member app & marketplace)',
  genius_core: 'Genius Core (gym management)',
  smart_strength: 'Smart Strength (connected equipment)',
  other: 'Cross-product / other',
}

const DECISION_CAT_LABELS: Record<string, string> = {
  go_nogo: 'Go/no-go on a feature or product bet',
  direction: 'Feature direction — which approach, design, or scope',
  prioritization: 'Prioritization — rank competing ideas or backlog items',
  learning: 'General learning (no hard decision yet)',
}

const ACCESS_LABELS: Record<string, string> = {
  yes_easy: 'Yes — can recruit directly',
  yes_help: 'Yes — with UXR support',
  no: 'No — no user access',
  unsure: 'Not sure yet',
}

export function generateBriefText(answers: Answers): string {
  const productLabel = PRODUCT_LABELS[answers['q1_product'] || ''] || ans(answers, 'q1_product')
  const decisionCatLabel = DECISION_CAT_LABELS[answers['q1_decision'] || ''] || ans(answers, 'q1_decision')
  const accessLabel = ACCESS_LABELS[answers['q3_access'] || ''] || ans(answers, 'q3_access')
  const roleLabel = answers['q1_role'] === 'pm' ? 'Product Manager' : answers['q1_role'] === 'designer' ? 'Designer' : ans(answers, 'q1_role')

  const lines: string[] = [
    'RESEARCH REQUEST BRIEF',
    '────────────────────────────────────────',
    '',
    `Submitted by: ${roleLabel} · Product area: ${productLabel}`,
    '',
    '📌 Research Request',
    ans(answers, 'q1_topic'),
    ...(answers['q1_followup'] ? [`Context: ${answers['q1_followup']}`] : []),
    ...(answers['q1_user_problem'] ? [`\n🧩 Underlying User Problem`, answers['q1_user_problem']] : []),
    '',
    '🎯 Decision to be made',
    `Type: ${decisionCatLabel}`,
    ans(answers, 'q5_impact'),
    '',
    '📊 Existing Knowledge',
    `Sources checked: ${ans(answers, 'q2_sources')}`,
    ...(answers['q2_findings'] ? [`Key findings: ${answers['q2_findings']}`] : []),
    ...(answers['q2_findings_raw'] ? [`Attached data: ${answers['q2_findings_raw'].substring(0, 400)}${answers['q2_findings_raw'].length > 400 ? '…' : ''}`] : []),
    '',
    '👥 Target Audience',
    ans(answers, 'q3_audience'),
    `User access: ${accessLabel}`,
    '',
    '🔍 Type of Insight',
    ans(answers, 'q4_type'),
  ]

  if (answers['q4_qual_detail']) lines.push(`Focus: ${answers['q4_qual_detail']}`)
  if (answers['q4_quant_detail']) lines.push(`Success metric: ${answers['q4_quant_detail']}`)
  if (answers['q4_workshop_detail']) lines.push(`Workshop goal: ${answers['q4_workshop_detail']}`)

  lines.push(
    '',
    '⏰ Urgency & Deadline',
    ans(answers, 'q5_urgency'),
    '',
    '👤 Stakeholders',
    ans(answers, 'q6_stakeholders'),
  )

  const method = selectMethod(answers)
  lines.push(
    '',
    '────────────────────────────────────────',
    '🛠️ YOUR DIY ACTION PLAN',
    '────────────────────────────────────────',
    '',
    `Recommended Method: ${method.name}`,
    '',
    'Why this method?',
    method.why(answers),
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
  const productLabel = PRODUCT_LABELS[answers['q1_product'] || ''] || ans(answers, 'q1_product')
  const decisionCatLabel = DECISION_CAT_LABELS[answers['q1_decision'] || ''] || ans(answers, 'q1_decision')
  const accessLabel = ACCESS_LABELS[answers['q3_access'] || ''] || ans(answers, 'q3_access')

  const existingParts: string[] = []
  if (answers['q2_sources']) existingParts.push(`Sources checked: ${answers['q2_sources']}`)
  if (answers['q2_findings']) existingParts.push(`Key findings: ${answers['q2_findings']}`)
  if (answers['q2_findings_raw']) existingParts.push(`Attached data (excerpt): ${answers['q2_findings_raw'].substring(0, 300)}${answers['q2_findings_raw'].length > 300 ? '…' : ''}`)
  if (existingParts.length === 0) existingParts.push('No existing data sources checked yet.')

  const insightParts = [ans(answers, 'q4_type')]
  if (answers['q4_qual_detail']) insightParts.push(`Focus: ${answers['q4_qual_detail']}`)
  if (answers['q4_quant_detail']) insightParts.push(`Success metric: ${answers['q4_quant_detail']}`)

  const audienceParts = [ans(answers, 'q3_audience'), `User access: ${accessLabel}`]

  const decisionParts = [`Type: ${decisionCatLabel}`, ans(answers, 'q5_impact')]

  return {
    researchQuestion: ans(answers, 'q1_topic')
      + (answers['q1_followup'] ? `\nContext: ${answers['q1_followup']}` : '')
      + (answers['q1_user_problem'] ? `\n\nUser Problem: ${answers['q1_user_problem']}` : ''),
    decision: decisionParts.join('\n'),
    existingKnowledge: existingParts.join('\n'),
    targetAudience: audienceParts.join('\n'),
    insightType: insightParts.join('\n'),
    background: `Product area: ${productLabel}`,
    timeline: `Urgency: ${ans(answers, 'q5_urgency')}\nStakeholders: ${ans(answers, 'q6_stakeholders')}`,
  }
}
