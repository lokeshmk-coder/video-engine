# The Ghost Composer — channel branding

Channel art for **The Ghost Composer** (`@The-ghost-composer`), drawn from
code in the First Light palette (night → blue hour → dawn, soft glow, Inter).
All colours and text are in `config.mjs` (the name and handle come from the shared
`../artist.mjs`, which every video's end card also uses); nothing in `scripts/` hard-codes them.

```sh
cd space-shorts/music-videos/branding
node scripts/render.mjs        # ~10 s; rewrites every output + previews/
```

| File | What |
|---|---|
| `profile-800.png` | 800×800 profile picture: a ghost drawn as one glowing line, hem = a melody wave, note-head eyes; safe in a 98×98 circle |
| `banner-2048x1152.png` | Dawn sky with two glowing score staves; name + tagline ("Music written in code") inside the centred 1235×338 safe area; below the horizon (shown on TVs) a faint glow reflection + low mist. The script fails if the text leaves the safe area or the below-horizon fill gets brighter than `banner.mist.maxLuma` (p99) |
| `watermark-150.png` | 150×150 transparent, the mark in white with a soft dark halo |
| `thumbnail-first-light.jpg` | 1280×720: the film's **first shot** (0.00 s, stars over the ridge; `thumbnail.at`), re-rendered clean (no label/end card/line) by `../002-first-light/scripts/capture.mjs --clean`; "FIRST LIGHT" + "by The Ghost Composer" (from `../artist.mjs`). `thumbnail.at: null` switches back to the brightest climax frame (79.40 s sunburst) |
| `thumbnail-first-light-short.jpg` | 1080×1920 cover for the 9:16 Short: a clean vertical frame at film 77.0 s (0:20 in the Short; `shortThumbnail.at`), the sunburst over the sea of fog; type kept above the bottom quarter, where the Shorts shelf overlays the title |
| `previews/*.png` | Circle crops at 176/98/48/32, the banner's safe area plus its mobile and desktop crops, the watermark over footage, the thumbnail at phone sizes |

`source/` holds the video frames (the clean thumbnail frame + an intro frame for the
watermark preview), which are regenerated on every run. Render the video first: the
thumbnail's frame search reads its mp4, and the clean frame needs its `plates/`.
Reuses `space-shorts/node_modules` (Playwright, ffmpeg-static) and the
First Light Inter font (SIL OFL 1.1).
