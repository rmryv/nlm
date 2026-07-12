---
name: vibe-directing
description: "Turns a vibe — a one-line mood, scene, or story idea — into a complete cinematic short film using the xAI Grok Imagine APIs. Claude acts as writer, director, cinematographer, and editor: it develops the story, characters, and shot list, generates reference stills and keyframes with Grok image gen, animates each shot with Grok video gen, and assembles the final movie with ffmpeg."
when_to_use: "User wants to make a movie, film, short, trailer, or cinematic video from a description or vibe; mentions vibe directing, Grok Imagine, text-to-video, image-to-video, storyboards, shot lists, or stitching AI clips into a film."
allowed-tools: Bash(*), Read, Write, Glob, Grep
argument-hint: "[the vibe — a mood, scene, or story idea]"
---

# vibe-directing — a movie from a vibe

The user is the executive producer: they supply a vibe and taste feedback.
You are everyone else — screenwriter, director, DP, editor. Make bold,
specific creative choices; never ask the user to write prompts.

**Requirements:** `XAI_API_KEY` env var, `curl`, `jq`, `ffmpeg`.
Verify all three up front: `command -v curl jq ffmpeg && test -n "$XAI_API_KEY"`.

**Helper scripts** (in `scripts/` next to this file):
- `gen_image.sh -p "prompt" -o out.jpg [-a 16:9] [-r 1k|2k] [-m model]`
- `gen_video.sh -p "prompt" -o out.mp4 [-i keyframe.jpg] [-d 10] [-a 16:9]`
- `assemble.sh -l shotlist.txt -o final.mp4 [-M music.mp3] [-x fade]`

**References** (read when needed):
- `reference/xai-api.md` — endpoints, params, polling, error recovery
- `reference/cinematography.md` — shot vocabulary, prompt templates, consistency technique

## The pipeline

A 5-minute film is ~300 seconds ≈ **32–40 clips** of 8–10s each. Never
generate clips ad hoc — run the phases in order. Phases 1–3 are pure
writing (free, fast); generation money is only spent from Phase 4 on.

### Phase 0 — Intake
Take the vibe as given. Only ask if a hard fact is missing (target length
other than ~5 min, language, or hard content constraints). Default: 5
minutes, 16:9, 720p, dialogue sparse (video-native audio handles ambience
and short lines; there is no separate TTS).

### Phase 1 — Development
Create the project directory (kebab-case film title) with this layout:

```
<film-title>/
  production/   # all documents below
  stills/       # character & location reference images
  keyframes/    # one image per shot
  clips/        # one video per shot
  final/        # assembled cuts
```

Write `production/bible.md`: logline, 3-act synopsis, characters, world,
and the **style bible** — a single reusable style suffix (film stock,
palette, lighting, lens character) plus one canonical descriptor block per
character/location. These blocks are pasted **verbatim** into every later
prompt; they are the consistency mechanism. See cinematography reference.
Pick a stylized look (noir, anime, painterly, retro-future) over
photorealism — style hides continuity seams.

### Phase 2 — Screenplay
Write `production/screenplay.md`: scene-by-scene, each with location,
time, action, and any short dialogue lines (≤ 8 words each — the video
model lip-syncs short lines best).

### Phase 3 — Shot list
Write `production/shots.md`: a numbered table, one row per clip.

| # | Scene | Duration | Shot type & camera move | Action / dialogue | Audio |

Rules: every shot ≤ 10s; vary shot sizes (wide → medium → close rhythm);
plan cuts, not camera moves, for energy; open on an establishing wide;
end scenes on a held beat. Include title card and end card as shots.
Duration budget must sum to the target runtime.

### Phase 4 — Look development (first spend)
Generate 1–2 reference stills per character and key location into
`stills/` using `gen_image.sh` with the canonical descriptor + style
suffix. Regenerate until they match the bible — these anchor everything.

**Checkpoint:** show the user the stills and the shot list summary with
the generation budget (N images + M videos). Get a go before Phase 5.

### Phase 5 — Keyframes
For each shot, generate one keyframe image into `keyframes/NN.jpg`
(zero-padded shot number). Prompt = canonical character/location blocks +
shot-specific composition from the shot list + style suffix. Then build a
contact sheet and show it:

```bash
ffmpeg -y -pattern_type glob -i 'keyframes/*.jpg' \
  -filter_complex "scale=480:-1,tile=6x7:padding=6" contact-sheet.jpg
```

**Checkpoint:** the contact sheet IS the storyboard. Fix rejected frames,
then get a go — video generation is the expensive phase.

### Phase 6 — Principal photography
For each shot, animate its keyframe: `gen_video.sh -i keyframes/NN.jpg
-p "<motion + camera + audio prompt>" -d <duration> -o clips/NN.mp4`.
The prompt here describes **motion, camera move, dialogue, and sound**,
not appearance (the keyframe owns appearance). Run sequentially, logging
progress every few shots; expect ~1–2 min per clip. Review each clip's
existence and duration (`ffprobe`); regenerate failures at most twice,
then simplify the prompt.

### Phase 7 — Post
Write `final/cutlist.txt` (one clip path per line, in order) and run
`assemble.sh -l final/cutlist.txt -o final/<film-title>.mp4`. Use
`-x fade` for gentle material, plain cuts for energetic material. `-M`
mixes a user-supplied music bed under the native audio, if they have one.

### Phase 8 — Delivery
Deliver the final mp4 path, runtime (`ffprobe`), and the production docs.
Offer pickups: name a shot number and a new direction to reshoot just
that clip and re-assemble.

## Budget honesty

Before Phase 4, always state the estimate: a 5-minute film ≈ 40–60 image
generations and 32–40 ten-second video generations. Cost and rate limits
are the user's to accept — never silently burn a large batch, and never
skip the Phase 4/5 checkpoints on a first film. On reruns for the same
film, reuse everything already on disk; only regenerate what changed.

## Interpreting $ARGUMENTS

| Argument | Action |
|----------|--------|
| (empty) | Ask for the vibe in one question, then run the pipeline |
| a vibe / idea | Run the full pipeline from Phase 0 |
| a project dir | Resume: inspect which phase artifacts exist, continue from the first missing one |
| `pickup <shot#> <note>` | Reshoot one shot in an existing project, re-assemble |
| `trailer` | Same pipeline, ~60s budget (6–8 clips), punchier grammar |
