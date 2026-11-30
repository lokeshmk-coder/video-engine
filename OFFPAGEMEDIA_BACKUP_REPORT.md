# OFFPAGEMEDIA — Backup Report

Date: 2026-11-15. Repository: `<repo>`.

## Result

**No backup was made. Backup verification did not run and cannot be reported as passed.**

A full backup is not possible on this machine, and the owner chose to proceed without one. The repository is exactly as it was: nothing was copied, moved, deleted or changed during Phase 0.

## Why a full backup was not possible

| Fact | Value |
|---|---|
| Repository size | 130.86 GB |
| Files / folders | 163,516 files, 2,632 folders |
| Drives on this PC | `C:` only (NTFS, 474.7 GB, one Samsung NVMe SSD). `E:` is an empty optical drive. |
| Free space on `C:` | 36.9 GB |
| Network or external drives | None connected |
| Shortfall for a full copy | About 94 GB |

Any copy placed on `C:` would also sit on the same physical disk as the original, so it would not protect against disk failure.

## Decision record

The options offered were: an external drive, a network share, a same-disk copy without rendered frames (about 32.7 GB), or a same-disk copy of critical files only.

Owner's answer, verbatim: *"if space is constraint backup is not needed lets start fresh"*.

Interpretation applied: the backup requirement is waived, and new OFFPAGE work is built alongside the existing folders. It was **not** read as permission to delete or reset anything; every existing file stays in place.

## What was inspected

All figures below were measured on 2026-11-15.

### Size by area

| Area | Files | Size (GB) | In git? |
|---|---|---|---|
| `space-shorts/frames` | 100,164 | 98.13 | Ignored |
| `music-videos/002-first-light` | 20,098 | 11.14 | Untracked; frames, plates and footage ignored |
| `music-videos/001-coffee-at-2am` | 4,140 | 6.06 | Untracked; frames ignored |
| `space-shorts/out` | 1,106 | 4.33 | Ignored |
| `space-shorts/assets` | 10,508 | 3.81 | Partly tracked; footage ignored |
| `space-shorts/goosebumps-2d` | 1,127 | 1.57 | Source tracked |
| `space-shorts/audio` | 873 | 1.54 | **Ignored** |
| `space-shorts/deep-blue-2d` | 1,225 | 1.38 | Source tracked |
| `node_modules` (three projects) | 22,137 | 1.61 | Ignored |
| `space-shorts/ocean-shorts` | 235 | 0.61 | Source tracked; footage ignored |
| `sciensmith-video-engine/out` + `tools` | 480 | 0.47 | Ignored |
| `.git` | about 890 | 0.13 | — |
| All source, configs and docs | — | under 0.1 | Mixed |

### Git state

| Item | Value |
|---|---|
| Branch | `main` |
| Remote | `origin` → `https://github.com/Terazion/video-engine.git` (unchanged, not contacted) |
| Unpushed commits | 35 |
| Modified tracked files | 12 |
| Untracked, not ignored | 293 files, 30.3 MB (includes the audit document) |
| Stashes, tags, deleted files | None |
| Symbolic links or junctions | None |
| Longest path | 248 characters (under the 260 limit) |
| Second worktree | `<repo-parent>\videoengine.worktrees\understanding-agent-functionality` (outside the repo, not inspected) |

### Critical files that exist only on this disk

| Item | Count | Size |
|---|---|---|
| `space-shorts/audio/` voice-over folders | 51 folders | 1.6 GB |
| `vo.wav` final voice-over tracks | 53 | within the above |
| `vo.wav.orig` pristine takes (before SFX mixing) | 12 | within the above |
| `space-shorts/config/*.timing.json` | 50 | small |
| `doodle/episodes/hidden-n01.timing.json` | 1 | small, not ignored |
| Final MP4s, SRTs and thumbnails in `out/` folders | about 75 MP4s | about 5 GB |

These are git-ignored (except the doodle timing file). ElevenLabs output cannot be regenerated identically, so they cannot be rebuilt from source.

## Exceptions and open risk

- No files were inaccessible during inspection; the size scan reported zero enumeration errors.
- No backup log or file manifest exists, because no copy was made.
- **Residual risk:** a disk failure, an accidental delete or a destructive git command would lose all work since 2026-08-31, including every frozen voice-over.

## Low-cost protection still available

None of these was done. Each fits in the current free space; the first two need only megabytes.

| Option | Covers | Size | Protects against |
|---|---|---|---|
| Local git commits of the 293 untracked files and 12 modified files | All source, configs, engines | 30 MB | Accidental deletion, bad edits |
| `git bundle` of the whole history, saved outside the repo | All commits, including the 35 unpushed | About 130 MB | Repository corruption |
| Copy of `space-shorts/audio/` and `config/*.timing.json` to another folder on `C:` | Frozen voice-overs and timings | 1.6 GB | Accidental deletion |
| Copy of the same to a USB stick or any external storage | Same | 1.6 GB | Disk failure |
| Full copy to an external drive of 150 GB or more | Everything | 131 GB | Everything |

The fourth option needs only a 2 GB USB stick and covers the part that cannot be regenerated.
