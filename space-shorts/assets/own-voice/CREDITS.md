# Credits — "Why your voice sounds weird on recordings" (config id `own-voice`)

Licences (checked per asset, not per site — PRODUCTION_STANDARDS.md):
- **Pexels License** — free for commercial use, no attribution required,
  modification allowed. Not allowed: selling unaltered copies, implying
  endorsement by people shown, portraying identifiable people in an
  offensive way. https://www.pexels.com/license/
- **Pixabay Content License** — same terms in practice. Pixabay was searched
  for every slot (same queries); no Pixabay clip made any top 3 (mostly
  1080p landscape, off-topic, or AI-generated tags).

Neither licence requires on-screen or description credit; the source lines
are kept so every file can be re-downloaded (raw footage is git-ignored).
The description credits the Pexels creators anyway, as a courtesy.

Note on the "cringe" framing (B1): the person shown is reacting in a staged
stock clip; the VO does not claim anything about her personally, which
keeps us inside the Pexels "no offensive portrayal" condition.

## Used

| Slot / beat | ID | Source page | Author | Licence | Local file(s) |
|---|---|---|---|---|---|
| B1 hook + B6 loop tail | Pexels video 5588113 | https://www.pexels.com/video/woman-frustrated-with-bad-selfies-5588113/ | Polina Tankilevitch (https://www.pexels.com/@polina-tankilevitch) | Pexels License | slowed to 0.6x (ffmpeg `minterpolate`, mci) -> 139 frames: `assets/broll/own-voice-loop-end.webm` (frames 0–23), `assets/broll/own-voice-hook.webm` (frames 24–138, held on the last frame) |
| B4 recording cut | Pexels video 6963831 | https://www.pexels.com/video/female-recording-her-voice-using-her-smartphone-6963831/ | cottonbro studio (https://www.pexels.com/@cottonbro) | Pexels License | `assets/broll/own-voice-mic.webm` (0–1.8 s, crop 810x1440 of the 2732x1440 rendition — the CDN's "uhd_4096" URL serves 2732x1440) |
| B5 headphones | Pexels video 9130472 | https://www.pexels.com/video/woman-wearing-headphones-laughing-9130472/ | Dario Fernandez Ruz (https://www.pexels.com/@dario-fernandez-ruz) | Pexels License | `assets/broll/own-voice-headphones.webm` (2.0–8.6 s) |
| B6 CTA | Pexels video 5321800 | https://www.pexels.com/video/young-elegant-man-recording-voice-message-5321800/ | Theo Decker (https://www.pexels.com/@theo-decker) | Pexels License | `assets/broll/own-voice-cta.webm` (1.0–6.8 s, crop 1215x2160 @ x 1082) |

B2–B4 head diagram: drawn in code (`rig/voice-paths.js`), no third-party asset.

## SFX

| Cue | File | Source |
|---|---|---|
| "Hello" voice-memo playback, after "Play it back." (3.10 s, -14 dB) | `sfx/hello-1.wav` (from `sfx/_candidates/hello-1.mp3`) | generated via ElevenLabs SFX, 2026-10-02, prompt: "a single spoken word "hello" played back from a voice memo through a small smartphone speaker, tinny, thin, lo-fi, close, no music, no background noise" (1.0 s, prompt_influence 0.5) |
| Whoosh on each path animation: AIR draw (8.95 s), BONE draw (9.75 s), BONE fade (16.45 s), all -24 dB | `sfx/whoosh-1.wav` (from `sfx/_candidates/whoosh-1.mp3`) | generated via ElevenLabs SFX, 2026-10-02, prompt: "a soft subtle airy whoosh, gentle swish, short, clean, no reverb tail, no music" (0.8 s, prompt_influence 0.5) |

Picked without a listening pass: `hello-1` is the only take whisper.cpp
transcribes as "Hello." (2 and 3 read as "Hello?"; 3 also starts abruptly);
`whoosh-1` has the cleanest soft-rise/smooth-decay envelope (3 starts
abruptly, 2 is ~18 dB quieter).

## Candidates not used

Still in `_candidates/` (git-ignored) until the render is approved; delete
then, as with the yawn Short.

| Slot | ID | Source page | Author | Why not |
|---|---|---|---|---|
| B1 B | Pexels video 4962639 | https://www.pexels.com/video/a-woman-listening-to-a-voice-message-4962639/ | Tima Miroshnichenko | no cringe reaction |
| B1 C | Pexels video 9187820 | https://www.pexels.com/video/woman-holding-her-face-9187820/ | Darina Belonogova | no phone |
| B4 A | Pexels video 7120158 | https://www.pexels.com/video/a-person-listening-and-recording-a-voice-message-7120158/ | cottonbro studio | phone shows a recognisably Telegram-style chat UI (blue round play buttons, waveform bubbles, light-green outgoing bubbles, a contact name) |
| B4 C | Pexels video 13283744 | https://www.pexels.com/video/close-up-of-a-microphone-and-a-pop-filter-in-a-recording-studio-13283744/ | utopia 36 | not picked |
| B5 B | Pexels video 7976326 | https://www.pexels.com/video/woman-listening-to-music-7976326/ | Pexels user @karola-g ("kaboompics.com") | not picked |
| B5 C | Pexels video 7570255 | https://www.pexels.com/video/woman-listening-to-music-while-swaying-7570255/ | Antoni Shkraba | not picked |
| B6 A | Pexels video 4962730 | https://www.pexels.com/video/woman-doing-video-call-4962730/ | Tima Miroshnichenko | not picked |
| SFX | `hello-2`, `hello-3`, `whoosh-2`, `whoosh-3` | ElevenLabs SFX, 2026-10-02 (prompts in `sfx/_candidates/prompts.json`) | — | see above |
