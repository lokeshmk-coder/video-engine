# WEEKLY 001 Reel: chart renderer code review (gate 1)

**Date:** 28 Nov 2026. **Scope:** the new WEEKLY scene set and its four chart types (bar, gauge, grid, ledger), plus the three small changes to shared Reel code they need. **Nothing committed.**

## Verdict

**PASS. Ready for the voice step.** Six issues were found and fixed during review. One behaviour needs your decision (subtitles, §4). No regressions: the two existing Reels re-rendered **byte-for-byte identical** (21/21 frames).

## 1. What changed

| File | Status | Change |
|---|---|---|
| `reel/src/weekly/geom.ts` | new, 62 lines | Pure chart geometry, no drawing: `bar` (proportional segments), `percentLabels` (whole numbers summing to 100), `gauge` (share of the full requirement, from → to), `grid` (k of n cells), `ledger` (card stacking). Rejects zero, negative, non-finite and out-of-range values. |
| `reel/src/weekly/w1.ts` | new, ~300 lines | Scene set `w1.` (open, nepal, equipment, rbi, cop31, eu, close). WEEKLY masthead using the kit's **series badge artwork** (neutral block). Layout self-test. |
| `reel/reels/weekly-001-reel.json` | new | Reel data. Every on-screen figure and label lives here, cued to narration words. |
| `reel/src/discover/scenes.ts` | **shared, +3 lines** | New optional `CHROMES` registry, so a scene set can supply its own masthead. Scene sets without one still use `chrome()`. |
| `reel/src/paper.ts` | **shared, +4 lines** | `loadAssets` loads optional `images` declared by a reel (WEEKLY: the badge PNG). Reels without `images` load exactly as before. |
| `reel/src/discover/data.ts` | **shared, +4 lines** | Registers `w1.` and the WEEKLY data file. |
| `reel/scripts/weekly/test-geom.mjs` | new | 12 numeric and editorial tests (§3). |
| `reel/scripts/weekly/fixture.mjs` | new | **Test fixture only:** estimated word timings with no audio (`narration/test`, `plans/test`), plus the badge copy. Finals never read it. |
| `reel/scripts/weekly/stills.mjs` | new | 9:16 review stills and contact sheet for any voice (`test` now, `final` later). |

`paper.ts` and `data.ts` already had your own uncommitted edits before this work. My additions are purely additive and leave them intact. Snapshots taken before editing let me confirm the diff is only the lines listed above.

## 2. Issues found and fixed

| # | Issue | Severity | Fix |
|---|---|---|---|
| 1 | The shared chrome draws a **signal-yellow** pillar badge. WEEKLY's series badge must never be yellow (USAGE-GUIDE). | Brand | Added the `CHROMES` hook; WEEKLY draws the kit's own `offpage-badge-weekly-on-light` PNG (unaltered). |
| 2 | The shared layout checker reads `head` / `source` as single-line Playfair strings. WEEKLY's multi-line arrays were measured as one 1,200 px line, so the render failed. | Bug (caught by the render gate) | Renamed WEEKLY's keys to `headline` / `sources`. WEEKLY's own check now measures each line. |
| 3 | **The shared checker never tests text against text.** The EU scene's budget line was drawn over the source credit, and the checks passed. | Gap in shared QA | Added a text-overlap test to WEEKLY's layout check (fails the render on any overlap). It immediately caught issue 4. |
| 4 | EU loan card: the "PROPOSAL · NOT APPROVED" chip overlapped "UP TO €45 BN". | Layout | Status chip moved to its own row; grid cells reduced 62 → 56 px. |
| 5 | COP31 strike-through ran diagonally across a two-line card and made the qualifier unreadable. | Legibility | Strike is now horizontal, through "The overarching cover decision" only. |
| 6 | The review-stills script imported a helper from a module that runs a render on import. | Bug | Helper defined locally. |

Also changed: the Nepal bar moved up 60 px to close an empty band under the headline.

## 3. Tests run

| Test | Result |
|---|---|
| TypeScript (`tsc --noEmit`, whole Reel project) | ✅ pass |
| **Numeric accuracy** (`node scripts/weekly/test-geom.mjs`, 12 tests) | ✅ 12/12. Covers: geometry maths (proportional widths fill the bar exactly; 23% / 77% labels sum to 100; gauge ends at exactly 90%; 24 of 27 cells filled; ledger cards never overlap; bad values rejected). Data against verification Rev 3: ₹3,500 + ₹11,500 = ₹15,000 cr; 2 + 5 + 1 = 8 scheme years; 99 → 90%; 27 / 24 states. **COP31 scene contains none of: 120, ocean, methane, roadmap, Antalya pact.** EU €45 bn labelled PROPOSAL and never "approved". |
| **Layout gate** (runs inside every render) | ✅ All 7 scenes: every text box inside the 9:16 safe zone (y 130–1498, x 40–1040, x ≤ 936 below y 900), no text under 28 px, **no overlapping text**, subtitles within the safe column |
| **Render at 9:16** (1080 × 1920, test fixture) | ✅ 7 scene frames, 8 mid-animation frames and the outro: `reel/out/weekly-001/review-r3/` (contact sheet `sheet.png`) |
| **Regression** (NOW 003 and NOW 004 r2, 21 frames rendered before and after) | ✅ **21/21 byte-identical** (`reel/out/_regression/`) |
| Typography | ✅ Space Grotesk headlines, Inter body, Plex Mono labels. **No Barlow in WEEKLY code**; it appears only inside the kit's unaltered badge artwork. |
| Sync | ✅ against estimated timings: bar segments land on "Three…" / "Eleven…", the gauge moves on "ninety", the grid fills on "twenty-four", ledger cards on their words. **Must be re-checked on the real voice** (the gate-6 rough cut). |
| Carousel integrity | ✅ `sha256sum -c reel/carousel.sha256`: all 58 OK |

## 4. Open points for you

1. **Burned-in subtitles show the spoken words, not numerals.** For example "five hundred crore" and "António Costa said twenty-four". This is the existing pipeline's behaviour (subtitles are cut from the voice's word timestamps, as in NOW 003), and every figure also appears as a numeral in the graphics. The provisional numeral `.srt` from the earlier package is therefore **superseded**: the final `.srt` will match the burned-in words. Changing this means a shared-code change to the subtitle builder, which I don't recommend for this issue.
2. **Asset preparation for the final render:** the badge PNG is currently copied by the test fixture. Before the final render, the same copy belongs in the normal asset step. It's a one-line addition, to be reviewed with the rough cut.
3. **The test fixture is labelled and isolated.** Its frames carry the pipeline's "PREVIEW · NOT FOR PUBLICATION" mark, and it can't be picked up by a `final` render.
