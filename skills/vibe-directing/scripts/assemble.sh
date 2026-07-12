#!/usr/bin/env bash
# Assemble ordered clips into one movie: normalize every clip to a common
# format (720p, 24fps, stereo AAC, silent track added if a clip has no
# audio), then concatenate. Optionally crossfade and/or duck a music bed
# under the native audio.
#
# Usage: assemble.sh -l cutlist.txt -o final.mp4 [-M music.mp3] [-x fade]
#   -l  cutlist: one clip path per line, in play order ('#' comments ok)
#   -o  output mp4 (required)
#   -M  music file mixed quietly under the clips' native audio
#   -x  fade — 0.5s crossfades between clips (default: hard cuts)
#
# Requires: ffmpeg, ffprobe.
set -euo pipefail

LIST=""
OUT=""
MUSIC=""
XFADE=""
W=1280 H=720 FPS=24 FADE_D=0.5

while getopts "l:o:M:x:" opt; do
  case "$opt" in
    l) LIST="$OPTARG" ;;
    o) OUT="$OPTARG" ;;
    M) MUSIC="$OPTARG" ;;
    x) XFADE="$OPTARG" ;;
    *) exit 2 ;;
  esac
done

[ -n "$LIST" ] && [ -n "$OUT" ] || { echo "usage: $0 -l cutlist.txt -o final.mp4 [-M music] [-x fade]" >&2; exit 2; }
[ -f "$LIST" ] || { echo "error: cutlist not found: $LIST" >&2; exit 1; }

mapfile -t CLIPS < <(grep -v '^\s*#' "$LIST" | grep -v '^\s*$')
[ "${#CLIPS[@]}" -ge 1 ] || { echo "error: cutlist is empty" >&2; exit 1; }
for c in "${CLIPS[@]}"; do
  [ -f "$c" ] || { echo "error: missing clip: $c" >&2; exit 1; }
done

work=$(mktemp -d "${TMPDIR:-/tmp}/assemble.XXXXXX")
trap 'rm -rf "$work"' EXIT

echo "normalizing ${#CLIPS[@]} clips..."
i=0
for c in "${CLIPS[@]}"; do
  n=$(printf '%03d' "$i")
  has_audio=$(ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$c" | head -1)
  if [ -n "$has_audio" ]; then
    ffmpeg -v error -y -i "$c" \
      -vf "scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,fps=${FPS},format=yuv420p" \
      -c:v libx264 -preset medium -crf 18 -c:a aac -ar 48000 -ac 2 \
      "$work/$n.mp4"
  else
    ffmpeg -v error -y -i "$c" -f lavfi -i anullsrc=r=48000:cl=stereo \
      -vf "scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,fps=${FPS},format=yuv420p" \
      -c:v libx264 -preset medium -crf 18 -c:a aac -ar 48000 -ac 2 \
      -shortest -map 0:v:0 -map 1:a:0 "$work/$n.mp4"
  fi
  i=$((i + 1))
done

if [ "$XFADE" = "fade" ] && [ "${#CLIPS[@]}" -gt 1 ]; then
  echo "concatenating with ${FADE_D}s crossfades..."
  inputs=()
  for f in "$work"/*.mp4; do inputs+=(-i "$f"); done
  n=${#CLIPS[@]}
  filter=""
  # Chain xfade/acrossfade pairwise; offsets accumulate as durations minus fades.
  offset=0
  prev_v="[0:v]" prev_a="[0:a]"
  for ((k = 1; k < n; k++)); do
    d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$work/$(printf '%03d' $((k - 1))).mp4")
    offset=$(awk -v o="$offset" -v d="$d" -v f="$FADE_D" 'BEGIN{printf "%.3f", o + d - f}')
    out_v="[v$k]" out_a="[a$k]"
    filter+="${prev_v}[$k:v]xfade=transition=fade:duration=${FADE_D}:offset=${offset}${out_v};"
    filter+="${prev_a}[$k:a]acrossfade=d=${FADE_D}${out_a};"
    prev_v="$out_v" prev_a="$out_a"
  done
  filter=${filter%;}
  ffmpeg -v error -y "${inputs[@]}" -filter_complex "$filter" \
    -map "$prev_v" -map "$prev_a" \
    -c:v libx264 -preset medium -crf 18 -c:a aac "$work/cut.mp4"
else
  echo "concatenating with hard cuts..."
  for f in "$work"/*.mp4; do printf "file '%s'\n" "$f"; done > "$work/concat.txt"
  ffmpeg -v error -y -f concat -safe 0 -i "$work/concat.txt" -c copy "$work/cut.mp4"
fi

if [ -n "$MUSIC" ]; then
  [ -f "$MUSIC" ] || { echo "error: music file not found: $MUSIC" >&2; exit 1; }
  echo "mixing music bed..."
  ffmpeg -v error -y -i "$work/cut.mp4" -stream_loop -1 -i "$MUSIC" \
    -filter_complex "[1:a]volume=0.25[m];[0:a][m]amix=inputs=2:duration=first:dropout_transition=2[a]" \
    -map 0:v -map "[a]" -c:v copy -c:a aac -shortest "$OUT"
else
  mv "$work/cut.mp4" "$OUT"
fi

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT")
echo "wrote $OUT (${dur%.*}s, ${#CLIPS[@]} clips)"
