# 03 — The AI Content Factory

This is the heart of the operation: step-by-step production pipelines that let a
small team (even 1–3 people plus part-time subject experts) produce Vajiram-grade
material. Every pipeline follows the same law:

> **AI drafts → machine cross-checks → human expert approves → publish.**
> Nothing reaches a student without a human sign-off (Chapter 05 has the QC gates).

Tool tiers and costs are in Chapter 05 (tool stack); agent/n8n automation of these
pipelines is Chapter 04.

## 0. The factory's shared foundation

### 0.1 Source-of-truth corpus (build this first, weeks 1–3)

All generation is **grounded** — models write from *our* vetted sources, never from
memory alone. Assemble per-subject corpora:

- NCERTs (6–12) for each subject; standard references (Laxmikanth, Spectrum, GC
  Leong, Shankar IAS Environment, Nitin Singhania); Economic Survey + Budget; ARC
  reports; NITI Aayog reports; PIB archives; PRS legislative briefs; last 15 years of
  UPSC question papers with keys.
- **Storage layout:** one Git repository (`upsc-content`) + one NotebookLM notebook
  per subject (NotebookLM caps sources per notebook, so shard by subject:
  `GS2-Polity`, `GS3-Economy`, …).
- Load and manage notebooks with the **`nlm` CLI** (this repo) so corpus operations
  are scriptable:

```bash
# One-time per subject
nlm notebook create "GS2-Polity"
ls sources/polity/*.pdf | nlm source add <notebook-id> -
nlm source sync <notebook-id> ./sources/polity     # keep corpus in sync from Git
nlm chat instructions set <notebook-id> \
  "You are a UPSC content assistant. Answer only from sources. Always cite. Flag anything you cannot verify."
```

### 0.2 The style bible (write once, version in Git)

A `STYLE.md` + JSON schemas defining: note structure (the module anatomy from
Chapter 02 §2), heading conventions, table-first formatting, citation format, MCQ
JSON schema, mains-question schema, evaluation rubric, video script format, Hindi
transliteration conventions. **Every prompt in every pipeline includes the relevant
style-bible section.** This is what makes 180 modules feel like one author wrote them.

### 0.3 Everything is files in Git

Notes are Markdown, questions are JSON/YAML, scripts are Markdown — all in the
`upsc-content` repo. This enables: Claude Code working on content like code (branch →
generate → review diff → merge), full history, parallel agents without collisions,
and automated builds (Markdown → PDF/EPUB/site via Pandoc).

## 1. Pipeline A — Study modules (P1)

Per module (target throughput: 4–6 modules/week at steady state):

| Step | Actor | Tool | Detail |
|------|-------|------|--------|
| A1. Syllabus decomposition | Once, human+AI | Claude | Break UPSC syllabus into the ~180-module tree with PYQ density per node (tells you depth needed) |
| A2. Research pack | AI | NotebookLM via `nlm` | `nlm research <nb> "deep research: <topic>" --md`, `nlm study-guide`, `nlm outline`, `nlm faq`, `nlm timeline` → raw research pack per topic |
| A3. PYQ mapping | AI + script | Claude + question DB | Pull every PYQ tagged to this node; extract "how UPSC asks this topic" patterns |
| A4. Core-notes draft | AI | Claude (Opus-class), long context | Prompt = style bible + research pack + PYQ patterns + 2 exemplar modules. Output: skim layer + core notes + deep dive, with source citations per section |
| A5. Fact cross-check | AI (different model) | OpenRouter (Gemini/GPT class) + NotebookLM `nlm chat` "verify every factual claim against sources" | Produces a claims table: claim → source → verified/unverified. Unverified claims are flagged inline |
| A6. Expert review | **Human** | Subject expert (freelance) | Fixes, judgment calls, exam-orientation polish. ~2–3 h/module vs ~25 h writing from scratch |
| A7. Derivatives | AI | Claude | From approved notes: practice set (15 MCQs + 3 mains Qs), flashcards (JSON), Hindi mirror draft |
| A8. Audio edition | AI | ElevenLabs TTS | Narrate skim+core layers with the brand voice (§6) |
| A9. Publish | Script | Pandoc + platform API | Markdown → styled PDF + web page + app content; flashcards → SRS deck |

**Cost per module (approx.):** ₹1,500–3,000 API/TTS + ₹3,000–5,000 expert review =
**₹5–8k**, vs ₹40–80k for traditionally authored equivalents. 180 modules ≈ ₹12–15L
total — a fraction of one senior faculty's annual salary.

## 2. Pipeline B — Video explainers (P2)

Three formats, three sub-pipelines:

### B1. Slide+voice explainers (bulk format, ~70% of videos)

1. **Script:** Claude converts approved module notes into a timed video script
   (style bible's script format: hook → concept → diagram cues → PYQ outro).
   12–25 min = 1,800–3,500 words.
2. **Slides:** script → Marp/Slidev Markdown slides (Claude generates; brand theme
   applied automatically) or Gamma/Canva for richer decks. Diagrams: Mermaid/Excalidraw
   generated from the script's diagram cues, human-tidied.
3. **Voice:** ElevenLabs — a cloned/designed brand narrator voice per language.
   Script → per-slide audio segments.
4. **Assembly:** Remotion (programmatic, fully scriptable slide-video renderer) or
   CapCut/Descript for manual polish. Auto-timed slide transitions from audio
   segment lengths.
5. **Subtitles:** Whisper transcription → English SRT; Claude translates → Hindi SRT.
6. **QC gate:** watch-through at 2× by a reviewer (Chapter 05 §3) → publish.

Throughput: one operator can assemble **3–5 such videos/day** once templated.

### B2. Whiteboard/diagram walkthroughs

Same script pipeline; visuals drawn in Excalidraw/tldraw screen-recorded with
voiceover, or Manim for animated processes (economy flow, monsoon mechanism). Slower
(1–2/day); reserve for topics where motion genuinely teaches.

### B3. Faculty face videos (trust layer)

Human faculty on camera with an AI-drafted teleprompter script; Descript for edit
(filler-word removal, studio sound). 2–4/week: module intros, monthly strategy talks,
paper discussions. **Do not fake these with avatars** — this is the trust layer, and
avatar-teaching at scale will crater credibility if discovered. (An AI avatar is
acceptable only for the daily news bulletin if clearly labeled, and only after the
brand has human faces students already trust.)

### Also: repurpose NotebookLM Video Overviews

`nlm create-video <nb> "whiteboard walkthrough of <topic>"` gives quick internal
drafts and free-tier supplementary content; treat as B-roll/bonus material, not the
flagship lecture line — the flagship needs brand styling and scripted pacing.

## 3. Pipeline C — Daily current affairs (P3) — the daily machine

Runs **every single day**; fully orchestrated (n8n design in Chapter 04 §4).

| Time (IST) | Step | Actor/Tool |
|------------|------|-----------|
| 06:00 | Ingest: The Hindu + Indian Express + PIB + PRS feeds/e-papers into the daily workspace; `nlm source add` into a rolling "CA-<month>" notebook | Script/n8n |
| 06:30 | Triage: Claude scores every item for UPSC relevance (syllabus node, prelims/mains utility, probability-of-question) → shortlist 6–10 | Claude via API |
| 07:30 | Draft: per item — what happened / background / syllabus link / prelims pointers / mains angle, grounded in the corpus (background from *our* modules, cross-linked) | Claude + NotebookLM |
| 09:30 | **Editor review** (human, 60–90 min): kill/merge items, fix analysis, approve | CA editor |
| 11:00 | Derivatives: 10 MCQs + 1 mains question + social snippets (Claude); audio edition (ElevenLabs); video bulletin script | Claude/ElevenLabs |
| 14:00 | Video bulletin assembly (Pipeline B1, compressed) | Operator |
| 17:00 | Compile & publish: PDF + web + app + Telegram + YouTube + podcast feeds | n8n |
| 20:00 | Hard deadline: everything live | — |

Weekly consolidation and the monthly magazine (P4) are **compilations of approved
dailies** — Claude re-organizes the month's items by GS paper, deduplicates evolving
stories into single narratives, and generates the "Prelims Pointers" section; editor
does a half-day pass; Pandoc renders the magazine PDF.

## 4. Pipeline D — Question production (P5, P7)

MCQs live as JSON records (schema in the style bible):

```json
{
  "id": "GS2-POL-0417",
  "stem": "With reference to the Office of the Speaker, consider the following statements: ...",
  "options": ["1 only", "1 and 2 only", "2 and 3 only", "1, 2 and 3"],
  "answer": 1,
  "explanation": {"correct": "...", "why_wrong": {"2": "...", "3": "..."}},
  "tags": {"paper": "GS2", "topic": "Parliament", "concept": "Speaker", "difficulty": "medium", "source": "Laxmikanth ch.22", "pyq_related": ["2019-P-q34"]},
  "status": "draft|checked|expert_approved|published",
  "provenance": {"model": "...", "checked_by": "...", "approved_by": "..."}
}
```

**Generation loop (per topic batch of 30):**

1. Claude generates against the topic's approved notes + PYQ style exemplars, in
   UPSC formats (multi-statement, matching, chronology, "how many of the above").
2. **Adversarial check:** a *different* model (via OpenRouter) answers each question
   cold, then critiques: ambiguity, more-than-one-defensible-answer, factual doubt.
   Disagreements auto-flag.
3. NotebookLM verification: `nlm chat <nb> "verify: <claim behind the answer>"` —
   citation required.
4. **Expert approval** (human): pass rate target ≥80% after steps 2–3; experts
   fix or kill the rest. Nothing publishes below `expert_approved`.
5. Difficulty calibration: after real attempts accumulate, recompute difficulty from
   actual accuracy; retire questions that misbehave (everyone right / everyone wrong /
   nonsense discrimination).

Throughput: 30-question batch ≈ 2h expert time → one expert-day ≈ 100 approved MCQs.
10,000/year needs ~2 FTE-equivalent expert reviewing — entirely feasible freelance.

**Mock assembly:** a script assembles papers from the bank to a difficulty/topic
blueprint matching recent UPSC papers; Claude writes the post-test analysis notes.

## 5. Pipeline E — Mains evaluation (P6) — the signature product

1. **Intake:** student uploads handwritten photos (or types). Vision-capable model
   (Claude) transcribes handwriting → text, preserving structure; low-confidence
   words flagged.
2. **Rubric evaluation (AI first pass):** the evaluation prompt contains: the
   question, the examiner's model-answer brief (pre-written per question by the
   pipeline: demand-of-question, must-have points, good-to-have, common traps),
   the public rubric (structure /2.5, content /5, examples & data /1.5, presentation
   /1) — Claude returns scores + inline annotations + 2 concrete improvements +
   which must-have points were missed.
3. **Consistency guard:** score distribution monitored per question; drift or
   outliers auto-flag for human review.
4. **Human moderation:** evaluators review 100% of copies in the first months
   (calibrating the rubric prompts), dropping to spot-checks (~20%) + all flagged
   copies as trust in specific question-types is established. Full-length test
   copies always get human sign-off.
5. **Feedback delivery:** annotated copy + scores + model answer + "your trajectory"
   (this answer vs your last 10) — within **24h** for daily answers, 5 days for
   sectional tests, 48h for final full-lengths.

Cost per daily answer ≈ ₹8–20 of API + amortized human moderation ≈ ₹15–30
all-in — vs ₹150–300 for traditional human-only evaluation. **This is the economic
unlock that makes "write every day, get feedback every day" possible at ₹11,999/yr.**

Essay evaluation (P8) is the same pipeline with an essay rubric; interview prep
(P10) reuses the transcription + rubric machinery for spoken answers
(Whisper/realtime voice → same loop).

## 6. Pipeline F — Audio products (P3 audio, P11 audio revision)

- **Brand voices:** design 2 ElevenLabs voices (English narrator, Hindi narrator);
  use consistently everywhere — voice consistency *is* brand memory in audio.
- **Daily CA audio:** approved daily text → Claude rewrites into a natural two-host
  dialogue script (the NotebookLM Audio-Overview feel, but editorially controlled) →
  ElevenLabs multi-voice render → podcast feed + app. NotebookLM's own
  `nlm create-audio` is the fallback/rapid option and fine for free-tier extras.
- **Module audio editions:** skim+core notes → narration-optimized rewrite (numbers
  spelled out, tables verbalized) → single-voice render → attached to module +
  compiled into revision playlists.
- Cost: ElevenLabs Creator/Pro tier covers the dailies; module back-catalog is a
  one-time render batch (~₹40–60k of characters at Pro-tier rates — budget in Ch. 05).

## 7. Pipeline G — Hindi mirrors (P1/P3, year-1 Q4 onward)

1. Claude translates from approved English source, with a Hindi style bible
   (UPSC-standard Hindi terminology — e.g., संसदीय सर्वोच्चता, न्यायिक पुनरावलोकन —
   glossary maintained in Git, applied via prompt).
2. Different-model back-translation check flags meaning drift.
3. Hindi-medium expert review (freelance) — the human gate.
4. Hindi ElevenLabs voice for audio; Hindi subtitles (already in Pipeline B) upgrade
   to dubbed audio tracks for top videos.

## 8. What AI must NOT do (bright lines)

1. **No unreviewed content to students, ever.** The `status` field gates publishing
   mechanically (Chapter 04): only `expert_approved` content can ship.
2. **No fabricated data/citations.** Claims table + NotebookLM citation check are
   mandatory pipeline stages, not optional.
3. **No AI-generated "toppers" or fake testimonials/results** — both ethically toxic
   and legally dangerous (consumer-protection guidelines, Chapter 09 of Doc 07).
4. **Evaluation transparency:** students are told evaluation is AI-assisted with
   human moderation, with the rubric public. Trust survives disclosure; it does not
   survive discovery.
