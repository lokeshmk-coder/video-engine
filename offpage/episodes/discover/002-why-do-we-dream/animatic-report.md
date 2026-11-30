# OFFPAGE DISCOVER 002 — half-resolution animatic: report

Made 20 Nov 2026 from storyboard v2 revision 5 (LOCKED) and the approved style frames. **For editorial review only: not published, uploaded or committed.**
- No narration or music was generated.
- No full-resolution render was made.

## 1. Output and file metadata

| | |
|---|---|
| File | `offpage/reel/out/discover-002/animatic/offpage-discover-002-animatic.mp4` |
| sha256 | `2d30075844c5f83785264c01df86ea077657bc1548356bb45334e66264f4bf88` |
| Size | 29,571,698 bytes (28.2 MB) |
| Picture | 540×960 (half of 1080×1920), 30 fps, **1,890 frames**, H.264 yuv420p, CRF 17 |
| Sound | AAC 320 kb/s, 48 kHz stereo |
| Runtime | **63.00 s** |
| Subtitles | `offpage-discover-002-animatic.srt` (sha256 `d5dee54a…`, identical to the approved v1 subtitle file: same wording and timing) |
| Audio master | `master.wav` (24-bit 48 kHz, sha256 `ca06a3fc…`) |
| Picture only | `picture.mp4` (no audio) |
| QA data | `animatic-qa.json` (630 per-frame samples, file and audio checks) |
| QA sheets | `qa/sheet-01..04.png` (every 15th frame) |

**How it is made:**
- The frames are drawn by `offpage/reel/src/dreamscape/film.ts`, using the same drawing code as the approved style frames.
- They are rendered by `node scripts/animatic.mjs --qa-every 3 --stt` from `offpage/reel/`, with `OFFPAGE_MODULES_FROM=../space-shorts`.
- One full render takes about 2 minutes.

## 2. Scene and timing report

Every scene uses its own camera (pan, zoom, roll) over cached paper planes at depth, with parallax between planes. Live elements move on narration word cues. Each joint between scenes is a camera move, listed in the "transition" rows below.

| Time (s) | Shot | What moves | Into the next |
|---|---|---|---|
| 0.00–2.69 | S1 title | The camera is already pushing at frame 0, and the title is complete at frame 0. Scraps rise from the head; the letters loosen on "creates" (0.90) and fly up into the dream on "worlds" (1.88). The brand mark fades by 2.4 | **crane** 2.69–3.70: the scene falls away below as the island sky descends from above |
| 3.70–4.88 | S2 flying | The camera trucks and banks; five depths of cloud and island parallax; the flyer swoops up on "fly" (4.33) and heads for the photograph | **portal** 4.88–5.30 on "revisit": the camera pushes into the photograph and the room opens inside its frame |
| 5.30–6.40 | S3 memory room | A dolly toward the yellow window; the wall fragments shuffle on "memories" (5.75), then hold slightly wrong | **portal** 6.40–6.60 on "find": through the window onto the stairs |
| 6.60–7.85 | S4 stairs | The camera climbs toward the door, **rolls 180° on "somewhere" (7.06)**, and the world folds along a crease on "doesn't exist" | **foldaway** 7.85–9.20: the folded dream shrinks into the cloud above the sleeper as the camera **rolls back upright** (C3) |
| 9.20–10.40 | S5 shore | A wide, quiet shot. The cloud's scraps circle once on "why" (9.67); **the door falls and lands upright in the lake on "happen" (10.16)**, with a ripple | **portal** 10.40–11.75: down the profile into the eye |
| 11.75–13.60 | S6 REM | The closed eye in clean linework. The eye moves under the lid in a **steady REM rhythm** (C5); the camera push quickens on "vivid". REM label on "REM" (13.11) | **peel** 13.60–14.40: the lid parts along the seam into the chamber |
| 14.40–22.90 | S7–S9 brain | Light points fade in on "surprisingly" (no lift anywhere, C12). The camera moves to the lower back, where the **visual areas rise on "vision" (17.35)**. It moves on to the temporal lobe, where **the window opens and the amygdala rises on "emotion" (17.86)**; both pulse on "engaged". It returns to the approved framing (18.7), then glides to the frontal lobe, where **the prefrontal area dims on "less" (22.27)** | **brainToChart** 22.90–24.00: the brain moves up and back to its place above the chart, softening into focus blur as the chart plate rises in |
| 24.00–29.00 | S10–S11 chart | The camera trucks along the plate as the line draws. **REM symbols appear on "something" (24.48)**; it eases to a stop on "know", drops low over a non-REM stretch, and **non-REM symbols appear on "non-REM" (27.93)**. Approved framing at 28.9 | **iris** 29.00–30.60: the camera rises out through the crown; the sky opens in a widening aperture |
| 30.60–40.40 | S12–S13 sky to lake | One continuous tilt. Constellations ignite on their words, dashed links draw from "links" to "processing", and the sky drifts. Then a tilt down to the lake (35.4–35.8). **The day's objects fall (from 35.6)**; the rearranged reflection forms on "reflect" and grows on "experiences"; **the warm ripple spreads on "emotions" (39.97)** | **portal** 40.40–42.20: a low glide over the water to the far door |
| 42.20–43.90 | S14 door | A slow push. **The handle turns and stops on "solved" (42.85)**; the light under the door flickers on "mystery" | **portal** 43.90–44.80: into the keyhole |
| 44.80–48.80 | S15 keys | **Keys arrive on "no", "accepted" and "why"**; each enters, tries, stops and drifts out to hang with its tag | **pullback** 48.80–50.40: the keyhole recedes into the small door far out on the lake |
| 50.40–52.98 | S16 the world | A crane back. **The head glows on "understand", the constellations brighten on "sleeping", the lake catches light on "brain"**, and everything is lit except the door on "ever before" | **portal** 52.98–54.00: back down the lake to the door |
| 54.00–57.70 | S17–S18 door | **The door opens on "reason" (54.02)**, with the light and the glimpsed dream (flyer, stairs, window) widest on "worlds" (55.05); **it shuts on "mystery" (57.05)** and the light goes out (57.3–57.75) | **glide** 57.70–60.00: the camera turns and glides back across the water to the shore |
| 60.00–61.50 | S18 closed eye | A slowing push to the approved composition, a 1.5 s near-still hold, and the scraps stir once, then settle | Approved paper tear 61.20–61.50 |
| 61.50–63.00 | Outro | The approved OFFPAGE outro, unchanged, music only | — |

## 3. Audio and narration synchronisation

| Check | Result |
|---|---|
| Narration | The frozen Alistair recording (sha256 `814b0a61…`), not regenerated. Static +3 dB gain only, which is the approved master level |
| Narration integrity | **Sample-identical** to narration × (+3 dB) for 0–58.50 s: maximum residual 0 |
| Speech-to-text of the final MP4 | **Matches the script word for word.** The only extra tag is "[outro jingle]" |
| Speech | 0.30–57.72 s, all 11 lines; every visual cue is keyed to the recording's own word timestamps |
| Music | Existing render only (WAV sha256 `dea1478c…`): one uncut piece, source 55.50–60.00 s, placed at **58.50–63.00 s**. Level −4.3 dB (−7.3 match, +3 master); fade in 0.75 s, fade out 0.8 s. Nothing composed or modified |
| Music under narration | **None.** Music starts 0.78 s after the last spoken word (57.72 → 58.50); zero music energy before 58.50 |
| Logo hit | Program **61.50 s = frame 1845** (the render's own hit, at source 58.50 s). The paper tear runs 61.20–61.50; the outro starts on the hit |
| Loudness | **−16.4 LUFS integrated, true peak −1.5 dBTP**, the same as the approved +3 dB master. From the music start: −16.6 LUFS, peak −6.6 dBTP |
| Runtime | 63.00 s, 1,890 frames; the closed-eye hold is intact (60.00–61.50) |

## 4. Subtitle QA

| Check | Result |
|---|---|
| Wording | 36 chunks; the joined text = the approved script (exact). The SRT is byte-identical to the approved v1 subtitle file |
| Timing | From the frozen word timestamps; shortest 0.84 s (rule ≥ 0.8 s), longest 30 characters (rule ≤ 30), 0 overlaps |
| Style | Approved typography, size and position (Inter 600, 44 px, centred left of the action rail); highlights on "REM sleep", "non-REM sleep" and "still a mystery" |
| Plates | Translucent ink, fitted to the text: 55 % over dark backgrounds, 70 % where something light is behind (measured per frame) |
| **Readability in motion** | **536 subtitle samples** (every 3rd frame, through every camera move and transition): **lowest contrast 8.6:1**; all inside the safe zone |
| All other on-screen text | 609 more samples (labels, tags, source identifiers, disclaimers), fully faded in, during motion: **0 failures**. Lowest contrast: identifiers 6.0:1, labels and tags 10.2:1, disclaimers 11.4:1. All are inside the safe zone and at their specified size (32–38 px) |
| Disclaimers | "ILLUSTRATION · NOT A BRAIN SCAN" on S7–S9 and "ILLUSTRATIVE NIGHT · NOT REAL DATA" on S10–S11, both present throughout their scenes |

## 5. Scientific integrity checks

- **Primary visual cortex:**
  - 104 brain frames were checked (V1 on screen in 54 of them; the camera crops it out on the frontal-lobe close-ups).
  - Each check compares the frame with the light points on and off, inside the projected V1 region: **0 pixels changed, 0 yellow pixels**.
- **Raised regions:** only the visual association areas and the amygdala ever rise. There is no whole-cortex lift.
- **Prefrontal area:** dims (less active) on "less".
- **Chart:** REM bands of equal length; **one identical symbol per sleep period**, REM and non-REM alike, simply appearing on their words (no counting up, no growth, no brightness difference). Labels and disclaimer are retained.
- **Brain anatomy:** the approved lateral orientation, lobes, window cutaway and visual-area position are preserved through every camera move. Regions are never moved; only the camera moves.
- **Source identifiers:** shown per the storyboard map (S6, S7, S8, S9, S10, S11, S12, S13, S15).
- **Separation:** dream metaphors (S1–S5, S12–S18) carry no diagrams; the science chamber (S7–S11) carries no dream imagery. The realms meet only at the eyelid (peel) and the crown (iris).

## 6. Picture QA

| Check | Result |
|---|---|
| Black frames | none |
| Frozen stretches of 1.5 s or more | none, including the S5 and S18 holds (subtle drift and grain keep them alive) |
| Hard cuts (scene-change detector) | **none**: every joint is a camera move |
| Approved style frames | Still render byte-identical (all six hashes unchanged) |

**Fixed during QA:**
1. **Labels:** the chart labels and the key tags held still while their scene moved away. They now fade before the crown exit and the keyhole pull-back.
2. **Source identifiers:** they dipped below 4.5:1 in two places, during the zoom to the visual areas and on the mid-grey door surface. A soft shadow at the foot of the frame now keeps them at 6.0:1 or more. Their position is unchanged.
3. **Key tags:** the tags' paths crossed while the keys swung out to hang; the paths are now staggered.
4. **The checker itself:** it skipped text with built-in 85 % opacity (identifiers, disclaimers). Corrected, and re-run.

## 7. Unresolved issues and compromises

1. **2.5D, not true 3D.** Depth comes from layered paper planes, parallax, scale and blur. Camera "orbits" (S7–S8) are pans and zooms over a flat plate, and rack focus in S8 is not implemented.
2. **Transition softness.** In the push-through transitions (photo, window, eye, door, keyhole), the inner scene is briefly upscaled from the outer shot. Two moments read slightly rectangular at speed: the start of the push into the eye (10.4–11.0 s) and the shrinking fold (8.2–8.8 s).
3. **The fold (S4).** The fold is a vertical squash toward a crease with shading, then a soft-masked shrink. It is not a full 3D paper fold.
4. **Lead-in music (risk R3, unchanged):** the approved 3 s pre-hit material (reverse swell, Build texture, riser) plays under the quiet glide home. This is the moment to judge it.
5. **Chart entry (23.0–24.0 s):** the plate arrives large and empty before its line draws in. It reads as an establishing move, but could be shortened.
6. **Simplified elements:** the macro eye (S6) is clean linework with a soft lid volume, deliberately minimal. Glimpses through the door (S17) are simple silhouettes.
7. **Half resolution:** fine texture (halftone, paper grain, thin linework) will look sharper at 1080×1920. The final render needs its own full QA pass. Expected full-resolution render time is about 6–10 minutes, at roughly 4× the pixels.
8. **Stills vs motion:** the approved stills are the design reference. In motion, animated elements (scraps, objects, light points) sit in slightly different positions from the stills at the same instant; composition, palette and typography are the same.

**Stopped here:** no full-resolution render. Waiting for editorial review and explicit approval.
