# Music engine record

The soundtrack is made by the `musical` engine at a fixed commit, run from a read-only snapshot. The engine's own repository is not modified.

| | |
|---|---|
| Engine repository | `musical` (local, outside this repo) |
| Commit | `02b5535` (`02b5535` is the last commit whose source loads; the later commit `94f5486` has syntax errors in `src/musical/audio/sources/winds.py`) |
| Engine version reported | 2.0.dev9, package 0.2.0.dev1 |
| Python | 3.13.15, the engine's own `.venv` (numpy 2.5.3, scipy 1.18.1, soundfile 0.14.0, mido 1.3.3) |
| Engine tests at `02b5535` | 1,279 passed, 5 failed. The 5 failures need git history or rendered release files that a source snapshot does not have. |

## Snapshot

```bash
# from offpage/reel; the engine repo is only read
mkdir -p .engine/musical-02b5535
git -C <path-to-musical> archive 02b5535 | tar -x -C .engine/musical-02b5535
```

The snapshot is git-ignored (`.engine/`). It is run with the engine's virtual environment and `PYTHONPATH` pointing at the snapshot, so the snapshot's source is what runs:

```bash
E="$PWD/.engine/musical-02b5535"
PYTHONPATH="$E/src" <path-to-musical>/.venv/Scripts/python.exe -c "import musical; print(musical.__file__)"   # -> .engine/musical-02b5535/src/...
```

Note: each render's `.wav.metadata.json` has a `git` block that describes the repository the command was run from (this one), not the engine. This file is the record of the engine commit.

## Presets

| File | sha256 |
|---|---|
| `presets/offpage-shenzhen-tension.toml` | `a99a5524a4c80863f6c3ccdeceaeea439e63f8319f3aab729fb2f763bb876bb5` |
| `presets/mass_bgm.toml` (unchanged copy of the engine's `presets/themes/mass_bgm.toml` at `02b5535`; the theme loader resolves `extends` in the preset's own folder) | `9c47003b644a9fbf80610804525ed4bf0121cf695bb6e06823c06784a28650c5` |

## Candidates

All three: seed 1, `--sample-free` (every sound synthesised by the engine; no samples), D phrygian (`hanumatodi`), 80 BPM, 6 bars = 18.0 s. Marked hits from the engine's timeline: 0.00 s, 6.00 s, 16.50 s (the logo hit, where the OFFPAGE outro starts). The candidates share notes and timing; each is a palette, which changes only instruments and levels.

```bash
PYTHONPATH="$E/src" <python> -m musical.cli.main theme --preset music/presets/offpage-shenzhen-tension.toml \
  --seed 1 --palette <clock|strings|pulse> --render --sample-free -o music/renders/candidates
```

| Candidate | Character | Integrated | True peak | Phone loss (300 Hz high-pass) | WAV sha256 |
|---|---|---|---|---|---|
| A `clock` | the clock tick leads; strings underneath | -14.18 LUFS | -2.05 dBTP | 3.78 dB | `2db6580ed44117b3fbfce35c3def77b5c1c8ce374ee29341831f38500e7f1a2e` |
| B `strings` | low-string figure and rising b2 tension lead | -13.99 LUFS | -2.05 dBTP | 3.30 dB | `1ed68e5c231349bb3810c55553c3a0971084dc4cdaeb88120ff3e02e5aa49568` |
| C `pulse` | darker: drone and taiko forward | -13.95 LUFS | -2.75 dBTP | 3.96 dB | `6ad554324cf89d55705e3481d77036b8640bb9db2fe6197aa45e7f6955ed1fd3` |

All three pass the preset's targets: -14 LUFS, true peak ≤ -2 dBTP, phone loss ≤ 4 dB. The ceiling is -2 dBTP, not -1, because AAC encoding raised a -1.0 dBTP master to -0.1 dBTP. In the AAC previews the peaks measure -1.8 (A), -2.0 (B) and -3.0 dBTP (C). Rendering the same command twice gave byte-identical WAVs (checked for A and B).

Listening page: `music/renders/candidates/index.html` (built with the engine's `scripts/theme_listening_page.py`).

**Selected:** none yet. The final render waits for the editor's choice.

## Narrated reels: beds fitted to the narration (2026-11-16)

The candidates above were for the superseded 18-second music-only cut. Narrated reels use `presets/now-tension.base.toml` (the same sound, key, tempo, rhythms, mix and palettes, with a -2 dBTP ceiling), and `scripts/fit-music.mjs` adds sections sized to a narration timing:

- the logo hit falls on the first beat at least 0.5 s after the last spoken word, and the outro starts there;
- the reel ends 1.5 s after the hit, on a frame;
- Pulse runs to the bar nearest the start of the "first" scene, Build to the bar nearest the last line, and Rise to the hit bar, with a gap from the hit that keeps only the hit's instruments; one empty tail bar is added when the outro runs past the hit bar.

Each fit writes `presets/now-tension-<reel>-<voice>.toml` (sha256 in the plan), `plans/<reel>-<voice>.json` (hit, end, sections, the narration's sha256, every render's sha256 and analysis) and renders seed 1, `--sample-free`, palettes clock, strings and pulse.

| Narrator audition | Spoken end | Hit | Reel | Sections (pulse / build / rise / tail) |
|---|---|---|---|---|
| alistair | 28.58 s | 29.25 s (bar 10, beat 4) | 30.767 s | 4 / 5 / 1 / 1 |
| george | 30.85 s | 31.50 s (bar 11, beat 3) | 33.000 s | 4 / 5 / 2 / 0 |
| max | 36.43 s | 37.50 s (bar 13, beat 3) | 39.000 s | 5 / 6 / 2 / 0 |

All nine renders hit -14 LUFS and true peak ≤ -2 dBTP (the alistair "pulse" bed reads 4.05 dB on the phone check against a 4.0 target; it sits under narration). After the narrator is approved, the bed is fitted once more to the frozen narration with the approved palette: the same preset, palette and seed, with only the bar counts changing if the timing changes.
