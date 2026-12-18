#!/bin/bash
# Renders every line of render-set.tsv through Capture One, then converts the results into assets/img/.
# Usage: tools/render.sh [stem-regex]     e.g. tools/render.sh '^scene-03-(after|kodak)'
set -euo pipefail
cd "$(dirname "$0")"

STYLES="$HOME/Library/Application Support/Capture One/Styles"
LAYERED="$STYLES/Capture One Film Simulations Layered"   # read only, never written
TEMP="$STYLES/_Render Temp"                              # uniquely named copies, removed after a successful run
OUT="${OUT:-$HOME/Documents/Developer/Capture One Film Sims Projects/site-renders}"
RECIPE="${RECIPE:-Site Render}"
FILTER="${1:-.}"

mkdir -p "$OUT" "$TEMP"
lines=$(grep -v '^#' render-set.tsv | awk -F'\t' -v f="$FILTER" 'NF>=2 && $1 ~ f')
[ -n "$lines" ] || { echo "No lines in render-set.tsv match '$FILTER'"; exit 1; }

# Capture One applies styles by name and ~70 styles share the name "01 Base",
# so each style we need gets a unique copy: "RT <path>" with a fresh UUID.
# "+" becomes "p" so "04 +" and "05 ++" keep distinct names without a trailing space.
rt_name() { s="RT ${1//\// - }"; echo "${s//+/p}" | tr -cd 'A-Za-z0-9 ()-'; }
echo "$lines" | cut -f3 | tr '|' '\n' | grep . | sort -u | while IFS= read -r s; do
  src="$LAYERED/$s.costyle"; [ -f "$src" ] || { echo "Missing style: $s"; exit 1; }
  n=$(rt_name "$s")
  # Only the style's own Name/UUID (inside <SL>); layer names stay as published.
  sed -E "1,/<\/SL>/{s|K=\"Name\" V=\"[^\"]*\"|K=\"Name\" V=\"$n\"|;s|K=\"UUID\" V=\"[^\"]*\"|K=\"UUID\" V=\"$(uuidgen)\"|;}" "$src" > "$TEMP/$n.costyle"
done

missing=$(osascript -e 'tell application "Capture One" to get available styles' | tr ',' '\n' | sed 's/^ //' |
  { avail=$(cat); for f in "$TEMP"/*.costyle; do n=$(basename "$f" .costyle); grep -qxF "$n" <<<"$avail" || echo "$n"; done; })
if [ -n "$missing" ]; then
  echo "Capture One does not list these styles yet:"; echo "$missing"
  echo "Restart Capture One so it reads '$TEMP', reopen the session, and run this again."
  exit 1   # keep the temp folder so the restart picks it up
fi

while IFS=$'\t' read -r stem src styles; do
  names=""
  if [ -n "$styles" ]; then
    IFS='|' read -ra parts <<<"$styles"
    for p in "${parts[@]}"; do names+="${names:+|}$(rt_name "$p")"; done
  fi
  rm -f "$OUT/$stem.jpg"
  echo "→ $stem  ($src: ${styles:-unstyled})"
  layers=$(osascript render-one.applescript "$src" "$stem" "$names" "$RECIPE" "$OUT")
  echo "  layers: $layers"
  for _ in $(seq 600); do                       # wait up to 5 min for the processed file
    [ -s "$OUT/$stem.jpg" ] && { a=$(stat -f%z "$OUT/$stem.jpg"); sleep 1; [ "$a" = "$(stat -f%z "$OUT/$stem.jpg")" ] && break; }
    sleep 0.5
  done
  [ -s "$OUT/$stem.jpg" ] || { echo "Timed out waiting for $OUT/$stem.jpg"; exit 1; }
done <<<"$lines"

./convert.sh "$OUT" $(echo "$lines" | cut -f1)
rm -rf "$TEMP"   # only after a full run; a failed run keeps it so no restart is needed to retry
