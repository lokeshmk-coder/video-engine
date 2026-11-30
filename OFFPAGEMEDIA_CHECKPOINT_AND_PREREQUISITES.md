# OFFPAGEMEDIA — Checkpoint File Lists, Backup Requirements and Prerequisites

Date: 2026-11-15. Read-only preparation. No commit, stage, install, download, move or delete was performed. The lists below were produced with `git diff --name-only` and `git ls-files --others --exclude-standard`, neither of which changes the working tree.

**Order of operations you have set:**

1. External backup destination supplied → full backup → verification passes.
2. You review and approve all seven file lists below.
3. Checkpoint commits are created.
4. Font download and dependency decisions are approved.
5. Implementation starts.

Nothing in steps 3 to 5 begins before step 1 is complete.

---

## Part A — Proposed checkpoint commits

### Summary

| # | Commit | Files | Approx. size |
|---|---|---|---|
| 1 | Rig v1: phone-series support, docs and ignore rules | 19 | under 0.3 MB |
| 2 | Rig v2 engine | 89 | 2.7 MB |
| 3 | Doodle engine and the Outlook episode | 20 | 0.4 MB |
| 4 | Phone and Hidden Tech episodes: configs, assets, footage records | 91 | 9 MB |
| 5 | Hiccups and own-voice Shorts | 14 | 3.5 MB |
| 6 | Music videos (The Ghost Composer) | 68 | 5.0 MB |
| 7 | OFFPAGEMEDIA planning documents | 7 | under 0.2 MB |
| — | Left untracked on purpose | 3 | 11.3 MB |
| | **Total outstanding** | **311** | |

The total is 12 modified files plus 299 untracked files (298 before this document was added).

### Checks run on these lists

| Check | Result |
|---|---|
| Secrets scan of every text file in the lists (API key patterns, bearer tokens, `xi-api-key` values) | No matches |
| `.env`, key or credential files in the lists | None |
| All three `.env` files covered by ignore rules | Yes (`sciensmith-video-engine/.gitignore:5`, `space-shorts/.gitignore:6`, `music-videos/.gitignore:2`) |
| Anything already staged | Nothing |
| Largest file that would be committed | 1.7 MB (`assets/hiccups/thumb-still.png`) |
| Frozen audio or timing files in the lists | Only `doodle/episodes/hidden-n01.timing.json` and `.timing.js` (commit 3). All other audio and timing files are ignored by git and stay untouched. |

Two things to know before approving:

- **`space-shorts/.gitignore` is one file with rules for several videos** (hiccups, two-suns, Leftovers, rig-v2 footage). It goes into commit 1 whole; splitting it would mean editing the file.
- **Git reports that line endings in the 12 modified files will be normalised** ("LF will be replaced by CRLF the next time Git touches it"). That is this machine's existing git setting. It affects how the working copy is written on a later checkout, not the committed content. I will not change the setting.

Order matters: commit 3 (doodle) imports a helper from rig v2 (commit 2) and from `scripts/lib/common.mjs` (commit 1).

### Commit 1 — Rig v1: phone-series support, docs and ignore rules (19 files)

Proposed message: `rig v1: phone-series modules, lowres capture, sfx stems, per-series length limits; docs`

Modified (12):
```
REPO_OVERVIEW.md
space-shorts/.gitignore
space-shorts/BACKLOG.md
space-shorts/PRODUCTION_STANDARDS.md
space-shorts/assets/fonts/CREDITS.md
space-shorts/index.html
space-shorts/rig/rig.js
space-shorts/rig/series-signature.js
space-shorts/scripts/capture.mjs
space-shorts/scripts/lib/common.mjs
space-shorts/scripts/sfx.mjs
space-shorts/scripts/tts.mjs
```

New (7):
```
space-shorts/rig/clock-dials.js
space-shorts/rig/honesty-label.js
space-shorts/rig/number-readout.js
space-shorts/rig/orbit-shell.js
space-shorts/rig/phone-series.js
space-shorts/assets/fonts/JetBrainsMono-Bold.woff2
space-shorts/assets/fonts/JetBrainsMono-OFL.txt
```

### Commit 2 — Rig v2 engine (89 files)

Proposed message: `rig-v2: Three.js 0.160 engine, look stack, hybrid footage, resumable capture`

```
space-shorts/rig-v2/README.md
space-shorts/rig-v2/index-v2.html
space-shorts/rig-v2/dev/gallery.html

space-shorts/rig-v2/core/footage.js
space-shorts/rig-v2/core/post.js
space-shorts/rig-v2/core/rig2.js
space-shorts/rig-v2/core/util.js

space-shorts/rig-v2/fonts/BarlowCondensed-Bold.ttf
space-shorts/rig-v2/fonts/BarlowCondensed-OFL.txt
space-shorts/rig-v2/fonts/BarlowCondensed-SemiBold.ttf
space-shorts/rig-v2/fonts/BebasNeue-OFL.txt
space-shorts/rig-v2/fonts/BebasNeue-Regular.ttf
space-shorts/rig-v2/fonts/FiraSansCondensed-Bold.ttf
space-shorts/rig-v2/fonts/FiraSansCondensed-OFL.txt

space-shorts/rig-v2/scripts/_pending/hidden01-fixes.mjs
space-shorts/rig-v2/scripts/_pending/hidden01-plate-dof.mjs
space-shorts/rig-v2/scripts/_pending/hidden01-shotA-3d.mjs
space-shorts/rig-v2/scripts/_pending/hidden01-shotA-tweak.mjs
space-shorts/rig-v2/scripts/_shot.mjs
space-shorts/rig-v2/scripts/audition-hidden.mjs
space-shorts/rig-v2/scripts/audition.mjs
space-shorts/rig-v2/scripts/b2-times.mjs
space-shorts/rig-v2/scripts/capture-v2.mjs
space-shorts/rig-v2/scripts/contact-sheet.mjs
space-shorts/rig-v2/scripts/fetch-models.mjs
space-shorts/rig-v2/scripts/footage.mjs
space-shorts/rig-v2/scripts/freeze-vo.mjs
space-shorts/rig-v2/scripts/lookdev-times.mjs
space-shorts/rig-v2/scripts/mix.mjs
space-shorts/rig-v2/scripts/mux-v2.mjs
space-shorts/rig-v2/scripts/qa-long.mjs
space-shorts/rig-v2/scripts/qa-text.mjs
space-shorts/rig-v2/scripts/scene-times.mjs
space-shorts/rig-v2/scripts/sfx-gen.mjs
space-shorts/rig-v2/scripts/srt-v2.mjs
space-shorts/rig-v2/scripts/stt-compare.mjs
space-shorts/rig-v2/scripts/sync-check.mjs
space-shorts/rig-v2/scripts/sync-hidden.mjs
space-shorts/rig-v2/scripts/sync-hidden02.mjs
space-shorts/rig-v2/scripts/sync-long.mjs
space-shorts/rig-v2/scripts/track-screen.mjs

space-shorts/rig-v2/ui/captions-v2.js
space-shorts/rig-v2/ui/footage-grade.js
space-shorts/rig-v2/ui/overlays-atm.js
space-shorts/rig-v2/ui/overlays-fastag.js
space-shorts/rig-v2/ui/overlays-hybrid.js
space-shorts/rig-v2/ui/overlays-long.js
space-shorts/rig-v2/ui/overlays-otp.js
space-shorts/rig-v2/ui/overlays-tap.js
space-shorts/rig-v2/ui/overlays-v2.js
space-shorts/rig-v2/ui/series-hidden.js
space-shorts/rig-v2/ui/series-v2.js

space-shorts/rig-v2/world/app-bank.js
space-shorts/rig-v2/world/atm-world.js
space-shorts/rig-v2/world/chai-stall.js
space-shorts/rig-v2/world/city.js
space-shorts/rig-v2/world/fastag-world.js
space-shorts/rig-v2/world/footage-plane.js
space-shorts/rig-v2/world/index.js
space-shorts/rig-v2/world/kit.js
space-shorts/rig-v2/world/long-extras.js
space-shorts/rig-v2/world/models.js
space-shorts/rig-v2/world/npci-switch.js
space-shorts/rig-v2/world/otp-world.js
space-shorts/rig-v2/world/phone.js
space-shorts/rig-v2/world/qr-decode.js
space-shorts/rig-v2/world/radio-fibre.js
space-shorts/rig-v2/world/return-streams.js
space-shorts/rig-v2/world/scale-land.js
space-shorts/rig-v2/world/tap-world.js
space-shorts/rig-v2/world/token.js
space-shorts/rig-v2/world/vault.js

space-shorts/rig-v2/vendor/three/LICENSE
space-shorts/rig-v2/vendor/three/build/three.module.js
space-shorts/rig-v2/vendor/three/examples/jsm/loaders/GLTFLoader.js
space-shorts/rig-v2/vendor/three/examples/jsm/loaders/RGBELoader.js
space-shorts/rig-v2/vendor/three/examples/jsm/postprocessing/BokehPass.js
space-shorts/rig-v2/vendor/three/examples/jsm/postprocessing/EffectComposer.js
space-shorts/rig-v2/vendor/three/examples/jsm/postprocessing/MaskPass.js
space-shorts/rig-v2/vendor/three/examples/jsm/postprocessing/OutputPass.js
space-shorts/rig-v2/vendor/three/examples/jsm/postprocessing/Pass.js
space-shorts/rig-v2/vendor/three/examples/jsm/postprocessing/RenderPass.js
space-shorts/rig-v2/vendor/three/examples/jsm/postprocessing/ShaderPass.js
space-shorts/rig-v2/vendor/three/examples/jsm/postprocessing/UnrealBloomPass.js
space-shorts/rig-v2/vendor/three/examples/jsm/shaders/BokehShader.js
space-shorts/rig-v2/vendor/three/examples/jsm/shaders/CopyShader.js
space-shorts/rig-v2/vendor/three/examples/jsm/shaders/LuminosityHighPassShader.js
space-shorts/rig-v2/vendor/three/examples/jsm/shaders/OutputShader.js
space-shorts/rig-v2/vendor/three/examples/jsm/utils/BufferGeometryUtils.js
```

### Commit 3 — Doodle engine and the Outlook episode (20 files)

Proposed message: `doodle: hand-drawn Canvas2D pipeline + hidden-n01-outlook episode (frozen VO timing)`

```
space-shorts/doodle/CREDITS.md
space-shorts/doodle/index.html
space-shorts/doodle/js/chars.js
space-shorts/doodle/js/engine.js
space-shorts/doodle/episodes/hidden-n01.audio.mjs
space-shorts/doodle/episodes/hidden-n01.js
space-shorts/doodle/episodes/hidden-n01.timing.js
space-shorts/doodle/episodes/hidden-n01.timing.json
space-shorts/doodle/episodes/hidden-n01.vo.mjs
space-shorts/doodle/fonts/PatrickHand-OFL.txt
space-shorts/doodle/fonts/PatrickHand-Regular.ttf
space-shorts/doodle/scripts/audio-gen.mjs
space-shorts/doodle/scripts/capture.mjs
space-shorts/doodle/scripts/encode.mjs
space-shorts/doodle/scripts/mix.mjs
space-shorts/doodle/scripts/qa.mjs
space-shorts/doodle/scripts/sheet.mjs
space-shorts/doodle/scripts/vo.mjs
space-shorts/doodle/vendor/rough-LICENSE.txt
space-shorts/doodle/vendor/rough.js
```

### Commit 4 — Phone and Hidden Tech episodes (91 files)

Proposed message: `phone 01-04 + long-form, hidden 01-02: configs, assets, footage sidecars and tracks`

Configs (10):
```
space-shorts/config/phone-01-gps.js
space-shorts/config/phone-02-upi.js
space-shorts/config/phone-02-long.js
space-shorts/config/phone-02-long-thumbs.js
space-shorts/config/phone-03-otp.js
space-shorts/config/phone-03-hybrid-components.js
space-shorts/config/phone-03-hybrid-test.js
space-shorts/config/phone-04-fastag.js
space-shorts/config/hidden-01-atm.js
space-shorts/config/hidden-02-tap.js
```

Credits and SFX (9):
```
space-shorts/assets/phone-01/CREDITS.md
space-shorts/assets/phone-01/sfx/pop.wav
space-shorts/assets/phone-01/sfx/rise.wav
space-shorts/assets/phone-01/sfx/whoosh-air.wav
space-shorts/assets/phone-02-long/CREDITS.md
space-shorts/assets/phone-03/CREDITS.md
space-shorts/assets/phone-04/CREDITS.md
space-shorts/assets/hidden-01/CREDITS.md
space-shorts/assets/hidden-02/CREDITS.md
```

Phone #2 3D assets (33):
```
space-shorts/assets/phone-02/CREDITS.md
space-shorts/assets/phone-02/hdri/hansaplatz_1k.hdr
space-shorts/assets/phone-02/tex/asphalt_01_diff_1k.jpg
space-shorts/assets/phone-02/tex/asphalt_01_nor_gl_1k.jpg
space-shorts/assets/phone-02/tex/asphalt_01_rough_1k.jpg
space-shorts/assets/phone-02/models/manifest.json
space-shorts/assets/phone-02/models/1bt4yYKmuK.glb
space-shorts/assets/phone-02/models/22FBVK7m9c.glb
space-shorts/assets/phone-02/models/3IhrYZp6tP.glb
space-shorts/assets/phone-02/models/4RoPd9BkSx.glb
space-shorts/assets/phone-02/models/A6cKJYFsIb.glb
space-shorts/assets/phone-02/models/BscTSjaMQ0.glb
space-shorts/assets/phone-02/models/BwEXdOoUSO.glb
space-shorts/assets/phone-02/models/Cz6yDaUcM9.glb
space-shorts/assets/phone-02/models/Fbdg52kqJ6.glb
space-shorts/assets/phone-02/models/IDRrztoAMB.glb
space-shorts/assets/phone-02/models/JTsKOSB23Y.glb
space-shorts/assets/phone-02/models/PsPe0MzK0E.glb
space-shorts/assets/phone-02/models/ShNRjTDU3i.glb
space-shorts/assets/phone-02/models/U0xmt6tUlL.glb
space-shorts/assets/phone-02/models/U2UQoR0jlR.glb
space-shorts/assets/phone-02/models/XST1j6kYsL.glb
space-shorts/assets/phone-02/models/XsFOzw8E5N.glb
space-shorts/assets/phone-02/models/h7Jaq7bqMq.glb
space-shorts/assets/phone-02/models/hedSWVZx9E.glb
space-shorts/assets/phone-02/models/jIRx0AhYOR.glb
space-shorts/assets/phone-02/models/k2kgBepoMU.glb
space-shorts/assets/phone-02/models/nFwrlcLvM5.glb
space-shorts/assets/phone-02/models/obYD8hWLTZ.glb
space-shorts/assets/phone-02/models/or4LLmesjq.glb
space-shorts/assets/phone-02/models/ppwtREejXg.glb
space-shorts/assets/phone-02/models/sxXonOmtct.glb
space-shorts/assets/phone-02/models/tuieC1Pj0a.glb
```

Footage records: source, author, licence and hash per clip; screen-tracking data (39). The video and image files themselves are ignored by git.
```
space-shorts/assets/footage/hidden-01/pexels-34679319.json
space-shorts/assets/footage/hidden-01/pexels-3876885.json
space-shorts/assets/footage/hidden-01/pexels-5220466.json
space-shorts/assets/footage/hidden-01/pexels-5699998.json
space-shorts/assets/footage/hidden-01/pexels-5700004.json
space-shorts/assets/footage/hidden-01/pexels-5700357.json
space-shorts/assets/footage/hidden-01/pexels-5762566.json
space-shorts/assets/footage/hidden-01/pexels-6650785.json
space-shorts/assets/footage/hidden-01/pexels-7252265.json
space-shorts/assets/footage/hidden-01/pexels-7252267.json
space-shorts/assets/footage/hidden-01/pexels-7252272.json
space-shorts/assets/footage/hidden-01/pexels-7821853.json
space-shorts/assets/footage/hidden-01/pexels-9453911.json
space-shorts/assets/footage/hidden-01/pexels-photo-6214377.json
space-shorts/assets/footage/hidden-01/pexels-photo-8788658.json
space-shorts/assets/footage/hidden-02/pexels-13737093.json
space-shorts/assets/footage/hidden-02/pexels-5794444.json
space-shorts/assets/footage/hidden-02/pexels-6763336.json
space-shorts/assets/footage/hidden-02/pexels-7669652.json
space-shorts/assets/footage/hidden-02/pexels-8657611.json
space-shorts/assets/footage/hidden-02/pexels-9046237.json
space-shorts/assets/footage/phone-03/pexels-34303139.json
space-shorts/assets/footage/phone-03/pexels-34779296.json
space-shorts/assets/footage/phone-03/pexels-6611945.json
space-shorts/assets/footage/phone-03/pexels-6898096.json
space-shorts/assets/footage/phone-03/pexels-8513120.json
space-shorts/assets/footage/phone-03/pexels-photo-12571179.json
space-shorts/assets/footage/phone-03/tracks/A1.screen.json
space-shorts/assets/footage/phone-03/tracks/A2.screen.json
space-shorts/assets/footage/phone-03/tracks/A6.screen.json
space-shorts/assets/footage/phone-03/tracks/B1.screen.json
space-shorts/assets/footage/phone-03/tracks/C1.screen.json
space-shorts/assets/footage/phone-04/pexels-27756998.json
space-shorts/assets/footage/phone-04/pexels-30028385.json
space-shorts/assets/footage/phone-04/pexels-34672583.json
space-shorts/assets/footage/phone-04/pexels-36754646.json
space-shorts/assets/footage/phone-04/pexels-40505120.json
space-shorts/assets/footage/phone-04/pexels-6611945.json
space-shorts/assets/footage/phone-04/tracks/F1.screen.json
```

### Commit 5 — Hiccups and own-voice Shorts (14 files)

Proposed message: `hiccups + own-voice Shorts: configs, descriptions, assets, SFX`

```
space-shorts/config/hiccups.js
space-shorts/config/hiccups.description.md
space-shorts/assets/hiccups/CREDITS.md
space-shorts/assets/hiccups/thumb-still.png
space-shorts/assets/hiccups/trex-skull.jpg
space-shorts/assets/hiccups/sfx/bubbles-3.wav
space-shorts/assets/hiccups/sfx/hic-2.wav
space-shorts/assets/hiccups/sfx/thud-3.wav
space-shorts/config/own-voice.js
space-shorts/config/own-voice.description.md
space-shorts/assets/own-voice/CREDITS.md
space-shorts/assets/own-voice/thumb-still.png
space-shorts/assets/own-voice/sfx/hello-1.wav
space-shorts/assets/own-voice/sfx/whoosh-1.wav
```

### Commit 6 — Music videos (68 files)

Proposed message: `music-videos: The Ghost Composer — 001 coffee-at-2am, 002 first-light, branding`

```
music-videos/.gitignore
music-videos/artist.mjs
music-videos/package.json
music-videos/package-lock.json
music-videos/shared/prng.js
music-videos/shared/server.mjs

music-videos/001-coffee-at-2am/.gitignore
music-videos/001-coffee-at-2am/README.md
music-videos/001-coffee-at-2am/index.html
music-videos/001-coffee-at-2am/assets/fonts/CormorantGaramond-Italic-Var.ttf
music-videos/001-coffee-at-2am/assets/fonts/CormorantGaramond-Var.ttf
music-videos/001-coffee-at-2am/assets/fonts/OFL.txt
music-videos/001-coffee-at-2am/js/city.js
music-videos/001-coffee-at-2am/js/core.js
music-videos/001-coffee-at-2am/js/figure.js
music-videos/001-coffee-at-2am/js/film.js
music-videos/001-coffee-at-2am/js/glass.js
music-videos/001-coffee-at-2am/js/main.js
music-videos/001-coffee-at-2am/js/room.js
music-videos/001-coffee-at-2am/music/001-coffee-at-2am.mid
music-videos/001-coffee-at-2am/music/CREDITS.md
music-videos/001-coffee-at-2am/music/analysis.json
music-videos/001-coffee-at-2am/music/release.json
music-videos/001-coffee-at-2am/music/score.txt
music-videos/001-coffee-at-2am/music/timeline.json
music-videos/001-coffee-at-2am/scripts/analyze-music.mjs
music-videos/001-coffee-at-2am/scripts/capture.mjs
music-videos/001-coffee-at-2am/scripts/contact.mjs
music-videos/001-coffee-at-2am/scripts/lib/server.mjs
music-videos/001-coffee-at-2am/scripts/mux.mjs
music-videos/001-coffee-at-2am/scripts/verify.mjs

music-videos/002-first-light/.gitignore
music-videos/002-first-light/README.md
music-videos/002-first-light/config.mjs
music-videos/002-first-light/index.html
music-videos/002-first-light/youtube.md
music-videos/002-first-light/assets/fonts/Inter-Var.ttf
music-videos/002-first-light/assets/fonts/OFL-Inter.txt
music-videos/002-first-light/footage/CREDITS.md
music-videos/002-first-light/footage/footage.json
music-videos/002-first-light/js/film.mjs
music-videos/002-first-light/js/main.mjs
music-videos/002-first-light/js/timing.mjs
music-videos/002-first-light/music/analysis.json
music-videos/002-first-light/music/features.json
music-videos/002-first-light/music/first-light.wav.metadata.json
music-videos/002-first-light/music/release.json
music-videos/002-first-light/scripts/analyze-audio.mjs
music-videos/002-first-light/scripts/analyze_audio.py
music-videos/002-first-light/scripts/capture.mjs
music-videos/002-first-light/scripts/contact.mjs
music-videos/002-first-light/scripts/fetch-footage.mjs
music-videos/002-first-light/scripts/inspect-clip.mjs
music-videos/002-first-light/scripts/lib/common.mjs
music-videos/002-first-light/scripts/lib/server.mjs
music-videos/002-first-light/scripts/mux.mjs
music-videos/002-first-light/scripts/plates.mjs
music-videos/002-first-light/scripts/verify.mjs

music-videos/branding/README.md
music-videos/branding/config.mjs
music-videos/branding/banner-2048x1152.png
music-videos/branding/profile-800.png
music-videos/branding/watermark-150.png
music-videos/branding/thumbnail-first-light.jpg
music-videos/branding/thumbnail-first-light-short.jpg
music-videos/branding/scripts/draw.js
music-videos/branding/scripts/preview.js
music-videos/branding/scripts/render.mjs
```

### Commit 7 — OFFPAGEMEDIA planning documents (7 files)

Proposed message: `docs: OFFPAGEMEDIA audit, backup report, migration plan, architecture, content map, roadmap, checkpoint lists`

```
OFFPAGEMEDIA_REPOSITORY_AUDIT.md
OFFPAGEMEDIA_BACKUP_REPORT.md
OFFPAGEMEDIA_MIGRATION_PLAN.md
OFFPAGEMEDIA_TARGET_ARCHITECTURE.md
OFFPAGEMEDIA_CONTENT_MIGRATION_MAP.md
OFFPAGEMEDIA_IMPLEMENTATION_ROADMAP.md
OFFPAGEMEDIA_CHECKPOINT_AND_PREREQUISITES.md
```

`OFFPAGEMEDIA_BACKUP_REPORT.md` currently records "no backup made". It will be rewritten with real results after the backup runs, before this commit.

### Left untracked on purpose (3 files)

```
space-shorts/_corrupted-vo-backup-20260926/timing.json.corrupted
space-shorts/_corrupted-vo-backup-20260926/vo.wav.corrupted
space-shorts/_corrupted-vo-backup-20260926/vo.wav.corrupted.verify
```

These are known-bad takes from the September incident. They stay on disk and are included in the full backup. Say so if you would prefer them committed as a record.

### How the commits would be made, once approved

- Files are staged by explicit path from the lists above, never with `git add -A` or `git add .`.
- After staging and before each commit, the staged list is compared with the approved list; any difference stops the process.
- No amend, no rebase, no push, no fetch, no tag or branch unless you ask.
- Committing adds objects to `.git` and marks files as tracked. It does not alter any file's content.

---

## Part B — Backup requirements

### B.1 Why it is blocked

The repository is 130.86 GB in 163,516 files. `C:` is the only drive, with 36.9 GB free. Per your instruction, nothing proceeds until an external destination exists.

### B.2 Destination requirements

| Requirement | Value | Reason |
|---|---|---|
| Free space | At least 150 GB; 200 GB preferred | 131 GB of data plus manifest, log and headroom |
| File system | NTFS or exFAT | FAT32 limits files to 4 GB and folders to about 65,000 entries; the largest frames folder would not fit comfortably |
| Connection | USB 3.0 or faster; external SSD preferred | 163,000 small files; a USB 2.0 or slow flash drive could take many hours |
| Location | A physically separate device | The purpose is protection from failure of the single internal SSD |
| Existing content | A new, empty folder on the drive | No existing backup is overwritten |

What I need from you: connect the drive and tell me its drive letter. I will check free space and file system before copying anything.

### B.3 Scope

Everything under `<repo>`, with no exclusions:

| Included | Notes |
|---|---|
| `.git` | Full history, including the 35 unpushed commits and the worktree metadata |
| Tracked, modified and untracked files | All 311 outstanding files as they are now |
| Ignored files | `frames/` (98 GB), `out/`, `audio/`, `node_modules/`, `.env` files, whisper binaries, footage |
| Frozen audio and timings | `space-shorts/audio/` (51 folders, 53 `vo.wav`, 12 `vo.wav.orig`), 50 `config/*.timing.json`, the doodle timing file |
| Local configuration | `.claude/`, all three `.env` files |

Two related items are outside the repository folder. Tell me whether to include them:
- `<repo>.worktrees\` — the second git worktree.
- Playwright's browser binaries in `%USERPROFILE%\AppData\Local\ms-playwright` — re-downloadable, but needed to render offline.

The backup will contain the `.env` files with API keys in plain text. Keep the drive somewhere you would keep those keys.

### B.4 Method

| Step | Detail |
|---|---|
| Tool | `robocopy`, built into Windows; nothing to install |
| Destination folder | `<drive>:\videoengine-backup-20261115-<time>\videoengine\`, created new; refuse if it exists |
| Copy mode | Copy only, never mirror or purge; source is opened read-only |
| Preserved | File data, attributes and timestamps for files and folders |
| Log | Full robocopy log saved next to the backup |
| Retries | Limited retries per file; every failure is recorded, not skipped silently |

No backup runs while a render or capture is in progress, so files are not changing during the copy.

### B.5 Verification that must pass

| Check | Pass condition |
|---|---|
| File count | Source and backup counts equal |
| Total bytes | Source and backup totals equal |
| Manifest | A file listing every relative path, size and modified time for source and backup; zero differences |
| Robocopy summary | Zero failed, zero mismatched |
| Critical files by hash | SHA-256 of every file in `space-shorts/audio/`, every `*.timing.json`, and every final MP4 matches between source and backup |
| Frozen voice-overs | For each config with `vo.frozenSha256`, the backup's `vo.wav` hash is recorded alongside the source's |
| Git integrity | `git fsck` run against the backup copy reports no errors; the backup's `main` is at `8141a22` |
| Spot check | A sample of frames and assets hashed and compared |

If any check fails, the report says so and the backup is not declared good. `OFFPAGEMEDIA_BACKUP_REPORT.md` is then rewritten with destination, date, counts, sizes, results and exceptions.

### B.6 Time

Expect one to three hours on a USB 3 SSD and considerably longer on a spinning or flash drive, mostly because of the 100,000 PNG frames. Hash verification of the critical set adds a few minutes.

---

## Part C — Remaining implementation prerequisites

### C.1 Status against your ten decisions

| # | Decision | Status |
|---|---|---|
| 1 | Existing engines and assets unchanged | Held. Nothing modified. |
| 2 | No push, fetch or remote change | Held. |
| 3 | No commits until all seven lists are approved | Lists are in Part A, awaiting review. |
| 4 | External backup mandatory | **Blocked on a drive.** Requirements in Part B. |
| 5 | Preserve frozen audio and timing files | Held. They are in backup scope and in no commit except the doodle timing file. |
| 6 | Reference board is the design authority | Received. Notes and open points in C.2. |
| 7 | Prepare fonts; no download until approved | Sources and weights in C.3. Nothing downloaded. |
| 8 | Independent package configuration; reuse `node_modules` only after verification | Verification plan in C.4. |
| 9 | Three-colour palette; derive shadows and paper variation | Adopted. Derivation rules in C.5. |
| 10 | Old series names retired for new work; old episodes preserved | Adopted. See the content migration map. |

### C.2 Reference board

The board and 18 crops arrived as images in this conversation. They are currently in a temporary folder that Windows or a reboot can clear:

`%USERPROFILE%\AppData\Local\Temp\claude\9e7d978ed6cec520\adb2e211-705b-4841-b9ce-45ac03217b7f\images\` (`1.png` to `19.png`, 5.0 MB)

**Prerequisite:** your approval to copy them, with the README text, into a permanent location such as `offpage/brand/reference/`. That creates a new folder and adds files; it changes nothing existing. Alternatively, tell me where your own copies are.

What the board establishes, and what I will follow:

| Element | As shown |
|---|---|
| Logos | Horizontal `OFFPAGE.` with tagline; stacked `OFFPAGE.` / `MEDIA` with yellow rule and tagline; full `OFFPAGEMEDIA.` lockup in the intro and outro |
| Marks | Folded-paper mark (ink square, yellow folded corner); O-dot short mark (ink disc, ivory "O", yellow dot) |
| Avatar | Ink disc, yellow ring, stacked logo, torn ivory edge at the bottom |
| Palette | Ivory `#F1EDE2`, Ink `#171717`, Signal Yellow `#F1CC3D` |
| Type roles | Space Grotesk Bold: logo, headlines, UI. Playfair Display: editorial, features. Inter: body, captions. IBM Plex Mono: labels, data, timestamps. |
| Pillar badges | `OFFPAGE` in ink plus the pillar word on a yellow block |
| Cover templates | NOW: ivory ground, heavy sans headline, yellow highlight bar, monochrome photo below a torn edge. DISCOVER and FILES: Playfair italic headline with a yellow-highlighted key word, monochrome cutout, torn yellow corner. |
| Formats | 9:16 covers, 1:1 carousel, 16:9 thumbnail |
| Intro | Paper peel revealing ink, then stacked logo, then full lockup; about 2 to 3 seconds |
| Outro | Full lockup, tagline, like / subscribe / notify row, torn ivory and yellow edge |
| Lower thirds | `BREAKING NEWS` (yellow), `EXPLAINER` (ivory), `DEEP DIVE` (ink), `SOURCE: …` (outlined), all in mono capitals |
| Textures | Torn strips in ivory, yellow and ink with a white torn core; crumpled paper |

Points where the board and the written decisions leave a gap. I will not resolve these by guessing; each needs your call.

| # | Point | Detail | Options |
|---|---|---|---|
| 1 | Wordmark lettering | The `OFFPAGE.` lettering on the board is a heavy, tightly set grotesque. Space Grotesk Bold, typeset normally, is lighter and wider, so a typeset version will not match the board exactly. | (a) Trace the board's lettering into a vector logo, used as artwork; (b) typeset in Space Grotesk Bold and accept the difference; (c) you supply a vector file |
| 2 | NOW headline weight | "OUTLOOK IS DOWN." on the board is condensed and very heavy, which Space Grotesk Bold does not reproduce at the same width. | (a) Space Grotesk Bold as specified, with tighter tracking; (b) you name an additional condensed face |
| 3 | The crops are raster | The README states they are direct crops, not editable or transparent artwork. | Logos, marks and badges must be recreated cleanly; this is expected work, listed in C.6 |
| 4 | Text errors on the board | "How Yoal Phone Knows Where You Are" and "Timestapps" are artefacts in the image. | Treated as layout reference only; wording is never copied from the board |
| 5 | Third-party logo | The NOW cover shows a company logo on a building. The Outlook episode deliberately drew no logos or brand marks. | (a) Keep the no-logo rule and use generic or licensed editorial imagery; (b) allow logos in news imagery, with the legal judgement being yours |
| 6 | Yellow swatch | The swatch on the board reads slightly more saturated than `#F1CC3D`. | The written hex value governs unless you say otherwise |
| 7 | Like / subscribe row | The outro is YouTube-specific; the handle is Instagram. | Separate outro variants per platform |

### C.3 Fonts

All four families are published under the SIL Open Font License 1.1, which permits bundling in a project and use in video. Nothing has been downloaded.

| Family | Role | Official source | Styles to fetch |
|---|---|---|---|
| Space Grotesk | Logo, headlines, UI | `github.com/floriankarsten/space-grotesk` (also on Google Fonts) | Bold 700; Medium 500 for UI |
| Playfair Display | Editorial headlines | `github.com/clauseggers/Playfair` (also on Google Fonts) | Regular, Italic, Bold, Bold Italic; Black for covers if wanted |
| Inter | Body, captions | `github.com/rsms/inter` releases (`rsms.me/inter`) | Regular 400, Medium 500, SemiBold 600 |
| IBM Plex Mono | Labels, data, timestamps | `github.com/IBM/plex` releases | Regular 400, Medium 500, SemiBold 600 |

Exact file names and release versions will be confirmed at download time and recorded with a SHA-256 for each file.

Proposed handling once you approve the download:
- Files go to `offpage/brand/fonts/<family>/` with each family's `OFL.txt` beside them.
- A `CREDITS.md` records source URL, version, date and hash, as existing pipelines do.
- Fonts are loaded locally from disk in the render page, never from a CDN.
- The existing `Inter-Var.ttf` under `music-videos/` is not reused, so the two projects stay independent.

**Approval needed:** the download itself, and whether the source should be the upstream GitHub releases or Google Fonts.

### C.4 Package configuration and `node_modules`

OFFPAGE gets its own `offpage/package.json` and lockfile. It needs three build tools, the same ones doodle uses:

| Package | Version installed in `space-shorts/node_modules` | Notes |
|---|---|---|
| `playwright` | 1.49.1 | Matching browser build `chromium-1148` is present in the user cache |
| `ffmpeg-static` | 5.2.0 | Bundles its own `ffmpeg.exe` |
| `ffprobe-static` | 3.1.0 | Bundles its own `ffprobe.exe` |
| Node | 24.18.0 | — |

rough.js is vendored as a file, not installed.

Compatibility verification to run before any reuse of the existing `node_modules`, all read-only:

| Check | Pass condition |
|---|---|
| Version match | `offpage/package.json` pins the same three versions that are installed |
| Resolution | A script under `offpage/` resolves each package from `space-shorts/node_modules` by explicit path, without a link or junction |
| Browser launch | Playwright launches Chromium headless and renders a blank canvas page |
| ffmpeg and ffprobe | Both binaries run and report their versions |
| Font rendering | The four families render through Chromium's canvas with correct metrics |
| Regression | A few frames from the original doodle episode render identically before and after |

If any check fails, the alternative is a separate `npm install` inside `offpage/` (about 0.4 GB), which needs your approval because it installs packages.

A consequence of reuse to be aware of: OFFPAGE would then stop working if `space-shorts/node_modules` is ever removed or upgraded. An independent install avoids that at the cost of disk space.

### C.5 Palette derivation rules

Only three colours are defined. Everything else is computed from them.

| Need | Rule |
|---|---|
| Cast shadows | Ink at reduced opacity over whatever is beneath; no separate shadow colour |
| Paper variation | Ivory mixed with a few percent of ink (darker sheets) or lightened towards white for highlights and torn-edge fibres |
| Torn edge core | The lightest ivory step, as on the board's torn strips |
| Monochrome imagery | Ink-to-ivory duotone, so photographs contain only brand tones |
| Yellow shading | Signal Yellow mixed with a small amount of ink, used only for the folded-corner mark and paper depth |
| Emphasis and alerts | Yellow highlight, ink bar or stamp; no red or green |
| Text | Ink on ivory or yellow; ivory on ink |

The exact step values are tuned against the board during style frames and then fixed in the brand file. A QA gate will fail any frame that draws a colour outside this derived set.

### C.6 Brand assets to be created

These do not exist as usable files yet. Each is recreated from the board and approved by you as a still before use.

| Asset | Source on the board |
|---|---|
| `OFFPAGE.` horizontal logo with tagline | Primary logo (horizontal) |
| Stacked `OFFPAGE.` / `MEDIA` logo | Primary logo (stacked) |
| `OFFPAGEMEDIA.` full lockup | Intro and outro frames |
| Folded-paper mark | Brand marks |
| O-dot short mark | Brand marks |
| Instagram avatar | Social profile |
| Pillar badges: NOW, DISCOVER, FILES | Content pillars |
| Lower-third labels: Breaking News, Explainer, Deep Dive, Source | Lower-third / labels |
| Torn strips and paper textures | Textures & elements |
| Intro (2–3 s) and outro (2–3 s) | Video intro, video outro |
| Cover templates in 9:16, 1:1 and 16:9 | Cover, carousel and thumbnail templates |

Paper textures can be generated in code, as doodle does, or taken from scans or licensed texture photographs if you want the crumpled-paper realism shown on the board. Scans or licensed images need a source and licence record.

### C.7 Other inputs

| Input | Needed for | Status |
|---|---|---|
| External backup drive | Everything | Waiting on you |
| Approval of the seven lists | Checkpoint commits | Waiting on your review |
| Decisions on the seven board points in C.2 | Logo and template recreation | Waiting on you |
| Approval to store the reference images in the repository | Design authority on disk | Waiting on you |
| Font download approval and source choice | Any on-brand render | Waiting on you |
| `node_modules` choice after verification | Engine scaffolding | After the checks in C.4 |
| Voice for OFFPAGE NOW | First voice-over | Default candidate: the Alistair voice used on the Outlook episode |
| ElevenLabs key for OFFPAGE | Voice, SFX, music | An `offpage/.env`; whether it reuses the existing key is your choice |
| Working disk space | Rendering | 36.9 GB free now; about 3.7 GB of frames per minute of 9:16 video |
| Monochrome photo sourcing policy | Cutouts | Existing rule is Pexels, Pixabay and public-domain sources with a licence record per asset; confirm it carries over |

### C.8 What happens after each approval

| You provide | I then do |
|---|---|
| Drive letter | Check the drive, run the full backup, verify, rewrite the backup report. Stop and report. |
| Approval of the seven lists | Create the seven commits by explicit path, verifying each staged list first. Stop and report. |
| Board decisions and reference-image approval | Save the reference set; prepare the brand file contents for review. |
| Font approval | Download the listed styles from the chosen source, record hashes and licences. |
| `node_modules` decision | Run the compatibility checks, report results, proceed only on a pass. |
| Go-ahead to implement | Begin with the scaffolding stage of the roadmap on a new local branch. |
