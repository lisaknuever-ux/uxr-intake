import { NextRequest, NextResponse } from 'next/server'
import { Client as NotionClient } from '@notionhq/client'
import { Answers, AIAnalysis } from '@/types'
import {
  buildTicketProperties,
  buildTicketChildren,
  findReusableTemplatePage,
  clearPageChildren,
  appendPageChildren,
} from '@/lib/notion'

// How long a freshly created (still empty) template ticket stays eligible for
// reuse. The tool is embedded in that page, so the submit usually happens within
// minutes — 6 hours is a generous safety margin.
const REUSE_WINDOW_MINUTES = 360

async function fillExistingTicket(
  notion: NotionClient,
  answers: Answers,
  analysis: AIAnalysis | null
): Promise<string | null> {
  const pageId = await findReusableTemplatePage(
    notion,
    process.env.NOTION_DATABASE_ID as string,
    REUSE_WINDOW_MINUTES
  )
  if (!pageId) return null

  const page = await notion.pages.update({
    page_id: pageId,
    properties: buildTicketProperties(answers, analysis) as never,
  })

  const url = 'url' in page ? (page as { url: string }).url : null

  try {
    await clearPageChildren(notion, pageId)
  } catch (error) {
    // Leftover template content is not worth failing the submit over.
    console.error('Clearing template blocks failed:', error)
  }

  await appendPageChildren(notion, pageId, buildTicketChildren(answers, analysis))

  return url
}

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

    let url: string | null = null

    try {
      url = await fillExistingTicket(notion, answers, analysis ?? null)
    } catch (error) {
      // Never let the reuse heuristic break the flow — fall back to a new page.
      console.error('Reusing existing Notion ticket failed:', error)
      url = null
    }

    if (!url) {
      const page = await notion.pages.create({
        parent: { database_id: process.env.NOTION_DATABASE_ID },
        properties: buildTicketProperties(answers, analysis ?? null) as never,
        children: buildTicketChildren(answers, analysis ?? null) as never,
      })

      url = 'url' in page ? (page as { url: string }).url : null
    }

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
