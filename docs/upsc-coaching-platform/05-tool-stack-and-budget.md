# 05 — Tool Stack & Budget

Every tool you should pay for, what it does in the factory, which tier to buy, and
what it costs. Prices are approximate as of mid-2026 and move often — **verify each
at purchase**; the architecture doesn't change if a price does.

## 1. The AI core

| Tool | Tier to buy | ~Cost | Role in the factory |
|------|------------|-------|---------------------|
| **Claude (Anthropic)** | Claude Max ($100/mo) for interactive Claude Code work; **API** (pay-as-you-go) for pipelines | $100/mo + API usage (below) | The primary brain: drafting, agents, evaluation, translation. Use the top model for drafting/evaluation, a cheaper model (Haiku-class) for triage/tagging |
| **NotebookLM** | Google AI Pro (~₹1,950/mo); upgrade to Ultra only if hitting notebook/source caps | ₹1,950/mo | Grounded corpus Q&A with citations, deep research, study guides, audio/video overviews — driven via the **`nlm` CLI** for scripting |
| **OpenRouter** | Pay-as-you-go, $50–150/mo budget cap | usage | The "second opinion" layer: adversarial question-checking and fact cross-checks must use a *different model family* (Gemini/GPT/DeepSeek-class) than the drafter; also a fallback if one provider has an outage |
| **ElevenLabs** | Creator ($22/mo) to start → **Pro ($99/mo)** when dailies + module back-catalog rendering begins → Scale ($330/mo) only at full audio catalog | $22→$99/mo | All narration: daily CA audio, module audio editions, video voiceovers, Hindi voices. Design 2 brand voices and never change them |
| **Whisper (OpenAI API) or local `whisper.cpp`** | API or free local | ~$0.006/min or free | Subtitles for every video; transcription of faculty face-videos |

### API budget model (the number that actually matters)

| Workload | Est. monthly volume (steady Year-1) | ~Monthly cost |
|----------|-------------------------------------|---------------|
| Daily CA pipeline (triage+draft+derivatives) | 30 days | ₹8–15k |
| Module production (4–6 modules/wk incl. checks) | ~20 modules | ₹35–60k |
| Question factory (800–1,000 MCQs/mo w/ adversarial checks) | | ₹10–20k |
| Answer evaluation (grows with students) | 5,000 answers/mo | ₹50–100k (recovered in the product price — Ch. 03 §5) |
| Translation + misc | | ₹10–15k |
| **Total AI spend** | | **₹1.1–2.1L/mo at steady state; ₹25–50k/mo in the first months** |

Set hard budget caps + alerts (Chapter 04 §10.5). Evaluation is the only cost that
scales with students, and it scales with revenue.

## 2. Video production

| Tool | Tier | ~Cost | Role |
|------|------|-------|------|
| **Remotion** | Free (React-based); company license if >3 employees | ₹0–small | Programmatic slide-video rendering — the bulk explainer format, fully scriptable |
| **Descript** | Creator (~$24/mo) | $24/mo | Editing faculty face-videos: filler-word removal, studio sound, text-based editing |
| **CapCut Pro** | ~$10/mo | $10/mo | Quick edits, shorts/reels for marketing |
| **Marp / Slidev** | Free OSS | ₹0 | Markdown → branded slide decks from scripts |
| **Excalidraw / tldraw** | Free | ₹0 | Diagrams and whiteboard walkthrough recordings |
| **Manim CE** | Free OSS | ₹0 | Animated process visuals (economy/geography mechanisms) |
| **Canva Pro** | ~₹4,000/yr | ₹333/mo | Thumbnails, magazine covers, social creatives |
| **OBS Studio** | Free | ₹0 | Screen/webcam recording |
| Recording kit (one-time) | — | ₹60–90k one-time | Decent camera or phone rig, wireless mic (₹15–25k is the highest-ROI item), key light, backdrop |
| *(Optional)* HeyGen | Creator $29/mo | defer | Labeled AI-avatar news bulletin only, and only post-trust (Ch. 03 §2 warning) |

## 3. Orchestration & infrastructure

| Tool | Tier | ~Cost | Role |
|------|------|-------|------|
| **n8n** | Self-hosted (Docker) | VPS below | All Chapter-04 workflows |
| **VPS** (Hetzner/DigitalOcean) | 2× small instances | ₹3–5k/mo | n8n + the "content VM" that runs headless Claude Code + `nlm` |
| **GitHub** | Free/Team | ₹0–$4/user | `upsc-content` repo, PR review gates, Actions for pandoc builds |
| **Pandoc + LaTeX/Typst** | Free | ₹0 | Markdown → branded PDFs (notes, dailies, magazine) |
| **Postgres (managed, e.g. Neon/Supabase)** | Starter | ₹0–2k/mo | Question bank, ledger, student trajectories, analytics |
| **S3-compatible storage (Cloudflare R2)** | usage | ₹500–2k/mo | PDFs, audio, video masters; R2 has free egress |
| **Backups (restic → separate provider)** | — | ₹500/mo | Chapter 04 §10.7 |

## 4. Delivery & distribution (Phase A — before any custom platform)

| Tool | Tier | ~Cost | Role |
|------|------|-------|------|
| **YouTube** | Free | ₹0 | Free-tier video: daily bulletin, explainer samples, strategy talks |
| **Telegram** (channels + bot) | Free; Bot API | ₹0 | Free-tier distribution + the answer-submission bot + ops alerts |
| **WhatsApp Channel/Business API** | Usage | ₹1–3k/mo | Announcements; tier-2/3 reach |
| **Course platform: Graphy / Teachable / (or Moodle self-hosted)** | Graphy ~₹35–50k/yr | ~₹4k/mo | Paid-course hosting Phase A: video DRM-ish protection, payments, app presence — before the custom platform (Chapter 07) |
| **Podcast host (RSS.com/Spotify for Creators)** | Free–$10/mo | ~₹800/mo | Daily audio edition feeds |
| **Brevo/Mailerlite (email)** | Starter | ₹1–3k/mo | Daily digest, onboarding sequences |
| **Razorpay** | 2% MDR | usage | Payments + EMI (no-cost EMI drives ₹69,999 conversions) |
| **Notion** | Plus | ~₹700/user/mo | Ops docs, editorial calendar, expert-review queue (until a proper queue UI exists) |
| **Anki/AnkiWeb export or in-app SRS** | Free | ₹0 | Flashcard decks until the app's native SRS ships |

## 5. Budget by phase

### Phase 0 — Solo builder, pre-revenue (months 1–3)

| Category | ₹/month |
|----------|---------|
| Claude Max + modest API | ₹12–20k |
| NotebookLM (Google AI Pro) | ₹2k |
| OpenRouter | ₹3–5k |
| ElevenLabs Creator | ₹2k |
| VPS + storage + misc SaaS | ₹6–8k |
| Descript + CapCut + Canva | ₹4k |
| **Total** | **~₹30–40k/mo** + ₹60–90k one-time recording kit |

### Phase 1 — Daily machine live + first paid cohort (months 4–9)

| Category | ₹/month |
|----------|---------|
| AI (API across pipelines) | ₹40–80k |
| ElevenLabs Pro | ₹9k |
| Infra + SaaS + Graphy | ₹15–20k |
| Freelance expert reviewers (Ch. 06 of Doc 05) | ₹80k–1.5L |
| **Total** | **~₹1.5–2.6L/mo** |

### Phase 2 — Steady state Year-1 (months 10+)

AI ₹1.1–2.1L + tools/infra ₹30–40k + expert/editor payroll (Doc 07). Tooling stays
under **8–10% of revenue** at even 1,000 paying students — the leverage is real.

## 6. Decision rules for tools you'll be tempted by

1. **Buy the tool when a pipeline stalls without it, not before.** Every idle
   subscription is camouflage for a process problem.
2. **Never two tools for one job.** One TTS, one editor, one orchestrator. Switching
   costs are real; consistency is brand.
3. **Own the artifacts.** Whatever the tool, outputs land in Git/R2 in open formats
   (md, JSON, MP3, MP4). You must be able to leave any vendor in a weekend.
4. **Model-agnostic pipelines.** All model calls go through a thin wrapper (or
   OpenRouter) with the model name in config — swap models per task as
   price/quality shifts; never hardcode a vendor into 40 workflows.
