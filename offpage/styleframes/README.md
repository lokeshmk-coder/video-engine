# OFFPAGE style frames

Static stills for visual validation. **Internal review only. Not for publication.** No video has been rendered from them.

Rendered by `node paper/scripts/styleframes.mjs` from `paper/styleframes/frames.js`, using the brand tokens, the four brand typefaces and the paper kit (`paper/js/paperkit.js`). Layout follows the approved cover templates in `brand/reference/` (07, 08, 09).

| File | Pillar | Size |
|---|---|---|
| `offpage-now-9x16.png` | OFFPAGE NOW | 1080×1920 |
| `offpage-discover-9x16.png` | OFFPAGE DISCOVER | 1080×1920 |
| `offpage-files-9x16.png` | OFFPAGE FILES | 1080×1920 |
| `styleframes-sheet.png` | All three side by side | — |
| `palette-report.json` | How far sampled pixels sit from the brand colour range | — |

## Placeholder content

Everything pictorial in these frames is a placeholder for layout and treatment. None of it is approved imagery.

| Frame | Element | What it is | Status |
|---|---|---|---|
| NOW | Office tower at night | Drawn in code (`tower()` in `frames.js`). Generic building, no signage or logos. | **Placeholder illustration.** A real piece needs a sourced, licensed photograph or approved artwork. |
| DISCOVER | Moon | Globe rendered from `assets/imagery/2k_moon.jpg`, converted to ink-and-ivory duotone with a dot screen | **Placeholder.** Third-party texture, CC BY 4.0; see below. |
| FILES | Earth | Globe rendered from `assets/imagery/2k_earth_daymap.jpg`, same treatment | **Placeholder.** Third-party texture, CC BY 4.0; see below. |
| FILES | Satellite | Drawn in code (`satellite()` in `frames.js`) | **Placeholder illustration.** |
| All | Headlines, sub-lines and source label | Sample copy modelled on the reference board | **Illustrative text**, not published headlines |

## Attribution required for the Moon and Earth textures

The two textures are by Solar System Scope and licensed Creative Commons Attribution 4.0 International (CC BY 4.0, `creativecommons.org/licenses/by/4.0/`). They were modified here (projected onto a sphere, lit, converted to duotone, dot-screened). If any image derived from them is ever published, it must carry this credit and say that changes were made:

```
Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures), CC BY 4.0. Modified.
```

Full provenance is in `assets/imagery/CREDITS.md`.

## Open typography point

In these v1 frames the NOW headline is set in Space Grotesk Bold. Barlow Condensed ExtraBold was later approved for major NOW headlines and is used in the final frames. The reference board's headline is heavier and more condensed. A side-by-side comparison with Barlow Condensed ExtraBold is in `typography-comparison/` once generated. The typography system is unchanged until that comparison is reviewed.

## Revised versions

The frames in this folder are the originals (v1) and are kept unchanged for comparison. Revised frames, the v1/v2 comparison sheet and the first intro/outro proposal are in the v2 folder. The final revised previews and the updated intro/outro storyboard are in the final folder.
