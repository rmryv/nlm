#!/usr/bin/env bash
# Generate one video clip with xAI Grok Imagine (async: submit, poll, download).
#
# Usage: gen_video.sh -p "motion prompt" -o out.mp4 [-i keyframe] [-d secs] [-a aspect] [-r res] [-m model]
#   -p  motion/camera/audio prompt (required)
#   -o  output mp4 (required)
#   -i  first-frame image: local file (sent as data URI) or https URL
#   -d  duration seconds, max 10 (default 10)
#   -a  aspect ratio (default 16:9)
#   -r  resolution (default 720p)
#   -m  model (default grok-imagine-video)
#
# Requires: XAI_API_KEY, curl, jq. base64 needed for local -i files.
set -euo pipefail

MODEL="grok-imagine-video"
ASPECT="16:9"
RES="720p"
DUR=10
PROMPT=""
OUT=""
IMG=""

while getopts "p:o:i:d:a:r:m:" opt; do
  case "$opt" in
    p) PROMPT="$OPTARG" ;;
    o) OUT="$OPTARG" ;;
    i) IMG="$OPTARG" ;;
    d) DUR="$OPTARG" ;;
    a) ASPECT="$OPTARG" ;;
    r) RES="$OPTARG" ;;
    m) MODEL="$OPTARG" ;;
    *) exit 2 ;;
  esac
done

[ -n "$PROMPT" ] && [ -n "$OUT" ] || { echo "usage: $0 -p prompt -o out.mp4 [-i keyframe] [-d secs] [-a aspect] [-r res]" >&2; exit 2; }
[ -n "${XAI_API_KEY:-}" ] || { echo "error: XAI_API_KEY is not set" >&2; exit 1; }

body=$(jq -n --arg m "$MODEL" --arg p "$PROMPT" --arg a "$ASPECT" --arg r "$RES" --argjson d "$DUR" \
  '{model:$m, prompt:$p, duration:$d, aspect_ratio:$a, resolution:$r}')

if [ -n "$IMG" ]; then
  if [ -f "$IMG" ]; then
    case "$IMG" in
      *.png) mime="image/png" ;;
      *) mime="image/jpeg" ;;
    esac
    img_url="data:$mime;base64,$(base64 -w0 "$IMG" 2>/dev/null || base64 "$IMG" | tr -d '\n')"
  else
    img_url="$IMG"
  fi
  body=$(jq --arg u "$img_url" '.image = {url: $u}' <<<"$body")
fi

# Submit, with backoff on 429/5xx.
attempt=0
while :; do
  resp=$(curl -sS --max-time 120 -w '\n%{http_code}' \
    -X POST "https://api.x.ai/v1/videos/generations" \
    -H "Authorization: Bearer $XAI_API_KEY" \
    -H "Content-Type: application/json" \
    -d "$body")
  code=${resp##*$'\n'}
  json=${resp%$'\n'*}
  if [ "$code" = "429" ] || [ "${code:0:1}" = "5" ]; then
    attempt=$((attempt + 1))
    [ "$attempt" -le 4 ] || { echo "error: submit failed after $attempt attempts (HTTP $code): $json" >&2; exit 1; }
    sleep $((2 ** attempt))
    continue
  fi
  [ "$code" = "200" ] || { echo "error: submit HTTP $code: $json" >&2; exit 1; }
  break
done

req_id=$(jq -er '.request_id // .id // empty' <<<"$json") || { echo "error: no request id in response: $json" >&2; exit 1; }
echo "submitted $req_id, polling..."

# Poll up to 10 minutes.
deadline=$((SECONDS + 600))
while :; do
  [ "$SECONDS" -lt "$deadline" ] || { echo "error: timed out waiting for $req_id" >&2; exit 1; }
  sleep 5
  poll=$(curl -sS --max-time 60 \
    -H "Authorization: Bearer $XAI_API_KEY" \
    "https://api.x.ai/v1/videos/$req_id") || continue
  status=$(jq -r '.status // empty' <<<"$poll")
  case "$status" in
    done|succeeded|completed) break ;;
    failed|error|expired) echo "error: generation failed: $poll" >&2; exit 1 ;;
    *) ;; # pending/processing — keep polling
  esac
done

url=$(jq -er '.video.url // .url // .output.url // empty' <<<"$poll") \
  || { echo "error: no video url in final response: $poll" >&2; exit 1; }
curl -sS --max-time 300 -o "$OUT" "$url"
echo "wrote $OUT"
