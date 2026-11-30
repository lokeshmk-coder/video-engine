# NOW headline — typography comparison

Record of the comparison made before the NOW headline face was decided. Nothing here is published.

| File | Shows |
|---|---|
| `now-headline-comparison.png` | A and B side by side, with the reference board's NOW cover for context |
| `now-A-space-grotesk-bold.png` | 1080×1920, headline in Space Grotesk Bold 700 (current; identical to `../offpage-now-9x16.png`) |
| `now-B-barlow-condensed-extrabold.png` | 1080×1920, headline in Barlow Condensed ExtraBold 800 |
| `metrics.json` | Headline size, origin, tracking and measured line widths |

Both variants use the same headline ("OUTLOOK" / "IS DOWN."), the same size (204 px), line height (216 px), tracking (−4 px), origin (76, 470) and the same composition. Only the headline face differs. The yellow highlight block is sized to the text by the same rule in both, so it is narrower in B.

| | A — Space Grotesk Bold | B — Barlow Condensed ExtraBold |
|---|---|---|
| Line widths at 204 px | 876 / 851 px (81 % of frame width) | 653 / 643 px (60 %) |
| Room to enlarge within the 928 px text column | about 6 % | about 42 % |

**Outcome (2026-11-15): Barlow Condensed ExtraBold was approved for major OFFPAGE NOW headlines.** The font file and its licence moved from this folder to `brand/fonts/BarlowCondensed/` (SIL Open Font License 1.1; from `github.com/google/fonts` at commit `cc39c4c`). Space Grotesk remains the primary brand typeface. The images here are kept as the record of the comparison.

Regenerate: `node paper/scripts/typography-compare.mjs`. The override that makes B possible is the `headlineFace` option in `paper/styleframes/frames.js`; without it the frame renders exactly as committed.

The imagery in both variants is a placeholder illustration.
