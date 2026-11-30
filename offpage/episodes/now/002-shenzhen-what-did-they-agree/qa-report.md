# OFFPAGE NOW 002: QA report

The final is `offpage/reel/out/now-002/final/offpage-now-002-shenzhen-agreement.mp4` (sha256 `93a3be2e…2cb41`), checked 2026-11-20. Raw results: `qa.json`, `verify.json`, `offpage-now-002-shenzhen-agreement.audio-qa.json`. The build record is `BUILD.md`.

| Check | Result |
|---|---|
| Format | PASS: 1080x1920, 9:16, 30 fps, 2475 frames, 82.5 s, H.264 yuv420p |
| Runtime | Set by the narration: speech ends at 80.08 s, logo hit at 81.0 s, outro 1.5 s |
| Script to narration | PASS. The narration script is byte-identical to Draft 02 (198 words). STT of the final MP4 audio matches it word for word, after normalising the spoken date "nineteenth" to "19". |
| No spoken sign-off | PASS. "OFFPAGE" and "Beyond the Obvious" are in no narration line. |
| Subtitles | PASS: 55 chunks, text = script, longest 30 characters, shortest 0.80 s, no overlaps, all within the safe column |
| Safe zones and text size | PASS. The layout check runs every scene off-screen, and the render refuses to start if any text is under 28 px, outside the 9:16 safe zone (x 40–1040, y 130–1498) or under the action rail. See also `iphone-final-safezones.png`. |
| No music under the narration | PASS. Master minus narration before the hit is exactly 0. The encoded file differs from the narration by -44.9 dB (AAC noise only). Pauses between lines are digital silence. |
| True peak | PASS: -4.7 dBTP (limit -1) |
| Integrated loudness | **-19.2 LUFS** (brand target -14 ±0.5). This fails by design: the narration is left untouched, as in DISCOVER 001 rev 2. A +3 dB alternate measures -16.2 LUFS, -1.6 dBTP. **Editor's decision.** |
| Unintended silence | The verify rule "no silence of 0.4 s or more" fails **by design**: the pauses between lines are now silent (there is no bed). All silences fall in the scripted pauses. |
| Black frames | PASS: none |
| Frozen frames (2.5 s or more) | PASS: none |
| Outro | PASS. The approved OFFPAGE outro (`paper/js/bumpers.js`, unchanged) starts at the logo hit (81.0 s). The music is the Pulse render's own outro segment, with no voice. |
| Credits and licences | PASS. File photos are tagged FILE PHOTO, with the on-screen note "not from the summit" and an on-screen credit line. CC BY 4.0 attribution and "Modified" appear on screen and in the caption. See `credits.md`. |
| Quotes | PASS. All five on-screen quotations were checked against gov.cn (declaration) and fmprc.gov.cn (MFA readout). See `research.md`. |
| DISCOVER 001 regression | PASS. Its cover frame re-renders pixel-identical after the additive `scenes.ts` changes. |

## Issues found during review and fixed before the final render

1. **"China's" shown alone as a subtitle for 0.67 s, and "for reforming" for 0.72 s** (rule: at least 0.8 s). Fixed by changing the keep-together phrases.
2. **The declaration card in the "missing" scene was empty for about 4 s** before "Ukraine" was spoken. The rows now arrive with the card, and the NOT MENTIONED stamps still wait for their words.
3. **The opening started on a blank page.** The first portrait now starts arriving on frame 0. Frame 0 itself is still the bare page while the portrait fades in, and it is visible from about 0.2 s.
4. **The closing lines sat high in the frame.** They are now centred.

## For review

- `cover.png` (1080x1920) and the grid crops `cover-grid-4x5.png` / `cover-grid-3x4.png`. The cover frame is the opening: three FILE PHOTO portraits, "One historic meeting.", "4 MAIN POINTS".
- `iphone-final.png`: key frames in a phone mock-up.
- `qa/sheet-01..28.png`: contact sheets, 10 frames per second.
