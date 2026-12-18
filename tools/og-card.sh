#!/bin/sh
# Builds assets/img/og-card.jpg (1200x630 link preview): scene 01 split before | after, title on a dark fade.
set -e
cd "$(dirname "$0")/.."
img=assets/img
magick \
  \( "$img/scene-01-before-1200.jpg" -gravity center -crop 1200x630+0+0 +repage +gravity -crop 600x630+0+0 +repage \) \
  \( "$img/scene-01-after-1200.jpg"  -gravity center -crop 1200x630+0+0 +repage +gravity -crop 600x630+600+0 +repage \) \
  +append \
  \( -size 1200x110 gradient:'rgba(0,0,0,0.55)-rgba(0,0,0,0)' \) -gravity north -compose over -composite \
  \( -size 1200x340 gradient:'rgba(0,0,0,0)-rgba(0,0,0,0.9)' \) -gravity south -compose over -composite \
  -fill white -draw 'rectangle 599,0 600,440' \
  -font Helvetica-Neue-Medium -gravity northwest -pointsize 20 -fill 'rgba(255,255,255,0.9)' \
    -annotate +32+28 'Capture One default' -gravity northeast -annotate +32+28 'Fortia SP' \
  -gravity southwest -font Helvetica-Neue-Bold -pointsize 64 -fill white -annotate +56+112 'Film Simulations Layered' \
  -font Helvetica-Neue -pointsize 30 -fill 'rgba(255,255,255,0.88)' \
    -annotate +58+60 '586 free film styles for Capture One · 73 stocks · open source' \
  -quality 85 -strip "$img/og-card.jpg"
