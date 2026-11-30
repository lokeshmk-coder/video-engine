# 3D illustrative segment — payoff / button

**Status: BUILT and re-rendered against real measured VO.** `hook`
originally used this same segment but was replaced with real footage
after review found it had no actual fish in frame (see the top-level
`README.md` / `script.md` for that revision) — `payoff` now carries the
entire illustrative arc alone (separate → approach → merge → fused
hold), and `button` is a short callback to wherever that arc ends.

## Approach

Reuses Three.js itself (same version already a dependency in
`space-shorts/node_modules`) and the soft-glow technique from
`../../../rig/particle-burst.js` (radial-gradient canvas texture on a
sprite, additive blending) — **not** the full `rig.js`/GSAP/
`SR_renderFrame` engine. That engine is built for frame-exact capture
against a measured audio timeline across a whole scene; this is two
short abstract moments, and wiring them into that machinery would be
overbuilding exactly what the brief said not to do.

**Deliberately NOT literal fish shapes.** Two soft elongated glow forms —
warm paper (`#F7F5F0`, "male") and brand orange (`#F2994A`, "female") —
approach, overlap, and fade into a single steady teal glow
(`#0F6E8C`, the fused pair). No organs, no dissolve/anatomy imagery —
just light and color. Tone check against the brief's constraint: reads
as curious/wonder, not body-horror, on every frame checked.

## Files

- **`scene.html`** — the production scene. `window.configureTiming(approachSec, mergeSec)`
  sets the two phase boundaries in real seconds; `window.setProgressSeconds(tSec)`
  renders that instant — a pure function of time (no accumulated state),
  same "seekable" principle `rig.js` uses, without its machinery.
- **`render-clip.mjs`** — one-off Playwright+ffmpeg driver: captures one
  PNG per frame over a `[--start,--end]` window of a `configureTiming`'d
  timeline and muxes to MP4. Not part of `render-card.mjs`'s
  captions/cards pipeline.
- **`render-check-stills.mjs`** / `check-*.png`, **`render-test-stills.mjs`**
  / `test-*.png` — the framing/direction-check renders from before the
  scene was locked (kept for reference).

## Two fixes made vs. the original direction-check version

1. **Framing/clipping.** The direction-check version placed sprite
   centers near/past the edge of the visible camera frustum at maximum
   separation, which is what clipped the left/right edges. Fixed by
   increasing camera distance (12→16) and reducing sprite scale/separation
   — verified by rendering, not just computed.
2. **Background point-glow field — removed.** Confirmed it wasn't
   visibly contributing at this camera distance; dropped rather than
   carried forward unexamined.

## Revision history

**Pass 1 (hook+payoff shared one arc):** hook played "separate →
approaching", payoff continued "touch → merge → hold", split at the
hook/payoff beat boundary. Re-rendered once against `tts.mjs`'s first
measured durations (hook 6.36s, payoff 5.67s) when the original
TARGET-length renders (hook 4.0s) turned out too short and would have
looped back to separate glows mid-line.

**Pass 2 (current — hook removed from this segment):** hook was replaced
with real footage after review found the abstract version had no actual
fish on screen. `payoff` now has to carry the ENTIRE arc alone, scaled
to its own measured VO (6.27s for "Some of its deep-sea relatives take
romance further. The male fuses into the female. Permanently."):
`configureTiming(2.9, 2.5)` — approach 0-2.9s (roughly sentence 1),
merge 2.9-5.4s (sentence 2, "fuses into the female" lands on the actual
merge), hold 5.4s onward ("Permanently." lands on the settled glow).
Verified by rendering the internal arc at t=0/1.5/2.9/4.0/5.4/6.27 —
reads as separate → approaching → touching → merging → fused → held,
landing correctly within the beat's own runtime.

## Built assets (in `../assets/footage/`)

| File | Timeline window (this `configureTiming(2.9,2.5)` pass) | Length | Notes |
|---|---|---|---|
| `glow-payoff.mp4` | t=0-7.8s | 7.8s | Full standalone arc; measured payoff VO is 6.27s, so ~1.5s buffer past that. Fuses by t≈5.4s. |
| `glow-button.mp4` | t=6.0-11.2s | 5.2s | Steady-state callback only (well past the merge) — a clean 2-pulse-period loop (period 2.6s). First frame verified near-identical to `glow-payoff.mp4`'s actual cut frame (at its measured 6.27s), so the callback picks up in the same color/pulse state payoff left off in. |

Both: 1080x1920, 30fps, H.264. `glow-hook.mp4` no longer exists —
removed when hook moved to real footage.

## What still needs a pass (not a defect, expected at this stage)

- Framing/timing were checked at the scene level (Playwright screenshots,
  ffprobe on the rendered MP4s) and inside a full `assemble.mjs` render
  with the caption card and real audio — both checked clean this pass.
- If payoff's VO line changes again, this segment needs the same
  re-render treatment: measure the new duration, re-split
  approach/merge proportionally to the sentence structure, re-render
  both `glow-payoff.mp4` and `glow-button.mp4` together so their
  color/pulse phase still matches at the handoff.
