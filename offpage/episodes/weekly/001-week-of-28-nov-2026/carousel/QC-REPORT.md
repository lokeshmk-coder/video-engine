# OFFPAGE WEEKLY 001: final slide-by-slide QC report

**Build:** `build/build-carousel.mjs`, 28 Nov 2026. All 13 slides were rendered in headless Chromium with the kit's fonts embedded. Every font was confirmed loaded.

**Output:** 13 × 1080 × 1350 px (4:5), opaque sRGB, as PNG masters and upload JPEGs.

## Automated checks (run on the rendered geometry)

| Check | Rule | Result |
|---|---|---|
| Safe area | Every text box inside x 64–1016, y 64–1286 (kit 4:5 feed spec; also clears the 34 px profile-grid side crop) | ✅ 0 violations on all 13 slides |
| Text collisions | No two text boxes overlap (lines inside one headline block excepted) | ✅ 0 on all 13 slides |
| Copy vs source box | At least 24 px clear above the source credit | ✅ minimum 36 px (slide 6) |
| Fonts | All brand faces loaded; no fallback | ✅ |
| Glyph coverage | ₹ € × – → ’ “ ” · present in Space Grotesk, Playfair, Inter and Plex Mono | ✅. The ✓ tick is drawn as a shape. |
| Removed claims | Scan of all SVG text for: 50 hours, longest, at least 32, Hungary, Slovakia, Czechia, Germany, Merz, first rupee, 45%, import-dependent | ✅ none found |
| Costa quote | Exact: "We will revert to this question in December." | ✅ slide 12 |

## Phone-size legibility

Each slide was also rendered at 390 px wide, the width a 1080 px slide takes in an iPhone feed (`mobile/`, contact sheet). Text sizes in points on a 390 pt screen:

| Element | px at 1080 | pt on a phone |
|---|---|---|
| Slide headlines (Space Grotesk 700) | 62–76 | 22–27 |
| Body copy (Inter) | 30–32 (cover list 34) | 10.8–12.3 |
| Source credit (Plex Mono) | 24 | 8.7 |
| Smallest text anywhere (secondary labels: timeline years, card dates, grid caption) | 18 | 6.5 |

Earlier 16 px labels (5.8 pt) were raised to 18 px.

**Phone-size fix:** Playfair Display sets old-style figures by default, so "₹15,000" read like "₹15,ooo" on the cover. All Playfair text now uses lining figures.

## Brand compliance

| Item | Result |
|---|---|
| Wordmark | Kit's traced OFFPAGE. artwork, uniform scale only (cover 60 px cap; slide 13 primary logo with tagline, 310 px wide, above the 200 px minimum) |
| Series badge | Kit's WEEKLY badge: ink block with signal word on ivory; ivory block on ink (kit rule) |
| Palette | Only #171717, #F1EDE2 and #F1CC3D (plus the kit's own paper and grain tints) |
| Yellow text | Only on ink (masthead, issue number, handle, slide 13 kicker). Never on ivory. |
| Type | Space Grotesk headlines; Inter body; Plex Mono labels; Playfair on the cover and pull lines; Barlow only inside the kit's WEEKLY masthead and badge. All as the approved templates set them. |
| Templates | Cover = WEEKLY cover template; slides = carousel slide template (header, rule, source-label box, signal torn corner) |
| Imagery | No photographs, no AI imagery, no maps. Diagrams drawn to exact verified values; the one schematic is labelled "Illustration". |

## Slide by slide

| # | Slide | Facts on slide → matrix rows | Visual QC | Phone QC | Result |
|---|---|---|---|---|---|
| 01 | Cover | Story titles only (no new facts) | Masthead, ISSUE 001, Playfair headline and five-row index with geo labels and page numbers all inside the safe area. The torn sheet does not cover the dateline. | Headline 23 pt, list 12.3 pt; lining figures fixed "₹15,000" | ✅ |
| 02 | Editor's note | Editorial | Headline, body, signal pull line, "Swipe →" | Body 11.6 pt | ✅ |
| 03 | Nepal 1/2 | 1.1–1.5, 1.6 | Bar segments measured to 23.3% / 76.7%. Labels left- and right-aligned so they no longer collide (fixed). | Labels 7.2 pt | ✅ |
| 04 | Nepal 2/2 | 1.4, 1.7–1.9 | "First rupee LoC" line removed; pull line repeats the copy | ✅ | ✅ |
| 05 | Equipment 1/2 | 2.1–2.5 | Tiles: ₹11,000 cr · ₹97,500 cr · 3rd "Largest worldwide" (relabelled to match "world's third largest") | ✅ | ✅ |
| 06 | Equipment 2/2 | 2.6–2.10 | Timeline 2 / 5 / 1 years in exact proportion. Bullet overran the right margin in an early build; fixed by wrap safety. | Tightest slide: 36 px above the source box | ✅ |
| 07 | RBI 1/2 | 3.1, 3.2, 3.5–3.7 | Gauges drawn at exactly 99% and 90% of the full requirement | ✅ | ✅ |
| 08 | RBI 2/2 | 3.3, 3.4, 3.8 | "Tuesday, 1 December 2026." pull line in lining figures | ✅ | ✅ |
| 09 | COP31 1/2 | 4.1–4.3 | Overrun, "longest" and "32 countries" removed. ANTALYA PACT struck through with a "not agreed" tag. | ✅ | ✅ |
| 10 | COP31 2/2 | 4.4–4.9 | Ledger: Adopted / Phased (signal) / Not settled; voluntary items in a dashed box | ✅ | ✅ |
| 11 | EU 1/2 | 5.1–5.5 | 27 squares (24 ink, 3 outline), labelled "Illustration"; "supported · not approved" | ✅ | ✅ |
| 12 | EU 2/2 | 5.6–5.9 | Holdouts and German linkage removed. Two cards: 30 Oct and 18 Nov, both PROPOSAL. Exact Costa quote. Spacing below the cards increased. | ✅ | ✅ |
| 13 | Closing | Restates earlier slides | Four open boxes; one signal tick (RBI, 1 Dec); reverse logo with tagline; handle | ✅ | ✅ |

## Items for the editor

1. **The S24 URL** (the Commission's 18 Nov proposal) is not yet in the source register. The slide credits name "European Commission, 18 Nov 2026" without a link, which is normal for Instagram.
2. **Carbon Brief-only items on slide 10** (adoption list, $120 bn, oceans/methane, voluntary roadmaps) were not on the Rev 3 removal list, so they stay. They can be upgraded if the UNFCCC report confirms them.
3. **Earlier visual direction contradicted the templates.** Rev 1 specified Playfair headlines and no Barlow. The approved templates use Space Grotesk headlines and Barlow in the WEEKLY masthead and badge, so the build follows the templates. The manuscript's visual direction section is updated to match.
4. **Departures from Rev 2 visual direction (no new facts):**
   - No map on slide 3; the split bar moved there.
   - No equipment illustration on slide 5; stat tiles instead.
   - Source credit on both slides of every story, not only the second.
