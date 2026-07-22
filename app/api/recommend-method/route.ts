import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface MethodRecommendation {
  recommended: 'qualitative' | 'quantitative' | 'both'
  confidence: 'high' | 'medium'
  reason: string
  qualNote: string
  quantNote: string
  bothNote: string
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

RULES for method recommendation:
- "qualitative" ONLY when: the goal is to understand WHY users do something, uncover mental models, generate hypotheses, or explore unknown territory. Good signal: "understand", "why", "how do users", "what motivates", "barriers".
- "quantitative" when: the goal is to VALIDATE hypotheses at scale, rank options, measure how many users do/want something, or choose between known alternatives. Good signal: "which filters", "most important", "validate", "rank", "prioritize", "how many users", "expected". This includes preference testing and ranking surveys.
- "both" when: the research genuinely needs BOTH — first exploration to discover options, THEN validation of which options matter. Only recommend this when the question truly has two phases.

IMPORTANT: If the question is about validating which features/filters/options users prefer or expect → recommend "quantitative", NOT qualitative. Interviews tell you WHY but cannot reliably tell you WHICH option wins at scale.

Always respond in English, regardless of the language of the input.

Return ONLY valid JSON:
{
  "recommended": "qualitative" or "quantitative" or "both",
  "confidence": "high" or "medium",
  "reason": "1-2 sentences explaining why this method fits their specific question — reference their actual topic and decision",
  "qualNote": "What qualitative research can answer for this specific question (1 sentence). If not recommended, explain the limitation.",
  "quantNote": "What quantitative research can answer for this specific question (1 sentence). If not recommended, explain the limitation.",
  "bothNote": "When a mixed approach makes sense for this question (1 sentence). Only if genuinely applicable."
}`,
      }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : '{}'
    let rec: MethodRecommendation
    try { rec = JSON.parse(text) }
    catch { const m = text.match(/\{[\s\S]*\}/); rec = m ? JSON.parse(m[0]) : { recommended: 'qualitative', confidence: 'medium', reason: '', qualNote: '', quantNote: '', bothNote: '' } }

    return NextResponse.json(rec)
  } catch {
    return NextResponse.json({ recommended: 'qualitative', confidence: 'medium', reason: '', qualNote: '', quantNote: '', bothNote: '' })
  }
}
