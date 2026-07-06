# The UPSC Content Factory — A Blueprint

> A super-detailed, organized blueprint for delivering Vajiram-and-Ravi-grade UPSC
> preparation — study modules, video explainers, daily current affairs, test series,
> mock tests, evaluated answer writing — produced by a small team wielding an AI
> content factory (NotebookLM + `nlm`, Claude/Claude Code, OpenRouter, ElevenLabs,
> n8n), and then surpassing the incumbents.

## The one-page thesis

Vajiram and Ravi is the most trusted brand in UPSC preparation: a full academic
stack (GS Foundation at **₹1.5–2L**, optionals, test series, current affairs,
interview guidance) built on 45+ years of faculty reputation. Its weaknesses are
structural: no personalization in 300-seat batches, thin technology, premium
pricing, English-first delivery, and mains evaluation that is slow and rationed.

**The play:** clone the full catalog digitally using an AI production system where
*AI drafts, machines cross-check, and human experts approve* — cutting content cost
by ~90% while holding a Vajiram-grade quality bar — then surpass on five pillars:

| # | Surpass pillar | Delivered by |
|---|----------------|--------------|
| 1 | Daily evaluated answer-writing (24h SLA) at ₹11,999/yr | AI-first rubric evaluation + human moderation (Ch. 03 §5) |
| 2 | Personalized preparation (adaptive plans, weakness heatmaps, revision debt) | The data loop every product feeds (Ch. 07) |
| 3 | Same-day, multi-format daily current affairs (text+video+audio+quiz) | The daily machine (Ch. 03 §3, Ch. 04 §3) |
| 4 | 40–60% lower price (Foundation at ₹69,999) | Online-first, factory cost structure (Ch. 05, 09) |
| 5 | Bilingual from year one | Translation pipeline with expert gate (Ch. 03 §7) |

## The chapters

| Chapter | What it covers | Read it to answer |
|---------|----------------|-------------------|
| [01 — Market & competition](01-market-and-competition.md) | Market sizing, Vajiram product-by-product teardown, competitor matrix, positioning | *Who are we beating and how?* |
| [02 — Product catalog](02-product-catalog.md) | All 11 product lines with quality specs: modules, videos, daily CA, magazine, test series, answer writing, CSAT, essay, optionals, interview, revision | *What do students get?* |
| [03 — The AI content factory](03-ai-content-factory.md) | Step-by-step production pipelines per content type, grounded generation, cost per unit, bright lines | *How is Vajiram-grade material made by a small team?* |
| [04 — Automation: agents, loops, n8n](04-automation-agents-n8n.md) | Claude Code agent roster, scheduled loops, six n8n workflow designs with node-by-node specs, safety rails | *How does it run hands-off without breaking?* |
| [05 — Tool stack & budget](05-tool-stack-and-budget.md) | Every tool and tier to buy (NotebookLM, Claude, OpenRouter, ElevenLabs, video, infra), phase-by-phase monthly budgets | *What do I pay for and how much?* |
| [06 — Quality control](06-quality-control.md) | The three-gate system, per-product quality bars, evaluation calibration, expert network, QC metrics | *How do we never publish a wrong answer key?* |
| [07 — Delivery & platform](07-delivery-and-platform.md) | Phased delivery: rented rails first, custom test engine/dashboard/app only where they buy a moat; mentorship ops | *Where do students consume it?* |
| [08 — Operating cadence](08-operating-cadence.md) | Daily/weekly/monthly production calendar, the UPSC-year overlay, capacity plan | *What happens every day?* |
| [09 — Go-to-market](09-go-to-market.md) | Pricing table with anchor logic, the free-daily-value funnel, launch sequence, results marketing | *How do we get students?* |
| [10 — Roadmap](10-roadmap.md) | 24 months, quarter by quarter, with go/no-go KPI gates and the "surpassed Vajiram" exit criteria | *What happens when?* |

## Guiding principles

1. **Academic credibility first.** Trusted teachers and correct content are the
   product; AI and the platform are multipliers. Nothing unreviewed ever reaches a
   student (Ch. 06 gates are mechanical, not procedural).
2. **AI drafts → machine cross-checks → human expert approves → publish.** The one
   law every pipeline obeys.
3. **Agents create, n8n moves, humans approve.** The one law all automation obeys.
4. **The moat is the data loop.** Every attempt, answer copy, and study session
   feeds personalization legacy institutes cannot copy without rebuilding themselves.
5. **Answer-writing is the wedge.** The highest-value, worst-served need — and the
   AI evaluation pipeline makes it affordable at scale.
6. **Build the moat, rent the commodity.** Build the test engine, evaluation
   console, and data loop; rent video infra, payments, and (initially) the LMS.
7. **Everything bends to the UPSC calendar.** Notification (Feb), Prelims (May/Jun),
   Mains (Sep), Interview (Jan–Apr).

## Where to start (first 14 days)

1. Buy the Phase-0 stack (Ch. 05 §5: ~₹30–40k/mo): Claude Max, Google AI Pro,
   OpenRouter, ElevenLabs Creator, a VPS.
2. Create the `upsc-content` repo with `STYLE.md`, `CLAUDE.md`, and the syllabus
   tree (Ch. 04 §1).
3. Build the corpus: sources into Git, notebooks via `nlm notebook create` +
   `nlm source sync` (Ch. 03 §0.1).
4. Run Pipeline A end-to-end on **one module** (Parliament is a good first: dense
   PYQs, stable facts). Time it, cost it, fix the prompts.
5. Stand up n8n and run W1 (daily CA) into a private staging channel every day.
   When it has shipped 30 days straight, you have a company.
