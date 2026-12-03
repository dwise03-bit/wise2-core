#!/usr/bin/env bash
set -euo pipefail
BASE=/home/dwise/wise2-clipper
[ "$#" -eq 3 ] || { echo 'Usage: clip.sh filename start_seconds duration_seconds' >&2; exit 2; }
NAME=$(basename -- "$1")
[[ "$NAME" =~ ^[A-Za-z0-9_.-]+$ ]] || exit 2
[[ "$2" =~ ^[0-9]+([.][0-9]+)?$ && "$3" =~ ^[0-9]+([.][0-9]+)?$ ]] || exit 2
awk -v n="$3" 'BEGIN{exit !(n>0 && n<=600)}' || { echo 'Duration must be 0-600 seconds' >&2; exit 2; }
IN="$BASE/input/$NAME"
[ -f "$IN" ] || { echo "Missing input: $IN" >&2; exit 2; }
OUT="$BASE/output/${NAME%.*}-clip-$(date +%Y%m%d-%H%M%S).mp4"
if ffmpeg -nostdin -hide_banner -loglevel error -f lavfi -i color=size=64x64:rate=1 -frames:v 1 -c:v h264_nvenc -gpu 0 -f null - >/dev/null 2>&1; then
  ENCODER=( -c:v h264_nvenc -gpu 0 -preset p4 -cq 22 -b:v 0 )
else
  ENCODER=( -c:v libx264 -preset veryfast -crf 21 )
fi
ffmpeg -nostdin -hide_banner -loglevel warning -y -ss "$2" -i "$IN" -t "$3" -map 0:v:0 -map 0:a? "${ENCODER[@]}" -c:a aac -movflags +faststart "$OUT"
echo "$OUT"
