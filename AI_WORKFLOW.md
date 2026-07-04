# AI Working Protocol — Trust Nothing, Verify Everything

This is the workflow. Follow it every single time you work with an AI —
ChatGPT, Claude, Gemini, NotebookLM, anything. No exceptions, no "this one
seemed right."

**Core rule: AI output is a draft from a brilliant, overconfident intern who
never says "I don't know." Your job is to be the editor, not the audience.**

---

## The 5-Step Loop

### 1. Ask with constraints
- State exactly what you want, the format you want it in, and what "done" looks like.
- Add: *"If you are not sure, say so explicitly. Do not invent facts, names, numbers, or citations."*
- For factual work, ask it to **separate facts from inferences** in the answer.

### 2. Demand receipts
- Any claim with a number, date, name, price, API, law, or quote → ask: *"What is the source for this?"*
- If it names a source, **you** open it. If the source doesn't exist or doesn't say that → the whole answer is now suspect. Re-verify all of it.

### 3. Cross-examine before you accept
Pick at least one, every time:
- **Invert it:** "Argue the opposite. What would make this answer wrong?"
- **Re-ask cold:** Same question, new chat, no context. Do the answers match?
- **Second model:** Ask a different AI. Disagreement = a flag to investigate, not a coin flip.

### 4. Test against reality
- Code → **run it**. Don't read it and nod. Run it, feed it bad input, check the edge cases.
- Facts → check one primary source (official docs, the actual paper, the actual site).
- Plans/business ideas → find one real-world counterexample or existing competitor before believing "this is a gap in the market."
- Anything you can't test → label it **UNVERIFIED** in your notes and treat it as a rumor.

### 5. Record the verdict
Keep a running log (a note, a file, anywhere):
- What I asked → What it claimed → What I verified → What was wrong.
- Review weekly. You will start seeing *where* AI fails you most (usually: numbers, niche facts, recent events, and anything it "cited"). That's your radar. That's what keeps you on your toes.

---

## Red Flags — Slow Down Immediately When You See:
- Suspiciously specific numbers or statistics with no source.
- Named studies, books, court cases, or URLs — these are hallucinated **constantly**.
- Fluent, confident answers about niche or very recent topics.
- "As of my knowledge…" followed by a precise claim anyway.
- An answer that tells you exactly what you were hoping to hear. **Especially that one.**

## The Two Questions Before Acting on Any AI Output
1. *"If this is wrong, what does it cost me?"* — Money, reputation, time? High cost = full verification, no shortcuts.
2. *"Have I verified this, or does it just sound right?"* — "Sounds right" is how hallucinations get into your decisions.

---

## Stay Sharp Rules
- Never paste AI output anywhere important (email, code, client work, money decisions) without one pass of your own eyes and one verification step.
- Once a week, deliberately try to catch the AI being wrong on something you know well. Keeps your skepticism muscle alive.
- You think first, then ask. If you let the AI think *for* you instead of *with* you, you're the intern now.
