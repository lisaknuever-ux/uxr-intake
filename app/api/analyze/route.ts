import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { Client as NotionClient } from '@notionhq/client'
import { Answers, AIAnalysis } from '@/types'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

async function fetchExistingResearch(): Promise<string> {
  if (!process.env.NOTION_TOKEN || !process.env.NOTION_DATABASE_ID) return ''
  try {
    const notion = new NotionClient({ auth: process.env.NOTION_TOKEN })
    const response = await notion.databases.query({
      database_id: process.env.NOTION_DATABASE_ID,
      filter: {
        or: [
          { property: 'Status', status: { equals: 'Completed' } },
          { property: 'Status', status: { equals: 'In progress' } },
        ],
      },
      page_size: 50,
    })
    const items = response.results.map((page: any) => {
      const title = page.properties['Product area']?.title?.[0]?.plain_text || ''
      const tags = (page.properties['Tags']?.multi_select ?? []).map((t: any) => t.name).join(', ')
      const phase = page.properties['Phase']?.select?.name || ''
      const status = page.properties['Status']?.status?.name || ''
      if (!title) return null
      return `- "${title}" [${status}${phase ? `, ${phase}` : ''}${tags ? ` | ${tags}` : ''}]`
    }).filter(Boolean)
    if (items.length === 0) return ''
    return `\nExisting UXR studies in our Notion database (${items.length} completed or in progress):\n${items.join('\n')}`
  } catch (err) {
    console.error('Notion fetch failed:', err)
    return ''
  }
}

const DECISION_CAT_LABELS: Record<string, string> = {
  go_nogo: 'Go/no-go decision on a feature or product bet',
  direction: 'Feature direction — which approach, design, or scope',
  prioritization: 'Prioritization — rank competing ideas or backlog items',
  learning: 'General learning — no specific decision yet',
}

const ACCESS_LABELS: Record<string, string> = {
  yes_easy: 'Can recruit directly',
  yes_help: 'Can recruit with UXR support',
  no: 'No access to this audience',
  unsure: 'Not sure yet',
}

function buildPrompt(answers: Answers, existingResearch: string): string {
  const decisionCatRaw = answers['q1_decision'] || ''
  const decisionCatLabel = DECISION_CAT_LABELS[decisionCatRaw] || decisionCatRaw
  const accessRaw = answers['q3_access'] || ''
  const accessLabel = ACCESS_LABELS[accessRaw] || accessRaw

  return `You are a senior UX Research lead reviewing an incoming research request for the eGym/Wellpass product team. Your job is to:
1. Assess quality of the request
2. Assign 3-way ownership (self_serve / uxr_sparring / uxr_led)
3. Score it across 3 dimensions (1–3)
4. Flag the research question quality
5. Recommend the best method

Research Request:
- Submitted by: ${answers['q1_role'] === 'pm' ? 'Product Manager' : answers['q1_role'] === 'designer' ? 'Designer' : 'Other'}
- Product area: ${answers['q1_product'] || '(not provided)'}
- Research request: ${answers['q1_topic'] || '(not provided)'}
- Underlying user problem: ${answers['q1_user_problem'] || '(not provided)'}
- Clarifying context (if asked): ${answers['q1_followup'] || '(none)'}
- Decision category: ${decisionCatLabel}
- Specific decision to be made: ${answers['q5_impact'] || '(not provided)'}
- Deadline and cost of delay: ${answers['q5_urgency'] || '(not provided)'}
- Knowledge sources checked: ${answers['q2_sources'] || '(not checked)'}
- Findings summary: ${answers['q2_findings'] || '(none provided)'}
- Attached raw data: ${answers['q2_findings_raw'] ? `${answers['q2_findings_raw'].substring(0, 2000)}${answers['q2_findings_raw'].length > 2000 ? '\n[truncated…]' : ''}` : '(none)'}
- Target audience: ${answers['q3_audience'] || '(not provided)'}
- User access: ${accessLabel}
- Insight type: ${answers['q4_type'] || '(not provided)'}
- Qualitative focus: ${answers['q4_qual_detail'] || '(not provided)'}
- Workshop goal: ${answers['q4_workshop_detail'] || '(not provided)'}
- Success metric: ${answers['q4_quant_detail'] || '(not provided)'}
- Stakeholders: ${answers['q6_stakeholders'] || '(not provided)'}
${existingResearch}

═══ OWNERSHIP DECISION ═══
Assign exactly one of:

"self_serve" — Stakeholder runs the study independently. Applies when:
- Clear, scoped UI/UX validation (usability test, preference test, first-click, 5-second test)
- Easy audience access (members in panel, internal colleagues)
- Decision impact score ≤ 2, question is specific with a clear hypothesis
- Existing data covers a meaningful part of the question

"uxr_sparring" — UXR provides coaching; stakeholder runs the study. Applies when:
- Moderately complex question requiring a discussion guide or screener review
- Stakeholder has some research experience and willingness to self-execute
- Medium decision impact, soft deadline
- Audience accessible but needs some criteria definition
- Example: an unmoderated interview study where the PM needs interview question review

"uxr_led" — UXR team fully owns and executes the study. Applies when:
- Complex exploratory research or strategic discovery (why, mental models, foundational)
- Hard-to-recruit audience (gym operators, B2B HR contacts, non-members, healthcare)
- Decision is go/no-go on a major bet or hard to reverse
- No existing data and non-trivial research design needed
- Multi-phase study (qual + quant)
- Stakeholder has no way to access users independently

═══ SCORING (1–3, never self-reported — you derive from factual answers) ═══

decisionImpact:
1 = Cosmetic/nice-to-have, pure learning with no decision attached
2 = Feature direction or quarterly planning call
3 = Go/no-go on a major bet, strategic company direction, hard to reverse

urgency:
1 = No deadline, exploratory or backlog
2 = Soft deadline, next quarter planning
3 = Hard external deadline, blocks active development, partner/legal/launch commitment

confidenceGap:
1 = Substantial data already exists — question is nearly answered
2 = Some data exists but meaningful questions remain
3 = Starting from scratch, no meaningful prior knowledge

═══ QUALITY FLAG ═══
"solid" — Research question is specific, actionable, linked to a concrete decision
"vague" — Question is too broad to design research for (e.g. "understand users", "learn about behavior")
"no_decision" — No concrete product/design decision is tied to findings — research will likely sit unused

═══ ROUTING (backward compat) ═══
Derive from ownership:
- self_serve ownership → routing: "self_serve"
- uxr_sparring ownership → routing: "uxr_review"
- uxr_led ownership → routing: "uxr_review"

═══ RELATED STUDIES ═══
If existing studies are listed above, identify which are topically related to this request. List exact titles in "relatedStudies". If none are related, return [].

═══ METHOD RECOMMENDATION ═══
Choose the single best method: User Interview, Usability Test, Unmoderated Usability Test, Survey, Preference Test, First-Click Test, 5-Second Test, Workshop / Co-creation, Diary Study.

Always write in English, regardless of input language. Respond ONLY with valid JSON — no markdown, no code fences:
{
  "ownership": "self_serve" | "uxr_sparring" | "uxr_led",
  "ownershipReason": "One clear sentence explaining the ownership decision",
  "routing": "self_serve" | "uxr_review",
  "routingReason": "One clear sentence (can repeat ownershipReason)",
  "scores": {
    "decisionImpact": 1 | 2 | 3,
    "decisionImpactReason": "One sentence why this score",
    "urgency": 1 | 2 | 3,
    "urgencyReason": "One sentence why this score",
    "confidenceGap": 1 | 2 | 3,
    "confidenceGapReason": "One sentence why this score"
  },
  "qualityFlag": "solid" | "vague" | "no_decision",
  "qualityFlagNote": "Short actionable note if not solid, otherwise null",
  "questionQuality": "good" | "needs_refinement",
  "questionFeedback": "Specific 1-2 sentence feedback on the research question",
  "suggestedHypothesis": "A concrete testable hypothesis, or null",
  "missingContext": ["item 1", "item 2"],
  "relatedStudies": ["Exact title 1"],
  "methodRecommendation": {
    "methodName": "e.g. User Interview",
    "why": "1-2 sentences specific to this exact request",
    "steps": ["4-5 concrete action steps tailored to this context"],
    "tool": "e.g. Lyssna, Maze, Zoom + Notion",
    "effort": "Low" | "Medium" | "High",
    "timeToInsights": "e.g. 1–2 weeks",
    "biasWarning": "Specific bias to watch for given this research question"
  }
}`
}

function buildSlackBlocks(answers: Answers, analysis: AIAnalysis): object {
  const ownershipLabel = analysis.ownership === 'uxr_led'
    ? '🔬 UXR-led'
    : analysis.ownership === 'uxr_sparring'
    ? '🤝 UXR Sparring'
    : '✅ Self-serve'

  const scoreText = analysis.scores
    ? `Impact: ${analysis.scores.decisionImpact}/3 · Urgency: ${analysis.scores.urgency}/3 · Knowledge gap: ${analysis.scores.confidenceGap}/3`
    : ''

  return {
    blocks: [
      {
        type: 'header',
        text: { type: 'plain_text', text: '🔍 New UXR Research Request' },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Research Request*\n${answers['q1_topic'] || '—'}`,
          },
          {
            type: 'mrkdwn',
            text: `*Decision to be made*\n${answers['q5_impact'] || '—'}`,
          },
          ...(answers['q1_user_problem'] ? [{
            type: 'mrkdwn',
            text: `*User Problem*\n${answers['q1_user_problem']}`,
          }] : []),
        ],
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Target Audience*\n${answers['q3_audience'] || '—'}`,
          },
          {
            type: 'mrkdwn',
            text: `*Ownership*\n${ownershipLabel}`,
          },
        ],
      },
      ...(scoreText ? [{
        type: 'section',
        text: { type: 'mrkdwn', text: `*Scores* — ${scoreText}` },
      }] : []),
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Recommendation*\n${analysis.ownershipReason}`,
        },
      },
      ...(answers['q5_urgency']
        ? [{
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*Urgency*\n${answers['q5_urgency']}`,
            },
          }]
        : []),
      { type: 'divider' },
      {
        type: 'context',
        elements: [
          { type: 'plain_text', text: 'Submitted via UXR Intake Tool' },
        ],
      },
    ],
  }
}

function parseAnalysis(text: string): AIAnalysis {
  try {
    return JSON.parse(text)
  } catch {
    const match = text.match(/\{[\s\S]*\}/)
    if (match) return JSON.parse(match[0])
    throw new Error('Could not parse Claude response as JSON')
  }
}

export async function POST(request: NextRequest) {
  try {
    const { answers } = (await request.json()) as { answers: Answers }

    const existingResearch = await fetchExistingResearch()

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      messages: [{ role: 'user', content: buildPrompt(answers, existingResearch) }],
    })

    const text = message.content[0].type === 'text' ? message.content[0].text : '{}'
    const analysis = parseAnalysis(text)

    if (!analysis.relatedStudies) analysis.relatedStudies = null
    if (!analysis.ownership) analysis.ownership = analysis.routing === 'uxr_review' ? 'uxr_led' : 'self_serve'
    if (!analysis.routing) analysis.routing = analysis.ownership === 'self_serve' ? 'self_serve' : 'uxr_review'

    if (analysis.routing === 'uxr_review' && process.env.SLACK_WEBHOOK_URL) {
      await fetch(process.env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildSlackBlocks(answers, analysis)),
      }).catch((err) => console.error('Slack notification failed:', err))
    }

    return NextResponse.json(analysis)
  } catch (error) {
    console.error('Analyze error:', error)
    return NextResponse.json(
      {
        ownership: 'self_serve',
        ownershipReason: 'Analysis unavailable — defaulting to self-serve path.',
        routing: 'self_serve',
        routingReason: 'Analysis unavailable — defaulting to self-serve path.',
        scores: {
          decisionImpact: 2,
          decisionImpactReason: 'Could not analyze.',
          urgency: 1,
          urgencyReason: 'Could not analyze.',
          confidenceGap: 2,
          confidenceGapReason: 'Could not analyze.',
        },
        qualityFlag: 'solid',
        qualityFlagNote: null,
        questionQuality: 'good',
        questionFeedback: '',
        suggestedHypothesis: null,
        missingContext: [],
        relatedStudies: null,
      } satisfies AIAnalysis,
      { status: 200 }
    )
  }
}
