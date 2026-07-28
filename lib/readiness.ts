import { Answers } from '@/types'

export interface ReadinessItem {
  label: string
  passed: boolean
  detail: string
}

/**
 * Deterministic version of the skill's "Readiness Check" (Step 5):
 * - Clear hypothesis OR clear user segment to explore
 * - Outcome is actionable (drives a decision)
 * - Can reach target users
 * - Avoided redundant research
 *
 * Computed directly from answers (not the LLM) so it's always available,
 * even if the Claude call in /api/analyze fails.
 */
export function computeReadinessChecklist(answers: Answers): ReadinessItem[] {
  const hasClearHypothesis = answers['q3_hypothesis'] === 'Clear hypothesis'
  const hasClearAudience =
    !!answers['q3_audience'] && !/^all users?$/i.test(answers['q3_audience'].trim())

  const decisionLength = (answers['q1_decision'] || '').trim().length
  const checkedExisting = !(answers['q2_sources'] || '').includes('None yet')
  const canReachUsers =
    answers['q3_access'] === 'Yes, easily' || answers['q3_access'] === 'Yes, with some help'

  return [
    {
      label: 'Clear hypothesis or clear user segment to explore',
      passed: hasClearHypothesis || hasClearAudience,
      detail: hasClearHypothesis
        ? 'A clear hypothesis was stated.'
        : hasClearAudience
        ? 'A specific user segment was defined.'
        : 'No clear hypothesis and no specific segment — worth sharpening before proceeding.',
    },
    {
      label: 'Outcome is actionable (drives a decision)',
      passed: decisionLength >= 20,
      detail:
        decisionLength >= 20
          ? 'A concrete decision was linked to the outcome.'
          : 'No concrete decision described — findings may be hard to act on.',
    },
    {
      label: 'Can reach target users',
      passed: canReachUsers,
      detail: answers['q3_access']
        ? `Access to target users: ${answers['q3_access']}.`
        : 'Access to target users was not confirmed.',
    },
    {
      label: 'Avoided redundant research',
      passed: checkedExisting,
      detail: checkedExisting
        ? 'Existing sources were checked before requesting new research.'
        : 'No existing sources were checked yet — worth a quick look before commissioning new research.',
    },
  ]
}
