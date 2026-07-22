import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface CoachingNotes {
  q1_role: string
  q1_product: string
  q2_sources: string
  q2_findings: string
  q3_audience: string
  q3_access: string
  q4_type: string
  q4_qual_detail: string
  q4_quant_detail: string
  q5_impact: string
  q5_urgency: string
  q6_stakeholders: string
}

export async function POST(request: NextRequest) {
  try {
    const { topic, decision, followUp, audience, existingKnowledge, userProblem } = (await request.json()) as {
      topic: string
      decision: string
      followUp?: string
      audience?: string
      existingKnowledge?: string
      userProblem?: string
    }

    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 900,
      messages: [
        {
          role: 'user',
          content: `You are a UX research coach helping a product team member fill out a research intake form.

Their research request:
- Research request: "${topic}"
- Decision type: "${decision}"
${userProblem ? `- Underlying user problem: "${userProblem}"` : ''}
${followUp ? `- Additional context: "${followUp}"` : ''}
${audience ? `- Target audience already identified: "${audience}"` : ''}
${existingKnowledge ? `- Existing knowledge/data they have: "${existingKnowledge.substring(0, 400)}"` : ''}

Write short, personalized coaching notes (1–2 sentences each) for each remaining form step. Each note must directly reference their specific topic and context. Be concrete, not generic. Use "you" and refer to their actual subject matter.

Always write in English, regardless of the language of the input.

Respond ONLY with valid JSON — no markdown:
{
  "q1_role": "One sentence on why knowing the role matters and which guardrails we'll apply for their research topic",
  "q1_product": "One sentence on why product area context matters for routing this specific request",
  "q2_sources": "Which data sources are most likely to have relevant existing insights for this specific research question (1–2 sentences)",
  "q2_findings": "What kind of findings to look for given their specific question (1 sentence)",
  "q3_audience": "Who specifically to recruit for this exact research question — be concrete about segment characteristics (1–2 sentences)",
  "q3_access": "Why user access matters for this specific audience and what it implies for research design (1 sentence)",
  "q4_type": "Whether qual or quant fits better for this specific question and why — be direct (1–2 sentences)",
  "q4_qual_detail": "What specific behavior, motivation or pain point to focus on given their topic (1 sentence)",
  "q4_quant_detail": "What specific metric or threshold would be meaningful for this decision (1 sentence)",
  "q5_impact": "What a concrete, actionable decision statement looks like for their specific topic — give an example format (1 sentence)",
  "q5_urgency": "What information makes urgency credible and actionable for the UXR team (1 sentence)",
  "q6_stakeholders": "Who specifically would need to act on findings for this particular decision (1–2 sentences)"
}`,
        },
      ],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : '{}'
    let notes: Partial<CoachingNotes>
    try {
      notes = JSON.parse(text)
    } catch {
      const match = text.match(/\{[\s\S]*\}/)
      notes = match ? JSON.parse(match[0]) : {}
    }

    return NextResponse.json(notes)
  } catch (error) {
    console.error('generate-coaching error:', error)
    return NextResponse.json({})
  }
}
