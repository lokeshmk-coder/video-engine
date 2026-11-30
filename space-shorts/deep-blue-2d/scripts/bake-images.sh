#!/usr/bin/env bash
# Bakes the duotone treatments OFFLINE, once, into plain image files —
# see index.html's PERFORMANCE fix comment for why (a live SVG duotone
# filter on a large <img>, re-evaluated every render frame, was the
# single biggest cost in this project's render — ~10s/frame, and glitch-
# burst frames with 8 filtered clones blew past Playwright's screenshot
# timeout entirely).
#
# Re-run this only if assets/kasparov-orig.jpg or assets/deep-blue-
# cabinet.jpg change, or the --ink/--paper/--term CSS variables (index.html)
# change. Requires ffmpeg (uses the project's ffmpeg-static binary).
#
# Duotone math: out_c = shadow_c + (highlight_c - shadow_c) * gray/255,
# implemented as format=gray (collapse to luma) -> format=rgb24 (replicate
# to 3 channels) -> curves (linear 2-point remap per channel, 0/1 input
# range) — the exact same shadow->highlight linear mapping the old SVG
# feComponentTransfer table did, just computed once instead of per frame.
#   --ink   #07080a -> (0.0275, 0.0314, 0.0392)
#   --paper #efe6d2 -> (0.9373, 0.9020, 0.8235)
#   --term  #39ff88 * 0.7 -> (0.1565, 0.7000, 0.3733)
set -euo pipefail
cd "$(dirname "$0")/../assets"
FF="$(node -e "console.log(require('../../node_modules/ffmpeg-static'))")"

# face-tight crop for the HOOK beat specifically: a 9:16 portrait region
# cropped from the FULL-RES original, centered on Kasparov's face at
# fraction (0.5, 0.333) within the crop — i.e. his eyes land at exactly
# y=640 (the frame's upper-third line) when this file is displayed via
# object-fit:cover in a 1080x1920 box. Face position (faceXFrac=0.53,
# faceYFrac=0.235 of the 5760x3840 original) was measured off a proof
# render — see js/scene.js's own header comment for that derivation.
"$FF" -y -hide_banner -loglevel error -i kasparov-orig.jpg \
  -vf "crop=1350:2400:2378:102,format=gray,format=rgb24,curves=r='0/0.0275 1/0.9373':g='0/0.0314 1/0.9020':b='0/0.0392 1/0.8235'" \
  -q:v 3 kasparov_paper_face.jpg

# wide/general-purpose duotone Kasparov (cold-open, reaction, etc — any
# beat using object-fit:cover on the whole photo, not the tight face
# anchor). Downsized to 1920x1280 first purely for file size/decode cost;
# duotone is baked in, so no runtime filter cost either way.
"$FF" -y -hide_banner -loglevel error -i kasparov-orig.jpg \
  -vf "scale=1920:1280,format=gray,format=rgb24,curves=r='0/0.0275 1/0.9373':g='0/0.0314 1/0.9020':b='0/0.0392 1/0.8235'" \
  -q:v 3 kasparov_paper_wide.jpg

# Deep Blue cabinet, term-green duotone (cold-open, collapse, resolution).
"$FF" -y -hide_banner -loglevel error -i deep-blue-cabinet.jpg \
  -vf "format=gray,format=rgb24,curves=r='0/0.0275 1/0.1565':g='0/0.0314 1/0.7':b='0/0.0392 1/0.3733'" \
  -q:v 3 deepblue_green.jpg

echo "baked: kasparov_paper_face.jpg, kasparov_paper_wide.jpg, deepblue_green.jpg"
