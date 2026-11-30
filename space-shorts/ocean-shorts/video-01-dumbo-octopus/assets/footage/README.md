# assets/footage/ — manual drop-in

Video clips go here manually (not fetched by any script, except the one
initial download logged in `../CREDITS.md`). Naming convention: prefix
the file with a `footage.pattern` value from `config/timeline.mjs`.

**This video uses a SINGLE shared source file** for six of its seven
beats (`dumbo-ex1907-dumbo1.mp4`, pattern `dumbo`), cut into different
segments via each beat's `footage.trim: {start, end}` (seconds into the
source file) — not one file per beat, unlike the shelved pistol-shrimp
video. See `../../script.md` for what each beat needs and the open
content-mapping issues before setting any trim value.

**Crop framing:** scale-to-cover + center-crop into 1080x1920 by default,
same as the pistol-shrimp pipeline. **Confirmed NOT safe to assume here**
— a test crop at t=2.5s lost the octopus entirely (it drifts across the
widescreen frame rather than sitting centered). Use `footage.cropFocus:
{x, y}` per beat once trim points are chosen, and always re-check
`caption-still.mjs` output.

## Sourcing — NOAA Ocean Exploration (this video's actual fit)

Unlike pistol shrimp, dumbo octopus IS a deep-sea species directly
covered by NOAA Okeanos Explorer ROV footage — no Commons/CC fallback
needed here. Public domain, U.S. federal government work, no additional
permission needed. **Credit required in the video description**: see
`../CREDITS.md` for the verbatim line.

## Important — this source file is NOT raw ROV footage

Confirmed via a 12-frame contact sheet across the full 41.4s duration
plus a finer 1fps sheet of the first 12s: `dumbo-ex1907-dumbo1.mp4` is
NOAA's own pre-edited short, not raw dive footage. It has:
- burned-in captions/jokes ("Weird squishy ball?" / "Nope." / "Just a
  squishy dumbo octopus!") over roughly its first 9 seconds, and a
  "1,200 meters (3,940 feet) depth" caption around 13-15s — confirmed
  these SURVIVE our vertical crop (top-anchored text, crop only trims
  left/right);
- a branded NOAA end card in its final ~2-3 seconds — never trim into
  this;
- real swimming/gliding motion only in its first ~7 seconds; from ~8s
  onward the octopus is settled and essentially stationary on the sand
  for the rest of the clip.

Full detail and the 3 open decisions this creates:
`../../script.md`'s "Footage content review" section. **None of this
video's beats have a `footage.trim` set yet** — check-footage.mjs and
caption-still.mjs both refuse (⛔ "TRIM NOT SET") rather than guess a
frame from the shared file, and `curious-humor` additionally carries
`footage.decisionNeeded` since no amount of retrimming fixes its content
gap.

## Review discipline

Never assume a clip works from ffprobe stats alone — duration/resolution
being fine does not mean the CONTENT matches the script (this file is
the proof). After choosing trim points, run
`node ../../scripts/caption-still.mjs` and look at the actual composited
stills in `../../out/review/` before anything goes to `assemble.mjs`.
