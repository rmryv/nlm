# HeyGen browser video pipeline

Creates HeyGen avatar videos through the **web interface** (which is covered
by the plan's unlimited 30-minute video creation) instead of the HeyGen API
(which bills separate credits). The voiceover is generated first with the
**ElevenLabs API**, then uploaded into the HeyGen editor as an audio script.

```
script.txt ──ElevenLabs TTS──▶ voice.mp3 ──Playwright drives app.heygen.com──▶ video.mp4
```

## Setup

```bash
cd tools/heygen
npm install          # installs playwright (browsers are pre-installed in this env)
cp .env.example .env # then fill in the values
```

You need two credentials in `.env`:

1. **`ELEVENLABS_API_KEY`** — from https://elevenlabs.io/app/settings/api-keys.
   Optionally set `ELEVENLABS_VOICE_ID` (default is the "Rachel" voice).

2. **HeyGen session cookies** — the browser automation reuses your logged-in
   web session, so no HeyGen API key (and no API credits) are involved:
   - Log in to https://app.heygen.com in your browser.
   - Export cookies with the [Cookie-Editor](https://cookie-editor.com/)
     extension (Export → JSON) while on an app.heygen.com tab.
   - Save the export as `tools/heygen/heygen-cookies.json` (gitignored).
   - Netscape `cookies.txt` and a raw `Cookie:` header string also work.

Verify both before a full run:

```bash
npm run doctor
```

## Usage

Full pipeline (script text → voiceover → rendered MP4 in `output/`):

```bash
node src/pipeline.mjs myscript.txt --title "Episode 1" --avatar "Abhishek"
```

Or run the stages separately:

```bash
node src/tts.mjs myscript.txt -o output/voice.mp3
node src/create-video.mjs output/voice.mp3 --title "Episode 1" --avatar "Abhishek"
```

- `--avatar` matches the avatar's display name in the HeyGen editor's avatar
  panel; omit it (or leave `HEYGEN_AVATAR_NAME` empty) to keep the editor's
  default avatar.
- Long scripts are chunked at sentence boundaries for TTS and stitched back
  into one MP3, so 20–30-minute voiceovers work fine.
- Rendering long videos takes a while; the wait limit is
  `HEYGEN_RENDER_TIMEOUT_MIN` (default 180 minutes). The script polls the
  projects page once a minute and downloads the MP4 when the render finishes.

## When HeyGen changes its UI

The automation clicks by visible text/roles and tries several candidates per
step, but HeyGen ships UI changes often. Every step saves a screenshot to
`output/debug/`; if a run fails with `Could not find UI element for step
"..."`, look at the last screenshots to see what the page actually showed and
adjust the candidate locators for that step in `src/create-video.mjs`.

## Notes

- Session cookies expire after a few weeks (or on logout) — re-export when
  `npm run doctor` reports a login redirect.
- Cookies, `.env`, and everything in `output/` are gitignored; never commit
  them.
