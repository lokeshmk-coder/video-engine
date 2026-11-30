# Script — "Dumbo Octopus" documentary (~4:00-4:20)

## Script — LOCKED, 10 segments (species-recap added)

| # | Segment | Visual | Measured VO |
|---|---|---|---|
| 1 | `cold-open` | Stepping Stones (16.1-26.0s of source) | 9.57s |
| 2 | `title-intro` | graphic-only (card TBD) | 6.27s |
| 3 | `arctic` | Hidden Ocean 2016 (5.2-35.5s + 1.74s freezeTail) | 32.04s |
| 4 | `map-transition-1` | graphic-only (card TBD) | 6.13s |
| 5 | `gulf-of-mexico` | Gulf 2014 (5.0-44.94s of the 5.0-91.5s window, SD) | 39.94s |
| 6 | `map-transition-2` | graphic-only (card TBD) | 3.25s |
| 7 | `stepping-stones` | Stepping Stones (32-62.88s of the 32-81s window) | 30.88s |
| 7.5 | `species-recap` (NEW) | 3-way montage: arctic-dumbo@15s, gulf2014@68s, stepping-stones@70s, ~4.69s each | 14.07s |
| 8 | `se-us-callback` | video-01's dumbo-ex1907-dumbo1.mp4 (24-37.5s) | 10.12s |
| 9 | `outro` | Sciensmith end card | 10.59s |

Full VO text and sentence-level `multiCaption` splits are in
`config/timeline.mjs` — not duplicated here to avoid the two drifting
out of sync.

**Runtime: 162.865s (~2:43) — ACCEPTED AS FINAL.** Target was a rough
pre-sourcing estimate, not a hard requirement; closing the remaining gap
would mean padding (the one thing avoided throughout this build) or a
full 5th-expedition sourcing pass for a runtime number alone. Confirmed
final and assembled.

## Reformat: 1080x1920 vertical → 1920x1080 landscape

Done to avoid YouTube's automatic Shorts classification of any
sub-3-minute 9:16 video. Duration/audio/timing are byte-for-byte
unchanged (162.865s) — only the visual template and canvas changed.

**Caption bar redesigned, not just stretched.** The vertical bar used a
percentage inset (`left:64/right:64`); copied onto 1920-wide it would
have produced a 1792px-wide ribbon — technically "88% of width" but a
long thin stretch, not how landscape subtitles read. Replaced with a
`max-width: 1300px` cap that sizes to its own content, centered with
real side margins. Verified against the actual shortest and longest
lines in the script (including species-recap's 4-sentence single card),
not placeholder text.

**Map graphic re-laid-out for the geography, not just rescaled.**
Vertical stacked the three sites top-to-bottom (natural for a tall
frame); landscape places them to roughly match real US geography —
Arctic upper-left (north), Gulf lower-middle (south), Atlantic mid-right
(east) — a south-then-east curve. **Caught a real bug in the direction
check**: the North Atlantic label ran off the right edge of the frame;
fixed by right-anchoring it to extend leftward from its pin.

**cropFocus needed zero changes — verified, not assumed.** All four
footage sources (1280x720, 640x360, 1920x1080, 1280x720) are exactly
16:9, matching the new 1920x1080 canvas exactly. `scaleCropFragment`'s
cover-scale lands on 1920x1080 with zero pixels to crop in either
dimension for every real-footage beat — confirmed by rendering an
actual frame through the real filter for each source, not just
computed from the numbers. This is the mechanical reverse of the
vertical cut, which had to crop into every 16:9 source to force it into
9:16.

## Final assembly & verification

`out/final/dumbo-documentary-final.mp4` — 162.865s video/audio (exact
match, no drift), 1080x1920, 30fps, H.264/AAC, no clipping (-4.6dB
peak), 58.8MB.

**One real bug found during verification, fixed before calling this
final:** `arctic`'s `freezeTail` branch (added this round to cover its
1.74s overrun) only ever checked for a single static `caption.card` —
it had no idea `multiCaption` cues existed, so the ENTIRE arctic
segment (32s) played in the assembled video with **zero captions**,
silently. Caught by checking the actual rendered output, not just
`caption-still.mjs` (which never exercises the freezeTail branch at
all — a gap in that script, noted but not fixed, since the real
assembled-video check is what actually matters here). Fixed by
splitting the cue list at the video/tail boundary (a cue straddling it,
which arctic had, gets clipped into a piece on each side rather than
dropped or duplicated whole) and feeding each half through the same
`applyMultiCaptionOverlay` used everywhere else. Re-assembled, verified
fixed — video and freezeTail segments both now show the correct cue at
every timestamp checked, and the freeze handoff itself is seamless (same
pose, same caption, no visible jump).

**Beat-transition stills — all clean after the fix:**
arctic→map-transition-1, map-transition-1→gulf-of-mexico,
gulf-of-mexico→map-transition-2, stepping-stones→species-recap (species
recap's own single card is present and correct — it's a short segment,
not multiCaption), both internal montage cuts inside species-recap
(arctic→gulf clip, gulf→stepping-stones clip), species-recap→se-us-callback,
se-us-callback→outro. No hard jumps, no missing captions, no black
frames.

**SD Gulf-of-Mexico vs. HD neighbors — checked at full 1080x1920, not
just a shrunk comparison.** It IS visibly softer than Arctic/Stepping
Stones: background rock texture reads mushy/low-detail rather than
crisp, some mild upscale blur on the octopus itself. Not jarring or
broken, though — the subject stays clearly readable, captions stay
crisp (they're rendered at full res, not upscaled), and it reads as
"older/different-camera archival footage" rather than a defect, which
is a defensible look for a documentary already mixing multiple
expeditions and years. Flagging the honest comparison rather than
calling it either a non-issue or a blocker — no NOAA HD version of this
clip exists, so there's no fix available short of a sharpen/upscale
pass, which wasn't asked for.

**Known non-blocking gaps** (carried over from before assembly, still
true): `title-intro`/`map-transition-1`/`-2` render as black + caption
bar (no title/map art composited yet); `caption-still.mjs`'s montage
review only ever showed item[0], not the full concat (the real
verification came from checking the assembled output directly, as
above).

### Fixes made this round (checked, not assumed)

- **`arctic` overran its footage window.** Adding the eating-behavior
  lines pushed measured VO to 32.04s against a 30.3s clean window
  (5.2-35.5s) — 1.74s past it, right into the fade-to-black/credit
  card. Fixed with a `freezeTail` (held frame at the exact 35.5s
  boundary, `assets/stills/arctic-tail.jpg`), same mechanism proven on
  the Shorts videos.
- **`species-recap`'s arctic montage pick isn't actually unused
  footage.** Once `arctic`'s freezeTail-covered segment spans the
  ENTIRE clean window, there's no genuinely fresh Arctic moment left for
  the recap — flagged rather than silently picked a timestamp and
  called it fresh. Gulf and Stepping Stones montage picks (68.0s and
  70.0s respectively) ARE genuinely unused by their own segments,
  confirmed against each one's actual measured duration.

## Voice & brand (locked, from the brief)

- Voice: ElevenLabs "Tony", voiceId `1OaX9RPWpMIJElNXQlIp` — pinned
  explicitly in `config/timeline.mjs`.
- Colors: teal `#0F6E8C`, orange `#F2994A`, ink `#1E293B`, warm paper `#F7F5F0`.
- Fonts: Bricolage Grotesque, Space Grotesk, Inter.

## Footage (sourced, content-mapped, ready — see `assets/CREDITS.md`)

| Expedition | File | Clean window(s) | Notes |
|---|---|---|---|
| Hidden Ocean 2016 (Arctic) | `arctic-dumbo-2016-hd.mp4` | 5.2-35.5s (~30.3s) | 1280x720 |
| Gulf of Mexico 2014 | `gulf2014-dumbo-sd.mp4` | 5.0-91.5s (~86.5s) | **640x360 SD only** — largest block, but lower-res than the other three; may need different scale/sharpen handling once it's actually composited |
| 2019 SE US | `dumbo-ex1907-dumbo1.mp4` | 15-19s and 24-37.5s | 1920x1080, reused from video-01 (not re-verified here) |
| 2021 Stepping Stones (*Cirrothauma magna*) | `stepping-stones-2021-dumbo.mp4` | 16-26s and 32-81s | 1280x720; 26-32s gap is a corner species-label, not a hard cut |

Oregon 2005 (VISIONS'05) is excluded — not cleared, see CREDITS.md §5.

## Map transition graphic — direction approved

`captions/cards/map-transition.html` — a 2D SVG scene (not Three.js, per
the brief), `window.setProgress(segment, t)`. First pass drew a
hand-simplified "North America" silhouette; the direction-check render
showed it just reads as an unrecognizable blob, not a map — worse than
no landmass at all for a documentary about real places. Replaced with
an honest schematic (a plain grid, no fake coastline) plus three labeled
pins (Arctic, Gulf of Mexico, North Atlantic) and a traveling dot that
draws the connecting line via `stroke-dashoffset` and follows it exactly
via `getPointAtLength`. Five check stills in `captions/cards/` (
`check-map-*.png`) — direction approved-pending your look, full ~10-15s
animated renders NOT built yet (waiting on this + the real script,
since segment durations may inform exact transition length).

## Multi-caption mechanism — built and validated on real audio

New capability (`scripts/lib/align-captions.mjs` +
`scripts/build-multi-captions.mjs`), needed because this documentary's
segments (30-85s of continuous narration) can't use one static caption
card the way the Shorts videos did.

**Approach used: (a) word-level forced alignment via whisper.cpp** —
found actually vendored (not just mentioned) at
`../../sciensmith-video-engine/tools/whisper/`, confirmed by running it,
same tool + technique as that project's own `.srt` generation
(`ARCHITECTURE.md` §5). The (b) proportional-duration fallback is also
implemented, but only as an automatic per-segment safety net if
alignment ever falls short of the expected word count — not the primary
method.

**Validated against real audio, not just unit-tested**: ran it on
video-02's already-synthesized `grounding-cut.wav` (real Tony-voiced
audio, known ground-truth text: *"Not every anglerfish does this — but
they're all built the same way. Sit. Wait. Lure."*) at zero additional
TTS cost. First attempt returned the `hybrid` fallback method; found why
by inspecting whisper's raw word list — a standalone em dash in the
ground-truth text was being counted as its own "word" for matching
purposes, but whisper's transcript never produces a dash as its own
token, which desynced every sentence after it by one word. Fixed by
excluding pure-punctuation tokens from the ground-truth word count.
Re-ran, got clean forced-alignment results:

| Cue | Start | End |
|---|---|---|
| "Not every anglerfish does this — but they're all built the same way." | 0.13s | 3.84s |
| "Sit." | 3.84s | 4.55s |
| "Wait." | 4.55s | 5.45s |
| "Lure." | 5.45s | 6.22s (snapped to the clip's measured 6.223s) |

These boundaries match whisper's own raw per-word timestamps exactly —
this is real forced alignment output, not a synthetic demo.

**Re-run after this round's additions** on all three long segments —
all three STILL used pure `whisper` forced alignment, no fallback
needed, confirming the mechanism holds on longer/changed text, not just
the original shorter version.

**Gulf of Mexico segment's cues (measured VO: 39.94s, now 9 cues with
the two new sentences appended):**

| # | Window | Text |
|---|---|---|
| 0 | 0.12-4.27s | "This one's been nicknamed the 'croissant octopus' — because of this." |
| 1 | 4.27-6.56s | "Its legs, coiled up like pastry." |
| 2 | 6.56-9.70s | "Nobody had ever documented this posture before." |
| 3 | 9.70-16.96s | "Scientists still aren't entirely sure why it does this — maybe resting, maybe conserving energy a mile below the surface." |
| 4 | 16.96-20.67s | "What we do know: dumbo octopuses have almost no muscle." |
| 5 | 20.67-23.44s | "Their bodies are closer to jelly than flesh." |
| 6 | 23.44-29.04s | "Every movement here is slow, deliberate, and cheap — because down here, calories are precious." |
| 7 | 29.16-31.36s | "Those fins aren't just for swimming, either." |
| 8 | 31.36-39.94s | "The fingerlike cirri lining their arms help them feel for prey in total darkness — this animal has never once seen daylight, and never needs to." |

Cue 8's end (39.94s) snaps exactly to the beat's measured duration —
confirms the last-cue-snapping fix (corrected in the previous round)
holds on this new, longer text.

Sample composited still from the earlier (unchanged) cue 0:
`out/review/gulf-of-mexico-cue0-sample.png` — the coiled-arm "croissant"
posture is visible in-frame right as that line plays.

## Also checked, confirmed not usable

2023 Shakedown+EXPRESS's "eight octopus videos" — all eight are
incirrate, none are dumbo octopuses. Excluded. Full detail in
`assets/CREDITS.md` §6.

## Landscape re-verification (after the 16:9 reformat)

`out/final/dumbo-documentary-final.mp4`: 1920x1080, 30fps, H.264/AAC,
162.865s video/audio (exact match — unchanged from the vertical cut, as
expected since only visuals changed), no clipping (-4.6dB peak), 53.8MB.

**All beat transitions re-checked, all clean**: arctic freezeTail
handoff (seamless, same caption on both sides — the multi-caption fix
from the vertical round holds correctly in landscape too),
arctic→map-transition-1, map-transition-1→gulf-of-mexico,
gulf-of-mexico→map-transition-2, stepping-stones→species-recap, both
internal montage cuts inside species-recap, species-recap→se-us-callback,
se-us-callback→outro. No black-frame surprises, no missing captions,
no dropped cues.

**Gulf-of-Mexico SD upscale, re-checked at full 1920x1080.** Now a 3.0x
upscale (was ~5.3x in the vertical cut, which had to blow the 640px
source up further before cropping the width back down — landscape
needs less aggressive scaling since no crop is involved at all). Still
visibly softer than the three HD sources side by side, but reads as
"archival lower-res footage," not broken — same honest read as before,
if anything a slightly better upscale ratio than the vertical version
had.

## Closing the black-screen gap (title-intro / map-transition-1 / -2)

The map graphic was direction-approved but never actually composited as
these three beats' background — they rendered as plain black + caption
bar. Fixed:

- **title-intro**: static still (`assets/stills/title-map.jpg`), no
  traveling-dot animation since nothing is transitioning yet. Rendered
  both candidates asked for — all-three-pins-lit vs. arctic-pin-only —
  and picked all-three: the line ("not one animal... scattered across
  the deep sea") is about the whole family across every site, not a
  single starting point, so arctic-only undersold it.
- **map-transition-1 / -2**: full animated clips
  (`assets/footage/map-arctic-gulf.mp4`, `map-gulf-atlantic.mp4`), built
  via a new `captions/cards/render-map-clip.mjs` (same frame-per-frame
  Playwright+ffmpeg approach as every other rendered asset in this
  project) at each beat's EXACT measured duration — 6.130083s and
  3.250813s. The direction-check pass had only ever produced short
  comparison stills, never a duration-matched clip, so this was a real
  gap to close, not just a re-render.

**Two real bugs found while wiring this in, both fixed before
re-assembling:**

1. **The caption bar was effectively invisible against the map.**
   `rgba(30,41,59,0.78)` reads fine as a dark overlay on bright/varied
   footage, but the map's own background is `#1E293B` — nearly
   identical — so the bar's edges vanished entirely; text was still
   legible but no longer read as a distinct floating card. Fixed with a
   faint `1px solid rgba(247,245,240,0.14)` border, universal (doesn't
   hurt the look over real footage either).
2. **The Gulf of Mexico pin/label collided with the caption bar.**
   Found by rendering the actual composite, not the bare map: the pin
   sat at y=800 of 1080, directly in the caption-bar zone (bottom
   ~90-250px) — its label ran straight through the caption text on
   both `title-intro` and `map-transition-1`. Fixed by moving the pin
   to y=620 (clear of that zone with real margin) and adjusting the
   connecting curves to match — still reads as the same south-then-east
   shape, just a shallower dip.

**Re-verified after both fixes**: pulled frames from the middle of all
three previously-black beats (now showing the map correctly) plus every
transition in and out of them (title-intro→arctic, arctic→map-transition-1
→gulf-of-mexico, gulf-of-mexico→map-transition-2→stepping-stones) — no
black frames anywhere, captions legible with clear edge definition
against the map, Gulf pin/label no longer overlaps anything. ffprobe:
1920x1080, 162.865s (audio duration unchanged, confirming this pass
only touched visuals).
