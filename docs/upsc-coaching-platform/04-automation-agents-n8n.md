# 04 — Automation: Agents, Loops, and n8n Workflows

Chapter 03 defined the pipelines; this chapter is the wiring — how to run them
hands-off without screwing it up. Three layers:

| Layer | Technology | Use it for |
|-------|-----------|-----------|
| **Agents** | Claude Code (interactive + headless `claude -p`), subagents | Judgment-heavy content work inside the Git repo: drafting, checking, refactoring content |
| **Loops & schedules** | Claude Code `/loop`, cron/Routines; OS cron | Recurring agent runs: the daily machine, weekly sprints, nightly QC sweeps |
| **Orchestration** | **n8n** (self-hosted) | Deterministic glue: triggers, fetching, fan-out publishing, approval gates, retries, notifications |

**The golden rule of the whole system:** *agents create, n8n moves, humans approve.*
Never let an n8n workflow publish anything whose `status` ≠ `expert_approved`, and
never let an agent push to `main` — agents work on branches; humans merge.

## 1. The agent workspace

Everything lives in the `upsc-content` Git repo (Chapter 03 §0.3):

```
upsc-content/
├── STYLE.md                  # style bible — every agent reads this first
├── CLAUDE.md                 # agent operating instructions (below)
├── syllabus/tree.yaml        # the ~180-module tree with status per module
├── modules/gs2/polity/parliament/   # one dir per module
│   ├── skim.md  core.md  deep.md  pyq.md
│   ├── questions.json  flashcards.json
│   └── meta.yaml             # status, reviewers, dates, notebook-id
├── current-affairs/2026/07/06/
│   ├── items/*.md  quiz.json  mains-question.md  audio-script.md
│   └── meta.yaml
├── questions/bank/*.json
├── evaluation/rubrics/*.md   # examiner briefs per mains question
├── prompts/                  # every production prompt, versioned
└── scripts/                  # build & publish scripts (pandoc, uploaders)
```

`CLAUDE.md` (the repo's agent instructions) encodes the bright lines: read
`STYLE.md` before writing; ground every claim (cite source file or NotebookLM
citation); never edit files whose `meta.yaml` status is `expert_approved` without
creating a new revision; set `status: draft` on all new content; work on a branch
named `agent/<pipeline>/<date>`; write a claims table for anything factual.

### 1.1 The agent roster (Claude Code subagents)

Define these as `.claude/agents/*.md` in the repo so any session can spawn them:

| Agent | Role | Key tools |
|-------|------|-----------|
| `researcher` | Builds research packs: runs `nlm research/study-guide/outline/faq`, collates PYQs for a module | Bash (`nlm`), Read/Write |
| `writer` | Drafts module notes / CA items / scripts per style bible from research packs | Read/Write |
| `fact-checker` | Builds the claims table; verifies each claim via `nlm chat` citations + OpenRouter second model; flags unverified | Bash, Read/Write |
| `question-smith` | Generates MCQ batches to schema; runs the adversarial-check loop | Read/Write, Bash |
| `evaluator` | Applies the mains rubric to transcribed answers; writes feedback JSON | Read/Write |
| `translator` | Hindi mirrors with glossary + back-translation check | Read/Write |
| `publisher` | Renders approved content (pandoc), never touches drafts | Bash |

Pattern for a module build (one interactive Claude Code session, or headless):

```bash
claude -p "Build module gs2/polity/parliament per CLAUDE.md: spawn researcher, then writer, then fact-checker; stop after fact-check and open a PR summarizing flags for expert review."
```

Subagents run in parallel where independent (e.g., 3 modules at once in separate
git worktrees); the session ends with a **PR, not a publish** — the expert reviews
the diff like code review, and merging flips nothing to `expert_approved` until the
expert edits `meta.yaml` themselves.

### 1.2 Loops (recurring agent runs)

- **Daily CA loop (06:00):** n8n (or cron) triggers a headless run:
  `claude -p "Run the daily current-affairs pipeline for $(date +%F) per prompts/daily-ca.md; stop at the editor-review gate."` The agent ingests, triages,
  drafts, writes `current-affairs/<date>/` on a branch, opens the review PR, and
  pings the editor. It does **not** proceed past the gate.
- **Nightly QC sweep (02:00):** agent re-checks yesterday's published content
  against the day's corrections/PIB clarifications; opens fix PRs.
- **Weekly module sprint (Mon):** agent reads `syllabus/tree.yaml`, picks the next
  4–6 `planned` modules, runs Pipeline A to the expert gate for each.
- **Weekly metrics loop (Sun):** agent compiles production stats (modules shipped,
  question pass-rate, evaluation SLA, flags outstanding) into a report.
- Inside interactive sessions, use Claude Code's `/loop` for babysitting long batch
  jobs (e.g., "render all module audio, retry transients, report failures").

**Loop safety rails:** every scheduled run has (a) a hard scope ("stop at the
gate"), (b) idempotency (re-running a date must not duplicate content — agents check
for the date directory first), (c) a failure path (on any unrecoverable error, post
to the ops Telegram channel and exit — never improvise past the pipeline).

## 2. n8n — deployment and conventions

- **Self-host** n8n (Docker on a ₹1,500–2,500/mo VPS, or n8n Cloud Starter ~ $24/mo
  to begin). Self-hosting keeps credentials local and workflows unlimited.
- **Credentials in n8n's store only** (Anthropic/OpenRouter/ElevenLabs keys, Telegram
  bot token, YouTube OAuth, SMTP, GitHub token). Never in workflow JSON.
- **Conventions for every workflow:** an Error Trigger workflow posts failures to
  the ops Telegram channel with workflow name + failed node + payload link; retries
  with exponential backoff on HTTP nodes (3 tries); every external post logs to a
  Google Sheet/Postgres "publish ledger" (what went where, when, content hash) so
  you can audit and never double-post.

## 3. Workflow W1 — Daily Current Affairs (the flagship)

The n8n side of Pipeline C. Nodes in order:

| # | Node | Type | Configuration / logic |
|---|------|------|----------------------|
| 1 | `Cron 06:00 IST` | Schedule Trigger | Daily |
| 2 | `Fetch sources` | HTTP Request (×4, parallel) | The Hindu RSS, Indian Express RSS, PIB RSS, PRS feed; plus IMAP node if using e-paper email delivery |
| 3 | `Dedupe + bundle` | Code | Normalize items {title, url, body}; drop items seen in the ledger |
| 4 | `Kick agent run` | Execute Command / SSH | `claude -p "daily-ca for {{ $today }} …"` on the content VM (§1.2) — agent does triage/drafting/branch/PR |
| 5 | `Wait for PR` | GitHub Trigger (separate workflow) or polling Wait | Resumes when the agent's PR exists |
| 6 | `Editor gate` | Telegram node → Wait for approval | Sends the editor the PR link + item list with ✅/✏️ buttons. **Workflow halts here until human approval.** Reminder ping at 10:30 if silent |
| 7 | `On approve` | GitHub node | Confirm PR merged and `meta.yaml` status is `editor_approved`; else stop |
| 8 | `Derivatives` | HTTP → Anthropic API | Generate quiz JSON, mains question, social snippets from the merged text (deterministic prompt from `prompts/`) |
| 9 | `Audio render` | HTTP → ElevenLabs | Two-host script → MP3; store to S3/Drive |
| 10 | `Build PDF` | Execute Command | `scripts/build-daily.sh <date>` (pandoc) |
| 11 | `Publish fan-out` | Parallel branch | Telegram channel (PDF + quiz link) · WhatsApp Channel · site/app via API · podcast feed (RSS item + MP3) · YouTube (bulletin video when ready) · email digest (SMTP/Brevo) |
| 12 | `Ledger + report` | Sheets/Postgres + Telegram | Log every publish; post "Daily CA live ✅ 6 items, quiz 10 Q" to ops channel |

**Failure behavior:** any node failure → Error workflow → ops Telegram. If the 20:00
deadline approaches with no approval, escalate call/SMS to the editor — the daily
must never silently not ship.

## 4. Workflow W2 — Answer-copy evaluation intake

| # | Node | Type | Logic |
|---|------|------|-------|
| 1 | `Webhook` | Webhook Trigger | App/Telegram-bot posts {student_id, question_id, images[]} |
| 2 | `Validate` | Code | Enrollment active? Question open? Image legible size? Reject with friendly message otherwise |
| 3 | `Transcribe` | HTTP → Anthropic (vision) | Handwriting → structured text; low-confidence ratio computed |
| 4 | `Branch: legibility` | IF | Confidence < threshold → Telegram to student: "re-upload page 2" and stop |
| 5 | `Evaluate` | HTTP → Anthropic | Rubric prompt + examiner brief (`evaluation/rubrics/<question_id>.md`) → scores + annotations JSON |
| 6 | `Sanity guard` | Code | Score within distribution bounds for this question? Total = sum of parts? Else flag |
| 7 | `Moderation queue` | Airtable/Postgres insert | 100% early on; later: flagged + 20% random sample. Human moderator edits/approves in the queue UI |
| 8 | `Wait for moderation` | Airtable/Postgres Trigger | Resumes on status → approved (SLA timer: alert ops at 20h) |
| 9 | `Render feedback` | Execute Command | Annotated PDF (scores, inline comments, model answer, trajectory chart) |
| 10 | `Deliver` | Telegram/app push + email | Send PDF; update student's trajectory record |
| 11 | `Metrics` | Postgres | evaluation_time, scores → the analytics store |

## 5. Workflow W3 — Question factory batch

Trigger: weekly cron or manual ("generate 30 for GS2/Parliament").

1. `Trigger` → 2. `Pick topic` (next topic below bank-coverage target, from Postgres)
→ 3. `Generate` (Anthropic: 30 MCQs to schema, grounded in the module's approved
notes attached to the prompt) → 4. `Adversarial check` (OpenRouter, different model
family: answer cold + critique; Code node marks disagreements) → 5. `NotebookLM
verify` (Execute Command: `nlm chat` per flagged claim) → 6. `Write batch`
(commit `questions/bank/<batch>.json` on a branch, open PR) → 7. `Expert ping`
(Telegram to the subject expert with the review link) → 8. On merge (GitHub
trigger): import `expert_approved` questions to the test-engine DB; update coverage
dashboard.

## 6. Workflow W4 — Publish fan-out (any approved content)

Trigger: GitHub push to `main` (i.e., an expert merged something).

1. `GitHub Trigger` → 2. `Classify` (Code: what changed — module? daily? magazine?)
→ 3. `Build` (pandoc → PDF/EPUB; flashcards → SRS import; audio scripts → ElevenLabs
queue) → 4. `Distribute` per type (app CMS API, site, Telegram, email) → 5. `Ledger`.

One workflow, one ledger — every piece of content reaches every surface without a
human remembering to post it, and *only* merged content can ever reach a surface.

## 7. Workflow W5 — Test-window operations

1. `Cron` per test calendar → open test at 07:00 on test day (test-engine API), post
   reminders (Telegram/push, T-24h and T-1h).
2. Close window → compute results, percentiles, topic heatmaps (engine API).
3. `Generate analysis` (Anthropic: cohort-level "what the data says" note for the
   discussion video script).
4. Publish scorecards (push + email), schedule the discussion-video premiere,
   log to ledger.

## 8. Workflow W6 — Monthly magazine compile

1. `Cron 25th` → gather the month's `editor_approved` dailies → 2. Agent run:
   `claude -p "compile monthly magazine per prompts/magazine.md"` (reorganize by GS
   paper, merge evolving stories, Prelims Pointers, 10 model answers) → 3. Editor
   gate (PR + Telegram approve) → 4. Pandoc magazine build (branded template) →
   5. Audio edition queue → 6. Fan-out (W4) + storefront update.

## 9. Starter n8n JSON skeleton (W1 trigger + gate pattern)

Import, then flesh out per the W1 table (node names match):

```json
{
  "name": "W1 Daily Current Affairs",
  "nodes": [
    {"name": "Cron 06:00 IST", "type": "n8n-nodes-base.scheduleTrigger",
     "parameters": {"rule": {"interval": [{"field": "cronExpression", "expression": "0 6 * * *"}]}}},
    {"name": "Kick agent run", "type": "n8n-nodes-base.executeCommand",
     "parameters": {"command": "ssh content-vm 'cd upsc-content && claude -p \"$(cat prompts/daily-ca.md)\" --dangerously-skip-permissions=false'"}},
    {"name": "Editor gate", "type": "n8n-nodes-base.telegram",
     "parameters": {"operation": "sendAndWait", "chatId": "={{ $env.EDITOR_CHAT_ID }}",
       "message": "Daily CA {{ $today }} ready for review: {{ $json.pr_url }}"}},
    {"name": "Publish fan-out", "type": "n8n-nodes-base.noOp", "notes": "replace with parallel Telegram/YouTube/site/email branches per W1 table"}
  ],
  "connections": {
    "Cron 06:00 IST": {"main": [[{"node": "Kick agent run", "type": "main", "index": 0}]]},
    "Kick agent run": {"main": [[{"node": "Editor gate", "type": "main", "index": 0}]]},
    "Editor gate": {"main": [[{"node": "Publish fan-out", "type": "main", "index": 0}]]}
  }
}
```

## 10. How not to screw it up — the checklist

1. **Human gates are physical, not procedural.** The publish path *cannot* execute
   on unapproved content (status checks in code), rather than "we usually review."
2. **Idempotency everywhere.** Every workflow checks the ledger before posting;
   every agent checks for existing output before generating. Re-runs must be safe.
3. **One prompts directory, versioned.** Never edit a production prompt live in n8n;
   change `prompts/*.md` via PR so behavior changes are diffable and revertible.
4. **Stage before prod.** A `-staging` Telegram channel and test student account
   receive everything first during the first month of any new workflow.
5. **Budget alarms.** n8n workflow tracks daily API/TTS spend against caps
   (Anthropic/OpenRouter/ElevenLabs usage endpoints); breach → ops alert + pause
   non-critical queues (module back-catalog audio can wait; the daily cannot).
6. **Fallbacks for the daily.** If the agent run fails at 06:00, the editor gets an
   alert by 06:30 and can run the pipeline semi-manually (the prompts work in a
   normal Claude session too). The daily ships every day, automation or not.
7. **Weekly restore drill (first month), then monthly:** restore the content repo +
   n8n export + DB backup to a scratch VM. Backups you haven't restored don't exist.
