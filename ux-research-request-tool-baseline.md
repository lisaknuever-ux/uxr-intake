# UX Research Request Tool — Baseline Spec

> **Source:** FigJam board "01 - UX Research Requirements" (`FOU30FZjzPO0pe2REqq6wn`, Page 1)
> **Extracted:** 2026-06-11 · **Status:** Baseline for code generation (brainstorm-derived, not final)
> **Note:** This baseline is reconstructed from sticky notes. Wording was cleaned from the original German brainstorm; intent is preserved. Process ordering is inferred from canvas x-position (left → right). Items marked _(assumption)_ are interpretation, not literal board content. Original stickies are preserved verbatim in the Appendix.

---

## 1. Purpose

A research-request intake and triage tool that improves the **quality of UX research** and the **quality of the sources** it draws on. The tool guides requesters through a structured, AI-assisted intake form, checks against existing research before new research is commissioned, points requesters to the right official tools, and routes ambiguous or high-stakes cases to the UX Research (UXR) team for human evaluation.

Core goal (from board): research quality — the tool should reason from existing sources rather than starting from scratch.

---

## 2. Process Flow (Prozessschritte)

Steps are ordered as the board reads left → right.

### Step 1 — Research request arises
A need for research is identified and enters the tool.

### Step 2 — Standard intake form
A single standardized form that every requester fills out. This is the primary entry point.

### Step 3 — AI-guided refinement
The intake is enriched and challenged by AI: nudging good question formulation, surfacing existing research, defining objectives/KPIs, and dynamically adapting the form.

### Step 4 — Tool / routing recommendation
The requester is pointed to the appropriate official tools, or the request is escalated.

### Step 5 — Triage & human evaluation _(assumption: later stage)_
- If the question is **well covered in Lyssna** → requester does it themselves.
- If **not** → UXR steps in (briefing nobody else can cover).
- If the question **isn't complex enough** → nudge the requester to use the tools themselves rather than commissioning UXR.
- Tickets carrying only parameters → the Notion template is populated from the items added in Notion. _(assumption: ticket/Notion sync stage)_

---

## 3. Technical Requirements (Technische Anforderungen)

Grouped by the process step they sit under on the board.

### 3.1 Platform & embedding (Step 1)
- **REQ-01** — Deliver as a **web app embedded directly in Notion** (Notion embed).
- **REQ-02** — Define **session handling** for the Notion embed: clarify how an embedded session works (auth/state lifecycle within Notion's iframe context).

### 3.2 Form intelligence (Step 2)
- **REQ-03** — The tool **should know the research repository** and answer from it.
- **REQ-04** — Integrate the **Claude API** (API key required) to generate responses.
- **REQ-05** — Optionally integrate **NotebookLM** as an additional knowledge/answer source. _(marked "ggf" / optional on board)_

### 3.3 Guidance, objectives & dynamic form (Step 3)
- **REQ-06** — Maintain a **database of which official tools exist**, so the tool can reference the right one for a given question. _(duplicate sticky on board — single requirement)_
- **REQ-07** — **Nudge good question formulation**: show what a well-formed research question looks like and how to phrase it.
- **REQ-08** — Capture **KPIs / hypothesis / objective**: prompt the requester for their hypothesis, what it contributes to, and a defined objective.
- **REQ-09** — Check whether **existing research was already used**; the AI should be aware of the relevant databases and reuse available sources.
- **REQ-10** — **Dynamically adapt the form** based on the data points collected so far.

### 3.4 Routing & human evaluation (Step 4–5)
- **REQ-11** — On **preselection / flagged concerns**, send a **Slack message to UXR** to trigger human evaluation.
- **REQ-12** — Self-serve vs. escalation logic: route to "do it yourself" when Lyssna coverage is good; escalate to UXR when it isn't. _(assumption: ties to Step 5 triage)_

---

## 4. Cross-Cutting Requirements

- **Knowledge sources the AI must access:** research repository, existing-research databases, official-tools database, (optionally) NotebookLM.
- **Integrations:** Notion (embed + template population), Claude API, Slack (UXR notifications), Lyssna (coverage check).
- **AI behavior:** reason from existing sources; nudge rather than auto-decide for low-complexity requests.

---

## 5. Open Questions / To Clarify Before Build

1. **Notion embed session model** — how auth/state persists inside the Notion iframe (REQ-02 is flagged as an unknown on the board).
2. **Official-tools database** — schema, ownership, and how "which tool fits which question" is decided.
3. **Lyssna coverage check** — is this manual or programmatic? Any Lyssna API available?
4. **Slack → UXR** — which channel/user, and what triggers count as "concerns".
5. **Ticket → Notion template** — exact parameter set and mapping rules.
6. **Process ordering** — confirm the placement of the far-right blue stickies (`1:145`, `1:152`) in the flow.

---

## Appendix — Raw Sticky Inventory (verbatim)

Original German text, color lane, and canvas position preserved for traceability.

| ID | Lane (color) | x | y | Original text |
|----|--------------|---|---|---------------|
| 1:8 | Prozessschritt (blue) | -912 | -208 | reasearch request ist need |
| 1:22 | Prozessschritt (blue) | -320 | -208 | formular standarad formular das jeder ausfüllen sollte. |
| 1:145 | Prozessschritt (blue) | 1744 | -208 | Tickets mit alleen paramentern würde dann das notion emplate basieren auf den sachen in notion hinzugefügt |
| 1:152 | Prozessschritt (blue) | 2240 | -208 | falls die fragestellung nciht komplex genung ist sollte der user genudgt werden selbst die tools zu benutzen |
| 1:191 | Goal (yellow) | 2560 | -208 | ziel des ganzen ist qualität von research ist des das tool von quellen. |
| 1:235 | Note (yellow) | 80 | -704 | aktueles template für die fragestellung |
| 1:15 | Tech req (green) | -912 | 496 | webapp als embed direkt in notion |
| 1:32 | Tech req (green) | -912 | 800 | session handling - wie funktioniert ein embed in notion |
| 1:42 | Tech req (green) | -336 | 496 | sollte bestenfalls das research repository kennen und antworten |
| 1:49 | Tech req (green) | -336 | 800 | claude api key muss eingebunnden werdem fßür response |
| 1:56 | Tech req (green) | -336 | 1104 | ggf notebook llm mit einbinden |
| 1:77 | Tech req (green) | 256 | 496 | verweis auf unsere offiziellen tools wo die fragestellung leb → wir brauchen eine datenbank welche tools exisitieren |
| 1:107 | Tech req (green) | 592 | 496 | verweis auf unsere offiziellen tools wo die fragestellung leb → wir brauchen eine datenbank welche tools exisitieren _(duplicate of 1:77)_ |
| 1:84 | Tech req (green) | 256 | 800 | wie sieht eine gute fragestellugn aus → nudge wie formuliert man etwas gut |
| 1:114 | Tech req (green) | 256 | 1104 | KPIs hey was ist deine hypothese, worauf zahlt das ein, objective definieren etc. |
| 1:198 | Tech req (green) | 256 | 1408 | frage ob schon exsistierende research genutzt wurde → sollte die datenbanken kennen ai sollte das haben, verwertung der vorhandenne quellne |
| 1:209 | Tech req (green) | 256 | 1712 | basierend auf den datenpunkten wird das formular dynamisch angepasst |
| 1:138 | Tech req (green) | 1024 | 496 | bei vorauswahl und bedenken slack nachricht an UXR für human evaluation |
| 1:166 | Tech req (green) | 2240 | 496 | briefing kann keiner abdecken deshalb springen wir da rein |
| 1:173 | Tech req (green) | 2240 | 768 | wenn fragestellugn gut in lyssna abgedeckt ist dann selbst machen |
| 1:184 | Tech req (green) | 2240 | 1040 | wenn nicht |
