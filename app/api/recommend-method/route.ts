import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface MethodRecommendation {
  recommended: 'qualitative' | 'quantitative' | 'both' | 'workshop'
  confidence: 'high' | 'medium'
  reason: string
  qualNote: string
  quantNote: string
  bothNote: string
  workshopNote: string
}

export async function POST(request: NextRequest) {
  try {
    const { topic, decision, followUp, audience, existingKnowledge } = (await request.json()) as {
      topic: string
      decision: string
      followUp?: string
      audience?: string
      existingKnowledge?: string
    }

    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 500,
      messages: [{
        role: 'user',
        content: `You are a senior UX researcher recommending a research approach. Apply these rules strictly:

Research context:
- Question: "${topic}"
- Decision: "${decision}"
${followUp ? `- Additional context: "${followUp}"` : ''}
${audience ? `- Target audience: "${audience}"` : ''}
${existingKnowledge ? `- Existing knowledge/data: "${existingKnowledge}"` : ''}

RULES for method recommendation (choose ONE):
- "workshop" when: the goal is to GENERATE new ideas, directions, or concepts together with users or stakeholders. Signals: "ideation", "co-design", "brainstorm", "generate ideas", "design sprint", "new concepts", "creative session". Output of the research is new directions, not data about existing behavior.
- "qualitative" when: the goal is to understand WHY users do something, uncover mental models, map journeys, or explore behavior in depth. Signals: "understand", "why", "how do users", "what motivates", "barriers", "mental model". Output is rich behavioral insight.
- "quantitative" when: the goal is to VALIDATE at scale, rank options, measure how many users do/want something, or choose between known alternatives. Signals: "which option", "most important", "validate", "rank", "prioritize", "how many", "preference". Output is statistical confidence.
- "both" when: the research genuinely needs TWO phases — qualitative exploration first, THEN quantitative validation. Only recommend this when the question truly has both an open "why" component AND a scale/ranking component.

IMPORTANT: Never recommend "qualitative" for ideation/co-design requests — those are workshops. Never recommend "qualitative" when the goal is ranking or preference testing — that's quantitative.

Always respond in English, regardless of the language of the input.

Return ONLY valid JSON:
{
  "recommended": "qualitative" or "quantitative" or "both" or "workshop",
  "confidence": "high" or "medium",
  "reason": "1-2 sentences explaining why this method fits their specific question — reference their actual topic",
  "qualNote": "What qualitative research can answer for this specific question (1 sentence). If not recommended, explain the limitation.",
  "quantNote": "What quantitative research can answer for this specific question (1 sentence). If not recommended, explain the limitation.",
  "bothNote": "When a mixed approach makes sense for this question (1 sentence).",
  "workshopNote": "What a workshop or co-design session can produce for this specific question (1 sentence). If not recommended, explain why a workshop alone is not sufficient."
}`,
      }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : '{}'
    let rec: MethodRecommendation
    try { rec = JSON.parse(text) }
    catch { const m = text.match(/\{[\s\S]*\}/); rec = m ? JSON.parse(m[0]) : { recommended: 'qualitative', confidence: 'medium', reason: '', qualNote: '', quantNote: '', bothNote: '', workshopNote: '' } }

    return NextResponse.json(rec)
  } catch {
    return NextResponse.json({ recommended: 'qualitative', confidence: 'medium', reason: '', qualNote: '', quantNote: '', bothNote: '', workshopNote: '' })
  }
}
