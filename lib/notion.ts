import type { Client as NotionClient } from '@notionhq/client'
import { Answers, AIAnalysis } from '@/types'
import { generateBriefSections } from '@/lib/brief'
import { resolveMethod } from '@/lib/methods'
import { computeReadinessChecklist } from '@/lib/readiness'
import { getRoleGuardrails } from '@/lib/guardrails'

// Known "Tags" select options on the UXR Roadmap database (as of setup).
// Notion will auto-create a new option if we send something outside this list,
// but matching against known ones keeps the board tidy.
const KNOWN_TAGS = [
  'Growth', 'Core Product', 'Backend', 'Excellence', 'Community', 'Course Experience',
  'Course Discovery', 'Email Capture', 'Instructor Acquisition', 'Instructor Marketing',
  'M20 Hardware', 'Fitness Hub', 'Genius', 'Insights sharing', 'Recruitment',
  'Segmentation research', 'Business Suite', 'Product Evaluation', 'Motivation',
  'Smart Strength', 'Open Mode', 'Guest Mode', 'Workout Experience', 'Wellpass', 'OX',
  'Recharge', 'Trainer Experience', 'Hardware', 'Pilot', 'Market Research', 'Smart Cardio',
  'Nexus', 'JTBD', 'BMA', 'MMS', 'UXR Repository', 'Trainer App', 'Company Portal',
  'Access experience',
]

// Direct mapping from the explicit q3_product_area answer to a known Tag name —
// more reliable than fuzzy text matching alone.
const PRODUCT_AREA_TAG_MAP: Record<string, string> = {
  'Genius Core': 'Genius',
  'Smart Strength': 'Smart Strength',
  Wellpass: 'Wellpass',
  'Business Suite': 'Business Suite',
}

function matchTags(answers: Answers): string[] {
  const tags = new Set<string>()

  const productArea = answers.q3_product_area
  if (productArea && PRODUCT_AREA_TAG_MAP[productArea]) {
    tags.add(PRODUCT_AREA_TAG_MAP[productArea])
  } else if (productArea === 'Other' && answers.q3_product_area_detail) {
    // Free-text "Other" answer — Notion will create this as a new Tag option.
    tags.add(answers.q3_product_area_detail.trim())
  }

  const text = [
    answers.q1_topic,
    answers.q1_decision,
    answers.q3_audience,
    answers.q5_objective,
    answers.q6_stakeholders,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  KNOWN_TAGS.forEach((tag) => {
    if (text.includes(tag.toLowerCase())) tags.add(tag)
  })

  return Array.from(tags)
}

function rich(text: string, url?: string | null) {
  const content = (text || '—').slice(0, 2000)
  return [
    {
      type: 'text' as const,
      text: { content, ...(url ? { link: { url } } : {}) },
    },
  ]
}

function heading(text: string) {
  return { object: 'block' as const, type: 'heading_3' as const, heading_3: { rich_text: rich(text) } }
}

function paragraph(text: string) {
  return { object: 'block' as const, type: 'paragraph' as const, paragraph: { rich_text: rich(text) } }
}

function bullets(items: string[]) {
  return items.map((item) => ({
    object: 'block' as const,
    type: 'bulleted_list_item' as const,
    bulleted_list_item: { rich_text: rich(item) },
  }))
}

/** Bulleted list item where the whole line links out to a URL (used for related studies). */
function linkedBullet(text: string, url: string | null) {
  return {
    object: 'block' as const,
    type: 'bulleted_list_item' as const,
    bulleted_list_item: { rich_text: rich(text, url) },
  }
}

function callout(text: string, emoji: string, color: string) {
  return {
    object: 'block' as const,
    type: 'callout' as const,
    callout: {
      rich_text: rich(text),
      icon: { type: 'emoji' as const, emoji },
      color,
    },
  }
}

const OWNERSHIP_PROPERTY_LABELS: Record<AIAnalysis['ownership'], string> = {
  self_serve: 'Self-Serve',
  uxr_sparring: 'UXR-Sparring',
  uxr_led: 'UXR-Led',
}

/** Notion page properties for a new draft ticket in the UXR Roadmap database. */
export function buildTicketProperties(answers: Answers, analysis?: AIAnalysis | null) {
  const title = (answers.q1_topic || 'Untitled research request').slice(0, 200)
  const tags = matchTags(answers)

  const properties: Record<string, unknown> = {
    'Product area': { title: [{ text: { content: title } }] },
    // "Intake" is an existing Phase option meaning "not yet triaged by UXR" —
    // every request lands here first, regardless of the AI's ownership recommendation.
    Phase: { select: { name: 'Intake' } },
    Status: { status: { name: 'Backlog' } },
  }

  if (tags.length > 0) {
    properties['Tags'] = { multi_select: tags.map((name) => ({ name })) }
  }
  if (answers.q5_priority_date) {
    properties['Date'] = { date: { start: answers.q5_priority_date } }
  }

  if (analysis) {
    properties['Ownership Recommendation'] = { select: { name: OWNERSHIP_PROPERTY_LABELS[analysis.ownership] } }
    properties['Decision Impact'] = { number: analysis.decisionImpact.score }
    properties['Urgency Score'] = { number: analysis.urgency.score }
    properties['Confidence Gap'] = { number: analysis.confidenceGap.score }
    // Reuses the existing "Effort Size:" select property (already has XS/S/M/L/XL options).
    properties['Effort Size:'] = { select: { name: analysis.effort } }
  }

  return properties
}

/** Notion page body blocks: the full briefing + AI pre-assessment + readiness + DIY recommendations. */
export function buildTicketChildren(answers: Answers, analysis: AIAnalysis | null) {
  const sections = generateBriefSections(answers)
  const method = resolveMethod(answers, analysis)
  const readiness = computeReadinessChecklist(answers)
  const guardrails = getRoleGuardrails(answers)
  const children: Record<string, unknown>[] = []

  children.push(
    callout(
      'Draft — awaiting UXR sign-off. This ticket was generated by the UXR Intake tool and has not been reviewed by a researcher yet.',
      '📋',
      'yellow_background'
    )
  )

  if (analysis) {
    const ownershipStyle: Record<AIAnalysis['ownership'], { emoji: string; color: string; label: string }> = {
      self_serve: { emoji: '✅', color: 'green_background', label: 'Self-Serve (designer-led, with UXR gates for method + quality)' },
      uxr_sparring: { emoji: '🤝', color: 'yellow_background', label: 'UXR-Sparring' },
      uxr_led: { emoji: '🔍', color: 'orange_background', label: 'UXR-Led' },
    }
    const style = ownershipStyle[analysis.ownership]
    children.push(callout(`AI suggests: ${style.label}. ${analysis.ownershipRationale}`, style.emoji, style.color))

    children.push(
      paragraph(
        `📊 Decision Impact: ${analysis.decisionImpact.score}/3 (${analysis.decisionImpact.rationale})  ·  ` +
          `⏱ Urgency: ${analysis.urgency.score}/3 (${analysis.urgency.rationale})  ·  ` +
          `❓ Confidence Gap: ${analysis.confidenceGap.score}/3 (${analysis.confidenceGap.rationale})`
      )
    )
    children.push(paragraph(`🏋️ Effort: ${analysis.effort} — ${analysis.effortRationale}`))

    if (analysis.qualityFlags && analysis.qualityFlags.length > 0) {
      children.push(heading('🚩 Quality flags'))
      children.push(...bullets(analysis.qualityFlags.map((f) => `${f.field}: ${f.concern}`)))
    }

    const detailed = analysis.relatedStudiesDetailed ?? []
    if (detailed.length > 0) {
      children.push(heading('🔁 Related existing research'))
      children.push(
        ...detailed.map((s) => {
          const meta = [s.method, s.participants, s.date].filter(Boolean).join(' · ')
          return linkedBullet(`${s.title}${meta ? ` (${meta})` : ''}`, s.url)
        })
      )
    } else if (analysis.relatedStudies && analysis.relatedStudies.length > 0) {
      children.push(heading('🔁 Related existing research'))
      children.push(...bullets(analysis.relatedStudies))
    }
  }

  children.push(heading('✅ Readiness check'))
  children.push(
    ...readiness.map((r) => paragraph(`${r.passed ? '✓' : '✗'} ${r.label} — ${r.detail}`))
  )

  children.push(heading('🧑 Requester role'), paragraph(sections.requesterRole))
  children.push(heading('📌 Research Question'), paragraph(sections.researchQuestion))
  children.push(heading('🎯 Decision to be made'), paragraph(sections.decision))
  children.push(heading('📊 Existing Knowledge'), paragraph(sections.existingKnowledge))
  children.push(heading('👥 Target Audience'), paragraph(sections.targetAudience))
  children.push(heading('🔍 Type of Insight'), paragraph(sections.insightType))
  children.push(heading('💡 Background & Context'), paragraph(sections.background))
  children.push(heading('⏱ Timeline & Stakeholders'), paragraph(sections.timeline))

  children.push(heading('🛠️ Recommended approach (starting point — method still needs the UXR method gate)'))
  children.push(paragraph(`${method.name} — via ${method.tool}`))
  children.push(paragraph(analysis?.methodReasoning || method.why(answers)))
  if (analysis?.methodAlternativesConsidered) {
    children.push(paragraph(`Also considered: ${analysis.methodAlternativesConsidered}`))
  }
  children.push(...bullets(method.steps))
  children.push(paragraph(`⚠️ Bias to avoid: ${method.biasWarning}`))

  children.push(heading(`⚠️ Watch out for (${guardrails.roleLabel})`))
  children.push(...bullets(guardrails.items))

  // Notion allows up to 100 children on page creation.
  return children.slice(0, 100)
}

/**
 * Marker text that the "New UXR Request" Notion template puts on every freshly
 * created page. Its presence proves the page is still untouched boilerplate.
 */
export const TEMPLATE_MARKER = 'Auto-filled by the UXR Intake tool'

function collectRichText(block: Record<string, unknown>): string {
  const type = block.type as string | undefined
  if (!type) return ''
  const payload = block[type] as { rich_text?: { plain_text?: string }[] } | undefined
  if (!payload?.rich_text) return ''
  return payload.rich_text.map((rt) => rt.plain_text ?? '').join(' ')
}

/** All child block ids of a page, following pagination. */
export async function listChildBlockIds(
  notion: NotionClient,
  pageId: string
): Promise<string[]> {
  const ids: string[] = []
  let cursor: string | undefined

  do {
    const response = await notion.blocks.children.list({
      block_id: pageId,
      start_cursor: cursor,
      page_size: 100,
    })
    response.results.forEach((block) => ids.push(block.id))
    cursor = response.has_more ? response.next_cursor ?? undefined : undefined
  } while (cursor)

  return ids
}

async function pageStillHasTemplateMarker(
  notion: NotionClient,
  pageId: string
): Promise<boolean> {
  let cursor: string | undefined

  do {
    const response = await notion.blocks.children.list({
      block_id: pageId,
      start_cursor: cursor,
      page_size: 100,
    })
    const found = response.results.some((block) =>
      collectRichText(block as unknown as Record<string, unknown>).includes(TEMPLATE_MARKER)
    )
    if (found) return true
    cursor = response.has_more ? response.next_cursor ?? undefined : undefined
  } while (cursor)

  return false
}

/**
 * Finds the most recently created, still-untouched ticket that came out of the
 * "New UXR Request" template. The embed does not know which Notion page it is
 * rendered in, so we identify the page heuristically: Phase "New", created
 * within the reuse window, and still carrying the template marker text.
 */
export async function findReusableTemplatePage(
  notion: NotionClient,
  databaseId: string,
  reuseWindowMinutes: number
): Promise<string | null> {
  const createdAfter = new Date(Date.now() - reuseWindowMinutes * 60_000).toISOString()

  const response = await notion.databases.query({
    database_id: databaseId,
    filter: {
      and: [
        { property: 'Phase', select: { equals: 'New' } },
        { timestamp: 'created_time', created_time: { on_or_after: createdAfter } },
      ],
    },
    sorts: [{ timestamp: 'created_time', direction: 'descending' }],
    page_size: 25,
  })

  for (const page of response.results) {
    if (await pageStillHasTemplateMarker(notion, page.id)) return page.id
  }

  return null
}

/** Removes every existing child block of a page. */
export async function clearPageChildren(notion: NotionClient, pageId: string) {
  const ids = await listChildBlockIds(notion, pageId)
  for (const id of ids) {
    await notion.blocks.delete({ block_id: id })
  }
}

/** Appends blocks to a page, respecting Notion's 100-blocks-per-request limit. */
export async function appendPageChildren(
  notion: NotionClient,
  pageId: string,
  children: Record<string, unknown>[]
) {
  for (let i = 0; i < children.length; i += 100) {
    await notion.blocks.children.append({
      block_id: pageId,
      children: children.slice(i, i + 100) as never,
    })
  }
}
