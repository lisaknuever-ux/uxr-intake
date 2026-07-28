import { Answers } from '@/types'

export interface RoleGuardrails {
  roleLabel: string
  items: string[]
}

const PM_GUARDRAILS = [
  "Don't lead with a solution — frame the study around the problem, not \"test if users like this design.\"",
  "Don't confuse stakeholder feedback with user research — internal opinions aren't a substitute for talking to real users.",
  "Don't test things that are already obvious — that's confirmation bias, not research.",
]

const DESIGNER_GUARDRAILS = [
  "Don't design the solution before understanding the problem.",
  "Usability testing is not design validation — it's learning, not a stamp of approval.",
  "Interviews need a discussion guide, not a script of leading questions.",
]

const SHARED_PITFALLS = [
  'Going straight to methodology ("let\'s do a survey") before framing the problem.',
  'Not separating user research from expert or stakeholder feedback.',
  'Vague questions like "what do users think?" without a specific decision attached.',
]

/** Surfaces the skill's PM-specific / Designer-specific guardrails based on q0_role. */
export function getRoleGuardrails(answers: Answers): RoleGuardrails {
  const role = (answers['q0_role'] || '').toLowerCase()

  if (role.includes('designer')) {
    return { roleLabel: 'Product Designer', items: [...DESIGNER_GUARDRAILS, ...SHARED_PITFALLS] }
  }
  if (role.includes('manager') || role.includes('pm')) {
    return { roleLabel: 'Product Manager', items: [...PM_GUARDRAILS, ...SHARED_PITFALLS] }
  }
  return { roleLabel: role ? 'Requester' : 'Requester', items: SHARED_PITFALLS }
}
