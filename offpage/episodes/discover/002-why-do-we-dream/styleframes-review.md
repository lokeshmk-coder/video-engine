# OFFPAGE DISCOVER 002 v2 — six style frames for editorial review

> **Revision 2 (20 Nov 2026):** S8 redrawn as a coherent lateral view; checks.json raised-region reporting corrected (S11). S1, S4, the cover and S18 approved and byte-identical. See "Revision 2" at the end.
>
> **Revision 1 (20 Nov 2026):** S8, S11 and S18 revised after editorial review; S1, S4 and the cover approved and unchanged (byte-identical). See "Revision 1" at the end. The round-1 frames are kept in `styleframes/_before-r1/`.

Made 20 Nov 2026 from storyboard v2 revision 5 (LOCKED). **For review only: not published, uploaded or committed.** No narration, music, animatic or video was made.

**Files:** `offpage/reel/out/discover-002/styleframes/`
- the six 1080×1920 PNGs;
- `contact-sheet.png`;
- `cover-crop-4x5.png` and `cover-crop-3x4.png`;
- `checks.json` (machine checks).

**Built with:** the production drawing code in `offpage/reel/src/dreamscape/` (kit, elements, styleframes), rendered by `node scripts/styleframes.mjs` from `offpage/reel/`. All imagery is procedural: no photographs, textures, stock or AI images. The only external material is the brand fonts (SIL OFL).

| # | File | sha256 |
|---|---|---|
| 1 | `01-s1-opening-title.png` | `da496b0740b8521bf3dca81524ecba742741d0ac15fd425be73bdec2da6fceb2` |
| 2 | `02-s4-impossible-stairs.png` | `5b9a9b71b4df03fa5cae0c4e486a6a97ba3ca913c07c4d17db925b9c09d8426c` |
| 3 | `03-s8-brain.png` (rev 2) | `46669281f1396864d6a5d5560f73b798f8c714c234af4e4375d0dc3ade7fd599` |
| 4 | `04-s11-non-rem-dreams.png` (rev 2: background brain only) | `0484b826521f07e501abf83163955e763bcd680616b992d9d53b2db719b130c7` |
| 5 | `05-cover-lake.png` | `24b873f8428dba3a823b74bf862304b10564c4a59938cf75e444cae8701d81a6` |
| 6 | `06-s18-closed-eye.png` (rev 1) | `0e505af4cd75efea9214c9673fb22675a38f01174e84340e7cd292086abfca1c` |
| — | `contact-sheet.png` (rev 2) | `06702070cd2496e7f3a565e9716f83934e62257fd30101693c9f61f427b07644` |
| — | `checks.json` (rev 2) | `78e4471a01378b9c5a298e3f274d18a15f313449c9df185f5cac19d2747a3dbc` |
| — | `cover-crop-4x5.png` / `cover-crop-3x4.png` | `9bfc73b4…` / `e26ce960…` |

## Frame by frame

### 1 · Opening title — S1 at 0.6 s (the title is complete from frame 0)
- **Concept:**
  - The night shore: the sleeper's head in profile, tilted up toward a procedural moon over the lake.
  - **WHY DO WE DREAM?** hangs above the head, built from torn paper scraps: ivory for "WHY DO WE", yellow for "DREAM?".
  - More scraps rise from the head toward the letters: the question is the raw material of the dream.
  - Subtitle: "Your brain creates".
- **Storyboard compliance:**
  - Title complete at frame 0, about 150 px, with a soft ink shadow (C1).
  - The moon sits right of and below the title, never behind a letter (C1).
  - OFFPAGE DISCOVER mark at 32 px.
  - No masthead.
- **Limitations:**
  - The letters are torn bitmaps (the planned R7 fallback), not vector outlines; at 1080 px this is not visible.
  - The closed eye is a single lid curve on the silhouette.
  - The pillow is a plain dark torn shape.

### 2 · Impossible stairs — S4 at 6.95 s (just before the 180° roll)
- **Concept:**
  - A paper staircase climbs out of the frame's foreground into open sky to the ivory door, its line of yellow light spilling down the top steps.
  - Above, the dream island hangs upside down, its window still lit.
  - The nearest steps and clouds are out of focus; the far ones are hazed. One night sky, with the moon to the right.
  - Subtitle: "old memories, or find yourself".
- **Storyboard compliance:**
  - Same night sky, with the island glowing warm from within (C2).
  - The door has its thin light line (C7).
- **Limitations:**
  - The depth is 2.5D layering (scaled, hazed and blurred paper planes), not true 3D perspective.
  - The clouds are simple disc clusters.
  - The roll itself happens in motion and cannot be shown in a still.

### 3 · Brain — S8 at 18.7 s
- **Concept:** the science chamber. A clean-cut ivory brain plate on black, with no torn edges.
  - Neutral ivory pulses run along the folds.
  - The visual association areas (lower back) rise as raised yellow paper.
  - The temporal lobe is lifted away along a clean cut to expose the amygdala, also raised in yellow.
  - Labels "VISUAL AREAS" and "AMYGDALA · EMOTION" have clean leaders.
  - Disclaimer: "ILLUSTRATION · NOT A BRAIN SCAN". Identifier: "Braun et al. 1998 · Maquet et al. 1996".
  - Subtitle: "and emotion are engaged,".
- **Scientific compliance (C12, activity legend):**
  - Raised regions: visual association areas and amygdala only (machine log: `["visual", "amygdala"]`).
  - The occipital pole (V1) is flat and unlit. In a pixel diff with the pulses switched off, **0 of 11,612 pixels change** in the V1 region, against 20,394 elsewhere on the cortex. There are also 0 yellow pixels there.
  - The prefrontal area is neutral, as S8 is before S9's dimming.
- **Limitations:**
  - The brain is a schematic plate: the folds are stylised lines, not an anatomical sulcal map. This is appropriate under the "ILLUSTRATION" label.
  - The "three-quarter" view is a slight rotation with board thickness, not true perspective.
  - The lifted temporal lobe overlaps the cerebellum.

### 4 · Non-REM dreams — S11 at 28.9 s
- **Concept:**
  - Low over the sleep chart: a long ivory plate receding into the dark chamber, with the out-of-focus brain plate hanging above it.
  - REM periods are raised yellow bands. Clean outline dream icons (diagram style, not paper clouds) sit bright over REM, and fewer and fainter over non-REM.
  - Labels "REM" and "NON-REM"; claim tag "DREAMS IN NON-REM SLEEP TOO".
  - Disclaimer: "ILLUSTRATIVE NIGHT · NOT REAL DATA". Identifier: "Siclari et al. 2017 · Nielsen 2000".
  - Subtitle: "during **non-REM sleep.**" (highlighted).
- **Scientific compliance:**
  - **REM bands are of equal length** (C11); there is no lengthening, no times and no percentages.
  - Two levels only (REM / NON-REM), so no depth-of-sleep claim.
  - The brain above is in its S9 state (back regions raised, prefrontal dimmed), with V1 unlit: 0 of 3,368 pixels change in the pulse diff.
  - Metaphor and diagram stay separate: the icons are clean outlines.
- **Limitations:**
  - The plate's perspective is approximated by scaling vertical strips.
  - The icons are deliberately simple.

### 5 · Lake / cover — dedicated still from the S13 artwork
- **Concept:**
  - The still lake at night under the constellations (cloud, photograph frame and wave, joined by dashed links). The moon sits low on the horizon, and the door stands far off in the shallows with its light on.
  - The day's objects (a letter, a bus, a cup, an umbrella, a key) drift down.
  - **Only their rearranged dream reflection appears in the water**, not their literal reflections: a staircase leading to a door, and a lit window. A warm yellow ripple spreads through the reflection only.
  - Headline: **WHY DO WE DREAM?** in Barlow Condensed at 120 px, ivory, with a thin yellow underline under "DREAM?"; OFFPAGE DISCOVER mark at 32 px.
- **Cover compliance:**
  - No subtitles, tags or identifiers.
  - The headline sits inside both grid crops (see `cover-crop-4x5.png` and `cover-crop-3x4.png`); the objects, moon and ripple also stay inside the 4:5 crop.
  - Headline contrast 14.6:1.
- **Limitations:**
  - The objects are generic paper silhouettes.
  - The reflected staircase is built from stacked strips and reads slightly blocky at full size.
  - The lower third (open water) is quiet by design, so it frames the headline in the 4:5 crop. It could carry more detail if the editor prefers.

### 6 · Closed eye — S18 at 61.0 s (the 1.5 s hold)
- **Concept:**
  - Very close on the sleeper's profile, the moon low behind the brow, the lake beyond.
  - The door far off on the water, its light now out.
  - A few scraps settled above.
  - Moonlight catches the closed eyelid as a thin warm line with lashes: the echo of the light under the door.
  - The top half is open night sky: breathing room. There is no text (speech has ended).
- **Limitations:**
  - The lid is drawn on the silhouette as a stylised line with lashes. **Artistic risk: it may read as an icon.** An alternative for review is a lit edge on the profile's brow and eyelid only, with no lashes.
  - The rim light also catches the chin and neck (back-light stylisation).
  - At this size the moon's halftone shows a fine dot pattern.

## Machine checks (`checks.json`)

| Frame | Text boxes | Safe zone and rail | Smallest size | Lowest contrast (worst 5 % of background) |
|---|---|---|---|---|
| 1 | title (2 lines), mark, subtitle | pass | 32 px (mark) | 10.28:1 (mark) |
| 2 | subtitle | pass | 44 px | 9.02:1 |
| 3 | 2 labels, disclaimer, identifier, subtitle | pass | 32 px | 11.45:1 |
| 4 | 3 labels / tags, disclaimer, identifier, subtitle | pass | 32 px | 9.84:1 (claim tag) |
| 5 | headline, mark | pass | 32 px | 10.90:1 (mark) |
| 6 | none | — | — | — |

- **Subtitle plates** (rev 5 rule): every subtitle in these four frames sits over a dark background, so the 55 % plate applies. The 70 % case doesn't occur here, and the rule is automatic.
- **Contrast fixes made during this stage:**
  - **Trailing punctuation:** an ivory "." after a highlighted phrase sat on the highlight's yellow padding and measured 1.1:1 (the v1 subtitles have the same flaw). Trailing punctuation now joins the highlighted run, ink on yellow.
  - **Glyph bounds:** text boxes are now measured from the glyphs' real ink bounds.

## Branding

Ink black, warm ivory and OFFPAGE yellow only. Yellow is used only for:
- dream light: the window, the door gap, the ripple, the eyelid;
- "DREAM?";
- the science chamber's "more active" regions and REM bands;
- the claim tag and the subtitle highlight.

Type follows the storyboard: Space Grotesk, Barlow Condensed and Inter, at the revision 5 sizes. The paper-collage material is used throughout.

## Not done (by instruction)

- No narration, music, animatic or video.
- Nothing published, uploaded, committed or pushed.
- The next production stage waits for editorial feedback on these frames.

---

## Revision 1 (editorial review, 20 Nov 2026)

**Approved and unchanged:** S1, S4 and the cover.
- Re-rendered byte-identical to the approved files (`cmp` against `_before-r1/`).
- Cover crops unchanged: `cover-crop-4x5.png` 9bfc73b4…, `cover-crop-3x4.png` e26ce960….

**Before/after comparisons:** `styleframes/compare-03-s8-brain.png`, `compare-04-s11-non-rem-dreams.png`, `compare-06-s18-closed-eye.png`.

| File | sha256 |
|---|---|
| `compare-03-s8-brain.png` | `745e64c7936a25f3db26af4106e1cec249a5700c44fc8689e86cf620ce5716e3` |
| `compare-04-s11-non-rem-dreams.png` | `0afb60fbeeaef97204444f32d37df33b58b3c8c010045a46abcb68376624f2a2` |
| `compare-06-s18-closed-eye.png` | `f37deb6a3628a9908492d0a9fd7d70c1954ba61506486571266b903a813468b3` |

### S8 — brain diagram
- **Was:** line-and-bead linework that read as a circuit board.
- **Now:** a recognisable lateral-view brain in layered clean-cut paper, front to the left.
  - **Cortex:** a refined outline with frontal, parietal and occipital areas in quiet tonal steps.
  - **Gyri:** embossed into the paper as relief, made from contour bands of a smooth noise field so they never cross; lit from the top left.
  - **Fissures:** the central sulcus as a cut groove, and the lateral fissure as the line the temporal lobe lifts away from.
  - **Below the cortex:** a folded cerebellum (fine parallel folia) and the brainstem.
- **Hierarchy:**
  - The brain is the ivory primary form.
  - The only colour is the two supported raised regions in yellow.
  - Labels sit outside the plate with clean leaders.
- **Activity legend unchanged:**
  - Neutral activity = a small fixed set of soft light points (no rings, no colour), never on the occipital pole or the exposed interior.
  - More active = raised yellow paper, **visual association areas and amygdala only** (raised log `["amygdala", "visual"]`).
  - Less active = the prefrontal hatch (used in S9 and S11's inherited state).
- **V1 check:**
  - With the light points on versus off, **0 of 11,612 pixels change** in the occipital-pole region (S8) and **0 of 3,368** in S11's out-of-focus brain.
  - That region has 0 yellow pixels.
- **No invented anatomy:** only the outline, lobes, the two major landmark fissures, cerebellum and brainstem are shown.
  - The gyri pattern is explicitly generic texture, under the "ILLUSTRATION · NOT A BRAIN SCAN" label.
  - The temporal lobe's horizontal fold direction is a quiet stylisation.
- **Unchanged:** labels, source identifier, disclaimer and subtitle.

### S11 — non-REM dreams
- **Was:** more, larger and brighter icons over REM; fewer and fainter over non-REM. This could read as a quantified difference.
- **Now:** **exactly one identical symbol per sleep period** (9 periods, 9 symbols). Every symbol has the same size, line weight and brightness, and sits at the same height above the chart's top edge.
  - Because they are tied to the chart's edge rather than its line, they read as markers, not values. Only perspective changes their apparent size.
- **Unchanged:** perspective, plate, equal REM bands (C11), labels, claim tag, "ILLUSTRATIVE NIGHT · NOT REAL DATA" and the identifier.
- **Storyboard note (needs an amendment; not edited, because rev 5 is locked):**
  - S11 in storyboard rev 5 still reads "the icons appear along the non-REM stretches: fewer and fainter than over REM".
  - **Proposed wording for a revision 6:** "the icons appear along the non-REM stretches: one symbol per sleep period, identical to the REM symbols (symbols, not data)". The S11 accuracy line "'Fewer, fainter' is a qualitative reading…" would be removed.

### S18 — closed eye
- **Was:** a yellow arc with individual lashes, which read like an icon.
- **Now:**
  - **Lid:** a soft, naturally curved closed-lid contour with a faint crease above it, placed just behind the bridge of the nose and following the tilt of the face.
  - **Brow:** a delicate warm moonlit edge along the brow-to-nose profile only (ivory warmed about 30 % toward yellow, low opacity).
  - **Removed:** no lashes, no symbol, no strong yellow.
  - **Unchanged:** the composition, sky, moon, lake, the door with its light out, and the breathing room.

### Checks (`checks.json`, re-run)
- **All six frames:** every label is inside the safe zone and left of the rail, at or above its specified size, and above 4.5:1. Revised frames: S8 lowest 11.45:1, S11 lowest 9.84:1; S18 has no text.
- **Assets:** procedural only (fonts aside).
- **Unchanged:** palette, typography and paper material.
- **Not touched:** narration, script, music and timings.

**Gate:** stopped after the revised frames. The animatic waits for editorial approval.

---

## Revision 2 (editorial review, 20 Nov 2026)

**Approved and unchanged:** S1, S4, the cover and both crops, and S18.
- All re-render byte-identical to the approved files (`cmp` against `styleframes/_before-r2/`).
- Crops: 4:5 9bfc73b4…, 3:4 e26ce960….

### S8 — coherent lateral (side) view
- **Problem:**
  - The revision-1 brain still read as abstract or top-down.
  - It was a long, flat dome, with the whole temporal lobe floating loose below it.
  - The contour folds looked like a map.
- **Now:** one consistent side view, front to the left.
  - **Proportions:** the lateral-view outline is shorter and taller, with the frontal pole forward and the occipital pole back.
  - **Temporal lobe:** it sits below the lateral fissure as its own raised paper piece, its pole pointing forward and down.
  - **Cerebellum:** tucked under the occipital lobe, with fine parallel folia.
  - **Brainstem:** descends between the temporal lobe and the cerebellum.
  - **Folds:** they follow the anatomy, as a generic texture rather than a map of named gyri.
    - Frontal and temporal folds run front to back.
    - Beside the central sulcus they run parallel to it.
    - Parietal and occipital folds wind.
    - The regions cross-fade without seams.
  - **Lobe tones:** soft tonal steps (frontal lightest, occipital darkest), blurred at their borders.
  - **Cutaway:** the temporal lobe stays in place. A clean-cut round window is opened in it, and its flap folds down toward the viewer to show the amygdala, raised in yellow inside.
  - **Visual areas:** raised in yellow at the lower occipito-temporal surface, not at the pole.
- **Unchanged:** labels (moved down 18 px and 8 px to clear the new outline), source identifier, disclaimer, subtitle, and the three-state legend.
- **No new claims:** the outline, the four lobes, the two landmark fissures, the cerebellum and the brainstem are standard gross anatomy. No other structures or activity are added.
- **Primary visual cortex:** switching the light points on and off changes **0 of 12,127 pixels** in the occipital-pole region (S8) and **0 of 3,473** (S11), with 0 yellow pixels.
- **Comparison:** `styleframes/compare-r2-03-s8-brain.png` (sha256 `befd4ae5…`). The "before" panel was recovered from the revision-1 comparison sheet, because my test renders had overwritten the file.

### S11 — validation metadata
- **Investigation:**
  - In S11 the brain is drawn out of focus in its inherited S9 state (storyboard S9–S11), so both supported regions are drawn raised.
  - Measured on the image, though, the **visual areas are visible** (1,901 yellow pixels) and the **amygdala is not**: 0 yellow pixels, because it is tiny and blurred inside the cutaway.
  - The old field `raisedRegions: ["amygdala", "visual"]` was therefore wrong for S11 in two ways. It listed a region that is not visible, and it did not say which plate it referred to.
- **Correction (in the checker, not the design):**
  - `checks.json` now lists each raised region with its plate, `drawn`, `visibleYellowPx` and `visible`, plus a summary field `raisedVisible`.
  - S8: `["amygdala", "visual"]` (1,306 / 7,614 yellow px).
  - **S11: `["visual"]`.** The amygdala is reported as drawn but not visible (0 px).
- **Image:** the S11 design is unchanged. Its file changed only because its out-of-focus background brain now uses the revised S8 anatomy, for consistency in the one world (changed pixels confined to y 248–657). The chart, the identical markers, labels, tag, identifier and subtitle are pixel-identical (0 changed pixels below y 700). Comparison: `styleframes/compare-r2-04-s11-non-rem-dreams.png` (sha256 `b60aaaad…`).

### Checks (all six frames, re-run)

| Frame | Safe zone and rail | Minimum size | Lowest contrast | Raised regions visible |
|---|---|---|---|---|
| S1 | pass | pass (smallest 32 px) | 10.28:1 | — |
| S4 | pass | pass (44 px) | 9.02:1 | — |
| S8 | pass | pass (32 px) | 11.45:1 | amygdala, visual |
| S11 | pass | pass (32 px) | 9.84:1 | visual |
| Cover | pass | pass (32 px) | 11.00:1 | — |
| S18 | pass (no text) | — | — | — |

**Gate:** stopped. The animatic waits for editorial approval.
