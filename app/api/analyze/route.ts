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
  return `You are a UX Research lead triaging an incoming research request, following the team's UXR Intake & Prioritization Process. Analyze it thoroughly — this drives real capacity and ownership decisions, not just a label.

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
- Priority / urgency (requester's own framing): ${answers.q5_priority || '(not provided)'}
- Insights needed by: ${answers.q5_priority_date || '(not set)'}
- What they'd decide on gut instinct without this research: ${answers.q5_gut_decision || '(not provided)'}
- Reversibility of the decision: ${answers.q5_reversibility || '(not provided)'}
- Parallel work depending on this research: ${answers.q5_parallel_work || '(not provided)'}
- Business objective: ${answers.q5_objective || '(not provided)'}
- KPI / target detail: ${answers.q5_objective_detail || '(not provided)'}
- Stakeholders: ${answers.q6_stakeholders || '(not provided)'}
${existingResearch}

If existing studies are listed above, identify which ones (if any) are topically related to this new request. List their exact titles in "relatedStudies". If none are related, return an empty array.

---

## Ownership recommendation (Self-Serve / UXR-Sparring / UXR-Led)

This is NOT a binary. Weigh these four factors, the way an experienced UXR lead would triage an
incoming request — not a checklist to satisfy mechanically:

1. **Method complexity** — Simple unmoderated tests/surveys lean self-serve. Moderated interviews,
   ethnography, complex B2B mappings are not self-serve.
2. **Stakes (cost of a wrong decision)** — High stakes override a simple method → UXR-Led, even if
   the method itself would otherwise be simple enough to self-serve.
3. **Access to the target group** — If recruiting requires UXR panels or special contacts (e.g. HR,
   partners), that alone rules out self-serve, regardless of method.
4. **Stakeholder's research experience** — Unknown or a role/answers suggesting low experience should
   default conservatively toward "UXR-Sparring" rather than assuming self-serve competence.

Important: "Self-Serve" does NOT mean "without UXR" — the designer/PM still runs it themselves, but
UXR is involved at two mandatory gates (method selection before fielding, quality check before results
are used). "UXR-Sparring" means the UXR team actively coaches/scopes it with the requester. "UXR-Led"
means UXR runs the study themselves. Pick exactly one of "self_serve" / "uxr_sparring" / "uxr_led" for
"ownership", and give a ONE-sentence "ownershipRationale" that references the actual factors above for
THIS request, not a generic template.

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

---

## Lean scoring (three independent 1-3 scores — no formula, no weighting, no sum)

Score each dimension from the VERIFIABLE FACTS above, not from how urgent/important the requester
frames their own request (requesters systematically over-rate their own topics — that's exactly why
these are derived from facts, not self-reported importance):

- **decisionImpact** (1-3): 1 = nice-to-know, no real decision named. 2 = a real but narrow/reversible
  decision. 3 = a direct, business-critical decision depends on it — weigh reach (how many
  users/customers affected), reversibility, and whether a concrete decision was actually named (vs. a
  vague "we want to understand X"). A stated "gut decision" that sounds low-stakes or easily reversed
  points toward 1-2 even if the requester called it urgent.
- **urgency** (1-3): 1 = no real time pressure. 2 = soft internal timeline. 3 = hard external deadline
  or parallel work is genuinely blocked by this. Use the parallel-work and reversibility answers, not
  just the requester's own priority label — a requester marking "High" with no external deadline and
  no blocked parallel work is likely a 1-2, not a 3.
- **confidenceGap** (1-3): 1 = existing data/sources already answer most of this (redundant if run
  again). 2 = partially known. 3 = genuinely unclear, nothing solid to go on. Use what they said they
  already checked and found — if they skipped checking existing sources entirely, that's itself a
  signal the gap assessment is uncertain, say so in the rationale.

Each score needs a short "rationale" (one sentence, referencing the specific facts given — not a
template) so the team can sanity-check it in seconds during the weekly sync.

## Effort (S / M / L) — a capacity factor, not a priority signal

Derive from the recommended method, recruiting access, and rough scope:
- **S**: unmoderated test/survey on an existing data basis or panel — a few days.
- **M**: moderated interviews with existing recruiting access — roughly one to two weeks.
- **L**: ethnography, complex B2B mapping, or recruiting via special/HR contacts — several weeks.
Give one short "effortRationale" sentence.

## Quality flags

List anywhere the REQUEST ITSELF is thin, vague, or where you had to guess — not a general risk
disclaimer, but specific spots (e.g. {"field": "Decision Impact", "concern": "no concrete decision
named despite the gut-decision question"} or {"field": "Confidence Gap", "concern": "existing sources
were never checked"}). Empty array if the request is genuinely solid throughout — don't invent flags
just to have some.

Respond ONLY with valid JSON — no markdown, no code fences, no explanation outside the JSON:
{
  "ownership": "self_serve" or "uxr_sparring" or "uxr_led",
  "ownershipRationale": "One sentence referencing the actual factors for this request",
  "questionQuality": "good" or "needs_refinement",
  "questionFeedback": "Specific 1-2 sentence feedback on the research question formulation",
  "suggestedHypothesis": "A concrete testable hypothesis if none was articulated in the request, otherwise null",
  "missingContext": ["item 1", "item 2"],
  "relatedStudies": ["Exact title of related study 1", "Exact title of related study 2"],
  "recommendedMethod": "one of the exact method keys listed above, e.g. \\"interview\\"",
  "methodReasoning": "2-3 sentences of genuine analysis, referencing the SPECIFIC content of this request (not a generic template), explaining exactly why this method fits this decision/audience/hypothesis-stage — written the way an experienced UX researcher would justify a triage call",
  "methodAlternativesConsidered": "1-2 sentences on what other method(s) you considered and why you ruled them out, or null if there wasn't a real second option",
  "decisionImpact": { "score": 1, "rationale": "..." },
  "urgency": { "score": 1, "rationale": "..." },
  "confidenceGap": { "score": 1, "rationale": "..." },
  "effort": "S" or "M" or "L",
  "effortRationale": "One sentence",
  "qualityFlags": [{ "field": "...", "concern": "..." }]
}`
}

const OWNERSHIP_LABELS: Record<AIAnalysis['ownership'], string> = {
  self_serve: 'Self-Serve (with UXR gates)',
  uxr_sparring: 'UXR-Sparring',
  uxr_led: 'UXR-Led',
}

function buildSlackBlocks(answers: Answers, analysis: AIAnalysis): object {
  return {
    blocks: [
      {
        type: 'header',
        text: { type: 'plain_text', text: `🔍 New UXR Intake — ${OWNERSHIP_LABELS[analysis.ownership]}` },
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
            text: `*Scores*\nImpact ${analysis.decisionImpact.score} · Urgency ${analysis.urgency.score} · Gap ${analysis.confidenceGap.score} · Effort ${analysis.effort}`,
          },
        ],
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Ownership rationale*\n${analysis.ownershipRationale}`,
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
    const degraded = 'Claude analysis was unavailable — this is a conservative degraded default, not a genuine assessment. Review manually before relying on it.'
    return NextResponse.json(
      {
        // Defaults conservatively to UXR-Sparring rather than assuming self-serve competence,
        // consistent with the "unknown experience → default conservative" rule.
        ownership: 'uxr_sparring',
        ownershipRationale: degraded,
        questionQuality: 'good',
        questionFeedback: '',
        suggestedHypothesis: null,
        missingContext: [],
        relatedStudies: null,
        relatedStudiesDetailed: [],
        recommendedMethod: fallbackMethodKey,
        methodReasoning: degraded,
        decisionImpact: { score: 2, rationale: degraded },
        urgency: { score: 2, rationale: degraded },
        confidenceGap: { score: 2, rationale: degraded },
        effort: 'M',
        effortRationale: degraded,
        qualityFlags: [{ field: 'Overall', concern: degraded }],
      } satisfies AIAnalysis,
      { status: 200 }
    )
  }
}
