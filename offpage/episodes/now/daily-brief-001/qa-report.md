# OFFPAGE NOW — THE DAILY BRIEF 001: QA report

Rendered 30 Nov 2026. **Awaiting editorial approval. Not published, not uploaded, not committed.**

| | |
|---|---|
| Final | `final/offpage-now-daily-brief-001.mp4`, sha256 `b5b596a8fb6582d2c99fa3fac2b1e6722b6cfc43b136c97fae9c56598653638d`, 59.4 MB |
| Preview | `preview/offpage-now-daily-brief-001-PREVIEW-540x960.mp4`, sha256 `b2a64f0a…c76422ed` (downscaled from the final; same audio stream) |
| Subtitles (sidecar) | `final/offpage-now-daily-brief-001.srt` (the same chunks as burned in) |
| Voiceover | `voiceover/narration.wav`, sha256 `cc1c7936…ecc29c` (frozen; Alistair, eleven_multilingual_v2, speed 0.95), `timing.json`, `stt-check.json` |
| Master | `voiceover/master-mix-16lufs.wav`, sha256 `992ff340…3b0bac` (narration + ducked bed, one static gain of +3.4 dB, true-peak limiter on 0.0025% of samples, max 1.4 dB, 0 clipped) |
| Build record | `qa/BUILD.md` (hashes, software versions, reproduce commands) |

## Results

| Check | Result |
|---|---|
| Resolution | ✅ 1080×1920 |
| Frame rate / frames | ✅ 30 fps, 1935 frames = 64.5 s (narration 62.95 s + outro; logo hit 63.0 s) |
| Codec | ✅ H.264 yuv420p (CRF 16, PNG frames) + AAC 320 kb/s 48 kHz; audio ends with the picture |
| Duration vs brief ("approximately 60 s") | ⚠ 64.5 s. The length comes from the narration at the locked NOW voice settings; no text was cut. |
| Loudness | ✅ **-16.0 LUFS, -2.0 dBTP** (preview identical). The generic check flags it against -14, as for every OFFPAGE NOW so far. -14 needed dynamic loudnorm, which compresses the voice, so -16 follows the editor's WEEKLY 001 choice. |
| Music under voice | ✅ at least 21 dB on all 12 lines (brand minimum 18) |
| Silences | ✅ none of 0.4 s or more |
| Black frames / still holds | ✅ none / none of 2.5 s or more |
| Safe zone and text size | ✅ every text box inside x 40–1040, y 130–1498, clear of the action rail, at least 28 px (the composition refuses to render otherwise) |
| Subtitle text | ✅ 44 chunks; text = script word for word; 0 overlaps; at most 30 characters |
| Subtitle timing | ⚠ "One world." 0.58 s and "One minute." 0.76 s fall below the 0.8 s house minimum (Alistair reads them quickly). "Tata Group" is split across two chunks ("A major Tata" / "Group development."). Fixing either needs a re-render. |
| Speech-to-text of the final audio | ✅ the transcript is the script word for word. The comparator's "diffs" are spelling folds only: "authorized" (script: authorised), "prioritize" (prioritise) and "7.9%" (7.9 percent), which shifts its alignment. |
| Transitions | ✅ the same torn-ivory sheet wipe (0.5 s) between all seven sheets; story marker 1–5 and kicker "0N / 05" on every story; torn ink sheet into the OFFPAGE outro |
| Branding | ✅ OFFPAGE NOW masthead, ivory/ink/signal only, Barlow/Space Grotesk/Playfair/Inter/Plex Mono, outro lock-up "OFFPAGE. MEDIA · BEYOND THE OBVIOUS · @offpagemedia" |
| Credits on screen | ✅ every photo sheet carries its photo credit (CC BY-SA author + licence; Pexels "illustrative"), and every story carries its source line |

## Review material

- `scene-assets/stills/`: one frame per scene plus a contact sheet (`sheet.png`).
- `scene-assets/plates/`: the photo crops as rendered (before halftone).
- `qa/sheet-01…22.png`: every third frame of the final, 3 s per sheet.
- `qa/iphone-final.png`, `iphone-final-safezones.png`: phone mock-up with the platform UI zones.
- `final/cover.png` (+ 4:5 and 3:4 grid crops): cover frame without subtitles.

## Open items for the editor

1. **GDP wording.** MoSPI names manufacturing and construction as the main drivers; consumer spending (+7.1%) grew more slowly than GDP. The screen shows all three figures. Keep the line, or change it (needs a narration line and a re-render). See `research.md`.
2. **Loudness target:** -16 LUFS as delivered, or another target.
3. **Subtitle timing** (two short chunks, "Tata Group" split): accept, or approve a re-render (about 60 minutes on this machine; the map scene renders slowly).
4. **Caption:** CC BY-SA requires full credits with licence links and a "modified" note in the post caption (see `credits.md`). No caption has been written yet.
5. Re-check all five stories on the morning of publication.
