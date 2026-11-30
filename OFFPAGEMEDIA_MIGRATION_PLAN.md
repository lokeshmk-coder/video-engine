# OFFPAGEMEDIA — Migration Plan

Date: 2026-11-15. Companion documents: `OFFPAGEMEDIA_REPOSITORY_AUDIT.md` (findings), `OFFPAGEMEDIA_BACKUP_REPORT.md`, `OFFPAGEMEDIA_TARGET_ARCHITECTURE.md`, `OFFPAGEMEDIA_CONTENT_MIGRATION_MAP.md`, `OFFPAGEMEDIA_IMPLEMENTATION_ROADMAP.md`.

Nothing in this plan has been implemented. No source, audio, config, dependency or asset was changed. No code change starts until you approve.

## 1. Decisions this plan is built on

| Area | Decision |
|---|---|
| Brand | OFFPAGEMEDIA; public wordmark `OFFPAGE.`; tagline "Beyond the Obvious"; Instagram `@offpagemedia` |
| Colours | Ivory `#F1EDE2`, Ink `#171717`, Signal Yellow `#F1CC3D` |
| Type | Space Grotesk Bold (logo, headlines), Playfair Display (editorial headlines), Inter (body, captions), IBM Plex Mono (labels, timestamps) |
| Style | Editorial paper collage: torn edges, layered cutouts, realistic shadows and textures, monochrome imagery, yellow highlights |
| Categories | OFFPAGE NOW, OFFPAGE DISCOVER, OFFPAGE FILES |
| Old series | Hidden Tech, Inside Your Phone and Evolution's Leftovers are retired for new production |
| Existing work | Everything is preserved; nothing is deleted; engines stay independent |
| New engine | A separate OFFPAGE paper engine, copied from `space-shorts/doodle/` |
| Remote | Stay local; no push, no fetch, no remote change |
| Backup | Waived by the owner because of disk space (see the backup report) |

## 2. Phase 1 — Local recovery checkpoint

### 2.1 Current state (re-checked after Phase 0)

- Branch `main`, 35 commits ahead of `origin/main`. Remote is `origin` → `https://github.com/Terazion/video-engine.git`, untouched.
- 12 modified tracked files, 293 untracked files not covered by ignore rules (30.3 MB), no deletions, no stashes.

### 2.2 The 35 unpushed commits

| Dates | Commits | Content |
|---|---|---|
| 2026-09-06 | 1 | Baseline: black-hole rig modules, multi-config pipeline |
| 2026-10-01 | 11 | Rig modules and engine hooks, frozen-VO guard, production standards, configs for the black hole, Great Oxidation and Mitochondria series and one-offs, side pipelines (ocean, deep-blue, goosebumps), yawn Short, overview doc |
| 2026-10-13 | 13 | two-suns baseline; Leftovers series template; episodes 1 to 3 through checkpoints A, B, C |
| 2026-10-14 | 6 | Leftovers episodes 4 and 5 |
| 2026-10-16 | 3 | Leftovers episode 6 (series finale), head commit `8141a22` |

Nothing after 2026-10-16 is committed. The phone series, Hidden Tech, rig v2, the doodle engine and the music videos exist only as working-tree files.

### 2.3 Outstanding changes

| Group | Files | Size |
|---|---|---|
| Modified tracked files (docs, `.gitignore`, `index.html`, `rig.js`, `series-signature.js`, four scripts) | 12 | +291 / −20 lines |
| `space-shorts/rig-v2/` | 89 | 2.7 MB |
| `space-shorts/doodle/` | 20 | 0.4 MB |
| `space-shorts/config/` (hiccups, own-voice, hidden-01/02, phone-01 to 04 and variants) | 14 | 0.3 MB |
| `space-shorts/rig/` (five phone-series modules) | 5 | 0.1 MB |
| `space-shorts/assets/` (phone, hidden, hiccups, own-voice, footage sidecars, fonts) | about 85 | 10.5 MB |
| `music-videos/` | 68 | 5.0 MB |
| `space-shorts/_corrupted-vo-backup-20260926/` | 3 | 11.3 MB |
| OFFPAGEMEDIA documents | 6 | under 0.2 MB |

### 2.4 Recommended checkpoint strategy

With no backup, local commits are the only safety net available at almost no disk cost. The recommendation is a short series of commits on `main`, made only after you approve each one.

| # | Commit | Contents |
|---|---|---|
| 1 | Phone series support in rig v1 | The 12 modified tracked files and the 5 new `rig/` modules, fonts |
| 2 | Rig v2 engine | `space-shorts/rig-v2/` |
| 3 | Doodle engine and the Outlook episode | `space-shorts/doodle/` |
| 4 | Phone and Hidden Tech episodes | Their configs and assets, footage sidecars |
| 5 | hiccups and own-voice Shorts | Their configs and assets |
| 6 | Music videos | `music-videos/` |
| 7 | OFFPAGEMEDIA planning documents | The six Markdown files at the root |

Before each commit: list the exact files, confirm no `.env` or key is among them (all three `.env` files are already ignored), and show you the list.

Two items are left out on purpose until you decide:
- `space-shorts/_corrupted-vo-backup-20260926/` — 11 MB of known-bad audio from the September incident. It can stay untracked.
- The second worktree outside the repository.

After the commits, two optional steps strengthen the checkpoint without touching the remote:
- A local tag such as `pre-offpage-2026-11-15` on the last commit, so the pre-migration state has a name.
- A `git bundle` of the full history saved outside the repository (about 130 MB).

All OFFPAGE implementation then happens on a new local branch, for example `offpage/paper-engine`, so `main` stays as the recovery point.

**Approval needed:** I will not create any commit, tag, branch or bundle until you say so.

### 2.5 Commands that stay off-limits

`git reset`, `git clean`, `git checkout` or `git restore` to discard work, `git push`, `git fetch`, `git rebase`, `git stash -u`, any bulk rename, any bulk delete, and any repository-wide find-and-replace of branding.

## 3. Migration approach in one page

1. **Add, do not convert.** OFFPAGE lives in new folders. Old engines, configs, audio and renders are not edited.
2. **Copy doodle, do not edit it.** The Outlook episode keeps rendering from `space-shorts/doodle/` exactly as today.
3. **One brand file.** Colours, fonts, wordmark and layout rules are defined once and read by the paper engine and its tools.
4. **Shared tools are for new work only.** Voice-over, mixing, subtitles, encoding and QA are consolidated into a shared layer that the new engine uses. Old pipelines keep their own scripts.
5. **Old series become an archive.** Existing videos are catalogued under the three categories for reference. Re-releases are decided one by one.
6. **First release is an OFFPAGE NOW piece** on the new paper engine.

Details are in the architecture document, the content map and the roadmap.

## 4. Inputs I need from you before implementation

| # | Input | Why |
|---|---|---|
| 1 | Location of the approved reference board and extracted artifacts | The brief names them as the source of truth, but no OFFPAGE file other than these documents exists in the repository or its sibling folders |
| 2 | The `OFFPAGE.` wordmark as a vector or high-resolution file, if one exists | To avoid redrawing or reinterpreting the logo |
| 3 | Permission to download the four font families | Only `Inter-Var.ttf` is on disk (inside `music-videos/`). Space Grotesk, Playfair Display and IBM Plex Mono are not present as font files. All four are published under the SIL Open Font License. |
| 4 | Paper textures: supplied scans, or permission to generate them in code | The brief asks for realistic paper; doodle's texture is procedural |
| 5 | Approval of the checkpoint commits in section 2.4 | Recovery point before any code is written |
| 6 | Voice choice for OFFPAGE NOW | The Alistair voice used on the Outlook episode is the natural default |

## 5. Approval gates

| Gate | What you approve | What happens next |
|---|---|---|
| G0 | Checkpoint commits | Local recovery point exists |
| G1 | Target architecture and folder names | Shared layer and paper engine scaffolding are created |
| G2 | Brand style frames (static images from the engine) | Animation primitives and templates are built |
| G3 | Ten-second test clip | First NOW episode starts |
| G4 | Script and sources for the first episode | Voice-over is generated and frozen |
| G5 | Final render | Publishing, which you do manually |

## 6. Risks carried into the migration

| Risk | Status |
|---|---|
| No backup; all work since 2026-08-31 is on one disk | Open. Reduced, not removed, by local commits. A 2 GB USB copy of `space-shorts/audio/` and the timing files would cover the unrecoverable part. |
| Free space is 36.9 GB | Open. The 66-second Outlook episode produced 3.7 GB of PNG frames (1,995 frames), so each new one-minute render needs about that much working space. Existing `frames/` holds 98 GB, which could be cleared for space only if you choose to. |
| Reference board not available to me | Open. Blocks faithful style frames. |
| Fonts not on disk | Open. Blocks any on-brand render. |
| Old brand names in frozen audio | Documented in the content map. No audio is altered. |
