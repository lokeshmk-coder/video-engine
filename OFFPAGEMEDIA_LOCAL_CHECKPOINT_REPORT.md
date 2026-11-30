# OFFPAGEMEDIA — Local Checkpoint Report

Date: 2026-11-15. Repository: `<repo>`.

## Summary

- Four local checkpoint commits were created on `main`. They contain 1,278 files, including every frozen voice-over and timing file.
- The branch `offpagemedia-dev` was created from that point and is checked out. `main` is unchanged since the fourth commit.
- The independent `offpage/` foundation is in place on `offpagemedia-dev`, **uncommitted**, awaiting your review.
- Nothing was pushed or fetched. The remote is unchanged. No existing file was modified, moved or deleted.

**These commits are a recovery mechanism, not a backup.** They live in `.git` on the same SSD as the working files. They protect against accidental deletion and bad edits. They do not protect against disk failure, theft or loss of the machine.

## 1. Commits created

| # | Commit | Time (IST) | Files | Size of files | Message |
|---|---|---|---|---|---|
| 1 | `bbd48ba` | 13:48 | 124 | 10.9 MB | checkpoint 1/4: existing source and configuration changes |
| 2 | `8b21ce2` | 13:50 | 950 | 1,668.4 MB | checkpoint 2/4: frozen voice-over audio and timing files |
| 3 | `a50b3bf` | 13:56 | 177 | 8.1 MB | checkpoint 3/4: experimental engines and reusable components |
| 4 | `980c2f6` | 13:57 | 27 | 5.2 MB | checkpoint 4/4: OFFPAGEMEDIA brand reference assets and documentation |

`main` is now 39 commits ahead of `origin/main` (35 earlier, plus these 4). The `.git` folder grew from 0.13 GB to 1.1 GB. Free space on `C:` is 36 GB.

How each commit was made: an explicit file list was built and inspected, files were staged from that list only (never `git add -A` or `git add .`), the staged list was compared with the approved list and had to match exactly, and only then was the commit created.

The exact file list of any commit can be printed with `git show --name-only --format= <commit>`.

### Checks before committing

| Check | Result |
|---|---|
| Secrets scan of all text files in the lists (API key patterns, bearer tokens, passwords) | No matches |
| `.env`, key or credential files in the lists | None; all three `.env` files remain ignored and uncommitted |
| Rendered frames, `out/` renders, `node_modules`, video files | None in any list |
| Staged list equals approved list | Yes, for all four commits |
| Unexpected large files | None. The largest are four 69.9 MB audio stems for the 6-minute UPI long-form, which is their expected size. |
| Files of unclear purpose | None |

### Commit 1 — existing source and configuration changes (124 files)

| Group | Files |
|---|---|
| Modified tracked files: `REPO_OVERVIEW.md`, `space-shorts/.gitignore`, `BACKLOG.md`, `PRODUCTION_STANDARDS.md`, `assets/fonts/CREDITS.md`, `index.html`, `rig/rig.js`, `rig/series-signature.js`, `scripts/capture.mjs`, `scripts/lib/common.mjs`, `scripts/sfx.mjs`, `scripts/tts.mjs` | 12 |
| New rig v1 modules: `clock-dials`, `honesty-label`, `number-readout`, `orbit-shell`, `phone-series` | 5 |
| Fonts: `JetBrainsMono-Bold.woff2` and its licence | 2 |
| Configs: phone-01 to 04, phone-02-long (+thumbs), two hybrid test configs, hidden-01, hidden-02, hiccups, own-voice, two description files | 14 |
| Assets: credits, SFX and stills for phone-01, phone-02-long, phone-03, phone-04, hidden-01, hidden-02, hiccups, own-voice | 19 |
| Phone #2 3D assets: 27 models, manifest, HDRI, three textures, credits | 33 |
| Footage records and screen tracks for hidden-01, hidden-02, phone-03, phone-04 | 39 |

The full path list for these is in `OFFPAGEMEDIA_CHECKPOINT_AND_PREREQUISITES.md` (its commits 1, 4 and 5).

### Commit 2 — frozen voice-over audio and timing files (950 files)

Force-added from ignored paths by explicit list. The ignore rules themselves were not changed.

| Group | Files |
|---|---|
| `space-shorts/audio/` — 51 video folders | 873 |
| `space-shorts/config/*.timing.json` | 50 |
| `ocean-shorts/documentary-dumbo-octopus/audio/` | 11 |
| `ocean-shorts/video-01-dumbo-octopus/audio/` | 8 |
| `ocean-shorts/video-02-anglerfish/audio/` | 8 |

By type: 576 WAV, 281 MP3, 12 `vo.wav.orig`, 79 JSON, 2 text files.

Correction: the commit message says "(53)" timing files. The correct count under `space-shorts/config/` is 50. The message was not amended, because that would rewrite history.

### Commit 3 — experimental engines and reusable components (177 files)

| Group | Files |
|---|---|
| `space-shorts/rig-v2/` | 89 |
| `space-shorts/doodle/` including the Outlook episode and its frozen timing | 20 |
| `music-videos/` source, configs, fonts and branding | 68 |

### Commit 4 — OFFPAGEMEDIA brand assets and documentation (27 files)

| Group | Files |
|---|---|
| `offpage/brand/reference/`: the approved board, 18 crops, and an index | 20 |
| Planning documents: audit, backup report, migration plan, target architecture, content migration map, implementation roadmap, checkpoint lists and prerequisites | 7 |

The reference images were copied from the temporary folder they arrived in, so they are now safe from a reboot or cleanup.

## 2. Audio and timing preservation status

| Check | Result |
|---|---|
| SHA-256 of all 950 files before and after committing | Identical; committing changed no file |
| Every `vo.wav` and `vo.wav.orig` (68 files): content stored in git vs file on disk | 68 of 68 identical |
| Frozen configs: recorded `frozenSha256` vs audio on disk | 21 of 21 match |
| Repository integrity (`git fsck`) | No errors |

Of the 21 frozen configs, 10 match on `vo.wav` directly. The other 11 match on `vo.wav.orig`, because sound effects were mixed into `vo.wav` afterwards: hiccups, own-voice, two-suns, yawn, phone-01-gps and the six Leftovers episodes. Both files are committed for each.

What is now in git for each video: the final voice-over track, the pristine take where one exists, every per-line clip, sound effects, music beds, stems, final mixes, loudness and transcript reports, and the timing file. This includes the per-line clips needed to replace a sign-off line without re-voicing a whole video.

New audio stays ignored by default in `space-shorts/`, so future voice-overs there need the same explicit force-add. `offpage/` is set up the other way: its audio is tracked unless it is a scratch file.

## 3. Excluded files and reasons

| Excluded | Size | Reason |
|---|---|---|
| `space-shorts/frames/` | 98 GB | Rendered frame sequences; regenerable from source and frozen audio |
| `music-videos/*/frames`, `frames-preview`, `plates`, `plates-preview`, `review` | about 17 GB | Rendered frames and derived plates |
| `space-shorts/out/`, `sciensmith-video-engine/out/`, `music-videos/*/out/`, 2D and ocean `out/` folders | about 5 GB | Rendered video, stills, review sheets and logs |
| `node_modules/` in three projects | 1.6 GB | Reinstallable |
| Stock footage: `assets/broll/`, `assets/footage/**/*.mp4|jpg`, `conformed/`, ocean footage, music-video footage cache | several GB | Re-downloadable; source URL, author, licence and hash for each clip are committed |
| `_candidates/` staging folders | — | Unpicked stock candidates |
| `sciensmith-video-engine/tools/whisper/` | 0.2 GB | Third-party binaries and model |
| `.env` in three projects, `.claude/settings.local.json` | — | Secrets and machine-local settings |
| `music-videos/*/audio/*.wav` (two release masters, 55.6 MB) | 55.6 MB | Documented in the project as copies of the release master, with a hash in `music/release.json`; excluded as duplicates |
| `space-shorts/_corrupted-vo-backup-20260926/` (3 files) | 11.3 MB | Known-bad takes from the September incident; left untracked on disk, as before |
| Capture and build logs | small | Temporary build output |

Two exclusions deserve a decision from you:

- **Final MP4s, subtitle files and thumbnails are not in git.** They fall under "rendered output" and total about 5 GB. They can be rebuilt, but only by re-rendering, and the frames they were built from are also excluded. If any of these are the only copies of published videos, say so and I will list them for a further commit.
- **The two music release masters.** If the original release folder is not kept elsewhere, these should be committed too.

### Is any existing work omitted?

After the four commits, `git status` on `main` showed exactly one untracked item: `space-shorts/_corrupted-vo-backup-20260926/`. Every other modified or untracked file that was not ignored is committed. Among ignored files, all voice-over audio and timing files are committed; the rest are the categories in the table above.

## 4. Git branch and status

| Item | Value |
|---|---|
| Current branch | `offpagemedia-dev` |
| `main` | `980c2f6`, 39 ahead of `origin/main`, unchanged since checkpoint 4 |
| `offpagemedia-dev` | `980c2f6`, same commit as `main`; no upstream |
| Remote | `origin` → `https://github.com/Terazion/video-engine.git`; not contacted, not changed |
| Other branch | `agents/understanding-agent-functionality`, in its own worktree, untouched |
| Stashes, tags | None |
| Working tree | New `offpage/` foundation files (32, uncommitted), this report (uncommitted), and the corrupted-backup folder (untracked) |
| Changes to existing engines | None: `git status` shows no modification under `space-shorts/`, `sciensmith-video-engine/` or `music-videos/` |

Git operations used: `add` by explicit path list, `commit`, `branch`, `switch`, and read-only queries. Not used: push, fetch, reset, clean, rebase, amend, restore, checkout of files, stash.

## 5. Remaining risks

| Risk | Status |
|---|---|
| Single disk | Open. Commits and working files share one SSD. An external or off-machine copy is still the only protection against hardware loss. |
| Unpushed history | Open by your decision. 39 commits exist only locally. |
| Rendered finals not preserved | Open; see section 3. |
| Disk space | 36 GB free. Each minute of 9:16 render needs about 3.7 GB of frames. The 98 GB in `space-shorts/frames/` is the obvious space to recover, and only you can decide that. |
| A destructive git command | Reduced. Committed files can be restored from history; ignored, uncommitted files (frames, renders, footage) cannot. |
| Large audio in git | Accepted. `.git` is 1.1 GB. A future push to GitHub would work: the largest file is 69.9 MB, under GitHub's 100 MB limit, though above its 50 MB warning threshold. |
| Line endings | Git's existing setting on this machine normalises line endings in text files on commit. File content on disk was not changed. |

## 6. OFFPAGE implementation readiness

### Ready now (on `offpagemedia-dev`, uncommitted)

| Item | State |
|---|---|
| `offpage/` structure | Created: `brand/`, `tools/`, `paper/`, `episodes/now|discover|files/` |
| `offpage/package.json` | Independent; pins Playwright 1.49.1, ffmpeg-static 5.2.0, ffprobe-static 3.1.0. Nothing installed. |
| Brand tokens (`brand/brand.mjs`) | Identity, the three colours, derived paper, shadow and yellow tones, type roles, label styles, standards, retired-name list |
| Category profiles (`brand/categories.mjs`) | NOW, DISCOVER, FILES with badge, formats, length, caption and source rules |
| Formats (`brand/formats.mjs`) | 9:16, 1:1, 16:9 with safe zones; 1:1 and 16:9 margins are provisional |
| Reference board (`brand/reference/`) | 19 images and an index, committed |
| Shared helpers (`tools/lib/`) | Own copies; no import from any other project and no fallback to another project's `.env` |
| Environment check (`tools/verify-env.mjs`) | Working |
| Paper engine (`paper/`) | A copy of doodle with scripts repointed at `offpage/tools/lib/`. Drawing code is unchanged so far. |
| Original doodle | Untouched and still renders |

### Verification run

| Test | Result |
|---|---|
| Reuse of `space-shorts/node_modules` by explicit path (no link) | Pass: all three packages resolve at the pinned versions |
| ffmpeg and ffprobe run | Pass (ffmpeg 6.0, ffprobe 4.0.2) |
| Chromium launches and draws to a canvas | Pass (Chromium 131); a test pixel in signal yellow read back exactly |
| Brand token self-check | Pass |
| Regression: 9 frames across the Outlook episode rendered by the original doodle and by the `offpage/paper` copy | Byte-identical |
| Text QA on the copy, all 1,995 frames | Pass, no issues |
| Without any modules configured | Fails with a clear message, as intended; OFFPAGE does not silently borrow another project's install |

The compatibility check for reusing the existing `node_modules` has passed. Reuse is still switched off in `tools/modules.config.json` until you choose it.

### Not ready — needs you

| Item | What is needed |
|---|---|
| Brand fonts | Approval to download the four families, and the source (upstream GitHub releases or Google Fonts). Sources and styles are listed in `offpage/brand/fonts/README.md`. |
| Dependencies | Choose: reuse `space-shorts/node_modules` (verified, no disk cost, creates a dependency on that folder) or `npm install` in `offpage/` (0.4 GB, fully independent) |
| Wordmark lettering | The board's `OFFPAGE.` is heavier and tighter than Space Grotesk Bold typeset normally. Trace the board, typeset and accept the difference, or supply a vector. |
| NOW headline weight | The board's condensed heavy headline is not reproducible in Space Grotesk Bold at that width. Tighten Space Grotesk, or name an extra face. |
| Third-party logos in news imagery | The board's NOW cover shows a company logo; the Outlook episode drew none. Keep the no-logo rule or allow it. |
| Outro per platform | The board's like / subscribe row is YouTube-specific. |
| ElevenLabs key for OFFPAGE | An `offpage/.env`; nothing can be voiced without it |
| Voice for OFFPAGE NOW | Default candidate is the Alistair voice |
| Committing the foundation | The 32 new `offpage/` files and this report are uncommitted; I was authorised for the checkpoint commits only |

### Not built yet

The paper engine still draws in doodle's look. Outstanding engine work, in order: brand palette and type roles in the engine, format switching, cut-paper pieces with shadows and texture, torn edges, layers, photo cutouts with duotone, torn-paper transitions, annotation set, recreated logos and marks, intro and outro, category templates, subtitle output, the single `check` command. Sizing is in `OFFPAGEMEDIA_TARGET_ARCHITECTURE.md` and `OFFPAGEMEDIA_IMPLEMENTATION_ROADMAP.md`.

The first on-brand still frames need the fonts and the wordmark decision.
