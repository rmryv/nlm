#!/usr/bin/env bash
# Generate one image with xAI Grok Imagine and save it to a file.
#
# Usage: gen_image.sh -p "prompt" -o out.jpg [-m model] [-a aspect] [-r res]
#   -p  prompt text (required)
#   -o  output file (required)
#   -m  model: grok-imagine-image (default) | grok-imagine-image-quality
#   -a  aspect ratio (default 16:9)
#   -r  resolution: 1k (default) | 2k
#
# Requires: XAI_API_KEY, curl, jq.
set -euo pipefail

MODEL="grok-imagine-image"
ASPECT="16:9"
RES="1k"
PROMPT=""
OUT=""

while getopts "p:o:m:a:r:" opt; do
  case "$opt" in
    p) PROMPT="$OPTARG" ;;
    o) OUT="$OPTARG" ;;
    m) MODEL="$OPTARG" ;;
    a) ASPECT="$OPTARG" ;;
    r) RES="$OPTARG" ;;
    *) exit 2 ;;
  esac
done

[ -n "$PROMPT" ] && [ -n "$OUT" ] || { echo "usage: $0 -p prompt -o out.jpg [-m model] [-a aspect] [-r res]" >&2; exit 2; }
[ -n "${XAI_API_KEY:-}" ] || { echo "error: XAI_API_KEY is not set" >&2; exit 1; }

body=$(jq -n --arg m "$MODEL" --arg p "$PROMPT" --arg a "$ASPECT" --arg r "$RES" \
  '{model:$m, prompt:$p, n:1, aspect_ratio:$a, resolution:$r, response_format:"url"}')

attempt=0
while :; do
  resp=$(curl -sS --max-time 180 -w '\n%{http_code}' \
    -X POST "https://api.x.ai/v1/images/generations" \
    -H "Authorization: Bearer $XAI_API_KEY" \
    -H "Content-Type: application/json" \
    -d "$body")
  code=${resp##*$'\n'}
  json=${resp%$'\n'*}
  if [ "$code" = "429" ] || [ "${code:0:1}" = "5" ]; then
    attempt=$((attempt + 1))
    [ "$attempt" -le 4 ] || { echo "error: giving up after $attempt attempts (HTTP $code): $json" >&2; exit 1; }
    sleep $((2 ** attempt))
    continue
  fi
  [ "$code" = "200" ] || { echo "error: HTTP $code: $json" >&2; exit 1; }
  break
done

url=$(jq -er '.data[0].url // empty' <<<"$json") || { echo "error: no image url in response: $json" >&2; exit 1; }
curl -sS --max-time 120 -o "$OUT" "$url"
echo "wrote $OUT"
