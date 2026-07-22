import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(request: NextRequest) {
  try {
    const { topic } = (await request.json()) as { topic: string }

    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 400,
      messages: [
        {
          role: 'user',
          content: `You are a UX research coach reviewing a research question from a product designer or stakeholder.

Research question: "${topic}"

The form already has dedicated steps for: target audience/user segment, existing data/knowledge, priority, and stakeholders. Do NOT ask follow-up questions about any of these topics — they will be covered later.

Decide if ONE specific follow-up question is needed to make this research request more actionable. A follow-up is ONLY needed when:
- A specific product area or feature is mentioned but it's unclear which exact interaction, screen, or scenario is in scope
- The question has two genuinely different interpretations that would lead to completely different research designs
- A critical scoping detail is missing that would fundamentally change the research approach (not audience, not priority, not stakeholders)

A follow-up is NOT needed when:
- The question is already specific and scoped
- The only missing information is who the users are, what data exists, or who the stakeholders are (those have their own steps)
- Adding more detail would not change the research approach

If a follow-up IS needed: generate ONE short, direct question (max 15 words) about scope or interpretation only.
If NOT needed: set followUpQuestion to null.

Always respond in English, regardless of the language of the input. Respond ONLY with valid JSON, no markdown:
{
  "needsFollowUp": true or false,
  "followUpQuestion": "the specific short question" or null,
  "coaching": "A short, encouraging note for the next step (max 20 words)" or null
}`,
        },
      ],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : '{}'
    let data: { needsFollowUp?: boolean; followUpQuestion?: string | null; coaching?: string | null }
    try {
      data = JSON.parse(text)
    } catch {
      const match = text.match(/\{[\s\S]*\}/)
      data = match ? JSON.parse(match[0]) : { needsFollowUp: false }
    }

    return NextResponse.json({
      followUpQuestion: data.needsFollowUp ? (data.followUpQuestion ?? null) : null,
      coaching: data.coaching ?? null,
    })
  } catch (error) {
    console.error('refine-question error:', error)
    return NextResponse.json({ followUpQuestion: null, coaching: null })
  }
}
