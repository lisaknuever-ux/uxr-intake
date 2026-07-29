import { NextRequest, NextResponse } from 'next/server'
import { Client as NotionClient } from '@notionhq/client'
import { Answers, AIAnalysis } from '@/types'
import { buildTicketProperties, buildTicketChildren } from '@/lib/notion'

export async function POST(request: NextRequest) {
  try {
    const { answers, analysis } = (await request.json()) as {
      answers: Answers
      analysis: AIAnalysis | null
    }

    if (!process.env.NOTION_TOKEN || !process.env.NOTION_DATABASE_ID) {
      console.error('Submit error: NOTION_TOKEN or NOTION_DATABASE_ID missing')
      return NextResponse.json(
        { error: 'Notion is not configured on this deployment.' },
        { status: 500 }
      )
    }

    const notion = new NotionClient({ auth: process.env.NOTION_TOKEN })

    const page = await notion.pages.create({
      parent: { database_id: process.env.NOTION_DATABASE_ID },
      properties: buildTicketProperties(answers, analysis ?? null) as never,
      children: buildTicketChildren(answers, analysis ?? null) as never,
    })

    const url = 'url' in page ? (page as { url: string }).url : null

    if (process.env.SLACK_WEBHOOK_URL) {
      await fetch(process.env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `📥 New UXR intake draft submitted: "${answers.q1_topic || 'Untitled'}" — awaiting sign-off.${url ? ` ${url}` : ''}`,
        }),
      }).catch((err) => console.error('Slack notification (submit) failed:', err))
    }

    return NextResponse.json({ url })
  } catch (error) {
    console.error('Submit error:', error)
    return NextResponse.json({ error: 'Failed to create Notion ticket.' }, { status: 500 })
  }
}
