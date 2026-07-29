import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { Answers } from '@/types'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface InsightTypeRecommendation {
  recommended: 'qualitative' | 'quantitative' | 'both' | null
  rationale: string | null
}

export async function POST(request: NextRequest) {
  try {
    const { answers } = (await request.json()) as { answers: Answers }

    if (!answers?.q1_topic) {
      return NextResponse.json({ recommended: null, rationale: null } satisfies InsightTypeRecommendation)
    }

    const prompt = `You are helping a requester choose between qualitative and quantitative UX research,
based on genuine analysis of their request — not keyword matching. The request may be in any language.

Research question: "${answers.q1_topic}"
Decision to be made: "${answers.q1_decision || '(not provided)'}"
Target audience: "${answers.q3_audience || '(not provided)'}"
Product/feature area: "${answers.q3_product_area || '(not provided)'}"
Access to this user group: "${answers.q3_access || '(not provided)'}"
Hypothesis stage: "${answers.q3_hypothesis || '(not provided)'}"

Decide which fits best:
- "qualitative": the core need is understanding WHY, motivations, mental models, or the space is still
  unexplored.
- "quantitative": choosing between known options, measuring frequency/scale, or validating a hypothesis
  with statistical confidence.
- "both": genuinely needs an exploratory phase AND a validation phase.
- null: honestly too early to tell from what's given so far — don't force a guess.

Respond ONLY with valid JSON, no markdown, no explanation outside the JSON:
{
  "recommended": "qualitative" or "quantitative" or "both" or null,
  "rationale": "One sentence referencing the SPECIFIC content of this request, or null if recommended is null"
}`

    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 200,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text.trim() : '{}'
    let parsed: InsightTypeRecommendation
    try {
      parsed = JSON.parse(text)
    } catch {
      const match = text.match(/\{[\s\S]*\}/)
      parsed = match ? JSON.parse(match[0]) : { recommended: null, rationale: null }
    }

    return NextResponse.json(parsed)
  } catch (err) {
    console.error('recommend-insight-type error:', err)
    return NextResponse.json({ recommended: null, rationale: null } satisfies InsightTypeRecommendation, { status: 200 })
  }
}
