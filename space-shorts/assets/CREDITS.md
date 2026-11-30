# Image / asset credits

One row per third-party image or video clip used in any segment. Same
rigor as `assets/sfx/CREDITS.md` and the vendored font's credits
(PRODUCTION_STANDARDS.md — "License per file, not per site").

Format: `file — source (page) — credit (verbatim) — license — used in`.

---

## Video clips

- `broll/nasa-sdo-x15-flare-2026.mp4` — NASA SVS item 14964,
  ["Early February Flares 2026"](https://svs.gsfc.nasa.gov/14964/).
  - Content: NASA Solar Dynamics Observatory footage of an X1.5 solar flare,
    captured 2026-02-03 at 14:15 UTC in 131 Å extreme-ultraviolet light.
  - Credit (verbatim): **NASA/SDO**.
  - License: NASA-produced content, public domain in the United States; no
    NASA logo or insignia is used. Audio is stripped before use.
  - Derived render: `broll/nasa-sdo-x15-flare-2026-slow.mp4` is the same
    clip slowed to 1.5× its original duration (no interpolation or added
    content) so the 2.11-second source cleanly covers the 3.01-second hook.
  - Used in: `the-sun-can-break-your-gps` — opening hook, placed after frame
    capture with `scripts/broll.mjs`.

- **NASA/SVS item 13326** — "Black Hole Accretion Disk Visualization",
  https://svs.gsfc.nasa.gov/13326 — a physically-modelled ray-traced
  SIMULATION by Jeremy Schnittman (NASA/GSFC), **not an observation**.
  - Credit (verbatim): **"NASA's Goddard Space Flight Center/Jeremy
    Schnittman"**.
  - License: NASA-produced content — public domain in the US
    (`{{PD-USGov-NASA}}`); NASA logos/seal not used.
  - File: `BH_AccretionDisk_Sim_Stationary_1080.mp4` (1920×1080, ~5.55 s,
    stationary camera). Not vendored into the repo (large); the working
    copy lives in the build scratchpad. Audio stripped for every use.
  - Used in:
    - segment 1 (`what-actually-is-a-black-hole`) — b-roll cold open,
      `broll.mjs --at 0 --dur 5.4`.
    - segment 4 (`the-first-real-photo-of-a-black-hole`) — the hook/question
      opening shot (replacing the procedural hero pose). Retimed ~5 %
      slower (`setpts=1.05*PTS`) so it runs cleanly to the photo-panel
      fade-in with no procedural frame in between; imperceptible on the
      slow accretion flow, no audio to affect. `broll.mjs --at 0 --dur 5.6`.
  - **Kept strictly distinct from the ESO/EHT photograph credit below** —
    different asset, different rights holder, sim vs. observation.

## Video clips — stock b-roll (Pexels, first non-NASA video content)

Sourcing note: all four confirmed via a direct fetch of the canonical Pexels
video page (not just the search-results listing) for the exact video ID
requested — each page's embedded structured data (`contentUrl`, `creator`,
`description`, `license: https://www.pexels.com/license/`) was checked
before download. All four primary target IDs were found and confirmed
first try; **no substitutions were needed**. Downloaded via direct HTTP
fetch of the `videos.pexels.com/video-files/...` file URL (not a
screen-recorded rip); each file's `ftyp` box was checked after download to
confirm it is a real MP4, not an HTML error page.

Playback note: Playwright's bundled Chromium (used by `scripts/capture.mjs`
for frame-accurate rendering) has **no H.264 decoder at all** — confirmed
via a real `video.error` of `DEMUXER_ERROR_NO_SUPPORTED_STREAMS` on these
exact files. Each `.mp4` below was transcoded to a same-named `.webm`
(VP9, `-crf 34`, downscaled to a max 1500px edge, 30fps, video-only —
`node_modules/ffmpeg-static`) which Chromium decodes natively; the
`.webm` is what every config below actually references as `src`. The
`.mp4` stays as the archival original / source of record for the credit
and license below.

- `broll/algae-reservoir-aerial.mp4` — Pexels video **34060415**, "Aerial
  View of Algae Patterns on a Reservoir",
  https://www.pexels.com/video/aerial-view-of-algae-patterns-on-a-reservoir-34060415/
  (downloaded from
  `videos.pexels.com/video-files/34060415/14446229_2560_1440_60fps.mp4`,
  2560×1440, 60 fps, 26.74 s).
  - Credit (photographer, per Pexels page): **Frank Litschel**.
  - License: Pexels License (free for personal and commercial use, no
    attribution required).
  - Used in: `earths-first-mass-extinction` — `hook_1` beat (0:00-0:09.75),
    replacing the one static photo formerly held across all 4 hook/explain
    beats.

- `broll/algae-river-surface.mp4` — Pexels video **12483869**, "Green Algae
  on a Flowing River Surface",
  https://www.pexels.com/video/green-algae-on-a-flowing-river-surface-12483869/
  (downloaded from
  `videos.pexels.com/video-files/12483869/12483869-uhd_2732_1440_30fps.mp4`,
  2732×1440 (UHD), 30 fps, 59.19 s).
  - Credit (photographer, per Pexels page): **Engin Akyurt**.
  - License: Pexels License (free for personal and commercial use, no
    attribution required).
  - Used in: `earths-first-mass-extinction` — `hook_2` beat
    (0:10.03-0:14.82), replacing the one static photo formerly held across
    all 4 hook/explain beats.

- `broll/microscopic-organisms.mp4` — Pexels video **35634993**, "Vibrant
  Microscopic Particles in Motion",
  https://www.pexels.com/video/vibrant-microscopic-particles-in-motion-35634993/
  (downloaded from
  `videos.pexels.com/video-files/35634993/15102133_1920_1080_30fps.mp4`,
  1920×1080, 30 fps, 10.00 s).
  - Credit (photographer, per Pexels page): **Nicola Narracci**.
  - License: Pexels License (free for personal and commercial use, no
    attribution required).
  - Content note: page description is "Dynamic visuals of colorful
    microscopic particles in motion" and the page's own tags include
    "Animated Backgrounds" / "Background Animation" — this reads as
    stylized/abstract microscopy-style visuals rather than a literal raw
    lab recording; still a genuine, on-topic match for "vibrant microscopic
    particles/organisms in motion" as requested. (The originally-targeted
    fallback, video 8739082 "Footage of Microscopic Organisms" by
    photographer turek, UHD 1920×1440 @18fps, was NOT needed since
    35634993 itself was confirmed — noted here only because it was
    explicitly pre-approved as a fallback.)
  - Used in: `earths-first-mass-extinction` — `explain_1` beat
    (0:15.12-0:19.67), replacing the one static photo formerly held across
    all 4 hook/explain beats.

- `broll/bacteria-cells-motion.mp4` — Pexels video **38533119**,
  "Microscopic View of Bacteria or Cells in Motion",
  https://www.pexels.com/video/microscopic-view-of-bacteria-or-cells-in-motion-38533119/
  (downloaded from
  `videos.pexels.com/video-files/38533119/16366116_1920_1080_30fps.mp4`,
  1920×1080, 30 fps, 15.80 s).
  - Credit (photographer, per Pexels page): **Rony Way**.
  - License: Pexels License (free for personal and commercial use, no
    attribution required).
  - Content note: page description is "Dynamic microscope footage showing
    cellular structures"; page tags include "Film Burn" / "Embryo" (likely
    generic site taxonomy tags, not a description of this clip's actual
    content, which matches the requested "microscopic bacteria/cells in
    motion").
  - Used in: `earths-first-mass-extinction` — `explain_2` beat
    (0:19.95-0:24.82), replacing the one static photo formerly held across
    all 4 hook/explain beats.

## Video clips — full-landscape backdrop swaps (Pexels)

For `the-great-oxidation-event-full-landscape` (native 1920×1080 render,
replacing the earlier pillarboxed-portrait landscape output). Same
sourcing method as the b-roll above: each canonical Pexels video page
fetched directly and its embedded structured data (`contentUrl`,
`creator`, `license`) checked against the downloaded file before use.
Same VP9 transcode convention (`-crf 34`, max 1500px edge, 30fps,
video-only) for Chromium capture compatibility; `.mp4` is the archival
original.

- `broll/lava-volcano.mp4` — Pexels video **13438865**, "Lava in Volcano
  in Slow Motion", https://www.pexels.com/video/lava-in-volcano-in-slow-motion-13438865/
  (downloaded from `videos.pexels.com/video-files/13438865/13438865-hd_1920_1080_25fps.mp4`,
  1920×1080, 25 fps, 17.28 s).
  - Credit (per Pexels page): **Anoop A Nair**.
  - License: Pexels License (free to use, no attribution required).
  - Used in: `the-great-oxidation-event-full-landscape` — backdrop behind
    the CO2/N2/CH4 atmosphere-composition bar chart (`srt7`-`srt10`
    beats), `dim`-darkened so the chart text stays legible.

- `broll/underwater-ripples.mp4` — Pexels video **32213508**, "Underwater
  Light Reflections and Ripples",
  https://www.pexels.com/video/underwater-light-reflections-and-ripples-32213508/
  (downloaded from `videos.pexels.com/video-files/32213508/13738893_1920_1080_30fps.mp4`,
  1920×1080, 30 fps, 9.67 s).
  - Credit (per Pexels page): **Frank Litschel**.
  - License: Pexels License (free to use, no attribution required).
  - Used in: `the-great-oxidation-event-full-landscape` — replaces the
    static `clear-ocean-water.jpg` panel ("The Oxidation Begins" title
    card, `srt11`-`srt12` beats), looped to the beat duration.

- `broll/marine-life-corals.mp4` — Pexels video **3765078**, "Marine Life
  of Fishes and Corals Underwater",
  https://www.pexels.com/video/marine-life-of-fishes-and-corals-underwater-3765078/
  (downloaded from `videos.pexels.com/video-files/3765078/3765078-hd_1920_1080_30fps.mp4`,
  1920×1080, 30 fps, 44.885 s).
  - Credit (per Pexels page): **Magda Ehlers**.
  - License: Pexels License (free to use, no attribution required).
  - Used in: `the-great-oxidation-event-full-landscape` — replaces the
    static `aerobic-microbe-micrograph.jpg` panel (`srt21`-`srt22` beats).

- `broll/wild-animals-montage.mp4` — Pexels video **4962246**, "Video of
  Wild Animals", https://www.pexels.com/video/video-of-wild-animals-4962246/
  (downloaded from `videos.pexels.com/video-files/4962246/4962246-hd_1920_1080_30fps.mp4`,
  1920×1080, 30 fps, 33.513 s).
  - Credit (per Pexels page): **Magda Ehlers**.
  - License: Pexels License (free to use, no attribution required).
  - Used in: `the-great-oxidation-event-full-landscape` — replaces the
    static `simple-aerobic-animal.jpg` panel (`srt23` beat, "every complex
    animal alive today").

- `broll/cloud-timelapse.mp4` — Pexels video **5976203**, "Time Lapse
  Video of the Clouds and the Sky",
  https://www.pexels.com/video/time-lapse-video-of-the-clouds-and-the-sky-5976203/
  (downloaded from `videos.pexels.com/video-files/5976203/5976203-hd_1920_1080_30fps.mp4`,
  1920×1080, 30 fps, 15.02 s).
  - Credit (per Pexels page): **Naga Sumanth L**.
  - License: Pexels License (free to use, no attribution required).
  - Used in: `the-great-oxidation-event-full-landscape` — `srt25`-`srt26`
    beats ("the air itself was transformed" / "Plants didn't just make
    oxygen").

- `broll/forest-canopy-sunlight.mp4` — Pexels video **36798460**,
  "Sunlight Radiates Through Forest Canopy",
  https://www.pexels.com/video/sunlight-radiates-through-forest-canopy-36798460/
  (downloaded from `videos.pexels.com/video-files/36798460/15593353_1440_2560_30fps.mp4`,
  1440×2560 — the source is a PORTRAIT clip; no landscape variant exists
  for this video, confirmed by checking every file variant on the page.
  Content note: under `object-fit:cover` into a 1920×1080 frame, a
  portrait source scales to fill the frame's full WIDTH with zero
  horizontal cropping — only the top/bottom are trimmed, centred — which
  for a vertical sunbeam-through-canopy shot keeps the beams centred by
  construction, not by luck. 30 fps, 16.87 s).
  - Credit (per Pexels page): **LIUKAI**.
  - License: Pexels License (free to use, no attribution required).
  - Used in: `the-great-oxidation-event-full-landscape` — `srt27` beat
    ("breathing in right now"), the segment's emotional peak.

## Still images

- `eht-m87-eso1907a-ring.jpg` — a **center-crop** (tight to the ring, from
  the hi-res Publication JPEG, downscaled to 1100×1100) of ESO image
  **eso1907a**, https://www.eso.org/public/images/eso1907a/ .
  - Credit (the page's Credit field, verbatim): **"EHT Collaboration"** —
    NOT "EHT Collaboration/ESO".
  - License: **CC BY 4.0**. ESO's copyright policy
    (https://www.eso.org/public/copyright/, retrieved 2026-09-06) states
    verbatim: *"Unless specifically noted, the images, videos, and music
    distributed on the public ESO website … are licensed under a Creative
    Commons Attribution 4.0 International License, and may on a
    non-exclusive basis be reproduced without fee provided the credit is
    clear and visible."* The only enumerated exclusions are the ESO logo;
    "music, scientific papers, code, and text other than press releases,
    announcements, pictures of the week, blog posts and captions"; and the
    pages under `/public/outreach/eduoff/vt-2004/`. eso1907a is none of
    these and carries no "specifically noted" exception, so CC BY 4.0
    applies. The same policy's Q&A confirms images credited to a
    collaboration are "cleared for reuse without needing to contact the
    individuals or organisations listed" — their names must stay in the
    credit.
  - **Burn-in is REQUIRED, not optional.** ESO's policy Q&A: for a YouTube
    video, a description-only credit is *"not visible as we request … please
    include the credit line 'burned in' or overlaid on the video, or
    clearly visible as a credit at the end."* -> the credit
    "Image: EHT Collaboration · CC BY 4.0" is burned into the photo panel
    on screen for the whole time the photo is shown.
  - Used in: segment 4 (`the-first-real-photo-of-a-black-hole`), the opaque
    photo panel over the explain/payoff beats.

- `challenger-launch-smoke-cloud.jpg` — NASA Image and Video Library item
  **S86-38989**, "Challenger accident after launch",
  https://images.nasa.gov/details-S86-38989 (downloaded from the item's
  `~orig.jpg` derivative, `images-assets.nasa.gov/image/S86-38989/S86-38989~orig.jpg`,
  8172×6320).
  - Content (the item's own description, verbatim): "Main engine exhaust,
    solid rocket booster plume and an expanding ball of gas from the
    external tank is visible seconds after the space shuttle Challenger
    accident" — this is the Y-shaped smoke-cloud frame.
  - Credit (verbatim, per the item page): **NASA**.
  - License: NASA Image and Video Library item, public domain in the US
    (`{{PD-USGov-NASA}}`); no NASA logo/insignia in frame.
  - Used in: `the-real-reason-challenger-exploded` — v2: hook beat (title
    card) AND reframe beat (callback cut, no title), both opaque
    `rig/photo-panel.js` panels using the SAME file.

- `challenger-pad39b-ice-morning.jpg` — NASA Image and Video Library item
  **51L-10147**, "View of ice on the launch complex",
  https://images.nasa.gov/details-51L-10147 (downloaded from
  `images-assets.nasa.gov/image/51L-10147/51L-10147~orig.jpg`, 3334×4095).
  - Content (the item's own description, verbatim): "51L-10147 (28 Jan.
    1986) — View of ice on the 51-L launch complex." Taken the morning of
    the launch.
  - Credit (verbatim, per the item page): **NASA**.
  - License: NASA Image and Video Library item, public domain in the US
    (`{{PD-USGov-NASA}}`); no NASA logo/insignia in frame.
  - Used in: `the-real-reason-challenger-exploded` — `accepted` beat
    (renamed from v1's `reframe`), opaque `rig/photo-panel.js` panel.
  - Note: a second candidate, Flickr item KSC-386C-33-28 ("Ice on the Pad
    on the Day of STS-51-L's Launch", official `nasacommons` account, "No
    known copyright restrictions"), was considered but not used — it isn't
    currently catalogued in images.nasa.gov itself, and 51L-10147 alone
    already covers this beat with a first-party images.nasa.gov citation.

- `challenger-liftoff.jpg` — NASA Image and Video Library item
  **51l-s-154**, "Liftoff of the Shuttle Challenger for STS 51-L mission",
  https://images.nasa.gov/details-51l-s-154 (downloaded from
  `images-assets.nasa.gov/image/51l-s-154/51l-s-154~orig.jpg`, 4691×5883).
  - Content (the item's own description, verbatim): "51L-S-154 (28 Jan.
    1986) — The space shuttle Challenger lifted off from Pad 39B Jan. 28,
    1986 at 11:38 a.m. (EST) with a crew of seven astronauts and the
    Tracking and Data Relay Satellite (TDRS). An accident 73 seconds after
    liftoff claimed both crew and vehicle."
  - Credit (verbatim, per the item page): **NASA**.
  - License: NASA Image and Video Library item, public domain in the US
    (`{{PD-USGov-NASA}}`); no NASA logo/insignia in frame.
  - Used in: `the-real-reason-challenger-exploded` — v3: opening shot of
    the hook beat (liftoff), cutting to the existing smoke-cloud photo
    timed to "seventy-three seconds later, it broke apart."

- `chess/garry-kasparov.jpg` — Wikimedia Commons,
  **File:Garry Kasparov (37097592314).jpg**,
  https://commons.wikimedia.org/wiki/File:Garry_Kasparov_(37097592314).jpg
  (original file: `upload.wikimedia.org/wikipedia/commons/3/31/Garry_Kasparov_%2837097592314%29.jpg`).
  - Content: Kasparov speaking at the 2017 Goldwater Dinner hosted by the
    Goldwater Institute at the Phoenician Resort in Scottsdale, Arizona
    (photographed 2017-10-19).
  - Credit (verbatim): **Gage Skidmore**.
  - License: **CC BY-SA 2.0** (Creative Commons Attribution-Share Alike
    2.0 Generic). Originally posted to Flickr by Gage Skidmore.
  - Used in: `the-day-a-computer-beat-the-world-chess-champion` — a
    framed photo panel floating IN the 3D scene (not the DOM
    `rig/photo-panel.js` overlay) beside the board during the cold open.

- `chess/deep-blue-cabinet.jpg` — Wikimedia Commons,
  **File:IBM Deep Blue at Computer History Museum (9361685537).jpg**,
  https://commons.wikimedia.org/wiki/File:IBM_Deep_Blue_at_Computer_History_Museum_(9361685537).jpg
  (original file: `upload.wikimedia.org/wikipedia/commons/e/ee/IBM_Deep_Blue_at_Computer_History_Museum_%289361685537%29.jpg`).
  - Content: one of Deep Blue's two towers, on display at the Computer
    History Museum (photographed 2011-05-07).
  - Credit (verbatim): **Anton Chiang**.
  - License: **CC BY 2.0** (Creative Commons Attribution 2.0 Generic).
    Originally posted to Flickr by user alc8.
  - Used in: `the-day-a-computer-beat-the-world-chess-champion` — a
    framed photo panel floating IN the 3D scene beside the board during
    the cold open, alongside the Kasparov photo above.
  - Not IBM match footage or a news-agency photo (brief's exclusion) —
    a museum-exhibit photo of the hardware itself, sourced from Commons.

## "The Great Oxidation Event" series (segments 1-6)

Sourcing note: the ideal source for several of these was a public-domain
USGS geology/imagery page (banded iron formation, Shark Bay stromatolites),
but `usgs.gov/media/*` is currently behind an automated bot-challenge that
blocked every fetch attempt (curl and WebFetch both returned only the
challenge page). Fell back to Pexels (free license, no attribution
required) and, for two assets, Wikimedia/Flickr CC0 / CC BY 2.0 — never to
CC BY-SA, per this project's sourcing policy. Revisit the USGS pages noted
below as strict upgrades if they become reachable.

- `cyanobacterial-algal-mat.jpg` — Pexels photo **30969837**, "Scenic View
  of Rocky Coastline with Green Algae",
  https://www.pexels.com/photo/scenic-view-of-rocky-coastline-with-green-algae-30969837/
  (downloaded from `images.pexels.com/photos/30969837/pexels-photo-30969837.jpeg`, 7008×4672).
  - Credit (photographer, per Pexels page): **Wei86 Travel**.
  - License: Pexels License (free to use, no attribution required; credited
    anyway per this project's practice of tracking it regardless).
  - Content note: a real green cyanobacterial/algal mat exposed on a rocky
    shoreline at low tide — the modern-day stand-in for the ancient
    oxygen-producing mat this series is about. **Not** literally Shark Bay,
    Australia, and not the classic dome-shaped stromatolite formation
    (filename deliberately avoids that claim) — USGS's
    `usgs.gov/media/images/stromatolites-australia` page was the ideal
    source but is currently unreachable (bot-challenge); Pixabay's
    Shark-Bay-tagged alternative was rejected for being below the
    1200px-short-side floor needed for this vertical panel.
  - Used in: `the-plant-that-poisoned-the-planet` (segment 1, explain+payoff
    beats), `earths-first-mass-extinction` (segment 4, hook+explain beats,
    same asset per the brief), `the-survivors-that-became-us` (segment 5,
    explain_1 beat), `how-plants-ended-one-world-to-build-ours` (segment 6,
    hook+explain beats) — all opaque `rig/photo-panel.js` panels.

- `clear-ocean-water.jpg` — Pexels photo **27792060**, "A clear blue ocean
  with clear water",
  https://www.pexels.com/photo/a-clear-blue-ocean-with-clear-water-27792060/
  (downloaded from `images.pexels.com/photos/27792060/pexels-photo-27792060.jpeg`, 6240×4160).
  - Credit (photographer, per Pexels page): **Tahir Osman**.
  - License: Pexels License (free to use, no attribution required).
  - Used in: `the-great-oxidation-event` (segment 3, explain_1/explain_2
    beats), `rig/photo-panel.js`.

- `rust-colored-iron-water.jpg` — Pexels photo **14383715**, "Minas de
  Riotinto lake" (mineral-stained shoreline, Huelva province, Spain),
  https://www.pexels.com/photo/photo-of-a-lake-with-brown-water-on-a-shore-14383715/
  (downloaded from `images.pexels.com/photos/14383715/pexels-photo-14383715.jpeg`, 6016×4016).
  - Credit (photographer, per Pexels page): **Emilio Sánchez Hernández**.
  - License: Pexels License (free to use, no attribution required).
  - Content note: real iron-oxide-stained water from the Riotinto mining
    district. A NASA Earth Observatory orbital image of the same river
    ("Spain's Stained River", public domain) was tried first but at
    regional scale the red water is too small a sliver to read once
    cropped into a 1080×1920 panel — rejected as unusable for this beat
    despite being the higher-pedigree source.
  - Used in: `the-great-oxidation-event` (segment 3, explain_3/payoff_1
    beats, slow-dissolve fade), `rig/photo-panel.js`.

- `banded-iron-formation.jpg` — Flickr photo by James St. John, "Jaspilite
  banded iron formation (BIF) (Negaunee Iron-Formation, Paleoproterozoic,
  1.874 or 2.11 Ga; Jasper Knob, Ishpeming, Michigan, USA) 237",
  https://www.flickr.com/photos/jsjgeology/50724194581 (downloaded from
  `live.staticflickr.com/65535/50724194581_e0162c0490_o.jpg`, 2615×2906).
  - Credit (verbatim, per Flickr): **James St. John**.
  - License: **CC BY 2.0** (Creative Commons Attribution 2.0 Generic) —
    attribution required; burned in via the photo panel's `credit` field.
  - Content note: Jasper Knob is the classic Michigan BIF exposure (a city
    park, not federal land, so no NPS/USGS photo of it exists). USGS's own
    BIF pages (`usgs.gov/media/images/banded-iron-formation-hamersley-range`,
    `.../minnesota-banded-iron`) were the ideal source but are currently
    unreachable (bot-challenge) — worth revisiting.
  - Used in: `the-great-oxidation-event` (segment 3, payoff_2/cta beats,
    hard cut to physical evidence), `rig/photo-panel.js`.

- `aerobic-microbe-micrograph.jpg` — Wikimedia Commons file "Ameboid
  Protozoa Amoeba proteus (37175354480).jpg",
  https://commons.wikimedia.org/wiki/File:Ameboid_Protozoa_Amoeba_proteus_(37175354480).jpg
  (downloaded from
  `upload.wikimedia.org/wikipedia/commons/0/09/Ameboid_Protozoa_Amoeba_proteus_%2837175354480%29.jpg`, 3264×1840).
  - Credit (verbatim, per file page): **Berkshire Community College
    Bioscience Image Library** (via their Flickr account).
  - License: **CC0 1.0 Universal Public Domain Dedication**.
  - Content note: Amoeba proteus, a genuine free-living aerobic freshwater
    protist — arguably a better textbook fit than the CDC PHIL candidates
    originally targeted (Acanthamoeba / Naegleria gruberi), which were
    swapped out only because their hi-res files are gated behind a download
    handler this pipeline couldn't reach, not for licensing reasons.
  - Used in: `the-survivors-that-became-us` (segment 5, explain_2 beat),
    `rig/photo-panel.js`.

- `simple-aerobic-animal.jpg` — Pexels photo **4606063**, "Close-up view of
  a vibrant yellow sea sponge in the waters of Cozumel, Mexico",
  https://www.pexels.com/photo/close-up-of-a-sea-sponge-4606063/
  (downloaded from `images.pexels.com/photos/4606063/pexels-photo-4606063.jpeg`, 5631×3735).
  - Credit (photographer, per Pexels page): **James Lee**.
  - License: Pexels License (free to use, no attribution required).
  - Used in: `the-survivors-that-became-us` (segment 5, payoff_1 beat),
    `rig/photo-panel.js`.

- `complex-modern-animal.jpg` — Pexels photo **17103710**, "Elephants in a
  Forest", https://www.pexels.com/photo/elephants-in-a-forest-17103710/
  (downloaded from `images.pexels.com/photos/17103710/pexels-photo-17103710.jpeg`, 2304×3456).
  - Credit (photographer, per Pexels page): **Mehmet Turgut Kirkgoz**.
  - License: Pexels License (free to use, no attribution required).
  - Used in: `the-survivors-that-became-us` (segment 5, payoff_2/cta beats),
    `rig/photo-panel.js`.

All 6 configs in this series also render the real Solar System Scope Earth
textures via the "ancient Earth" / "modern Earth" `CelestialBody` — see
`assets/textures/CREDITS.md`; carry
`Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures), CC BY 4.0`
in every one of these videos' published descriptions.

## Series: Mitochondria / Endosymbiosis

- `mitochondria-tem.jpg` — Wikimedia Commons file "Mitochondria - TEM.jpg",
  https://commons.wikimedia.org/wiki/File:Mitochondria_-_TEM.jpg (downloaded
  from `upload.wikimedia.org/wikipedia/commons/0/0a/Mitochondria_-_TEM.jpg`,
  640×480).
  - Credit (per file page): **Louisa Howard**, Dartmouth College Rippel
    Electron Microscopy Facility (REMF), mammalian lung tissue, JEOL 100CX
    TEM.
  - License: **Public domain** (released by the copyright holder).
  - Content note: this is the classic, widely-reproduced (incl. on
    Wikipedia's own "Mitochondrion" article) single-mitochondrion TEM
    cross-section — real cristae and the outer/inner membrane boundary both
    visible. Resolution (640×480) is the true original scan resolution;
    no higher-resolution public-domain/CC alternative of comparable
    pedigree and clarity was found — same "accept the best real source"
    tradeoff as the GOE series' iron-formation substitution. `kenBurns`
    kept low on this panel to avoid exaggerating the softness on upscale.
  - Used in: `the-invasion-inside-your-cells` (segment 1),
    `the-bacterium-still-dividing-inside-you` (segment 4, reused),
    `every-complex-cell-runs-on-captured-bacteria` (segment 6, reused),
    `rig/photo-panel.js`.

- `mitochondria-double-membrane-tem.jpg` — Wikimedia Commons file
  "Mitochondria, mammalian lung - TEM.jpg",
  https://commons.wikimedia.org/wiki/File:Mitochondria,_mammalian_lung_-_TEM.jpg
  (downloaded from
  `upload.wikimedia.org/wikipedia/commons/0/0c/Mitochondria%2C_mammalian_lung_-_TEM.jpg`,
  640×480).
  - Credit (per file page): **Louisa Howard**, Dartmouth College Rippel
    Electron Microscopy Facility (REMF), same source/session as
    `mitochondria-tem.jpg` above, different frame.
  - License: **Public domain** (released by the copyright holder).
  - Content note: two mitochondria in cross-section, each showing a clear
    round double-membrane boundary — the deliberate choice for this
    segment's double-membrane evidence beat (distinct image from segment 1
    for visual variety, same source/license pedigree).
  - Used in: `the-cell-that-ate-another-cell` (segment 3), `rig/photo-panel.js`.

- `leaf-photosynthesis-macro.jpg` — Pexels photo **1268129**, "leaf macro
  detail / photosynthesis", https://www.pexels.com/photo/pattern-texture-leaf-green-1268129/
  (downloaded from `images.pexels.com/photos/1268129/pexels-photo-1268129.jpeg`,
  5760×3840).
  - Credit (photographer, per Pexels page): **Markus Spiske**.
  - License: Pexels License (free to use, no attribution required).
  - Content note: substitution — real chloroplast-envelope TEM images
    found on Wikimedia Commons (the "Chloroplast ... TEM" set by
    and3k/caper437/Bela Hausmann) are CC BY-SA (outside this project's
    CC0/CC BY/Pexels fallback order) and/or too low-resolution (~680×516)
    and mostly frame internal thylakoids rather than the outer envelope.
    Substituted a real, high-resolution leaf macro photograph as the
    segment's visual anchor for "every leaf" — the double-membrane/own-DNA
    claim is carried by the VO, not the photo, same technique as
    `the-survivors-that-became-us` (segment 5 of the GOE series): "the VO
    carries the claim; the photo carries real, on-topic evidence."
  - Used in: `the-second-invasion-that-built-plants` (segment 5),
    `every-complex-cell-runs-on-captured-bacteria` (segment 6, reused),
    `rig/photo-panel.js`.

Reused from the GOE series (no re-download; already in `assets/`):
`cyanobacterial-algal-mat.jpg` — see its entry above — reused in
`the-second-invasion-that-built-plants` (segment 5) for the "same organism
that once poisoned the entire planet" callback.
