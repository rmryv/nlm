# 07 — Delivery & Platform: Phased, Don't Overbuild

The classic failure mode: spending a year building an LMS while producing no
content. We invert it — **content ships from week 4 on rented rails; custom
software arrives only where it buys a moat.**

## Phase A (months 1–9): rented rails

| Surface | Serves | Tool |
|---------|--------|------|
| YouTube channel | Free tier: daily bulletin, sample explainers, strategy | YouTube |
| Telegram channel + bot | Free tier distribution; **answer submission bot**; quiz delivery | Telegram Bot API + n8n (W2) |
| Podcast feed | Daily audio edition | RSS host |
| Course platform (Graphy or similar) | Paid: video courses, PDFs, basic quizzes, payments, "app" presence | Graphy ~₹35–50k/yr |
| Email | Daily digest, onboarding, announcements | Brevo |
| Notion/site | Public syllabus tracker, errata page, results claims | Notion/Astro site |

What Phase A deliberately tolerates: clunky test analytics (export CSV, mail
personalized PDF reports via n8n), flashcards via Anki deck exports, mentorship
over Google Meet + Calendly. None of these block revenue or learning.

**Exception — build the Test Engine early (month 4–6).** Rented quiz tools cannot
do UPSC-pattern scoring, All-India percentile pools, or per-question analytics, and
the test series is a flagship (Ch. 02 §6). It's also a small, well-bounded build.

## Phase B (months 9–18): the custom platform

Build order (each piece replaces a rented rail only when the rail measurably hurts):

1. **Test engine** (if not already live): UPSC-pattern CBT, negative marking,
   percentiles, tag-level analytics, cutoff simulator. Stack: Next.js + Go or
   Node/NestJS API + Postgres + Redis (Go fits the team's existing skillset given
   this repo). ~8–10 weeks for a focused build.
2. **Evaluation console:** the moderator queue UI for W2 (Ch. 04 §4) — annotations,
   rubric scoring, trajectory views. Replaces Airtable.
3. **Student home:** one dashboard = today's plan (adaptive planner), revision debt
   (SRS queue), answer-writing streak, test analytics, mentor notes. This is the
   personalization moat made visible — the thing Vajiram structurally cannot copy.
4. **Mobile app** (React Native/Flutter): Android first (tier-2/3 reality),
   offline-capable PDFs/audio, low-bandwidth video (DRM via VdoCipher or similar
   when piracy pressure justifies it).
5. **Content CMS hooks:** the publish fan-out (W4) posts into our own API instead
   of Graphy.

Non-functional targets: 10k concurrent test-takers (the only spike that matters —
mock Sundays), <200ms API p95, every student event logged to the analytics store
(the data loop that feeds the planner and the mentor dashboard).

## Phase C (months 18+): scale features

Live classes (100ms/Zoom SDK embedded — rent the video infra, own the roster and
recordings), AI doubt-solving grounded in our corpus (RAG over `upsc-content` +
NotebookLM as reference implementation), AI mock interviews (voice), Hindi app
surface, community spaces with moderation tooling.

## Mentorship operations (runs through all phases)

- 1:50 mentor:student ratio for Foundation Complete; mentors are interview-stage
  aspirants/selectees (same talent pool as expert reviewers — Ch. 06 §3).
- Cadence: onboarding call → monthly 1:1 (20 min, agenda auto-generated from the
  student's data: trajectory, streak, weak topics) → async chat with 24h response
  SLA.
- The mentor sees the same dashboard the student sees, plus cohort comparisons.
  Mentor quality is audited via student NPS per mentor and random call reviews.
