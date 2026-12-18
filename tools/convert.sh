#!/bin/bash
# Converts full-size renders into the site's image contract in assets/img/:
# centre crop to 3:2, <stem>-800.avif and -1600.avif (quality 60), <stem>-1200.jpg (quality 75),
# all metadata stripped except the colour profile.
# Usage: tools/convert.sh <render-dir> <stem>...
set -euo pipefail
src="$1"; shift
dst="$(cd "$(dirname "$0")/.." && pwd)/assets/img"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

for stem in "$@"; do
  in="$src/$stem.jpg"; [ -f "$in" ] || { echo "Missing render: $in"; exit 1; }
  w=$(sips -g pixelWidth "$in" | awk '/pixelWidth/{print $2}')
  h=$(sips -g pixelHeight "$in" | awk '/pixelHeight/{print $2}')
  cw=$w; ch=$h                                   # leave near-3:2 frames alone (rounding)
  if (( w * 2 - h * 3 > 3 )); then cw=$(( h * 3 / 2 )); elif (( h * 3 - w * 2 > 3 )); then ch=$(( w * 2 / 3 )); fi
  sips -c "$ch" "$cw" "$in" --out "$tmp/crop.jpg" >/dev/null   # sips crops around the centre
  for size in 800 1600; do
    sips --resampleWidth $size -s format avif -s formatOptions 60 "$tmp/crop.jpg" --out "$dst/$stem-$size.avif" >/dev/null
  done
  sips --resampleWidth 1200 -s format jpeg -s formatOptions 75 "$tmp/crop.jpg" --out "$dst/$stem-1200.jpg" >/dev/null
  exiftool -q -overwrite_original -all= --icc_profile:all "$dst/$stem-800.avif" "$dst/$stem-1600.avif" "$dst/$stem-1200.jpg"
  gps=$(exiftool -q -s3 -gps:all "$dst/$stem-1200.jpg" "$dst/$stem-1600.avif")
  [ -z "$gps" ] || { echo "GPS left in $stem"; exit 1; }
  echo "✓ $stem  (${w}x${h} → ${cw}x${ch})"
done
