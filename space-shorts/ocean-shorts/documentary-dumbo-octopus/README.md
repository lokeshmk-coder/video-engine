# Dumbo Octopus Documentary (~4:00-4:20)

Longer-form sibling to the Shorts folders in this vertical — sharing
`common.mjs`, `render-card.mjs`, `check-footage.mjs`, `caption-still.mjs`,
`assemble.mjs`, `tts.mjs`, and the `freezeTail`/`kenBurnsFragment`
mechanisms, copied in and adapted (not a shared package — same
convention as video-02 copying from video-01).

**Status: FINAL.** `out/final/dumbo-documentary-final.mp4` — 162.865s
(~2:43), 1920x1080, 30fps, H.264/AAC, no A/V drift, no clipping. The
black-screen gap on `title-intro`/`map-transition-1`/`-2` is closed —
the map graphic is now the real background for all three, not a
caption bar on black. Two real bugs found and fixed while wiring it in
(invisible caption bar against the map, a pin colliding with the
caption zone) — see script.md's "Closing the black-screen gap" section.

## What's done

- **Footage**: 4 confirmed sources downloaded and content-mapped in a
  prior sourcing pass (`assets/CREDITS.md`), ~189s of clean footage
  total across them.
- **Map transition graphic**: `captions/cards/map-transition.html` — 2D
  SVG (not Three.js), direction-checked and corrected (see `script.md`
  — the first pass's fake coastline didn't read as a map, replaced with
  an honest schematic). 5 check stills rendered; full animated versions
  not built yet.
- **Multi-caption mechanism** (new capability, needed because these
  segments run 30-85s of continuous narration, unlike the Shorts'
  one-card-per-beat): `scripts/lib/align-captions.mjs` +
  `scripts/build-multi-captions.mjs`, using whisper.cpp forced alignment
  (confirmed vendored in `../../sciensmith-video-engine/tools/whisper/`,
  same tool that project's own `.srt` pipeline uses). Validated against
  real already-synthesized audio from video-02 at zero extra TTS cost —
  found and fixed a real bug (em-dash tokens desyncing word-count
  matching) in the process. `assemble.mjs` extended to composite a
  chain of time-gated caption overlays per beat instead of one static
  card, when a beat has multi-caption cues.
- **Project scaffold**: `config/timeline.mjs` (empty `BEATS`, footage
  metadata pre-populated as reference comments), all shared scripts
  copied and adjusted.

## What's done since the script arrived

- All 9 `BEATS` populated in `config/timeline.mjs`, footage assigned,
  cold-open source chosen (Stepping Stones — see that beat's `note` for
  the full reasoning) and flagged.
- `node scripts/tts.mjs` run — all 9 measured (`config/timeline.timing.json`).
- `node scripts/check-footage.mjs` — clean pass after fixing one real
  overrun (cold-open's window was 0.57s too tight; widened to the full
  verified-clean block). Gulf of Mexico's SD resolution flags as
  below-usable — expected, already documented, no HD source exists.
- `node scripts/build-multi-captions.mjs` — real forced-alignment cues
  for `arctic`/`gulf-of-mexico`/`stepping-stones`, all via pure
  `whisper` method (no fallback needed). Found and fixed a second real
  bug in the process (see script.md).
- Sample composited still: `out/review/gulf-of-mexico-cue0-sample.png`.

## What's still open (cosmetic, not blocking — video is final)

- Gulf of Mexico is visibly softer than its HD neighbors (SD source,
  no HD version exists) — confirmed by direct full-resolution
  comparison during verification. Reads as "older/different-camera
  footage," not broken or jarring. See script.md's verification section.

## New mechanism this round: montage beats

`species-recap` needed several DIFFERENT source files in one beat
(three brief cuts from Arctic/Gulf/Stepping Stones), not one
pattern/trim like every other beat. Added `footage.montage` (array of
`{pattern, trim}`) support to `check-footage.mjs`, `assemble.mjs`
(`applyMontage`-equivalent inline in the beat loop — splits the beat's
measured duration evenly across items, builds one sub-clip per item,
concatenates, then overlays the beat's single caption card), and
`caption-still.mjs` (partial — item[0] only). No new footage sourcing;
reuses the same three already-verified files.
