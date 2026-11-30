# OFFPAGEMEDIA — Media Archive Inventory

Date: 2026-11-15. Read-only inventory. No media file was deleted, moved, committed or modified.

Scope: every `out/` folder in the repository (rendered video, subtitles, thumbnails) and the two music release masters. Sizes and durations were read from the files with `ffprobe`. "Copy elsewhere" means a **byte-identical** file (same SHA-256) was found outside the repository.

## 1. Summary

| Item | Files | Size |
|---|---|---|
| Final videos (MP4 / MOV) | 68 | 3,478.9 MB |
| — with an identical copy outside the repository | 8 | 67.4 MB |
| — **only surviving copy is in the repository** | **60** | **3,411.5 MB** |
| Previews, tests, superseded and intermediate videos | 68 | 827.5 MB |
| Subtitle files (`.srt`) | 41 | 72 KB |
| Thumbnails and covers | 166 | 104.5 MB |
| Everything under `out/` folders, including review stills and logs | 1,645 | 5,596.7 MB |
| Music release masters | 2 | 55.6 MB |

None of the `out/` files is in git. All of them are on the one internal SSD.

### Where copies were searched

`<repo-parent>\videos`, `<repo-parent>\sciensmithweb`, `<repo-parent>\script`, and under the user profile: `Videos`, `Downloads`, `Documents`, `Music`, `OneDrive`, plus `%USERPROFILE%\musical` for the music masters. 78 media files were found in those places and compared by size and then SHA-256.

Not checked, because it cannot be checked from this machine: copies on YouTube, Instagram, phones, cloud drives that are not synced locally, or other computers. A video that has been uploaded still exists on the platform, but only as the platform's re-encoded version.

### Findings

1. **60 of 68 final videos have no other copy on this machine.** That includes every Leftovers, phone, Hidden Tech, black hole, Great Oxidation and Mitochondria Short except `why-space-is-silent`, both ocean Shorts, the documentary, and all music-video renders.
2. **The 8 with copies** are the seven Sciensmith explainers and `why-space-is-silent`, all in `<repo-parent>\videos\`. That folder is on the same SSD, so it is a second copy but not a backup.
3. `<repo-parent>\videos\shorts\earths-first-mass-extinction.mp4` has the same name as a repository final but **different content** (49.5 MB). It may be an earlier or later render; it was not opened.
4. No two final videos inside the repository are byte-identical. `dumbo-octopus-final.mp4` exists in two folders with the same duration but different bytes.
5. **Both music masters have identical originals** in `%USERPROFILE%\musical\output\` (6 copies of one, 5 of the other), and that project is its own git repository. The copies under `music-videos/` are duplicates.
6. Subtitles and thumbnails can be regenerated from the committed timing files, configs and stills. Final videos can be regenerated only by a full re-render, since the frame sequences are also outside git.

### Recommendation

| Group | Recommendation |
|---|---|
| The 60 sole-copy finals (3.4 GB) | Worth protecting. They are the finished product, and re-rendering them costs hours each on rig v1. Committing them would raise `.git` from about 1.1 GB to about 4.5 GB. Eight files exceed 100 MB, so they would block a normal push to GitHub unless Git LFS is used. An external drive or cloud folder is a better home for them than git. |
| The 8 finals with copies | No action needed. |
| Previews, tests, superseded renders (0.8 GB) | Do not commit. Candidates for removal later if you want disk space, at your decision. |
| Subtitles (72 KB) | Small enough to commit alongside finals if you commit those; otherwise regenerable. |
| Thumbnails (104.5 MB) | Optional. The chosen thumbnail per video is worth keeping; review sheets are not. |
| Music masters | Do not commit. Originals exist and the files are documented as copies. |

Nothing here has been acted on.

## 2. Music release masters

| File | Size | Duration | SHA-256 | Original elsewhere |
|---|---|---|---|---|
| `music-videos/001-coffee-at-2am/audio/001-coffee-at-2am.wav` | 22.8 MB | 83.0 s | `87b6ca16…2b643e` | Yes, 6 identical files, e.g. `%USERPROFILE%/musical/output/coffee_2am/v3/coffee-at-2am-s2048.wav` |
| `music-videos/002-first-light/audio/first-light.wav` | 30.2 MB | 110.0 s | `6cd38b3c…286497` | Yes, 5 identical files, including the recorded source `%USERPROFILE%/musical/output/first_light/v2-trim/first-light.wav` |

The second file's hash matches the value recorded in `music-videos/002-first-light/music/release.json`. Both are ignored by git on purpose (their `.gitignore` says "copy from the release folder").

## 3. Final videos

#### music-videos

| File | Size (MB) | Duration (s) | Frame | Modified | Copy elsewhere |
|---|---|---|---|---|---|
| `music-videos/001-coffee-at-2am/out/001-coffee-at-2am.master.mov` | 113.5 | 83.0 | 1920×1080 | 2026-10-02 | **None found** |
| `music-videos/001-coffee-at-2am/out/001-coffee-at-2am.mp4` | 93.9 | 83.0 | 1920×1080 | 2026-10-02 | **None found** |
| `music-videos/002-first-light/out/002-first-light-short.mp4` | 56.0 | 40.0 | 1080×1920 | 2026-10-03 | **None found** |
| `music-videos/002-first-light/out/002-first-light.master.mov` | 170.4 | 110.0 | 1920×1080 | 2026-10-03 | **None found** |
| `music-videos/002-first-light/out/002-first-light.mp4` | 144.1 | 110.0 | 1920×1080 | 2026-10-03 | **None found** |

#### sciensmith-video-engine

| File | Size (MB) | Duration (s) | Frame | Modified | Copy elsewhere |
|---|---|---|---|---|---|
| `sciensmith-video-engine/out/aiLearn-final.mp4` | 15.2 | 82.2 | 1920×1080 | 2026-08-29 | Yes: `<repo-parent>/videos/ai fundamentals/video 3/aiLearn-final.mp4` |
| `sciensmith-video-engine/out/aimldl-v2-full.mp4` | 14.0 | 166.2 | 1920×1080 | 2026-08-29 | Yes: `<repo-parent>/videos/ai fundamentals/video 2/aimldl-v2-full.mp4` |
| `sciensmith-video-engine/out/aiOrigin-demo.mp4` | 7.0 | 129.0 | 1920×1080 | 2026-08-27 | Yes: `<repo-parent>/videos/ai fundamentals/video 1/aiOrigin.mp4` |
| `sciensmith-video-engine/out/electricity-demo.mp4` | 3.6 | 59.6 | 1920×1080 | 2026-08-25 | Yes: `<repo-parent>/videos/physics & electricity/video1/electricity-demo.mp4` |
| `sciensmith-video-engine/out/generators-demo.mp4` | 6.2 | 78.3 | 1920×1080 | 2026-08-26 | Yes: `<repo-parent>/videos/physics & electricity/video4/generators-demo.mp4` |
| `sciensmith-video-engine/out/magnets-demo.mp4` | 3.8 | 73.8 | 1920×1080 | 2026-08-25 | Yes: `<repo-parent>/videos/physics & electricity/video2/magnets-explanation.mp4` |
| `sciensmith-video-engine/out/motor-demo.mp4` | 4.4 | 78.5 | 1920×1080 | 2026-08-25 | Yes: `<repo-parent>/videos/physics & electricity/video3/motor-demo.mp4` |

#### space-shorts

| File | Size (MB) | Duration (s) | Frame | Modified | Copy elsewhere |
|---|---|---|---|---|---|
| `space-shorts/out/black-hole-eats-earth.mp4` | 7.8 | 36.4 | 1080×1920 | 2026-09-02 | **None found** |
| `space-shorts/out/earths-atmosphere-before-oxygen.mp4` | 4.8 | 36.3 | 1080×1920 | 2026-09-19 | **None found** |
| `space-shorts/out/earths-first-mass-extinction.mp4` | 28.9 | 41.5 | 1080×1920 | 2026-09-21 | **None found** |
| `space-shorts/out/every-complex-cell-runs-on-captured-bacteria.mp4` | 2.6 | 7.2 | 1080×1920 | 2026-09-20 | **None found** |
| `space-shorts/out/hiccups.mp4` | 28.3 | 33.8 | 1080×1920 | 2026-10-05 | **None found** |
| `space-shorts/out/hidden-01/hidden-01_final.mp4` | 133.3 | 65.3 | 1080×1920 | 2026-11-10 | **None found** |
| `space-shorts/out/hidden-02/hidden-02_final.mp4` | 132.6 | 63.6 | 1080×1920 | 2026-11-13 | **None found** |
| `space-shorts/out/hidden-n01/hidden-n01_final.mp4` | 40.2 | 66.5 | 1080×1920 | 2026-11-14 | **None found** |
| `space-shorts/out/how-close-is-the-nearest-black-hole.mp4` | 4.0 | 32.0 | 1080×1920 | 2026-09-09 | **None found** |
| `space-shorts/out/how-plants-ended-one-world-to-build-ours.mp4` | 40.4 | 25.9 | 1080×1920 | 2026-09-21 | **None found** |
| `space-shorts/out/how-your-cells-run-a-tiny-turbine.mp4` | 20.0 | 42.7 | 1080×1920 | 2026-09-24 | **None found** |
| `space-shorts/out/leftovers-01-blind-spot.mp4` | 14.5 | 43.8 | 1080×1920 | 2026-10-13 | **None found** |
| `space-shorts/out/leftovers-02-goosebumps.mp4` | 12.1 | 46.2 | 1080×1920 | 2026-10-13 | **None found** |
| `space-shorts/out/leftovers-03-vitamin-c.mp4` | 12.7 | 41.0 | 1080×1920 | 2026-10-13 | **None found** |
| `space-shorts/out/leftovers-04-ear-bones.mp4` | 12.8 | 44.0 | 1080×1920 | 2026-10-14 | **None found** |
| `space-shorts/out/leftovers-05-lost-nerve.mp4` | 11.8 | 45.7 | 1080×1920 | 2026-10-14 | **None found** |
| `space-shorts/out/leftovers-06-built-from-fish.mp4` | 11.0 | 40.0 | 1080×1920 | 2026-10-16 | **None found** |
| `space-shorts/out/own-voice.mp4` | 12.8 | 31.5 | 1080×1920 | 2026-10-02 | **None found** |
| `space-shorts/out/phone-01/phone-01_final.mp4` | 16.1 | 66.2 | 1080×1920 | 2026-10-23 | **None found** |
| `space-shorts/out/phone-02-long/phone-02-long_final.mp4` | 1064.3 | 382.0 | 1920×1080 | 2026-11-03 | **None found** |
| `space-shorts/out/phone-02/phone-02_final.mp4` | 290.7 | 108.7 | 1080×1920 | 2026-10-28 | **None found** |
| `space-shorts/out/phone-03/phone-03_final.mp4` | 47.1 | 69.9 | 1080×1920 | 2026-11-04 | **None found** |
| `space-shorts/out/phone-04/phone-04_final.mp4` | 86.2 | 56.4 | 1080×1920 | 2026-11-04 | **None found** |
| `space-shorts/out/the-bacterium-still-dividing-inside-you.mp4` | 5.2 | 39.2 | 1080×1920 | 2026-09-20 | **None found** |
| `space-shorts/out/the-cell-that-ate-another-cell.mp4` | 4.6 | 32.6 | 1080×1920 | 2026-09-20 | **None found** |
| `space-shorts/out/the-day-a-computer-beat-the-world-chess-champion.mp4` | 11.8 | 39.7 | 1080×1920 | 2026-09-27 | **None found** |
| `space-shorts/out/the-first-real-photo-of-a-black-hole.mp4` | 7.9 | 34.2 | 1080×1920 | 2026-09-06 | **None found** |
| `space-shorts/out/the-great-oxidation-event-full-landscape.mp4` | 142.3 | 145.3 | 1920×1080 | 2026-09-24 | **None found** |
| `space-shorts/out/the-great-oxidation-event-full.mp4` | 63.5 | 145.3 | 1080×1920 | 2026-09-19 | **None found** |
| `space-shorts/out/the-great-oxidation-event.mp4` | 44.9 | 47.6 | 1080×1920 | 2026-09-19 | **None found** |
| `space-shorts/out/the-invasion-inside-your-cells.mp4` | 2.0 | 17.9 | 1080×1920 | 2026-09-20 | **None found** |
| `space-shorts/out/the-plant-that-poisoned-the-planet.mp4` | 11.6 | 30.1 | 1080×1920 | 2026-09-19 | **None found** |
| `space-shorts/out/the-real-reason-challenger-exploded.mp4` | 11.1 | 45.4 | 1080×1920 | 2026-09-15 | **None found** |
| `space-shorts/out/the-second-invasion-that-built-plants.mp4` | 28.8 | 40.9 | 1080×1920 | 2026-09-20 | **None found** |
| `space-shorts/out/the-survivors-that-became-us.mp4` | 29.0 | 41.5 | 1080×1920 | 2026-09-21 | **None found** |
| `space-shorts/out/two-suns-ig.mp4` | 27.9 | 31.7 | 1080×1920 | 2026-10-07 | **None found** |
| `space-shorts/out/two-suns.mp4` | 26.0 | 31.7 | 1080×1920 | 2026-10-07 | **None found** |
| `space-shorts/out/what-actually-is-a-black-hole.mp4` | 11.8 | 43.0 | 1080×1920 | 2026-09-06 | **None found** |
| `space-shorts/out/what-happens-if-you-fall-into-a-black-hole.mp4` | 5.1 | 43.0 | 1080×1920 | 2026-09-05 | **None found** |
| `space-shorts/out/what-if-sun-disappeared.mp4` | 5.8 | 37.4 | 1080×1920 | 2026-08-31 | **None found** |
| `space-shorts/out/whats-at-the-center-of-a-black-hole.mp4` | 6.6 | 35.2 | 1080×1920 | 2026-09-08 | **None found** |
| `space-shorts/out/why-cant-you-tickle-yourself.mp4` | 19.4 | 31.0 | 1080×1920 | 2026-09-26 | **None found** |
| `space-shorts/out/why-do-your-fingers-wrinkle-in-water-footage.mp4` | 39.3 | 37.6 | 1080×1920 | 2026-09-27 | **None found** |
| `space-shorts/out/why-do-your-fingers-wrinkle-in-water.mp4` | 9.3 | 39.1 | 1080×1920 | 2026-09-27 | **None found** |
| `space-shorts/out/why-does-spicy-food-feel-hot.mp4` | 13.0 | 33.8 | 1080×1920 | 2026-09-26 | **None found** |
| `space-shorts/out/why-doesnt-a-black-hole-suck-you-in.mp4` | 4.1 | 23.8 | 1080×1920 | 2026-09-10 | **None found** |
| `space-shorts/out/why-doesnt-moon-fall.mp4` | 7.8 | 39.3 | 1080×1920 | 2026-09-01 | **None found** |
| `space-shorts/out/why-space-is-silent.mp4` | 13.2 | 33.3 | 1080×1920 | 2026-08-30 | Yes: `<repo-parent>/videos/shorts/whyisspacesilent/why-space-is-silent.mp4` |
| `space-shorts/out/why-your-cells-needed-an-invader.mp4` | 6.9 | 39.8 | 1080×1920 | 2026-09-20 | **None found** |
| `space-shorts/out/yawn.mp4` | 21.5 | 34.3 | 1080×1920 | 2026-10-01 | **None found** |

#### space-shorts / 2D

| File | Size (MB) | Duration (s) | Frame | Modified | Copy elsewhere |
|---|---|---|---|---|---|
| `space-shorts/deep-blue-2d/out/deep-blue-2d.mp4` | 43.8 | 39.7 | 1080×1920 | 2026-09-28 | **None found** |
| `space-shorts/goosebumps-2d/out/goosebumps-2d.mp4` | 90.5 | 37.1 | 1080×1920 | 2026-10-01 | **None found** |

#### space-shorts / ocean-shorts

| File | Size (MB) | Duration (s) | Frame | Modified | Copy elsewhere |
|---|---|---|---|---|---|
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/out/final/dumbo-documentary-final.mp4` | 54.2 | 162.9 | 1920×1080 | 2026-09-14 | **None found** |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/out/dumbo-octopus-final.mp4` | 17.5 | 40.0 | 1080×1920 | 2026-09-12 | **None found** |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/out/final/dumbo-octopus-final.mp4` | 17.5 | 40.0 | 1080×1920 | 2026-09-12 | **None found** |
| `space-shorts/ocean-shorts/video-02-anglerfish/out/final/anglerfish-final.mp4` | 7.9 | 34.0 | 1080×1920 | 2026-09-13 | **None found** |

## 4. Previews, tests, superseded and intermediate videos

Grouped by folder. These are low-resolution previews, test clips, pre-fix versions kept for comparison, and verification clips.

| Folder | Files | Size (MB) |
|---|---|---|
| `music-videos/001-coffee-at-2am/out/` | 1 | 10.8 |
| `music-videos/002-first-light/out/` | 2 | 21.6 |
| `sciensmith-video-engine/out/` | 4 | 42.5 |
| `sciensmith-video-engine/out/aimldl-v2-clips/` | 25 | 4.2 |
| `sciensmith-video-engine/out/aud/` | 4 | 3.9 |
| `sciensmith-video-engine/out/verify/` | 8 | 13.5 |
| `space-shorts/out/` | 8 | 46.4 |
| `space-shorts/out/hidden-01/` | 1 | 5.2 |
| `space-shorts/out/hidden-01/fix/` | 2 | 138.4 |
| `space-shorts/out/hidden-02/` | 1 | 19.1 |
| `space-shorts/out/hidden-02/fix/` | 2 | 151.7 |
| `space-shorts/out/hidden-n01/` | 1 | 6.6 |
| `space-shorts/out/phone-01/` | 2 | 9.1 |
| `space-shorts/out/phone-02/` | 2 | 96.7 |
| `space-shorts/out/phone-02-long/` | 1 | 178.3 |
| `space-shorts/out/phone-03/` | 3 | 61.6 |
| `space-shorts/out/phone-04/` | 1 | 18.0 |

## 5. Subtitle files

| File | Size (KB) | Copy elsewhere |
|---|---|---|
| `sciensmith-video-engine/out/aiLearn.srt` | 2.2 | Yes: `<repo-parent>/videos/ai fundamentals/video 3/aiLearn.srt` |
| `sciensmith-video-engine/out/aiMlDl.srt` | 5.0 | Yes: `<repo-parent>/videos/ai fundamentals/video 2/aiMlDl.srt` |
| `sciensmith-video-engine/out/srt-v2/aiMlDl.srt` | 5.0 | None found |
| `sciensmith-video-engine/out/srt-v2/aiMlDl.v3.srt` | 5.0 | Yes: `<repo-parent>/videos/ai fundamentals/video 2/aiMlDl.srt` |
| `sciensmith-video-engine/out/srt-work/aiMlDl.draft.srt` | 5.2 | None found |
| `sciensmith-video-engine/out/srt-work/aiMlDl.v1-desynced.srt` | 5.2 | None found |
| `sciensmith-video-engine/out/srt-work/aiMlDl.v1-rework.srt` | 5.2 | None found |
| `space-shorts/out/black-hole-eats-earth.srt` | 0.8 | None found |
| `space-shorts/out/earths-atmosphere-before-oxygen.srt` | 0.7 | None found |
| `space-shorts/out/earths-first-mass-extinction.srt` | 0.9 | None found |
| `space-shorts/out/every-complex-cell-runs-on-captured-bacteria.srt` | 0.8 | None found |
| `space-shorts/out/hiccups.srt` | 0.7 | None found |
| `space-shorts/out/how-close-is-the-nearest-black-hole.srt` | 0.7 | None found |
| `space-shorts/out/how-plants-ended-one-world-to-build-ours.srt` | 0.6 | None found |
| `space-shorts/out/leftovers-01-blind-spot.srt` | 1.0 | None found |
| `space-shorts/out/leftovers-02-goosebumps.srt` | 0.9 | None found |
| `space-shorts/out/leftovers-03-vitamin-c.srt` | 0.8 | None found |
| `space-shorts/out/leftovers-04-ear-bones.srt` | 0.9 | None found |
| `space-shorts/out/leftovers-05-lost-nerve.srt` | 0.9 | None found |
| `space-shorts/out/leftovers-06-built-from-fish.srt` | 0.8 | None found |
| `space-shorts/out/own-voice.srt` | 0.6 | None found |
| `space-shorts/out/phone-02-long/phone-02-long.en.srt` | 8.8 | None found |
| `space-shorts/out/the-bacterium-still-dividing-inside-you.srt` | 0.8 | None found |
| `space-shorts/out/the-cell-that-ate-another-cell.srt` | 0.7 | None found |
| `space-shorts/out/the-day-a-computer-beat-the-world-chess-champion.srt` | 0.9 | None found |
| `space-shorts/out/the-first-real-photo-of-a-black-hole.srt` | 0.7 | None found |
| `space-shorts/out/the-great-oxidation-event-full-landscape.srt` | 3.0 | None found |
| `space-shorts/out/the-great-oxidation-event-full.srt` | 3.0 | None found |
| `space-shorts/out/the-great-oxidation-event.srt` | 0.9 | None found |
| `space-shorts/out/the-invasion-inside-your-cells.srt` | 0.7 | None found |
| `space-shorts/out/the-plant-that-poisoned-the-planet.srt` | 0.6 | None found |
| `space-shorts/out/the-real-reason-challenger-exploded.srt` | 1.0 | None found |
| `space-shorts/out/the-second-invasion-that-built-plants.srt` | 0.8 | None found |
| `space-shorts/out/the-survivors-that-became-us.srt` | 0.8 | None found |
| `space-shorts/out/two-suns.srt` | 0.7 | None found |
| `space-shorts/out/what-actually-is-a-black-hole.srt` | 0.9 | None found |
| `space-shorts/out/what-happens-if-you-fall-into-a-black-hole.srt` | 0.9 | None found |
| `space-shorts/out/whats-at-the-center-of-a-black-hole.srt` | 0.7 | None found |
| `space-shorts/out/why-doesnt-a-black-hole-suck-you-in.srt` | 0.5 | None found |
| `space-shorts/out/why-your-cells-needed-an-invader.srt` | 0.8 | None found |
| `space-shorts/out/yawn.srt` | 0.6 | None found |

## 6. Thumbnails and covers

Files under `out/` whose name marks them as a thumbnail or cover, plus the per-video `out/<id>.png` thumbnails. Review stills and contact sheets are not listed.

| File | Size (MB) |
|---|---|
| `music-videos/001-coffee-at-2am/out/001-coffee-at-2am-thumbnail.png` | 2.4 |
| `sciensmith-video-engine/out/aimldl-f2125-midring.png` | 0.1 |
| `sciensmith-video-engine/out/aimldl-f3650-innerring.png` | 0.1 |
| `sciensmith-video-engine/out/aimldl-f400-intro.png` | 0.1 |
| `sciensmith-video-engine/out/aimldl-f5400-nesting.png` | 0.1 |
| `sciensmith-video-engine/out/aimldl-f6015-nesting-to-why.png` | 0.1 |
| `sciensmith-video-engine/out/aimldl-f6920-outro.png` | 0.1 |
| `sciensmith-video-engine/out/aimldl2-f6009-why-cover-start.png` | 0.1 |
| `sciensmith-video-engine/out/aimldl2-f6027-cn-last-frame.png` | 0.0 |
| `sciensmith-video-engine/out/aimldl2-f6028-cn-unmounted.png` | 0.0 |
| `sciensmith-video-engine/out/commutator-check.png` | 0.1 |
| `sciensmith-video-engine/out/conceptnest-outer-f1400.png` | 0.1 |
| `sciensmith-video-engine/out/conceptnest-payoff-f5400.png` | 0.1 |
| `sciensmith-video-engine/out/final-intro.png` | 0.1 |
| `sciensmith-video-engine/out/final-outro.png` | 0.1 |
| `sciensmith-video-engine/out/final-pole-labels.png` | 0.0 |
| `sciensmith-video-engine/out/final-rotation0.png` | 0.1 |
| `sciensmith-video-engine/out/final-rotation180.png` | 0.1 |
| `sciensmith-video-engine/out/fix-domains-10s.png` | 0.1 |
| `sciensmith-video-engine/out/fix-poles-flip-mid.png` | 0.1 |
| `sciensmith-video-engine/out/fix-realworld-labels.png` | 0.1 |
| `sciensmith-video-engine/out/full-intro.png` | 0.1 |
| `sciensmith-video-engine/out/full-outro.png` | 0.1 |
| `sciensmith-video-engine/out/generators-caption-fixed.png` | 0.3 |
| `sciensmith-video-engine/out/generators-final-bridge.png` | 0.1 |
| `sciensmith-video-engine/out/generators-final-intro.png` | 0.1 |
| `sciensmith-video-engine/out/generators-final-outro.png` | 0.1 |
| `sciensmith-video-engine/out/generators-realworld-icons.png` | 0.3 |
| `sciensmith-video-engine/out/keeps-spinning-f000.png` | 0.0 |
| `sciensmith-video-engine/out/keeps-spinning-f019-colored.png` | 0.1 |
| `sciensmith-video-engine/out/keeps-spinning-f019.png` | 0.1 |
| `sciensmith-video-engine/out/keeps-spinning-f038.png` | 0.1 |
| `sciensmith-video-engine/out/keeps-spinning-f056.png` | 0.1 |
| `sciensmith-video-engine/out/keeps-spinning-f075.png` | 0.1 |
| `sciensmith-video-engine/out/layerstack-l1-f180.png` | 0.0 |
| `sciensmith-video-engine/out/layerstack-settled-f600.png` | 0.1 |
| `sciensmith-video-engine/out/ruleflow-full-f230.png` | 0.1 |
| `sciensmith-video-engine/out/ruleflow-mid-f90.png` | 0.1 |
| `sciensmith-video-engine/out/spamsplit-full-f220.png` | 0.1 |
| `sciensmith-video-engine/out/spamsplit-mid-f60.png` | 0.1 |
| `sciensmith-video-engine/out/verify-breakthrough.png` | 0.1 |
| `sciensmith-video-engine/out/whyitmatters-full-f210.png` | 0.1 |
| `sciensmith-video-engine/out/whyitmatters-left-f70.png` | 0.1 |
| `space-shorts/ocean-shorts/_shelved-pistol-shrimp/captions/cards/out/decibel-card.png` | 0.1 |
| `space-shorts/ocean-shorts/_shelved-pistol-shrimp/captions/cards/out/endcard.png` | 0.6 |
| `space-shorts/ocean-shorts/_shelved-pistol-shrimp/captions/cards/out/sun-comparison-card.png` | 0.1 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/endcard.png` | 0.5 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-arctic-0.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-arctic-1.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-arctic-2.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-arctic-3.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-arctic-4.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-arctic-5.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-arctic-6.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-arctic-7.png` | 0.1 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-cold-open.png` | 0.1 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-gulf-of-mexico-0.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-gulf-of-mexico-1.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-gulf-of-mexico-2.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-gulf-of-mexico-3.png` | 0.1 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-gulf-of-mexico-4.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-gulf-of-mexico-5.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-gulf-of-mexico-6.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-gulf-of-mexico-7.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-gulf-of-mexico-8.png` | 0.1 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-map-transition-1.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-map-transition-2.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-se-us-callback.png` | 0.1 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-species-recap.png` | 0.1 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-stepping-stones-0.png` | 0.1 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-stepping-stones-1.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-stepping-stones-2.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-stepping-stones-3.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-stepping-stones-4.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/line-caption-title-intro.png` | 0.0 |
| `space-shorts/ocean-shorts/documentary-dumbo-octopus/captions/cards/out/thumbnail-title.png` | 0.3 |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/captions/cards/out/depth-card.png` | 0.1 |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/captions/cards/out/endcard.png` | 0.6 |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/captions/cards/out/line-caption-button.png` | 0.0 |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/captions/cards/out/line-caption-curious-fact.png` | 0.0 |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/captions/cards/out/line-caption-curious-humor.png` | 0.0 |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/captions/cards/out/line-caption-hook.png` | 0.0 |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/captions/cards/out/line-caption-payoff.png` | 0.0 |
| `space-shorts/ocean-shorts/video-01-dumbo-octopus/captions/cards/out/thumbnail-title.png` | 0.1 |
| `space-shorts/ocean-shorts/video-02-anglerfish/captions/cards/out/endcard.png` | 0.6 |
| `space-shorts/ocean-shorts/video-02-anglerfish/captions/cards/out/line-caption-button.png` | 0.0 |
| `space-shorts/ocean-shorts/video-02-anglerfish/captions/cards/out/line-caption-curious-fact.png` | 0.0 |
| `space-shorts/ocean-shorts/video-02-anglerfish/captions/cards/out/line-caption-curious-humor.png` | 0.0 |
| `space-shorts/ocean-shorts/video-02-anglerfish/captions/cards/out/line-caption-grounding-cut.png` | 0.0 |
| `space-shorts/ocean-shorts/video-02-anglerfish/captions/cards/out/line-caption-hook.png` | 0.0 |
| `space-shorts/ocean-shorts/video-02-anglerfish/captions/cards/out/line-caption-payoff.png` | 0.0 |
| `space-shorts/ocean-shorts/video-02-anglerfish/captions/cards/out/thumbnail-title.png` | 0.3 |
| `space-shorts/out/black-hole-eats-earth.png` | 0.3 |
| `space-shorts/out/earths-atmosphere-before-oxygen.png` | 0.3 |
| `space-shorts/out/earths-first-mass-extinction.png` | 3.4 |
| `space-shorts/out/every-complex-cell-runs-on-captured-bacteria.png` | 0.7 |
| `space-shorts/out/hiccups.png` | 1.5 |
| `space-shorts/out/hidden-01/thumbnails/a_hook.png` | 2.0 |
| `space-shorts/out/hidden-01/thumbnails/b_double.png` | 2.0 |
| `space-shorts/out/hidden-01/thumbnails/c_keypad.png` | 2.2 |
| `space-shorts/out/hidden-01/thumbnails/sheet_180x320.png` | 0.2 |
| `space-shorts/out/hidden-01/thumbnails/sheet_320x180.png` | 0.1 |
| `space-shorts/out/hidden-02/thumbnails/a_hook.png` | 0.8 |
| `space-shorts/out/hidden-02/thumbnails/b_coil.png` | 2.3 |
| `space-shorts/out/hidden-02/thumbnails/c_expired.png` | 2.0 |
| `space-shorts/out/hidden-02/thumbnails/sheet_180x320.png` | 0.3 |
| `space-shorts/out/hidden-n01/thumbnails/a.png` | 1.5 |
| `space-shorts/out/hidden-n01/thumbnails/b.png` | 1.8 |
| `space-shorts/out/hidden-n01/thumbnails/c.png` | 1.7 |
| `space-shorts/out/hidden-n01/thumbnails/sheet_180x320.png` | 0.2 |
| `space-shorts/out/how-close-is-the-nearest-black-hole.png` | 0.4 |
| `space-shorts/out/how-plants-ended-one-world-to-build-ours.png` | 0.7 |
| `space-shorts/out/leftovers-01-blind-spot-thumb.png` | 0.1 |
| `space-shorts/out/leftovers-02-goosebumps-thumb.png` | 1.2 |
| `space-shorts/out/leftovers-03-vitamin-c-thumb.png` | 1.5 |
| `space-shorts/out/leftovers-04-ear-bones-thumb.png` | 2.0 |
| `space-shorts/out/leftovers-05-lost-nerve-thumb.png` | 0.8 |
| `space-shorts/out/leftovers-06-built-from-fish-thumb.png` | 1.9 |
| `space-shorts/out/own-voice.png` | 1.0 |
| `space-shorts/out/phone-01/thumb_a.png` | 0.6 |
| `space-shorts/out/phone-01/thumb_b.png` | 0.2 |
| `space-shorts/out/phone-01/thumb_c.png` | 0.2 |
| `space-shorts/out/phone-02-long/thumbs/_raw/a.png` | 2.0 |
| `space-shorts/out/phone-02-long/thumbs/_raw/b.png` | 2.3 |
| `space-shorts/out/phone-02-long/thumbs/_raw/c.png` | 2.1 |
| `space-shorts/out/phone-02-long/thumbs/previews_320x180_side-by-side.png` | 0.4 |
| `space-shorts/out/phone-02-long/thumbs/thumb_a_preview_320x180.png` | 0.1 |
| `space-shorts/out/phone-02-long/thumbs/thumb_a_where-does-your-20-go.png` | 1.4 |
| `space-shorts/out/phone-02-long/thumbs/thumb_b_2-seconds-4-stops.png` | 1.7 |
| `space-shorts/out/phone-02-long/thumbs/thumb_b_preview_320x180.png` | 0.1 |
| `space-shorts/out/phone-02-long/thumbs/thumb_c_money-cut-not-received.png` | 1.4 |
| `space-shorts/out/phone-02-long/thumbs/thumb_c_preview_320x180.png` | 0.1 |
| `space-shorts/out/phone-02/thumb_a.png` | 2.2 |
| `space-shorts/out/phone-02/thumb_b.png` | 2.3 |
| `space-shorts/out/phone-02/thumb_c.png` | 2.6 |
| `space-shorts/out/phone-03/final_samples/thumbs.jpg` | 0.1 |
| `space-shorts/out/phone-03/thumbnails/thumb_a_hook.png` | 0.8 |
| `space-shorts/out/phone-03/thumbnails/thumb_b_blocked.png` | 0.6 |
| `space-shorts/out/phone-03/thumbnails/thumb_c_sender.png` | 0.7 |
| `space-shorts/out/phone-04/final_samples/thumbs.jpg` | 0.1 |
| `space-shorts/out/phone-04/thumbnails/thumb_a_hook.png` | 1.1 |
| `space-shorts/out/phone-04/thumbnails/thumb_b_tag_xray.png` | 2.0 |
| `space-shorts/out/phone-04/thumbnails/thumb_c_cash.png` | 1.0 |
| `space-shorts/out/the-bacterium-still-dividing-inside-you.png` | 0.7 |
| `space-shorts/out/the-cell-that-ate-another-cell.png` | 0.7 |
| `space-shorts/out/the-first-real-photo-of-a-black-hole.png` | 0.5 |
| `space-shorts/out/the-great-oxidation-event-full-landscape-thumb-320x180.png` | 0.1 |
| `space-shorts/out/the-great-oxidation-event-full-landscape-thumb.png` | 3.5 |
| `space-shorts/out/the-great-oxidation-event-full.png` | 3.4 |
| `space-shorts/out/the-great-oxidation-event.png` | 2.2 |
| `space-shorts/out/the-invasion-inside-your-cells.png` | 0.7 |
| `space-shorts/out/the-plant-that-poisoned-the-planet.png` | 3.5 |
| `space-shorts/out/the-real-reason-challenger-exploded.png` | 3.2 |
| `space-shorts/out/the-second-invasion-that-built-plants.png` | 3.7 |
| `space-shorts/out/the-survivors-that-became-us.png` | 2.9 |
| `space-shorts/out/two-suns-frame0-lossless.png` | 1.5 |
| `space-shorts/out/two-suns-frame0.png` | 0.9 |
| `space-shorts/out/two-suns-ig-cover.jpg` | 0.1 |
| `space-shorts/out/two-suns-thumb-mock.png` | 0.9 |
| `space-shorts/out/two-suns.png` | 1.3 |
| `space-shorts/out/what-actually-is-a-black-hole.png` | 0.5 |
| `space-shorts/out/what-happens-if-you-fall-into-a-black-hole.png` | 0.3 |
| `space-shorts/out/whats-at-the-center-of-a-black-hole.png` | 0.5 |
| `space-shorts/out/why-do-your-fingers-wrinkle-in-water-footage.png` | 1.4 |
| `space-shorts/out/why-your-cells-needed-an-invader.png` | 0.4 |
| `space-shorts/out/yawn.png` | 1.3 |
