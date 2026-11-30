# OFFPAGE style frames — final revised previews

Static stills for review. **Internal only; not for publication. No video has been rendered.**

Every earlier version is kept: v1 originals in the parent folder, v2 in `v2/`. Render: `node paper/scripts/styleframes-final.mjs`.

## Files

| File | Shows |
|---|---|
| `offpage-now-9x16-final.png`, `offpage-discover-9x16-final.png`, `offpage-files-9x16-final.png` | Final frames, 1080×1920 |
| `final-previews.png` | The three final frames side by side, captioned |
| `versions-v1-v2-final.png` | Every version of every pillar |
| `intro-outro/intro-outro-storyboard-final.png` | Updated intro and outro storyboard |
| `intro-outro/intro-t0.00.png`, `-t0.60`, `-t1.10`, `-t2.30` | Intro key frames at full size |
| `intro-outro/outro-t0.00.png`, `-t0.45`, `-t0.85`, `-t1.40` | Outro key frames at full size |
| `intro-outro/outro-t0.85-fade-variant.png` | The same moment with the handle fading in instead of typing on |

## What "final" is

v2 (the `OFFPAGE.` signature on every pillar, the photographic satellite in FILES) plus the approved typography:

| Use | Typeface |
|---|---|
| Major OFFPAGE NOW headlines | Barlow Condensed ExtraBold |
| Primary brand typography: badges, UI, "MEDIA", tagline | Space Grotesk |
| DISCOVER and FILES headlines | Playfair Display |
| Supporting text: sub-lines, captions | Inter |
| Metadata: labels, sources, the handle | IBM Plex Mono |
| `OFFPAGE.` wordmark | Traced artwork. Never typeset, never modified. |

The NOW layout is unchanged. Its headline is set in Barlow Condensed ExtraBold at 236 px (it was 204 px in Space Grotesk), because the condensed face is narrower and would otherwise leave the column half empty; the sub-line and source label moved down about 45 px to follow it. The same-size comparison is in `../v2/now-typography/`.

DISCOVER and FILES are identical to v2.

## Intro and outro

Both are reusable modules that draw any moment in time (`paper/js/bumpers.js`), configured in `brand/bumpers.mjs`. The storyboard frames are samples from those modules, not separate artwork.

| | Intro | Outro |
|---|---|---|
| Length | 2.5 s | 1.4 s (allowed 1–1.5 s) |
| OFFPAGE NOW | Never. Opens on the story hook. | On |
| OFFPAGE DISCOVER | Never. Opens on the story hook. | On |
| OFFPAGE FILES | Off unless the video switches it on | On |
| Content | Ivory sheet tears back off ink; wordmark revealed; "MEDIA", rule and tagline arrive; torn ivory and yellow settle | `OFFPAGE.` / MEDIA lock-up from the first frame; tagline; `@offpagemedia` last |
| Handle | — | Types on from 0.6 to 1.05 s, then holds. A fade is available as an option. |
| Platform elements | None | None: no like, subscribe or notify buttons |

A video sets `bumpers: { intro: true }` to use the intro. Asking for the intro in NOW or DISCOVER is refused with an error, and so is an outro length outside 1–1.5 s.

Motion is stepped at 15 poses per second for a stop-motion feel. Nothing has been rendered as video; the storyboard shows single frames.

## Placeholders and licences

| Element | Status |
|---|---|
| NOW office tower | **Placeholder illustration** drawn in code. Licensed candidates: `offpage/assets/imagery/SOURCING.md`. |
| All headlines and sub-lines | Illustrative sample copy |
| Moon, Earth | Solar System Scope textures, CC BY 4.0, modified. **Attribution required** if published: "Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures), CC BY 4.0. Modified." |
| GPS satellite | U.S. Air Force, public domain. No attribution required. |

Full records: `offpage/assets/imagery/CREDITS.md`.
