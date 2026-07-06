# 08 — Operating Cadence: The Production Calendar

The factory's heartbeat. Everything below assumes the automation of Chapter 04 is
live; human time noted explicitly.

## 1. Daily (7 days/week — the exam doesn't take Sundays off)

| IST | What | Human time |
|-----|------|-----------|
| 06:00 | W1 kicks off: ingest → triage → draft (agent) | 0 |
| 09:30–11:00 | **Editor reviews the daily** (the one non-negotiable human slot) | 90 min |
| 11:00–14:00 | Derivatives + audio render (auto); bulletin video assembly | 45 min operator |
| 14:00–17:00 | Evaluation moderation window #1 (yesterday evening's answer copies) | scales w/ students |
| 17:00–20:00 | Publish fan-out (auto); daily quiz + mains question live | 0 |
| 20:00 | Daily CA live — hard deadline | — |
| 21:00 | Evaluation moderation window #2 (today's daily answers → 24h SLA) | scales |
| 02:00 | Nightly QC sweep + corpus sync (`nlm source sync`) + backups (agent) | 0 |

## 2. Weekly

| Day | What |
|-----|------|
| Mon | Module sprint starts: agent drafts 4–6 modules to the expert gate (Ch. 04 §1.2); question-factory batch (W3) triggered |
| Tue–Thu | Expert reviews land as PR merges; video scripts → slide-video assembly (3–5/day) |
| Fri | Sectional test finalized from the bank (blueprint script + expert paper review); faculty face-video recording block (2–4 videos in one sitting) |
| Sat | Test window prep (W5 reminders); mentorship call block |
| Sun | Weekly CA consolidation + 30-MCQ weekly test live; **weekly metrics loop** report reviewed (production stats, QC dashboard Ch. 06 §4, spend vs caps); next week's syllabus targets set in `tree.yaml` |

## 3. Monthly

- 25th: magazine compile (W6) → editor half-day → live by the 2nd.
- Golden-set evaluation drift check; MCQ item-statistics recompute and retirements.
- Mentor 1:1 cycle completes; mentor NPS reviewed.
- Module freshness sweep report: anything stale >30 days is next sprint's priority.
- Blind-comparison benchmark (quarterly) and pricing/funnel review (Ch. 09).

## 4. The UPSC-year overlay (everything bends to this)

| Months | Exam phase | Factory emphasis |
|--------|-----------|------------------|
| Jun–Sep | New cycle begins post-prelims | Foundation enrollment peak; module sprints at max; mains TS for that year's qualifiers |
| Sep | **Mains** | Mains full-lengths, 48h evaluation surge staffing |
| Oct–Dec | Post-mains lull | Optional launches, Hindi mirrors, back-catalog audio, platform builds (Ch. 07 Phase B work happens here) |
| Jan–Apr | Notification + interview season | Interview program (DAF banks, AI mocks, panels); prelims TS begins; 100-day revision products |
| Feb | **Notification** | Marketing surge (Ch. 09); enrollment window #2 |
| Apr–Jun 1st week | Prelims countdown | 60-day sprint product; daily FLT windows; CSAT clinics; all module production pauses — everything is revision + tests |
| May/Jun | **Prelims** | Same-day unofficial key + analysis video (huge traffic moment — be first and be right); cutoff prediction |

## 5. Capacity plan (steady-state Year 1)

| Role | FTE | Notes |
|------|-----|-------|
| Founder/ops (you) | 1 | Owns pipelines, n8n, publishing, metrics |
| Senior editor | 1 | Owns the daily + style bible + final content authority |
| Subject experts (freelance pool) | ~2 FTE-equiv across 6–8 people | PR review, question approval, golden sets |
| Video operator | 1 | Slide-video assembly, bulletin, shorts |
| Faculty on camera | 0.5 (contract) | Face videos, paper discussions, strategy |
| Evaluation moderators | scales: 1 per ~2,500 daily-writing students | Same talent pool as experts |
| Mentors | 1 per 50 Foundation students (part-time each) | Interview-stage aspirants |

Total fixed payroll before evaluation/mentor scaling: **₹3.5–5L/mo** — set against
Chapter 05's tooling budget, a 1,000-student Foundation cohort (₹7 Cr booking)
funds this comfortably (full P&L in Chapter 10 scope note).
