import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { Answers } from '@/types'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(request: NextRequest) {
  try {
    const { question, answers } = (await request.json()) as {
      question: string
      answers: Answers
    }

    if (!answers?.q1_topic) {
      return NextResponse.json({ example: null })
    }

    const prompt = `Someone is filling out a UX research intake form. Their research topic: "${answers.q1_topic}"${
      answers.q1_decision ? `\nThe decision it feeds into: "${answers.q1_decision}"` : ''
    }

They are now on this question: "${question}"

Write ONE short, realistic example answer for this exact question, specific to their actual research
topic above — not a generic template. It should read like a placeholder example a form would show
(one sentence, concrete, plausible for their specific case).

Respond with ONLY the example sentence itself — no "e.g.", no quotation marks, no explanation, no
markdown.`

    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 150,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text.trim() : null
    return NextResponse.json({ example: text || null })
  } catch (err) {
    console.error('example-answer error:', err)
    return NextResponse.json({ example: null }, { status: 200 })
  }
}
