# Credits — "Try not to yawn" (config id `yawn`)

Licences (checked per asset, not per site — PRODUCTION_STANDARDS.md):
- **Pexels License** — free for commercial use, no attribution required,
  modification allowed. Not allowed: selling unaltered copies, implying
  endorsement by people shown, portraying identifiable people in an
  offensive way. https://www.pexels.com/license/
- **Pixabay Content License** — free for commercial use, no attribution
  required, modification allowed. Same restrictions on standalone resale
  and on depicting identifiable people offensively.
  https://pixabay.com/service/license-summary/

Neither licence requires on-screen or description credit; the source lines
are kept so every file can be re-downloaded (raw footage is git-ignored).

## Used

| Slot / beat | ID | Source page | Author | Licence | Local file(s) |
|---|---|---|---|---|---|
| S1 hook (B1) + S7 loop (B7) | Pexels video 6753380 | https://www.pexels.com/video/a-woman-yawning-while-lying-on-the-bed-6753380/ | cottonbro studio (https://www.pexels.com/@cottonbro) | Pexels License | `assets/broll/yawn-hook.webm` (30 fps frames 279–439), `assets/broll/yawn-loop-end.webm` (frames 155–278), `assets/yawn/thumb-still.png` |
| S2 second person (B2) | Pexels video 6032135 | https://www.pexels.com/video/woman-yawning-and-holding-a-piece-of-paper-6032135/ | Pexels user @karola-g, display name "kaboompics.com" (https://www.pexels.com/@karola-g) | Pexels License | `assets/broll/yawn-office.webm` (0–5.8 s, slowed 1.3×; cut before her hand rises) |
| S1 B extra yawn (start of B4) | Pexels video 4867379 | https://www.pexels.com/video/a-woman-yawning-4867379/ | Engin Akyurt (https://www.pexels.com/@enginakyurt) | Pexels License | `assets/broll/yawn-studio.webm` (0.74–1.74 s; ends before her hand enters) |
| S3a chimp (B3) | Pexels photo 36554226 | https://www.pexels.com/photo/yawning-chimpanzee-in-natural-habitat-36554226/ | Emilio Sánchez Hernández (https://www.pexels.com/@emilio-sanchez-hernandez-285921208) | Pexels License | `assets/yawn/chimp-yawn.jpg` (9:16 crop) |
| S3b dog (B3) | Pexels video 9997807 | https://www.pexels.com/video/a-dog-yawning-while-resting-on-the-ground-9997807/ | Anurag Raj (https://www.pexels.com/@infinitevfx) | Pexels License | `assets/broll/yawn-dog.webm` (3.0–5.9 s) |
| S5 family (B5) | Pexels video 6321588 | https://www.pexels.com/video/family-at-the-couch-with-a-little-girl-6321588/ | Tima Miroshnichenko (https://www.pexels.com/@tima-miroshnichenko) | Pexels License | `assets/broll/yawn-family.webm` (3.0–9.9 s) |
| S6 child (B6) | Pexels video 6156497 | https://www.pexels.com/video/a-sleepy-girl-hugging-her-teddy-bear-6156497/ | KoolShooters (https://www.pexels.com/@koolshooters) | Pexels License | `assets/broll/yawn-child.webm` (3.0–9.9 s) |


Brain model in B4 (`rig/brain-scene.js`): NIH 3D 3DPX-021161, CC BY 4.0 —
already credited in `assets/tickle/LICENSES.md`; the same attribution line
goes in this video's description.

## SFX

| Cue | File | Source |
|---|---|---|
| Yawn, low under B1 and B7 | `sfx/yawn-1.wav` (from `sfx/_candidates/yawn-1.mp3`) | generated via ElevenLabs SFX, 2026-10-01, prompt: "a single natural human yawn, close mic, quiet room, no music, no background noise" (2.5 s) |
| Pop on each counter increment | `sfx/pop-1.wav` (from `sfx/_candidates/pop-1.mp3`, trimmed to 0.3 s) | generated via ElevenLabs SFX, 2026-10-01, prompt: "a soft subtle pop, short, clean, no reverb" (0.5 s) |

## Candidates not used (deleted)

Deleted from `_candidates/` after the render was approved (2026-10-01); listed for the record. `_candidates/` (git-ignored) now holds only the raw source of each "Used" pick, and `sfx/_candidates/` only the two picked ElevenLabs takes.

| Slot | ID | Source page | Author |
|---|---|---|---|
| S2 C (swapped out in review 2; only 2732x1440 at source) | Pexels video 9064771 | https://www.pexels.com/video/a-man-covering-his-mouth-while-yawning-9064771/ | cottonbro studio |
| S2 B | Pexels video 7033439 | https://www.pexels.com/video/video-of-a-woman-yawning-while-reading-a-book-7033439/ | George Milton |
| S3a B | Pixabay photo 88997 | https://pixabay.com/photos/ape-chimp-chimpanzee-lazy-monkey-88997/ | Republica |
| S3b B | Pexels video 3852656 | https://www.pexels.com/video/a-yawning-siberian-husky-3852656/ | Andrew Kota |
| S5 B | Pexels video 7413708 | https://www.pexels.com/video/a-family-sitting-on-a-couch-7413708/ | Kampus Production |
| S5 C | Pexels video 6321596 | https://www.pexels.com/video/family-sitting-on-sofa-together-6321596/ | Tima Miroshnichenko |
| S6 B | Pexels video 6156507 | https://www.pexels.com/video/a-sleepy-girl-hugging-her-stuffed-toy-6156507/ | KoolShooters |
| S6 C | Pexels video 9655668 | https://www.pexels.com/video/a-young-girl-yawning-while-sitting-on-a-chair-9655668/ | cottonbro studio |
| S7 A | Pexels video 6753379 | https://www.pexels.com/video/woman-yawning-and-looking-at-camera-6753379/ | cottonbro studio |
| S7 B | Pexels video 4588464 | https://www.pexels.com/video/a-man-covering-his-mouth-while-yawning-4588464/ | Ketut Subiyanto |
