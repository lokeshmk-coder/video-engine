# "Why Do Your Fingers Wrinkle in Water?" (footage variant) — Asset Licenses

Both clips below are from Pexels (free, no attribution required), fetched
via the Pexels video search/videos API (`PEXELS_API_KEY` in `.env`). Each
file was verified to be a real MP4 (not an HTML error page) after download,
same check as every prior config's sourcing.

## Video footage

### Hook — hand plunging into water
- **Source:** Pexels
- **Title:** "Hand Touching Rippling Water in Pool"
- **Clip ID:** 33385380
- **URL:** https://www.pexels.com/video/hand-touching-rippling-water-in-pool-33385380/
- **Author:** Vero Lova
- **License:** Pexels License — free to use, no attribution required
- **Downloaded:** 2026-09-27 (native 1080×1920 variant, 59fps, from
  `videos.pexels.com/video-files/33385380/14213434_1080_1920_59fps.mp4`)
- **Original file duration:** 15.86s
- **Content note:** clear turquoise pool/lake water, a hand (wearing a
  simple beaded wrist bracelet — not a logo/brand mark) repeatedly dips
  and moves through the water, continuous natural ripples the whole clip.
- **REJECTED first pass:** Pexels 11066064 ("female hand dipping into
  water in bathtub") — frame-scanned via a 2fps contact sheet across its
  full 11.2s and found it's a single slow, calm lowering the ENTIRE
  duration (never speeds up, never shows a splash, never re-emerges) —
  exactly the "calm, static hand-entering-water" anti-pattern this brief
  explicitly says not to use. Also considered and rejected: Pexels
  10434000 ("person dipping hand in water") — its thumbnail suggested a
  hand-splash but a full contact-sheet review revealed it's actually a
  **foot** dangling off a moving boat dragging through lake water (wrong
  body part; Pexels' own text tags were misleading here).
- **In-point:** source t≈1.9s — a contact sheet at 6fps across the first
  4s showed the hand is out of frame entirely until ~t=2.0s; starting at
  1.9s puts the hand already mid-entry with fresh visible ripple at the
  cut, not a calm empty-water hold.
- **Used range:** source t=1.9s–13.9s (12.0s) — covers BOTH the hook
  (4.37s) and cold_open (6.13s) beats: this footage panel spans
  hook.start to mechanism.start, since cold_open's "signal from your
  brain" line has no footage of its own and just keeps this shot playing
  (same "footage covers the explaining beat too" pattern as tickle/spicy).
  Initially trimmed to only 7.0s (hook-only) before that decision; redone
  at 12.0s once the panel's actual span was finalized.
- **Local files:** `assets/broll/wrinkle-cand-33385380.mp4` (full archival
  original, 15.86s) → `assets/broll/wrinkle-hook-splash.mp4` / `.webm`
  (12.0s trim, used in the config).

### Close — hand emerging from water, held up
- **Source:** Pexels
- **Title:** "A Person's Hand Reaching Out Into the Water With the Sun
  Behind It"
- **Clip ID:** 27871294
- **URL:** https://www.pexels.com/video/a-person-s-hand-reaching-out-into-the-water-with-the-sun-behind-it-27871294/
- **Author:** Rahime Gül
- **License:** Pexels License — free to use, no attribution required
- **Downloaded:** 2026-09-27 (native 1080×1920 variant, 60fps, from
  `videos.pexels.com/video-files/27871294/12250717_1080_1920_60fps.mp4`)
- **Original file duration:** 10.01s
- **Content note:** golden-hour backlit water; a hand actually BREAKS the
  surface and rises fully into the air within the first ~1s, water
  droplets visibly falling off the fingers as it's held up — genuinely
  shows the "emerging, held up" action the brief asked for, not just a
  static already-out-of-water hold. No literal stock footage exists of
  visibly wrinkled/pruney fingertips (an unsurprising, rarely-filmed
  moment) — the VO/captions carry that specific claim; the footage's job
  is just to show a real hand emerging and being presented, same
  "footage needs the real motion, VO carries the specific claim" logic as
  why-does-spicy-food-feel-hot.js's drinking/pouring clips.
- **In-point:** source t≈0.35s — a 2fps contact sheet across the full
  10.01s showed the hand is fully submerged/off-frame at t=0, breaks the
  surface within the first ~0.5-1s, then stays raised (with continuous
  droplet motion, never static) for the rest of the clip. Starting at
  0.35s captures the actual emergence, not just the already-raised hold.
- **Used range:** source t=0.35s–8.85s (8.5s) — covers the close beat's
  ~6.9s window (+0.4s tail) with margin, so `loop:false` never triggers a
  freeze.
- **Local files:** `assets/broll/wrinkle-close-source.mp4` (full archival
  original, 10.01s) → `assets/broll/wrinkle-close-emerge.mp4` / `.webm`
  (8.5s trim, used in the config).

## Mechanism beat — no footage, diagram instead
See `rig/finger-cutaway-diagram.js`'s own header: no real footage exists
for "blood vessels constricting under skin," so this beat reuses the
tickle/spicy precedent (a purpose-built 2D/SVG cutaway, same pattern as
`rig/capsaicin-thermometer-diagram.js`) instead of video. Confirmed at
Step 0 that no EXISTING diagram overlay in this rig is actually generic
enough to repurpose — each one is hardcoded to its own video's content —
so this is a new, small module, not a misuse of an unrelated one
(user-approved after that survey).

## Data beat — chart component, no new footage
Reuses `rig/atp-comparison-diagram.js` unchanged (same component as the
3D variant), with the corrected figure and citation:
**Kareklas et al., 2013, Biology Letters** — "Water-induced finger
wrinkles improve handling of wet objects," the source of the 12% figure
(verified via web search 2026-09-27). The contested-replication clause
stays in the VO only (a specific failed-replication citation was not
locked to a single paper with full confidence, so it's left as spoken
hedging — "later research couldn't repeat it" — rather than an unverified
citation on screen).

## Transcode note (same as every prior config)
Playwright's bundled Chromium (used by `scripts/capture.mjs`) has no
H.264 decoder — confirmed project-wide via `DEMUXER_ERROR_NO_SUPPORTED_STREAMS`
on raw Pexels MP4s. Each `.mp4` above was transcoded to a same-named
`.webm` (VP9, `-crf 34`), which Chromium decodes natively. The `.mp4`
stays as the archival original / source of record for the credit and
license above.
