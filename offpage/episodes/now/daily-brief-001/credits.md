# OFFPAGE NOW — THE DAILY BRIEF 001: image, map, music and voice credits

Every image was inspected on 30 Nov 2026 for logos, legible text and identifiable people. Originals are kept unchanged in `offpage/assets/imagery/daily-brief-001/` (the Jansen photo in `offpage/assets/imagery/now-006/`). Each is checked against its SHA-256 before it is cropped (`reel/reels/now-daily-brief-001.json`). Treatment for all: crop, ink-to-ivory halftone duotone, torn-paper mask.

| Story | Image | Author | Licence | Source | SHA-256 | On-screen credit |
|---|---|---|---|---|---|---|
| 01 | Supreme Court of India, New Delhi (2019) | Subhashish Panigrahi | CC BY-SA 4.0 | [Commons: File:Supreme Court of India 01.jpg](https://commons.wikimedia.org/wiki/File:Supreme_Court_of_India_01.jpg) | `7600fb96…ebbaeb1c` | PHOTO: S. PANIGRAHI · CC BY-SA 4.0 |
| 02 | Bombay House, Tata group headquarters, Mumbai | AroundTheGlobe | CC BY-SA 3.0 | [Commons: File:Bombay House, Tata Group Headquarters in Mumbai.jpg](https://commons.wikimedia.org/wiki/File:Bombay_House,_Tata_Group_Headquarters_in_Mumbai.jpg) | `089eb1db…7f6c94b` | PHOTO: AROUNDTHEGLOBE · CC BY-SA 3.0 |
| 03 | Factory interior, Unnao, Uttar Pradesh | Deepanshu Gautam | Pexels License | [pexels.com/photo/29452331](https://www.pexels.com/photo/29452331/) | `c0f22cbe…0784ce2` | PHOTOS: PEXELS · ILLUSTRATIVE |
| 03 | Welder at work (face not visible) | binary Ego | Pexels License | [pexels.com/photo/14265845](https://www.pexels.com/photo/14265845/) | `04e339b5…bc5aa3b` | (as above) |
| 03 | Street market, Bengaluru | Aditya Oberai | Pexels License | [pexels.com/photo/40004835](https://www.pexels.com/photo/40004835/) | `f25221d2…f6c2604` | (as above) |
| 05 | Marco Jansen, Newlands, 28 Oct 2026 (file photo) | EGilham (Gilham Visuals) | CC BY-SA 4.0 | [Commons: File:RSA vs AUS Day 2 - Marco Jansen.jpg](https://commons.wikimedia.org/wiki/File:RSA_vs_AUS_Day_2_-_Marco_Jansen.jpg) | `a98c9ea2…b3f5479` | PHOTO: EGILHAM · CC BY-SA 4.0 |

Full hashes and Pexels download URLs: `offpage/assets/imagery/daily-brief-001/manifest.json` (Pexels) and the reel file (all).

**Map (story 04):** Natural Earth 1:110m admin-0 countries, public domain, via the world-atlas 2.0.2 package (ISC licence; `offpage/assets/maps/world-atlas-2.0.2-countries-110m.json`, decoded by `reel/scripts/now/build-africa.mjs`). On screen: "MAP: NATURAL EARTH".

**Rejected candidates:** BSE building (its exchange logo would suggest a venue for a listing that has not happened); Pexels 11959308 (a TATA-branded crane, confusing next to the Tata story); 2570241 (identifiable faces, legible shop sign); 38815111 (legible signage); older Supreme Court photos (parked cars, fences).

## Licence obligations (CC BY-SA, three photos)

- Commercial use and edits (crop, duotone, collage) are permitted.
- Attribution: author, licence and source. The author and licence are on screen on the same sheet as the photo. **Add the full credits (author, title, licence link, "modified") to the post caption**, because the on-screen line cannot carry the links.
- ShareAlike: the edited photos are adaptations under the same licence; say so in the caption. Do not claim "all rights reserved" over the video.
- No endorsement is implied. Editorial news use only; the Jansen photo carries a Commons personality-rights warning, so do not reuse it in ads or promotions. The kit-sponsor marks on Jansen's shirt are incidental.

## Music, voice, fonts

- **Music:** original score from the `musical` engine (read-only snapshot, commit 02b5535, built-in synths only, `--sample-free`), preset `reel/music/presets/now-ambient-now-daily-brief-001-alistair.toml`, seed 1. No samples, no third-party music.
- **Voice:** ElevenLabs, Alistair (`l30f87tf05uxyknGdDw6`), eleven_multilingual_v2, the locked OFFPAGE NOW narrator.
- **Fonts:** Space Grotesk, Barlow Condensed, Inter, IBM Plex Mono and Playfair Display, all SIL OFL.
- **Rendering:** Remotion 4.0.516 under the Remotion Free License (OFFPAGE is operated by one individual).
