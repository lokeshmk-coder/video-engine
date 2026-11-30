# Video 2 — "Anglerfish"

Second video of the **Deep Ocean** vertical. Hybrid build: real NOAA
footage for most beats, plus a small abstract 3D-illustrative segment
(reusing the Space vertical's Three.js rig) for `payoff`'s fusion fact
and `button`'s callback — same real-footage editing pipeline as video 1
(`ffmpeg` + Playwright caption cards + ElevenLabs narration), reusing
its proven shared scripts directly (`common.mjs`, `render-card.mjs`,
`check-footage.mjs`, `caption-still.mjs`, `assemble.mjs`, `tts.mjs` —
including the `freezeTail`/`kenBurnsFragment` mechanism and the
overrun-detection check built while finishing video 1). See
[`../README.md`](../README.md) for the vertical's tone/brand context.

**Status: ASSEMBLED — `out/final/anglerfish-final.mp4` (34.03s).
Awaiting your watch-through sign-off.** See the checklist below for
what's still open after that (thumbnail, description).

## Why a hybrid build

The script's hook fact (male ceratioid anglerfish fusing permanently
into the female) is real, but doesn't apply to the species we have real
footage of. `payoff` is abstract 3D illustration, explicitly scoped to
"deep-sea relatives" (not the fish shown elsewhere), and
`grounding-cut`'s line is the explicit bridge: *"Not every anglerfish
does this — but they're all built the same way."* **This distinction is
load-bearing — see script.md's CRITICAL ACCURACY CONSTRAINT before
touching any of hook/payoff/grounding-cut.**

**Revision note:** `hook` originally used the same 3D glow-merge as
`payoff`, but review found it had no actual fish in frame and read as
weak. `hook` is now real footage ("Meet the anglerfish.") and `payoff`
alone carries the full illustrative arc — see script.md/rig3d/README.md
for the full before/after.

## What this is

- **Script (locked):** [`script.md`](script.md) — beat-by-beat VO, the
  full source-footage content map, the accuracy constraint, and the
  hook/payoff revision.
- **Machine-readable timeline:** [`config/timeline.mjs`](config/timeline.mjs)
  — VO/captions/trims/3D assets all locked; `node scripts/check-footage.mjs`
  passes clean.
- **Real footage:** ONE NOAA clip,
  `assets/footage/anglerfish-dive12-hd.mp4`, plus a still pulled from it
  for `hook` (`assets/stills/hook-anglerfish.jpg`). See
  [`assets/CREDITS.md`](assets/CREDITS.md).
- **3D segment:** [`rig3d/README.md`](rig3d/README.md) — approach, and
  the built `glow-payoff.mp4`/`glow-button.mp4` assets, re-rendered
  against measured VO both times the script changed.
- **Narration:** `audio/vo.wav`, `config/timeline.timing.json` (measured
  durations, not targets).
- **Final video:** `out/final/anglerfish-final.mp4` — 1080x1920, 30fps,
  H.264/AAC, 34.03s, verified no A/V drift, no audio clipping.

## Licensing

NOAA Ocean Exploration, public domain, U.S. federal government work.
Credit required in the description: **"NOAA Ocean Exploration, 2019
Southeastern U.S. Deep-sea Exploration"** — see `assets/CREDITS.md`. The
3D segment needs no external credit (built from the existing in-house
Three.js rig).

## Footage check — done, trims locked

Downloaded the HD version (1280x720 — noted, not full 1080p, but the
higher ~8Mbps bitrate holds detail well) and probed: 63.25s, 29.97fps,
H.264+AAC. **Not raw ROV footage** — NOAA's own edited short with a
6-second intro bumper, a "Schaefer's Anglerfish" name-label caption
(~7-9s), and a credit overlay (~54-59.3s) faded in over the *continuing*
live footage (not a cut to black, unlike video 1's dumbo clip) — clean
footage resumes after and runs to a gentle fade-out at ~62.7s. Full
content map in `script.md`.

**Content-match finding (confirmed, not a problem):** sampled the clip's
"leg-like fins" shot at 1s resolution and found **no continuous walking
motion** — the fish is stationary. `grounding-cut` ("Sit. Wait. Lure.")
and `curious-humor` ("Zero chasing... just vibes") are both explicitly
about the fish NOT moving, so the static footage suits the script well.
**You confirmed this reading is correct — no VO rewrite needed.**

**Caption-bleed re-check (10fps sampling, done before locking trims):**
both proposed windows bled further than the original ~1s-resolution scan
assumed — `grounding-cut`'s name-label caption doesn't clear until
~11.7s (not ~9s), `curious-fact`'s credit overlay starts fading in at
~53.7s (not ~54s), and `curious-humor`'s window is tighter on both ends
(59.6-62.5s, not 59.4-62.6s). All trims below are corrected for this.
Full before/after table in `script.md`.

## Footage mapping — LOCKED

| Beat | Source window | Mechanism |
|---|---|---|
| `hook` | 52.0s (still, same window as `curious-fact`) | Ken-Burns still — real fish, replaces the old abstract glow. |
| `grounding-cut` | 11.8-20.0s (measured 6.22s used) | Plain trim — ~11.5s of clean buffer past this if VO overruns. |
| `curious-fact` | 49.5-53.6s (4.1s) | `freezeTail` @ 53.6s (added proactively — window is tighter than the target). |
| `curious-humor` | 59.6-62.5s (2.9s) | `freezeTail` @ 62.5s (per your instruction — this window was already known-tight). |
| `button` | 3D callback, not real footage | Source clip has nothing usable left after 62.6s. |

## 3D segment — BUILT (payoff/button)

See `rig3d/README.md` for the full writeup and revision history.
Direction approved, then promoted to a production scene: framing/clipping
fixed, background point-glow field dropped, real-seconds timing added.
`payoff` now carries the entire separate→approach→merge→hold arc alone
(re-authored after `hook` moved to real footage), rendered as
`glow-payoff.mp4` (7.8s, measured VO 6.27s) and `glow-button.mp4` (5.2s
steady-state loop, measured VO 4.69s) — both frame-matched at their
handoff and verified inside the full assembled video.

## Assembly — done, verified

`out/final/anglerfish-final.mp4`: 34.03s video / 34.03s audio (matched,
no drift), 30fps, 1080x1920, no clipping (-4.3dB peak). Checked every
beat-cut boundary and both `freezeTail` seams by pulling stills, not
just trusting a clean exit code — all clean, including the hook→payoff
cut (real footage → abstract glow, the biggest visual jump in the video)
which reads as an intentional register shift, not a glitch.

## Stage-gate checklist

- [x] Fetch confirmed NOAA clip into `assets/footage/`, log in `CREDITS.md`.
- [x] Probe clip and inspect content (contact sheets across the full
      63.25s — intro bumper, name label, credit overlay, and the
      no-walking-motion finding all confirmed, not assumed).
- [x] Render a 3D concept direction check — approved.
- [x] Lock script text and footage mapping.
- [x] Confirm the "no walking motion, but fits the script anyway" reading.
- [x] Verify `cropFocus` per window by rendering the actual cover-crop.
- [x] Decide `button`'s treatment — 3D callback, not real footage.
- [x] Build the real 3D assets.
- [x] Lock `trim`/`freezeTail` per beat in `config/timeline.mjs`.
- [x] `node scripts/check-footage.mjs` — clean run.
- [x] `node scripts/caption-still.mjs` — every beat reviewed.
- [x] `node scripts/tts.mjs` — narration generated.
- [x] Revise `hook` to real footage after review; re-time `payoff`'s
      standalone 3D arc and re-render `glow-payoff.mp4`/`glow-button.mp4`.
- [x] `node scripts/assemble.mjs` — final MP4, verified.
- [ ] Your watch-through sign-off.
- [ ] Thumbnail (not started).
- [ ] Video description includes the NOAA credit line from `CREDITS.md`.
