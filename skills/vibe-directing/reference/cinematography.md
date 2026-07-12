# Cinematography & prompt craft

How to write prompts that read like a director's instructions instead of
a wish. Two different prompt jobs exist in the pipeline — don't mix them:

- **Keyframe prompts** (image gen) own *appearance*: who, where,
  composition, light, style.
- **Motion prompts** (video gen) own *change*: what moves, how the camera
  moves, what is heard. Appearance is already locked by the keyframe;
  restating it in the motion prompt causes drift.

## The consistency mechanism

Video models have no memory between shots. Consistency comes from three
habits, all defined once in `production/bible.md`:

1. **Canonical descriptor blocks.** One frozen sentence per character and
   location, specific enough to re-draw them: age, build, face shape,
   hair, exact wardrobe with colors, one distinguishing detail.
   > MAYA: a wiry woman in her 30s, close-cropped grey-streaked black
   > hair, monsoon-worn olive trench coat over a mustard kurta, a thin
   > scar through her left eyebrow.
   Paste verbatim into every keyframe prompt featuring them. Never
   paraphrase — paraphrase is drift.
2. **One style suffix**, appended to every image prompt:
   > …cinematic still, anamorphic 35mm, teal-and-sodium palette, wet
   > reflective surfaces, volumetric haze, film grain.
   Stylized looks (noir, anime, painterly, retro-future) mask identity
   wobble far better than photorealism.
3. **Image-to-video always.** Never text-to-video for story shots; the
   keyframe pins the look, the video model only has to move it.

## Shot vocabulary (use these words in prompts)

**Sizes:** extreme wide / establishing · wide · full · medium · medium
close-up · close-up · extreme close-up (detail) · insert (object).

**Angles:** eye level · low angle (power) · high angle (vulnerability) ·
overhead/top-down · dutch tilt (unease) · over-the-shoulder · POV.

**Camera moves** (one per shot, video models overdo more): static/locked
· slow push-in (rising tension) · pull-back (reveal/isolation) · pan ·
tilt · tracking/follow · crane up (scale, endings) · handheld sway
(documentary nerve) · orbit (awe, use once per film).

**Light:** golden hour backlight · hard noir key with venetian shadows ·
soft overcast · single practical source (lamp/neon/fire) · silhouette
against bright doorway · top-light interrogation · moonlit blue.

**Lens feel:** shallow depth of field, bokeh · deep focus · long-lens
compression · wide-lens distortion up close · anamorphic flare.

## Prompt templates

**Keyframe (image):**
> {SIZE} {ANGLE} of {CANONICAL CHARACTER BLOCK} {doing action} in
> {CANONICAL LOCATION BLOCK}, {light}, {lens feel}, {composition note —
> rule of thirds, leading lines, negative space}. {STYLE SUFFIX}

**Motion (video, with keyframe attached):**
> {Camera move}. {Subject action, one clear beat}. {Dialogue: NAME says
> "line" — ≤ 8 words}. Audio: {ambience, sfx, music feel}. {Pace: slow
> and held / quick and kinetic}.

One beat per clip. "She notices the photo and her expression hardens" is
one clip; add "then she runs out" and both halves fail.

## Editing grammar

- **Scene shape:** establish wide → work in medium → pay off close.
  Re-establish after any location change.
- **Pacing by tempo:** contemplative scenes 8–10s per shot; action 4–6s
  (generate 10s, trim in the cut — `assemble.sh` doesn't trim, so prefer
  planning true durations per shot).
- **Cut on motion** when possible: end shot A mid-gesture, start shot B
  completing it — hides model seams.
- **Transitions:** hard cuts by default; crossfade only for time passage
  or dream logic; fade-to-black between acts only.
- **Titles:** title card ≈ 4s near the front (after a cold-open shot
  beats opening on text); end card 5s. Generate cards as keyframes
  (typography described in the prompt) and animate with a subtle drift.

## Audio direction

The video model renders prompt-described sound natively. Every motion
prompt's Audio clause should name: room tone/ambience (rain on tin,
server-hall hum), one or two spot effects tied to the action, and the
music feel (droning synth pad, sparse piano). Keep dialogue lines short
and quoted; write accents/tone as description ("low, tired voice").
Consistent music language across a scene's shots keeps the score from
lurching at every cut; a user-supplied bed via `assemble.sh -M` smooths
it further.
