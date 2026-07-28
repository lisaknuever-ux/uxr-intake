import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface QuestionCheck {
  score: 'good' | 'okay' | 'needs_work'
  summary: string
  criteria: {
    label: string
    passed: boolean
    tip: string
  }[]
  improved: string | null
}

export async function POST(request: NextRequest) {
  const { question } = (await request.json()) as { question: string }

  if (!question || question.trim().length < 5) {
    return NextResponse.json({ error: 'Question too short' }, { status: 400 })
  }

  const prompt = `You are a UX Research expert. Evaluate this research question and return ONLY valid JSON.

Research question: "${question}"

Evaluate against these 4 criteria:
1. Specific — does it focus on one clear topic, not multiple vague things?
2. Actionable — will the answer actually lead to a decision or design change?
3. Neutral — is it free from leading language or assumptions?
4. Scoped — does it define who, what context, or what product area?

Also suggest an improved version of the question if it needs work (otherwise null).

Return ONLY this JSON, no markdown, no explanation:
{
  "score": "good" | "okay" | "needs_work",
  "summary": "One sentence overall verdict",
  "criteria": [
    { "label": "Specific", "passed": true|false, "tip": "One short sentence of feedback" },
    { "label": "Actionable", "passed": true|false, "tip": "One short sentence of feedback" },
    { "label": "Neutral", "passed": true|false, "tip": "One short sentence of feedback" },
    { "label": "Scoped", "passed": true|false, "tip": "One short sentence of feedback" }
  ],
  "improved": "Improved question here or null"
}`

  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : '{}'
    const raw = text.match(/\{[\s\S]*\}/)
    const result: QuestionCheck = raw ? JSON.parse(raw[0]) : { score: 'okay', summary: '', criteria: [], improved: null }

    return NextResponse.json(result)
  } catch (err) {
    console.error('check-question error:', err)
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 })
  }
}
