# SFX credits

One line per sound-effect file used in any segment. Same rigor as the NASA
image credits and the vendored font's credits file
(PRODUCTION_STANDARDS.md — "License per file, not per site").

Format: `file — source — license — attribution string (verbatim, if the
license requires one) — used in`.

---

- `transition_rumble_v2.wav` — **originally synthesized** (ffmpeg
  `anoisesrc` pink noise band-limited to 150–1400 Hz + a light 55 Hz
  sine for headphone body, enveloped; ~0.95 s; raw ≈ -20.6 LUFS) — no
  third-party source, no license obligation, no attribution required —
  used in: segment 1 (`what-actually-is-a-black-hole`), mixed at **-15 dB**
  under the VO at t≈5.25 s to mark the hard cut from the NASA cold-open
  footage to the procedural scene. Energy sits almost entirely in the
  phone-speaker-audible band; ~17 LU below the VO's integrated loudness.
- `transition_rumble_v1.wav` — superseded by v2 (v1 leaned on sub-bass
  that phone speakers can't reproduce). Kept for reference; not used.

  Note: the plan called for a Freesound.org CC0 sound here. Freesound's
  API/download requires an authenticated OAuth token, which this
  non-interactive build environment cannot obtain (HTTP 401). An original
  cue was synthesized instead — it carries no licensing risk and is fully
  tunable. To swap in a Freesound CC0 file later: drop the `.wav` in this
  folder, add its row above (with the uploader credit if CC-BY), and
  re-run `scripts/sfx.mjs` with the new `--clip` — no code change.
