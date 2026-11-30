# "Why Does Spicy Food Feel Hot?" — Asset Licenses

Every asset below is from Pexels (free, no attribution required), fetched
via the Pexels video search/videos API (`PEXELS_API_KEY` in `.env`).
Each file's `ftyp` box was checked after download to confirm it's a real
MP4, not an HTML error page (same check as every prior config's sourcing).

## Video footage

### Slot A — Hook (spicy-food flinch)
- **Source:** Pexels
- **Title:** "Woman Trying Spicy Mexican Sauce"
- **Clip ID:** 5741338
- **URL:** https://www.pexels.com/video/woman-trying-spicy-mexican-sauce-5741338/
- **Author:** RDNE Stock project
- **License:** Pexels License — free to use, no attribution required
- **Downloaded:** 2026-09-26 (HD 1080×1920, 24fps, from
  `videos.pexels.com/video-files/5741338/5741338-hd_1080_1920_24fps.mp4`
  — native portrait, no upscale needed)
- **Original file duration:** 20.61s
- **Archival original:** `assets/broll/spicy-reaction-source.mp4`
  (full 20.61s, untrimmed)
- **Content note:** she dips a tortilla chip into a visibly potent salsa
  (molcajete of red salsa in frame — reads unambiguously as "spicy" on
  screen even though it's not a whole chili) and reacts genuinely; VO
  doesn't claim "chili" until beat 2, so the footage only needs to read
  as "ate something spicy and it hit hard," which it does.
- Frame-scanned at 0.1s resolution across the reaction. The hand doesn't
  fully clamp over her mouth (the actual flinch) until **source
  t=12.0s** — everything from ~11.4-11.9s is the rising gesture
  (thumbs-up, hand lifting), which would leave frame 0 calm, not
  mid-reaction. In-point corrected to **t=12.0s** per review — hand
  already fully over mouth, eyes already reacting, right from frame 0.
- **Used range:** source t=12.0s to clip end (20.61s), played at 1.0×
  (no speed change — ample real motion remains after the peak).
- **Local files:** `assets/broll/spicy-hook-flinch.mp4` / `.webm` (8.59s)

### Slot D — Payoff (relief/laughter)

**Originally planned: reuse Slot A's own clip (5741338), its laugh tail
at t=20.5s. REJECTED on review** — beat 5's on-screen window is 4.7616s
(27.3993s→32.1609s per the frozen VO's `timing.json`, i.e. the spoken
line 3.7616s + 1.0s tail), but the source clip ends at 20.61s, leaving
only ~0.08s of real motion after the t=20.5s peak. That would have been
a freeze-frame for ~4.68s of the beat — well past the "nothing static
>2s" rule and the loop point besides. Considered, in the required order:

1. **Moving the in-point earlier (e.g. ~19.3s) so real motion carries
   into the peak — REJECTED, fails on the numbers.** From t=19.3s to
   clip end (20.61s) is 1.31s of real footage. Even at the slowest
   allowed speed (0.8×), that only stretches to 1.31/0.8 ≈ 1.64s of
   on-screen motion — beat 5 needs ≥3.76s of real motion (4.7616s total
   minus the ≤1.0s hold allowance). No in-point on this 20.61s clip can
   close that gap without either running into the hook's own displayed
   range or slowing well past 0.8×.
2. **Backup clip Pexels 8448098 (different person) — USED.** See below.
3. Hard-cutting to the diagram partway through beat 5 was the specified
   fallback if 1 and 2 both failed; not needed since 2 worked.

- **Source:** Pexels
- **Title:** "A Woman Smiling While Putting Salsa on Her Tacos"
- **Clip ID:** 8448098
- **URL:** https://www.pexels.com/video/a-woman-smiling-while-putting-salsa-on-her-tacos-8448098/
- **Author:** Los Muertos Crew
- **License:** Pexels License — free to use, no attribution required
- **Downloaded:** 2026-09-26 (HD 1080×1920, 24fps, from
  `videos.pexels.com/video-files/8448098/8448098-hd_1080_1920_24fps.mp4`
  — native portrait, no upscale needed)
- **Original file duration:** ~19.2s
- **Archival original:** `assets/broll/spicy-payoff-source.mp4` (full
  clip, untrimmed/ungraded)
- **Content note:** different person from the hook (by design — no
  reaction arc long enough existed in one clip). Continuously smiling
  while eating tacos with salsa at a food stall — genuinely reads as
  relief/enjoyment, and is trivially visually distinct from the hook's
  close-up clamped-hand flinch (different person, different framing,
  different setting).
- **Known issue + fix:** source is a night shot with a large dark
  background (food-truck counter), AND — checked per review — this
  clip's only Pexels variants are 1080×1920/720×1280 (no 4K/UHD, unlike
  the hook/water/milk sources). A first pass cropped in
  (`crop=760:1351:40:480` then scaled back to 1080×1920) to cut the dead
  dark space, but that's a ~1.42× upscale of an already-1080p source —
  a side-by-side 1:1 pixel comparison against the hook footage showed
  visibly softer hair/edge detail. **Reverted the crop entirely** — the
  working file is graded only (`eq=brightness=0.10:contrast=1.12:
  saturation=1.08`, zero scaling, zero upscale) and keeps the full dark
  background, integrated via the config's existing `dim`/`vignette`
  photoPanel opts instead of a crop. Re-checked at 1:1 pixels: sharpness
  now matches the hook footage.
- **Used range:** source t=5.0s–11.5s (6.5s) — picked for continuous
  natural smiling/eating motion throughout (confirmed via a 1fps contact
  sheet across the full range, no static hold anywhere) at 1.0× speed.
  6.5s covers beat 5's 4.7616s window with margin, so `loop:false`
  never actually triggers a freeze — the clip simply never reaches its
  own end while the beat is on screen.
- **Local files:** `assets/broll/spicy-payoff-relief.mp4` / `.webm`
  (6.5s, crop+grade already baked in)

### Slot B — Water (gulping, still visibly suffering)
- **Source:** Pexels
- **Title:** "A Woman Drinking Water"
- **Clip ID:** 6707262
- **URL:** https://www.pexels.com/video/a-woman-drinking-water-6707262/
- **Author:** Mikhail Nilov
- **License:** Pexels License — free to use, no attribution required
- **Downloaded:** 2026-09-26 (HD 1080×1920, 25fps, from
  `videos.pexels.com/video-files/6707262/6707262-hd_1080_1920_25fps.mp4`
  — native portrait, no upscale needed)
- **Content note:** adult woman on a couch, genuinely drinking (not just
  pouring) from a glass, plain modern interior, no logos/branding
  visible. VO carries the "spicy" framing; footage just needs real
  drinking motion.
- **Used range:** the raw clip's first ~1.8s is her reaching for the
  glass with eyes closed, not yet drinking — checkpoint 4 review caught
  this showing as a static reach rather than "gulping" in beat 4's
  "That's why water barely helps" window. Trimmed to start at source
  t=1.8s, where she's already mid-drink (confirmed via a 1fps contact
  sheet: continuous drinking motion from ~t=1-10s).
- **Local files:** `assets/broll/spicy-water-drink.mp4` / `.webm` (full
  17.40s archival, unused directly) → `assets/broll/spicy-water-drink-
  trim.mp4` / `.webm` (15.60s, the actual clip used in the config)

### Slot C — Milk (poured or drunk)
- **Source:** Pexels
- **Title:** "Woman Pouring Milk on Her Glass"
- **Clip ID:** 8295300
- **URL:** https://www.pexels.com/video/woman-pouring-milk-on-her-glass-8295300/
- **Author:** Anna Pou
- **License:** Pexels License — free to use, no attribution required
- **Downloaded:** 2026-09-26 (HD 1080×1920, 30fps, from
  `videos.pexels.com/video-files/8295300/8295300-hd_1080_1920_30fps.mp4`
  — native portrait, no upscale needed)
- **Content note:** adult woman, plain home kitchen table, pouring milk
  into a clear glass — no visible branding on any container in frame.
- **Used range:** source t=0 onward — confirmed via a 1fps contact sheet
  that the clip is already mid-pour from its very first frame (unlike
  the water clip, no reach/lead-in to trim past), so the config uses it
  directly, no separate trim file needed.
- **Local files:** `assets/broll/spicy-milk-pour.mp4` / `.webm` (full
  12.81s, used as-is)

## Voice — spoken CTA

The closing "Follow for more everyday science." line is a SEPARATE
ElevenLabs clip from the main frozen VO — generated via
`SR_VIDEO=why-does-spicy-food-feel-hot node scripts/gen-cta-clip.mjs
--text "Follow for more everyday science." --out cta.wav` (same voice
"Tony", `1OaX9RPWpMIJElNXQlIp`, same `voiceSettings` as the main VO) so
it never touches/regenerates the already-frozen `audio/why-does-spicy-
food-feel-hot/vo.wav`. Generated 2026-09-26; duration 1.9969s (measured
via ffprobe); frozen the same way as the main VO
(`CONFIG.cta.frozenSha256`, checked by both `build.mjs` and `mux.mjs`).
Mixed into the final audio track 0.3s after the main VO's actual last
word (`CLOSE_END_AT` = 31.1609s in the config) via `scripts/mux.mjs`'s
CTA-mixing path. The render's total duration is extended past the main
VO's own 32.16s (`CONFIG.extendDurationTo`) to fit it, using more of
Slot D's own 6.5s of available real motion (no freeze frame).

## Transcode note (same as every prior config)
Playwright's bundled Chromium (used by `scripts/capture.mjs`) has no
H.264 decoder — confirmed project-wide via `DEMUXER_ERROR_NO_SUPPORTED_STREAMS`
on raw Pexels MP4s. Each `.mp4` above was transcoded to a same-named
`.webm` (VP9, `-crf 34`, max 1500px edge — a no-op here since all three
sources are native 1080px-wide portrait, `node_modules/ffmpeg-static`),
which Chromium decodes natively. The `.mp4` stays as the archival
original / source of record for the credit and license above.
