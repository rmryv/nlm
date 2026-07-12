# xAI Grok Imagine API reference

Base URL `https://api.x.ai/v1`. Auth header on every call:
`Authorization: Bearer $XAI_API_KEY`.

The Imagine API launched January 2026 and moves fast. If a request is
rejected with an unknown-field or unknown-model error, re-check the live
docs at https://docs.x.ai (Imagine → image/video generation) before
retrying — parameter names below were verified July 2026.

## Image generation (synchronous)

```
POST /v1/images/generations
```

```json
{
  "model": "grok-imagine-image",
  "prompt": "…",
  "n": 1,
  "aspect_ratio": "16:9",
  "resolution": "1k",
  "response_format": "url"
}
```

- Models: `grok-imagine-image` (fast, default) and
  `grok-imagine-image-quality` (high fidelity — use for character
  reference stills and hero keyframes).
- `n`: up to 10 images per request.
- `aspect_ratio`: `1:1`, `16:9`, `9:16`, `4:3`, `3:4`, `3:2`, `2:3`,
  `2:1`, `1:2`, `19.5:9`, `9:19.5`, `20:9`, `9:20`, `auto`.
- `resolution`: `1k` (~1024px) or `2k` (~2048px); actual dimensions vary
  with aspect ratio.
- `response_format`: `url` or `b64_json`. Returned URLs are **temporary**
  — download immediately, never store the URL as the artifact.

Response: `{"data": [{"url": "…"}]}` (or `b64_json` field).

## Video generation (asynchronous)

```
POST /v1/videos/generations
```

```json
{
  "model": "grok-imagine-video",
  "prompt": "…",
  "duration": 10,
  "aspect_ratio": "16:9",
  "resolution": "720p",
  "image": {"url": "https://… or data:image/jpeg;base64,…"}
}
```

- `duration`: seconds, up to 10.
- `resolution`: `720p` is the current ceiling.
- `image` is optional — omit for text-to-video. For image-to-video the
  nested `url` accepts an https URL or a base64 `data:` URI (how the
  helper script sends local keyframes). The image is the first frame.
- Generated video includes **native audio**: ambience, sound effects, and
  lip-synced dialogue described in the prompt.

The POST returns immediately with a `request_id`. Poll:

```
GET /v1/videos/{request_id}
```

Response contains `status`; on completion status is `done` with a
temporary video URL and final duration. Poll every ~5s; typical
generation is 1–2 minutes. Download the mp4 immediately.

## Error recovery

| Symptom | Fix |
|---------|-----|
| 401 | `XAI_API_KEY` missing/invalid — stop and tell the user |
| 429 | Rate limited — back off (the scripts retry with exponential backoff) |
| Unknown model / field | API surface changed — check live docs, adjust script flags |
| `status: failed` on poll | Usually content moderation or an overloaded prompt — simplify the motion description, drop brand names/celebrity likeness, retry once or twice |
| Video URL 403/expired | URL lapsed before download — re-poll the request_id; if gone, regenerate |
| Data-URI image rejected | Fall back to `response_format b64_json` keyframe re-encode at lower quality (smaller payload), or host the keyframe and pass an https URL |
