# "Why Can't You Tickle Yourself?" — Asset Licenses

Every asset below is from an allowed source (Pexels, Pixabay, NIH 3D) —
no Getty/iStock/Shutterstock/Wikimedia BodyParts3D/YouTube-TikTok rips.

## Video footage

### Slot A — Hook (tickling laugh)
- **Source:** Pexels
- **Title:** "Woman tickling a boy"
- **Clip ID:** 8502592
- **URL:** https://www.pexels.com/video/woman-tickling-a-boy-8502592/
- **Author:** Ivan S
- **License:** Pexels License — free to use, no attribution required
- **Downloaded:** 2026-09-25
- **Original file:** 1080×1920, 25fps, 12s (full clip)
- **Used range:** source t=5.0s–7.5s, played back at 0.85× speed (~2.92s
  output) — the strongest sustained mouth-open laugh window found after
  scanning the full 12s clip at 0.5s resolution. Frame 0 of the trimmed
  clip is the thumbnail-safe peak-laugh still.
- **Content note:** wholesome, fully clothed, platonic parent-child
  moment (mother tickling her son) — NOT the originally-picked clip
  8907201 ("man tickling his girlfriend"), which was rejected after
  review found it framed as a romantic couple in bed, not a platonic
  tickle fight.
- **Local files:** `assets/broll/tickle-hook-laugh.mp4` / `.webm`

### Slot B — Payoff (different adult laughing)
- **Source:** Pexels
- **Title:** "Close-up of a woman laughing"
- **Clip ID:** 8724299
- **URL:** https://www.pexels.com/video/close-up-of-a-woman-laughing-8724299/
- **Author:** Tima Miroshnichenko
- **License:** Pexels License — free to use, no attribution required
- **Downloaded:** 2026-09-25
- **Resolution:** 2160×4096, 25fps, 28s (full clip)
- **Used range:** source t=8.0s–14.0s (6s) — genuine sustained laugh window
  found by scanning the full clip at 1s resolution; used for beat 5
  (close + tail, ~5.46s on screen).
- **Content note:** different adult from Slot A, per the brief.
- **Local files:** `assets/broll/tickle-payoff-laugh.mp4` / `.webm` (full
  clip, unused directly) → `assets/broll/tickle-payoff-laugh-trim.mp4` /
  `.webm` (the actual trimmed clip used in the final render)

### Slot C — Robot (robotic arm)
- **Source:** Pexels
- **Title:** "A robot playing chess"
- **Clip ID:** 8328103
- **URL:** https://www.pexels.com/video/a-robot-playing-chess-8328103/
- **Author:** Pavel Danilyuk
- **License:** Pexels License — free to use, no attribution required
- **Downloaded:** 2026-09-25
- **Resolution:** 2160×3840, 25fps, 13s (real footage; native portrait,
  no upscaling needed for the 1080×1920 render)
- **Content note:** REAL robotic-arm hardware footage (industrial
  gripper arm), NOT a CG render — this replaces the originally-picked
  **Pixabay clip 159021** ("robot arm", by Dimitri_K,
  https://pixabay.com/videos/id-159021/, Pixabay Content License),
  which was rejected after review: the uploader's portfolio is mainly
  3D work, confirming it's a CG render rather than real footage, and its
  1920×1080 landscape source needed a ~1.78× upscale to cover a
  1080×1920 frame — visibly soft with an awkward crop (gripper crowded
  into the top, dead space below). Not used in the final video.
  Chess pieces are visible in the lower third of 8328103's frame; the
  config crops/punches in to keep focus on the arm+gripper for the
  1-2s beat.
- **Local files:** `assets/broll/tickle-robot-arm.mp4` / `.webm`

## 3D model

### Brain mesh (beats 2 and 4)
- **Title:** "Detailed Human Brain Model"
- **Entry:** NIH 3D, 3DPX-021161
- **URL:** https://3d.nih.gov/entries/3DPX-021161
- **License:** CC BY 4.0
- **Credit line (for description.txt):** "Detailed Human Brain Model
  (3DPX-021161) by Johnson J, NIH 3D, CC BY 4.0 —
  https://3d.nih.gov/entries/3DPX-021161"
- **Downloaded:** 2026-09-25 (direct GLB via `https://3d.nih.gov/api/files/615055`
  — the raw S3 `s3Location` URL in the entry's API record returns
  AccessDenied; the site's own `/api/files/<fileId>` endpoint is the
  correct public download path)
- **Original mesh:** 377,701 triangles / 215,601 vertices, 13.16 MB
- **Decimated mesh (used in the rig):** 97,544 triangles, 3.39 MB — via
  `@gltf-transform/cli` (weld, then simplify at ratio 0.18 / error
  0.0015), well under the ≤100k triangle cap
- **Local file:** `assets/tickle/models/brain-decimated.glb`
  (original, pre-decimation copy at
  `assets/tickle/models/brain-human-3DPX-021161.glb`)

### Rejected candidate (license)
- **Title:** "3D model of the Brain"
- **Entry:** NIH 3D, 3DPX-003765
- **URL:** https://3d.nih.gov/entries/3DPX-003765
- **License:** CC BY-SA — share-alike, explicitly excluded by the brief
  (same category as the forbidden Wikimedia BodyParts3D license). Not
  downloaded, not used.
