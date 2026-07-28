import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { Client as NotionClient } from '@notionhq/client'
import { Answers, AIAnalysis, RelatedStudy } from '@/types'
import { getMethodCatalogForPrompt, resolveMethodKey, isValidMethodKey } from '@/lib/methods'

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
    return `\nOther requests currently on the UXR Roadmap board (${items.length} completed or in progress):\n${items.join('\n')}`
  } catch (err) {
    console.error('Notion fetch failed:', err)
    return ''
  }
}

// The UXR Plans & Reports database is the actual repository of finished studies
// (with descriptions + methods + participant types) — this is what Step 3 of the
// intake process ("has this been researched before?") should really check against.
const PLANS_AND_REPORTS_DATABASE_ID = '352d894dd22a81978ccbfe76900ab6b0'

interface PlansAndReports {
  promptText: string
  studies: RelatedStudy[]
}

async function fetchPlansAndReports(): Promise<PlansAndReports> {
  if (!process.env.NOTION_TOKEN) return { promptText: '', studies: [] }
  try {
    const notion = new NotionClient({ auth: process.env.NOTION_TOKEN })
    const response = await notion.databases.query({
      database_id: PLANS_AND_REPORTS_DATABASE_ID,
      page_size: 50,
    })
    const studies: RelatedStudy[] = response.results.map((page: any) => {
      const title = page.properties['Name (Project | Study Name)']?.title?.[0]?.plain_text || ''
      const method = (page.properties['Research Method']?.multi_select ?? []).map((t: any) => t.name).join(', ') || null
      const participants = (page.properties['Participant Type']?.multi_select ?? []).map((t: any) => t.name).join(', ') || null
      const date = page.properties['Date (YYYY-MM-DD)']?.date?.start || null
      return { title, url: page.url || null, method, participants, date }
    }).filter((s: RelatedStudy) => !!s.title)

    const lines = response.results.map((page: any) => {
      const title = page.properties['Name (Project | Study Name)']?.title?.[0]?.plain_text || ''
      const description = page.properties['Description']?.rich_text?.[0]?.plain_text || ''
      const method = (page.properties['Research Method']?.multi_select ?? []).map((t: any) => t.name).join(', ')
      const tags = (page.properties['Tags']?.multi_select ?? []).map((t: any) => t.name).join(', ')
      const participants = (page.properties['Participant Type']?.multi_select ?? []).map((t: any) => t.name).join(', ')
      if (!title) return null
      return `- "${title}" [${method}${tags ? ` | ${tags}` : ''}${participants ? ` | ${participants}` : ''}]${description ? `: ${description.substring(0, 200)}` : ''}`
    }).filter(Boolean)

    if (lines.length === 0) return { promptText: '', studies: [] }
    return {
      promptText: `\nPrior studies in the UXR Plans & Reports repository (${lines.length}):\n${lines.join('\n')}`,
      studies,
    }
  } catch (err) {
    console.error('Notion Plans & Reports fetch failed:', err)
    return { promptText: '', studies: [] }
  }
}

function buildPrompt(answers: Answers, existingResearch: string): string {
  return `You are a UX Research lead reviewing an incoming research request. Analyze it and decide whether the requester can run this study themselves or whether UXR team involvement is needed.

Research Request:
- Requester role: ${answers.q0_role || '(not provided)'}
- Research Question: ${answers.q1_topic || '(not provided)'}
- Decision to be made: ${answers.q1_decision || '(not provided)'}
- Knowledge sources checked: ${answers.q2_sources || '(not checked)'}
- Findings summary: ${answers.q2_findings || '(none provided)'}
- Attached raw data: ${answers.q2_findings_raw ? `${answers.q2_findings_raw.substring(0, 2000)}${answers.q2_findings_raw.length > 2000 ? '\n[truncated…]' : ''}` : '(none)'}
- Target audience: ${answers.q3_audience || '(not provided)'}
- Product/feature area: ${answers.q3_product_area || '(not provided)'}
- Can the requester access this user group?: ${answers.q3_access || '(not provided)'}
- Hypothesis stage: ${answers.q3_hypothesis || '(not provided)'}
- Insight type needed: ${answers.q4_type || '(not provided)'}
- Qualitative focus: ${answers.q4_qual_detail || '(not provided)'}
- Success metric: ${answers.q4_quant_detail || '(not provided)'}
- Priority / urgency: ${answers.q5_priority || '(not provided)'}
- Insights needed by: ${answers.q5_priority_date || '(not set)'}
- Business objective: ${answers.q5_objective || '(not provided)'}
- KPI / target detail: ${answers.q5_objective_detail || '(not provided)'}
- Stakeholders: ${answers.q6_stakeholders || '(not provided)'}
${existingResearch}

Route to "uxr_review" when:
- The research question requires deep qualitative exploration (user motivations, complex mental models, strategic discovery)
- The topic is novel with no meaningful prior research checked
- The audience is specialized or hard to recruit (HR managers, gym operators, B2B users, healthcare professionals)
- The decision is high-stakes, hard to reverse, or has broad product impact
- Access to the target user group is "No" or "Unsure" — recruiting itself may need UXR's help
- The hypothesis stage is "Exploratory" on a foundational/novel topic (first-time exploration is higher stakes)
- Multiple competing hypotheses need to be untangled by an expert
- The question is exploratory ("Why do users…") without a clear scope
- The existing knowledge check was skipped entirely and the topic seems non-trivial

Route to "self_serve" when:
- The question is a clear, scoped UI/UX validation task (usability test, preference test, 5-second test, first-click, quick poll, card sort)
- The research can be answered with Lyssna tools
- The audience is standard end-users who are easy to recruit, and access is "Yes, easily" or "Yes, with some help"
- The decision is reversible and low-stakes
- Existing data already answers a meaningful part of the question
- The scope is narrow and well-defined with a clear hypothesis, or the requester is "Testing a built solution"
- Similar research already exists in our database and can be built upon

If existing studies are listed above, identify which ones (if any) are topically related to this new request. List their exact titles in "relatedStudies". If none are related, return an empty array.

---

Now pick the single best-fit research method. This is the part that most needs real judgment, not
pattern-matching: don't pick a method because the question happens to contain a particular word —
actually reason about what's being asked, what decision it feeds, who the audience is, whether the
requester already has a hypothesis or is exploring, and whether the space is even well-understood
yet. Two requests that use similar words can need completely different methods, and two requests
worded very differently can need the same method — think like an experienced UX researcher reading
this brief, the way a human researcher would triage an incoming request, not like a classifier
matching keywords.

Available methods (pick exactly one "key"):
${getMethodCatalogForPrompt()}

Consider explicitly: Is the space still unknown (favors qualitative/discovery), or is it about
choosing between known options / measuring something at scale (favors quantitative)? Is this about
a specific task/flow (usability), navigation in an existing structure (first-click), naming/grouping
of concepts that isn't decided yet (card sorting), a fast yes/no gut-check (quick poll), first
impressions only (5-second), or genuinely needing to understand motivations (interview)? If the
request is broad enough that a single method won't fully answer it, still pick the ONE best starting
method and explain the tradeoff in "methodAlternativesConsidered".

Respond ONLY with valid JSON — no markdown, no code fences, no explanation outside the JSON:
{
  "routing": "self_serve" or "uxr_review",
  "routingReason": "One clear sentence explaining why",
  "questionQuality": "good" or "needs_refinement",
  "questionFeedback": "Specific 1-2 sentence feedback on the research question formulation",
  "suggestedHypothesis": "A concrete testable hypothesis if none was articulated in the request, otherwise null",
  "missingContext": ["item 1", "item 2"],
  "relatedStudies": ["Exact title of related study 1", "Exact title of related study 2"],
  "recommendedMethod": "one of the exact method keys listed above, e.g. \\"interview\\"",
  "methodReasoning": "2-3 sentences of genuine analysis, referencing the SPECIFIC content of this request (not a generic template), explaining exactly why this method fits this decision/audience/hypothesis-stage — written the way an experienced UX researcher would justify a triage call",
  "methodAlternativesConsidered": "1-2 sentences on what other method(s) you considered and why you ruled them out, or null if there wasn't a real second option"
}`
}

function buildSlackBlocks(answers: Answers, analysis: AIAnalysis): object {
  return {
    blocks: [
      {
        type: 'header',
        text: { type: 'plain_text', text: '🔍 New UXR Review Request' },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Research Question*\n${answers.q1_topic || '—'}`,
          },
          {
            type: 'mrkdwn',
            text: `*Decision to be made*\n${answers.q1_decision || '—'}`,
          },
        ],
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Target Audience*\n${answers.q3_audience || '—'}`,
          },
          {
            type: 'mrkdwn',
            text: `*Priority*\n${answers.q5_priority || '—'}${answers.q5_priority_date ? ` · by ${answers.q5_priority_date}` : ''}`,
          },
        ],
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Why UXR review is recommended*\n${analysis.routingReason}`,
        },
      },
      ...(answers.q5_objective
        ? [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `*Business Objective*\n${answers.q5_objective}`,
              },
            },
          ]
        : []),
      {
        type: 'divider',
      },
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
  // Parse the body once, outside the try/catch, so it's still available for the
  // fallback response below if anything after this point throws (a request body
  // stream can only be read once).
  const { answers } = (await request.json()) as { answers: Answers }

  try {
    const [roadmapResearch, plansAndReports] = await Promise.all([
      fetchExistingResearch(),
      fetchPlansAndReports(),
    ])
    const existingResearch = `${plansAndReports.promptText}${roadmapResearch}`

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{ role: 'user', content: buildPrompt(answers, existingResearch) }],
    })

    const text =
      message.content[0].type === 'text' ? message.content[0].text : '{}'
    const analysis = parseAnalysis(text)

    if (!analysis.relatedStudies) analysis.relatedStudies = null

    // Cross-reference Claude's matched titles against the studies we actually fetched,
    // so the UI can show a real link/method/participants instead of just a bare title.
    if (analysis.relatedStudies && analysis.relatedStudies.length > 0) {
      analysis.relatedStudiesDetailed = analysis.relatedStudies.map((title) => {
        const match = plansAndReports.studies.find(
          (s) => s.title.trim().toLowerCase() === title.trim().toLowerCase()
        )
        return match ?? { title, url: null, method: null, participants: null, date: null }
      })
    } else {
      analysis.relatedStudiesDetailed = []
    }

    // Guard against Claude returning an invalid/missing method key — fall back to the
    // degraded keyword heuristic rather than breaking the whole response.
    if (!isValidMethodKey(analysis.recommendedMethod)) {
      console.error('Claude returned an invalid recommendedMethod, falling back to heuristic:', analysis.recommendedMethod)
      analysis.recommendedMethod = resolveMethodKey(answers, null)
      analysis.methodReasoning = analysis.methodReasoning || 'Fell back to a keyword-based default — Claude did not return a usable method choice.'
    }

    // Note: Slack notification now fires from /api/submit, once the requester actually
    // creates the ticket — not here at analysis time, before they've committed to it.

    return NextResponse.json(analysis)
  } catch (error) {
    console.error('Analyze error:', error)
    const fallbackMethodKey = resolveMethodKey(answers ?? {}, null)
    return NextResponse.json(
      {
        routing: 'self_serve',
        routingReason: 'Analysis unavailable — defaulting to self-serve path.',
        questionQuality: 'good',
        questionFeedback: '',
        suggestedHypothesis: null,
        missingContext: [],
        relatedStudies: null,
        relatedStudiesDetailed: [],
        recommendedMethod: fallbackMethodKey,
        methodReasoning: 'Claude analysis was unavailable, so this is a degraded, keyword-based default rather than a genuine recommendation — review before relying on it.',
      } satisfies AIAnalysis,
      { status: 200 }
    )
  }
}
