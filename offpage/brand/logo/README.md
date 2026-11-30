# OFFPAGE. wordmark

Recreated from the approved reference board (`../reference/16-logo-horizontal.png`). The lettering is drawn artwork, not typeset text: each stem, arm, counter and curve was measured on the board and redrawn with straight lines and four-arc curves. The full stop is a true circle in Signal Yellow `#F1CC3D`, sitting on the baseline.

| File | Use |
|---|---|
| `offpage-wordmark.svg` | Ink letters, yellow full stop. For ivory and light grounds. Editable: one `<path>` per letter (`O`, `F1`, `F2`, `P`, `A`, `G`, `E`) and a `<circle id="full-stop">`. |
| `offpage-wordmark-reverse.svg` | Ivory letters, yellow full stop. For ink grounds. |
| `offpage-wordmark-2000.png`, `-800.png` | Transparent PNG exports of the ink version |
| `offpage-wordmark-reverse-2000.png`, `-800.png` | Transparent PNG exports of the reverse version |
| `offpage-wordmark.json` | Measured proportions and the path data |

Proportions (cap height = 962 units; 10 units = 1 px of the reference crop): overall width 4.60 × cap height; stems 216–218; full stop diameter 0.343 × cap height, 54 units clear of the E.

Rebuild: `node tools/build-wordmark.mjs --force`, then `node tools/preview-logo.mjs --png --force`. `tools/measure-wordmark.mjs` prints the measurements taken from the board. `tools/preview-logo.mjs` writes `out/logo-preview/compare.png`, an overlay of the wordmark on the board.

Colours are fixed to the brand palette; do not recolour, stretch, outline or re-space the wordmark.

Not yet recreated: the stacked `OFFPAGE.` / `MEDIA` logo, the `OFFPAGEMEDIA.` lockup, the tagline lock-up, the folded-paper mark, the O-dot mark and the avatar.
