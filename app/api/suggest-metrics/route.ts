import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(request: NextRequest) {
  try {
    const { topic, decision, audience, existingKnowledge } = (await request.json()) as {
      topic: string
      decision: string
      audience?: string
      existingKnowledge?: string
    }

    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 400,
      messages: [{
        role: 'user',
        content: `You are a UX researcher helping a stakeholder define a measurable success threshold for their research.

Context:
- Research question: "${topic}"
- Decision to be made: "${decision}"
${audience ? `- Target audience: "${audience}"` : ''}
${existingKnowledge ? `- Existing data: "${existingKnowledge.substring(0, 300)}"` : ''}

Generate exactly 3 concrete, specific metric suggestions. Each should be a complete sentence in the format "If [metric/result], we will [action/decision]." Make them directly relevant to the research question and decision above — not generic. Reference their actual topic.

Always respond in English. Respond ONLY with valid JSON:
{
  "suggestions": [
    "If fewer than X% of users [specific behavior related to their topic], we will [specific action].",
    "If [specific metric about their topic] is below/above [threshold], we will [specific action].",
    "If [specific finding about their topic], we will [specific action]."
  ]
}`,
      }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : '{}'
    let data: { suggestions?: string[] }
    try { data = JSON.parse(text) }
    catch { const m = text.match(/\{[\s\S]*\}/); data = m ? JSON.parse(m[0]) : { suggestions: [] } }

    return NextResponse.json({ suggestions: data.suggestions ?? [] })
  } catch {
    return NextResponse.json({ suggestions: [] })
  }
}
