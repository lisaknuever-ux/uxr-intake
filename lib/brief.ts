import { Answers } from '@/types'
import { QUESTION_MAP } from '@/data/questions'

function ans(answers: Answers, id: string): string {
  return answers[id] || '—'
}

function choiceLine(answers: Answers, id: string, findingId?: string): string {
  const label = ans(answers, id)
  const finding = findingId && answers[findingId] ? ` — ${answers[findingId]}` : ''
  return label + finding
}

export function generateBriefText(answers: Answers): string {
  const lines: string[] = [
    'RESEARCH REQUEST BRIEF',
    '────────────────────────────────────────',
    '',
    '📌 Research Question',
    ans(answers, 'q1_topic'),
    '',
    '🎯 Decision to be made',
    ans(answers, 'q1_decision'),
    '',
    '📊 Existing Knowledge',
    `Analytics: ${choiceLine(answers, 'q2_analytics', 'q2_analytics_finding')}`,
    `Support tickets: ${choiceLine(answers, 'q2_support', 'q2_support_finding')}`,
    `Previous UXR research: ${choiceLine(answers, 'q2_previous', 'q2_previous_finding')}`,
    '',
    '👥 Target Audience',
    ans(answers, 'q3_audience'),
  ]

  const criteria = answers['q3_criteria_detail'] || answers['q3_panel_detail']
  if (criteria) lines.push(`Recruitment criteria: ${criteria}`)

  lines.push(
    '',
    '🔍 Type of Insight',
    ans(answers, 'q4_type'),
  )

  if (answers['q4_qual_detail']) lines.push(`Focus: ${answers['q4_qual_detail']}`)
  if (answers['q4_quant_detail']) lines.push(`Success metric: ${answers['q4_quant_detail']}`)

  lines.push(
    '',
    '💡 Background & Context',
    ans(answers, 'q5_background'),
    `Business objective: ${ans(answers, 'q5_objective')}`,
    '',
    '⏱ Timeline & Stakeholders',
    `Timeline: ${ans(answers, 'q6_deadline')}`,
    `Stakeholders: ${ans(answers, 'q6_stakeholders')}`,
    '',
    '────────────────────────────────────────',
    'Submitted via UXR Intake App',
  )

  return lines.join('\n')
}

export function generateBriefSections(answers: Answers) {
  const criteria = answers['q3_criteria_detail'] || answers['q3_panel_detail']

  return {
    researchQuestion: ans(answers, 'q1_topic'),
    decision: ans(answers, 'q1_decision'),
    existingKnowledge: [
      `Analytics: ${choiceLine(answers, 'q2_analytics', 'q2_analytics_finding')}`,
      `Support tickets: ${choiceLine(answers, 'q2_support', 'q2_support_finding')}`,
      `Previous UXR research: ${choiceLine(answers, 'q2_previous', 'q2_previous_finding')}`,
    ].join('\n'),
    targetAudience: ans(answers, 'q3_audience') + (criteria ? `\nRecruitment criteria: ${criteria}` : ''),
    insightType: ans(answers, 'q4_type') +
      (answers['q4_qual_detail'] ? `\nFocus: ${answers['q4_qual_detail']}` : '') +
      (answers['q4_quant_detail'] ? `\nSuccess metric: ${answers['q4_quant_detail']}` : ''),
    background: ans(answers, 'q5_background') + `\nBusiness objective: ${ans(answers, 'q5_objective')}`,
    timeline: `Timeline: ${ans(answers, 'q6_deadline')}\nStakeholders: ${ans(answers, 'q6_stakeholders')}`,
  }
}
