# 06 — Quality Control: Matching the Vajiram Standard

AI makes volume cheap; QC is what makes it *trustworthy*. In this market a single
viral screenshot of a wrong answer key or a hallucinated Article number can undo a
year of brand-building. QC is therefore designed as **gates that physically block
publishing**, not guidelines.

## 1. The three-gate system (applies to all content)

| Gate | Actor | What it catches | Hard rule |
|------|-------|-----------------|-----------|
| **G1 — Machine checks** | Scripts | Schema validity, style-bible lint (structure, headings, citation presence), broken links, banned patterns ("as an AI", uncited statistics), reading-level bounds | CI on the content repo; PR cannot merge red |
| **G2 — Cross-model verification** | Different model family (OpenRouter) + NotebookLM citations | Factual errors, ambiguity, hallucinated sources, more-than-one-defensible-answer MCQs | Claims table required; unverified claims block G3 |
| **G3 — Human expert sign-off** | Subject expert / editor | Exam-orientation, judgment, nuance, "would UPSC actually ask this" | Only a human can set `status: expert_approved`; only `expert_approved` publishes (Ch. 04 §10.1) |

Provenance is recorded on every artifact (who/what drafted, checked, approved, when)
— `meta.yaml` / the JSON `provenance` block. When an error surfaces, you can trace
and fix the *pipeline*, not just the instance.

## 2. Per-product quality bars

### Notes & modules (P1)

- 100% of factual claims in the claims table with a source; zero tolerance for
  uncited statistics, case names, article numbers, committee names.
- Structure lint: every module has all seven anatomy parts (Ch. 02 §2).
- Freshness SLA: any module touched by a major event (amendment, judgment, budget,
  index release) updated within 30 days; a nightly agent sweep (Ch. 04 §1.2) flags
  affected modules automatically.
- Benchmark test: quarterly, take 5 random modules and the 5 equivalent Vajiram/Vision
  booklets to 3 external toppers/interview-stage aspirants for blind comparison;
  track the win rate. Target: ≥ parity by month 6, clearly better by month 12.

### MCQs (P5)

- Adversarial pass-rate ≥80% before expert review; experts kill, never "fix around"
  an ambiguous stem.
- **UPSC-fidelity calibration:** after every real UPSC prelims, run the paper
  through our tagging → measure (a) syllabus-coverage overlap of our bank, (b) our
  mock difficulty vs actual (via student cohort who took both), (c) our predicted
  cutoff vs actual. Publish (b)/(c) — accuracy here is *marketing*.
- Post-publication statistics: item discrimination and accuracy recomputed monthly;
  misbehaving questions auto-retired (Ch. 03 §4).
- Answer-key errata policy: public errata page, push notification to affected
  students, score recomputation — within 24h of confirmation. Own errors loudly;
  it builds more trust than pretending infallibility.

### Mains evaluation (P6) — calibration protocol

1. **Golden set:** 100 real answers (with permission) evaluated independently by 2
   senior human evaluators → the reference scores.
2. AI rubric prompts are tuned until mean absolute deviation from the humans is
   within what two humans show against *each other* (human–human disagreement is the
   honest ceiling; measure it, don't assume it).
3. Weekly drift check: 20 random copies re-scored by a human; deviation trend
   charted. Any rubric-prompt change re-runs the golden set first (prompts are
   versioned — Ch. 04 §10.3).
4. Score-inflation guard: distribution per question monitored; evaluator (AI or
   human) drifting generous/harsh gets recalibrated.
5. Students always see the rubric and can request a human re-evaluation (free, capped
   per month) — the appeal rate is itself a quality metric (target <3%).

### Video (P2) & daily CA (P3)

- Video: 2× watch-through by a reviewer with a checklist (factual slips, wrong map
  labels, audio glitches, subtitle sync); errors found post-publish → pinned
  correction comment + re-render if material.
- Daily CA: the editor gate is non-negotiable even on Sundays; every item's
  "background" section must link to our module (forces syllabus grounding);
  next-morning agent sweep re-checks yesterday's items against corrections/PIB
  clarifications.

## 3. The expert network (the human half of QC)

- **Who:** interview-stage aspirants and recent selectees (plentiful, credible,
  affordable — ₹800–1,500/hr or per-piece rates), retired faculty for anchor
  subjects, one senior editor (full-time hire #1) who owns the daily and the style
  bible.
- **Onboarding:** every expert grades a calibration set first; their approvals are
  spot-checked for their first month (QC the QCers).
- **Capacity math:** steady-state needs ≈ 2 FTE-equivalent question review + 2–3
  h/module notes review + daily editor + evaluation moderators scaling with
  students (1 moderator ≈ 60–80 copies/day of spot-checks).
- Experts review in the same PR/queue tooling as everything else — no email
  attachments, no versions named `final_v3_REAL.docx`.

## 4. Quality metrics dashboard (reviewed weekly, Ch. 04 §1.2 loop)

| Metric | Target |
|--------|--------|
| Factual errors reaching students (per 1,000 pages) | <0.5, trending to 0 |
| MCQ adversarial pass-rate | ≥80% |
| MCQ post-publication retirement rate | <2%/quarter |
| Evaluation deviation vs human golden set | ≤ human–human baseline |
| Evaluation SLA hit-rate (24h daily / 5d tests) | ≥98% |
| Daily CA on-time rate (by 20:00) | 100% |
| Re-evaluation appeal rate | <3% |
| Module freshness violations | 0 |
| Blind-comparison win rate vs Vajiram/Vision material | ≥50% by M6, ≥70% by M12 |
