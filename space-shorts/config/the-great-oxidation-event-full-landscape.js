/*
 * VIDEO CONFIG — "The Great Oxidation Event" — FULL LANDSCAPE (native 16:9)
 *
 * Replaces the old landscape output, which was a PILLARBOXED port of the
 * portrait `the-great-oxidation-event-full.mp4` (a blurred/stretched copy
 * of the same 1080x1920 frame used as side padding on a 1920x1080 canvas).
 * This config renders NATIVELY at 1920x1080 — every beat's photo/video
 * panel fills the whole frame via object-fit:cover (rig/photo-panel.js's
 * auto-detected landscape mode — see that file's header), with captions on
 * a bottom gradient scrim (rig/captions.js opts.scrim) over real footage
 * instead of a boxed portrait-style card floating in the center. No
 * concatenation/pillarbox post-process step — this is one continuous
 * render, muxed against the SAME correctly-trimmed VO track already used
 * by the portrait `full` compilation (extracted from
 * out/the-great-oxidation-event-full.mp4 — see audio/ below), which is why
 * this config has no `vo.lines` of its own to feed scripts/tts.mjs: the
 * beats table is HAND-AUTHORED directly from that audio's real SRT
 * timestamps (config/the-great-oxidation-event-full-landscape.timing.json,
 * generated from out/the-great-oxidation-event-full-landscape.srt — see
 * that file for the exact line text/timing this config's `captions.cues`
 * and every overlay start/end is built against). No ELEVENLABS_API_KEY is
 * configured in this project anyway, so re-synthesizing VO was never an
 * option here — reusing the already-correct, already-edited audio is both
 * the only available path and the right one (zero re-sync risk).
 *
 * SOURCE MATERIAL: this timeline is a curated splice of the 6 standalone
 * "Great Oxidation Event" Shorts' own beats (config/the-plant-that-
 * poisoned-the-planet.js, earths-atmosphere-before-oxygen.js, the-great-
 * oxidation-event.js, earths-first-mass-extinction.js, the-survivors-that-
 * became-us.js, how-plants-ended-one-world-to-build-ours.js) — same curated
 * selection the portrait `full` compilation already made (several lines
 * per segment, mostly each segment's own recap/cta/cta_sub, were dropped
 * as redundant once spliced into one continuous narrative). Beat keys here
 * are simply `srt1`..`srt29`, one per final SRT cue, rather than reusing
 * each source segment's own beat names — there is no single consistent
 * naming scheme across 6 independently-authored configs, and the SRT is
 * the actual ground truth this render must hit exactly.
 *
 * BEATS -> VISUALS (full per-beat rationale/credits: assets/CREDITS.md
 * "full-landscape backdrop swaps" section):
 *   srt1-3    ancientEarth static hero hold (unchanged 3D graphic; the
 *     only landscape-specific change is the backdrop — see scene.starfield
 *     below, a real dark-space starfield instead of a flat warm-brown
 *     void, so there's something to actually be "full-bleed" behind a
 *     transparent WebGL scene at 16:9 instead of a flat fill).
 *   srt4      HARD CUT to the cyanobacterial-mat photo (full-bleed now,
 *     same asset/title/credit as every portrait segment).
 *   srt5-6    ancientEarth ORBIT PASS (unchanged 3D graphic).
 *   srt7-10   the CO2/N2/CH4 atmosphere bar chart (rig/atmosphere-
 *     composition-diagram.js, UNCHANGED — same title/gases/keyframes/
 *     timing as earths-atmosphere-before-oxygen.js's own overlay) now sits
 *     over a full-bleed, `dim`-darkened lava-volcano video backdrop
 *     instead of the flat scene behind it — srt7 (before the chart's own
 *     start) gets the backdrop alone, so the "Early Earth's atmosphere..."
 *     line isn't left showing bare 3D scene.
 *   srt11-12  "The Oxidation Begins" title card (UNCHANGED text/credit)
 *     over a full-bleed underwater-ripples video loop, replacing the
 *     static clear-ocean-water.jpg.
 *   srt13-14  rust-colored-iron-water.jpg, full-bleed, same slow-dissolve
 *     fade/subtitle/credit as the-great-oxidation-event.js's own panel —
 *     asset UNCHANGED, only the box/backdrop treatment changes.
 *   srt15-17  the 3 real Pexels broll clips earths-first-mass-extinction.js
 *     already uses (algae / microscopic organisms / bacteria) — reused
 *     verbatim, full-bleed instead of boxed.
 *   srt18-20  ancientEarth mass-extinction darkening sequence (same
 *     scene.blackout/albedoMul/emissiveMul tween as earths-first-mass-
 *     extinction.js), full-bleed-backdrop fix only.
 *   srt21-22  full-bleed marine-life-corals video, replacing the static
 *     aerobic-microbe-micrograph.jpg.
 *   srt23     full-bleed wild-animals-montage video, replacing the static
 *     simple-aerobic-animal.jpg.
 *   srt24     HARD CUT to the modernEarth body (same class/params as
 *     how-plants-ended-one-world-to-build-ours.js's own reveal — real
 *     city-lights + blue Fresnel atmosphere) for "Including you" — a beat
 *     with no photoPanel equivalent in the portrait cut of this line
 *     (segment 5's payoff_2 held on complex-modern-animal.jpg instead);
 *     the landscape brief calls for the blue-marble 3D body here instead.
 *   srt25-27  full-bleed cloud-timelapse then forest-canopy-sunlight video
 *     (the emotional-peak beat — object-fit:cover on this portrait-source
 *     clip crops top/bottom only, keeping the sunbeams centred; see
 *     CREDITS.md).
 *   srt28-29  HARD CUT back to segment 1's exact opening ancientEarth pose
 *     — the same loop/bookend cut how-plants-ended-one-world-to-build-
 *     ours.js already does — full-bleed-backdrop fix only. srt29 is the
 *     existing branded end card (3D scene + caption only, no overlay in
 *     the portrait source either) — untouched.
 *
 * Protected rig files untouched (rig/photo-panel.js and rig/captions.js
 * gained new, opt-in, backward-compatible capabilities — landscape
 * auto-detect, `dim`, `loop`, `opts.scrim` — but every existing portrait
 * config's output is bit-for-bit unaffected: see each file's own header
 * comment for why).
 */
(function (global) {
  const CONFIG = {
    meta: {
      id: 'the-great-oxidation-event-full-landscape',
      title: 'The Great Oxidation Event — Full Story',
      series: 'The Great Oxidation Event',
    },

    render: { width: 1920, height: 1080, fps: 30 },

    // No `vo` block — this config's beats table comes from a hand-authored
    // timing.json (measured from the real, already-correct SRT), not from
    // scripts/tts.mjs. `captions.cues` below supplies the SRT text
    // directly rather than deriving it from VO.lines.

    scene: {
      // DARK SPACE, not the portrait segments' flat warm-brown void — the
      // landscape brief for srt1-6/18-20/28-29 (every earth-graphic beat)
      // is specifically "full-bleed dark space/starfield backdrop instead
      // of pillarboxing." The ancientEarth body's own warm rim-light/haze
      // (unchanged below) still reads as "ancient atmosphere" against a
      // real starfield — this is not a body-material change, just what's
      // visible in the frame behind it.
      background: 0x03040a,
      fov: 52,
      ambientColor: 0xff8a4a,
      ambientIntensity: 0.62,
      lights: [
        { color: 0xffb066, intensity: 1.0, distance: 2000, position: [160, 120, 60] },
      ],
      // same proven 3-layer preset used across the black-hole series
      // (config/black-hole-eats-earth.js etc.) — nothing GOE-specific
      // needed here, just real stars where there were none before.
      starfield: {
        seed: 20269171,
        layers: [
          { count: 2600, spread: 2600, size: 1.1, opacity: 0.45, drift: 0.002, color: 0xbcd3ff },
          { count: 1500, spread: 1700, size: 1.8, opacity: 0.7, drift: 0.005, color: 0xffffff },
          { count: 700, spread: 3400, size: 1.4, opacity: 0.6, drift: 0.011, color: 0xfff2df },
        ],
      },
    },
    bloom: { strength: 0.2, radius: 0.25, threshold: 0.96 },

    bodies: [
      // ancientEarth — identical params to every portrait segment (see
      // the-plant-that-poisoned-the-planet.js's header for the clouds/
      // frost/tween tint fix this reuses verbatim).
      {
        id: 'ancientEarth',
        kind: 'planet',
        radius: 55,
        position: [0, -6, -170],
        nightMap: false,
        clouds: false,
        rimColor: 0xcf8347,
        rimOpacity: 0.42,
        atmoIntensity: 0.85,
        fresnelPower: 2.1,
        rimScale: 1.08,
        frostColor: 0xb8935a,
        spin: 0.02,
      },
      // modernEarth — identical params to how-plants-ended-one-world-to-
      // build-ours.js's own reveal body EXCEPT `position`, which is parked
      // 4000 units further out by default (see the `dx` tweens below) —
      // NOT [140,-6,-170] the way that segment's own copy of this body is
      // positioned. A `duration:0.01, at:0` tween (the pin-a-value-at-
      // frame-0 pattern every one of this series' configs already uses
      // for the ancientEarth tint) does NOT reliably resolve to its `to`
      // state on the exact frame that IS its own `at` time — confirmed on
      // a real rendered frame 0, which still showed this body at x=140
      // despite a `dx:4000` tween seemingly covering t=0. Baking the
      // parked state into the base position instead means frame 0 needs
      // zero tweens evaluated to be correct; only the brief srt24 reveal
      // (a `dx` tween well clear of frame 0) needs one.
      {
        id: 'modernEarth',
        kind: 'planet',
        radius: 55,
        position: [4140, -6, -170],
        rimColor: 0x6bb3ff,
        rimOpacity: 0.32,
        fresnelPower: 3.0,
        rimScale: 1.05,
        spin: 0.02,
      },
    ],

    bursts: [],

    // ---- CAMERA — a single continuous path splicing each source
    // segment's own keyframe VALUES onto this unified timeline's beat
    // offsets. Only the moments where the 3D scene is actually ON SCREEN
    // (srt1-3, srt5-6, srt18-20, srt24, srt28-29) need real, considered
    // framing; every other stretch is fully hidden behind a full-bleed
    // photoPanel/diagram overlay, so those keyframes are just cheap
    // reposition-while-unseen jumps (same technique every portrait segment
    // already uses for its own "covered by the photo panel" drifts).
    camera: {
      keyframes: (B) => [
        // srt1-3 — static hero hold (segment 1's exact opening pose; the
        // srt28 loop-back cut returns here verbatim).
        { t: 0, pos: [0, 10, 52], look: [0, -6, -170] },
        { t: B.srt3.end, pos: [0, 10, 52], look: [0, -6, -170] },

        // unseen drift under the srt4 cyanobacterial-mat photo
        { t: B.srt4.end, pos: [26, 16, 40], look: [4, -8, -170] },

        // srt5-6 — ORBIT PASS (segment 1's cta orbit, verbatim)
        { t: B.srt5.start, pos: [40, 22, 30], look: [6, -9, -170] },
        { t: (B.srt5.start + B.srt6.end) / 2, pos: [10, 30, -10], look: [0, -8, -170] },
        { t: B.srt6.end, pos: [-30, 20, 18], look: [-6, -9, -170] },

        // unseen jump across the fully-hidden srt7-17 stretch (chart+lava,
        // ocean/rust photos, algae/microscopic/bacteria broll) —
        // prepositions for the mass-extinction close hold below.
        { t: B.srt17.end, pos: [4, 10, 38], look: [0, 0, -80] },

        // srt18-19 — close hold through the darkening tween (earths-first-
        // mass-extinction.js's payoff framing, verbatim)
        { t: B.srt19.end, pos: [4, 10, 38], look: [0, 0, -80] },
        // srt20 — pull back as brightness restores (same segment's cta
        // pull-back values)
        { t: B.srt20.start, pos: [10, 26, 96], look: [0, 2, -90] },
        { t: B.srt20.end, pos: [16, 34, 130], look: [0, 3, -95] },

        // unseen jump across the hidden srt21-23 stretch (corals,
        // wild-animals broll) — prepositions on the modernEarth body
        { t: B.srt23.end, pos: [146, 26, 20], look: [140, -8, -170] },
        // srt24 — modernEarth reveal, "Including you" (brief hard cut)
        { t: B.srt24.start, pos: [146, 26, 4], look: [140, -8, -170] },
        { t: B.srt24.end, pos: [130, 22, -4], look: [138, -8, -170] },

        // unseen jump across the hidden srt25-27 stretch (cloud, forest
        // broll) back to the EXACT segment-1 opening pose for the loop cut
        { t: B.srt27.end, pos: [0, 10, 52], look: [0, -6, -170] },
        // srt28-29 — loop-back hero hold (how-plants-ended-one-world-to-
        // build-ours.js's own cta/cta_sub hold, verbatim) through the
        // branded end card
        { t: B.srt29.end, pos: [0, 10, 52], look: [0, -6, -170] },
      ],
    },

    tweens: (B) => [
      // near-instant "static" tween pinning the ancient-Earth tint from
      // frame 0 — see the-plant-that-poisoned-the-planet.js's header.
      { target: 'body.ancientEarth', to: { frost: 0.6, albedoMul: 0.55 }, duration: 0.01, at: 0, ease: 'none' },
      // REVEAL modernEarth for its one srt24 beat only — parked at
      // [4140,-6,-170] by default (see that body's own comment above), so
      // `dx:-4000` brings it to the effective [140,-6,-170] its srt24
      // camera framing is authored against, and `dx:0` sends it back.
      // Unlike how-plants-ended-one-world-to-build-ours.js (where this
      // body is the ONLY thing sharing the scene with ancientEarth, and
      // that config's own camera never looks anywhere near ancientEarth's
      // x=0 while modernEarth is on screen, or vice versa), this unified
      // timeline reuses ancientEarth's hero/orbit framing from segment 1,
      // which never accounted for a second body nearby — at a wide 16:9
      // FOV it was visible bleeding into the srt1-3 hero shot before this
      // body was parked so far out (confirmed on a real rendered frame).
      { target: 'body.modernEarth', to: { dx: -4000 }, duration: 0.01, at: B.srt23.end, ease: 'none' },
      // fast (not eased-over-0.3s) — the cloud-timelapse panel right after
      // this beat only reaches full opacity 0.04s after srt24.end (its own
      // fade-in window), so a slow move-away left a faint translucent
      // Earth ghost ON TOP of the cloud panel for that sliver (confirmed
      // on a real rendered frame at srt24.end) — snapping it away almost
      // instantly instead closes that gap.
      { target: 'body.modernEarth', to: { dx: 0 }, duration: 0.05, at: B.srt24.end, ease: 'none' },
      // symmetric problem, other direction: ancientEarth (x=0) bled into
      // the LEFT edge of modernEarth's own srt24 reveal shot (confirmed on
      // a real rendered frame) — park it away for that one beat too.
      { target: 'body.ancientEarth', to: { dx: -4000 }, duration: 0.3, at: B.srt23.end, ease: 'power1.in' },
      { target: 'body.ancientEarth', to: { dx: 0 }, duration: 0.01, at: B.srt27.end, ease: 'none' },
      // mass-extinction darkening — identical values/easing to earths-
      // first-mass-extinction.js's own tween, retimed to srt18.start.
      { target: 'scene', to: { blackout: 0.75, ambientIntensity: 0.12 }, duration: 3.0, at: B.srt18.start, ease: 'power1.in' },
      { target: 'body.ancientEarth', to: { albedoMul: 0.16, emissiveMul: 0.3 }, duration: 3.0, at: B.srt18.start, ease: 'power1.in' },
      // restore — at srt20.start (this timeline's equivalent of that
      // segment's own cta.start restore point: the beat where the tone
      // turns from "most died" to "a minority didn't").
      { target: 'scene', to: { blackout: 0, ambientIntensity: 0.62 }, duration: 0.6, at: B.srt20.start, ease: 'power1.out' },
      { target: 'body.ancientEarth', to: { albedoMul: 0.55, emissiveMul: 1 }, duration: 0.6, at: B.srt20.start, ease: 'power1.out' },
    ],

    // ---- OVERLAYS — every entry below is FULL-BLEED automatically
    // (rig/photo-panel.js auto-detects this config's 1920x1080 landscape
    // render); no per-overlay flag needed. Array order matters where two
    // overlays' time windows overlap (the lava backdrop + the chart): DOM
    // append order breaks the z-index tie, so the backdrop MUST be listed
    // before the diagram that sits on top of it.
    overlays: (B) => [
      // srt7-10 backdrop: lava video, dim-darkened so the chart (below)
      // stays legible. Starts at srt7.start (before the chart's own
      // srt8.start) so that line isn't left on bare 3D scene; ends exactly
      // where the chart ends (srt10.end) — same span, listed first so the
      // chart paints on top of it.
      {
        type: 'photoPanel',
        start: B.srt7.start,
        end: B.srt10.end,
        fade: 0.3,
        src: 'assets/broll/lava-volcano.webm',
        dim: 0.35,
        credit: 'Video: Anoop A Nair · Pexels',
      },
      // srt8-10 chart — UNCHANGED from earths-atmosphere-before-oxygen.js
      // (same title/gases/keyframes/relative timing), listed after the
      // lava panel so it paints on top.
      {
        type: 'atmosphereCompositionDiagram',
        start: B.srt8.start,
        end: B.srt10.end,
        fade: 0.3,
        title: 'ATMOSPHERE · 2.4 BILLION YEARS AGO',
        style: 'bar',
        gases: [
          { key: 'co2', label: 'CO2', color: '#8a6a4a' },
          { key: 'n2', label: 'N2', color: '#5a7a9a' },
          { key: 'ch4', label: 'CH4', color: '#c98a3a' },
          { key: 'o2', label: 'O2', color: '#4fb0e6' },
        ],
        keyframes: [
          { at: 0.0, values: { co2: 0, n2: 0, ch4: 0, o2: 0 } },
          { at: 1.3, values: { co2: 0.6, n2: 0.35, ch4: 0.05, o2: 0.0 } },
        ],
      },

      // srt4 — cyanobacterial mat photo, UNCHANGED asset/title/credit.
      {
        type: 'photoPanel',
        start: B.srt4.start,
        end: B.srt4.end,
        fade: 0.06,
        src: 'assets/cyanobacterial-algal-mat.jpg',
        title: 'Cyanobacteria',
        subtitle: 'The organism that changed everything',
        credit: 'Image: Wei86 Travel · Pexels',
        kenBurns: 0.05,
      },

      // srt11-12 — "The Oxidation Begins" title card, UNCHANGED text/
      // credit, new full-bleed underwater-ripples video replacing the
      // static clear-ocean-water.jpg.
      {
        type: 'photoPanel',
        start: B.srt11.start,
        end: B.srt12.end,
        fade: 0.06,
        src: 'assets/broll/underwater-ripples.webm',
        title: 'The Oxidation Begins',
        subtitle: 'Cyanobacteria split water, release O2',
        credit: 'Video: Frank Litschel · Pexels',
      },

      // srt13-14 — rust-colored-iron-water.jpg, UNCHANGED asset/subtitle/
      // credit/slow-dissolve fade, full-bleed box only.
      {
        type: 'photoPanel',
        start: B.srt13.start,
        end: B.srt14.end,
        fade: 0.5,
        src: 'assets/rust-colored-iron-water.jpg',
        subtitle: 'Dissolved iron rusts — and sinks',
        credit: 'Image: Emilio Sánchez Hernández · Pexels',
        kenBurns: 0.05,
      },

      // srt15-17 — the 3 real broll clips earths-first-mass-extinction.js
      // already uses, reused verbatim (same title/subtitle/credit), now
      // full-bleed.
      {
        type: 'photoPanel',
        start: B.srt15.start,
        end: B.srt15.end,
        fade: 0.12,
        src: 'assets/broll/algae-river-surface.webm',
        title: 'Cyanobacteria',
        subtitle: 'The microbe that filled the air with oxygen',
        credit: 'Video: Engin Akyurt · Pexels',
      },
      {
        type: 'photoPanel',
        start: B.srt16.start,
        end: B.srt16.end,
        fade: 0.12,
        src: 'assets/broll/microscopic-organisms.webm',
        title: 'Cyanobacteria',
        subtitle: 'The microbe that filled the air with oxygen',
        credit: 'Video: Nicola Narracci · Pexels',
      },
      {
        type: 'photoPanel',
        start: B.srt17.start,
        end: B.srt17.end,
        fade: 0.12,
        src: 'assets/broll/bacteria-cells-motion.webm',
        title: 'Cyanobacteria',
        subtitle: 'The microbe that filled the air with oxygen',
        credit: 'Video: Rony Way · Pexels',
      },

      // srt21-22 — marine-life-corals video, replacing the static
      // aerobic-microbe-micrograph.jpg (kept its subtitle — still true of
      // the new footage).
      {
        type: 'photoPanel',
        start: B.srt21.start,
        end: B.srt22.end,
        fade: 0.3,
        src: 'assets/broll/marine-life-corals.webm',
        subtitle: 'A survivor that learned to use oxygen',
        credit: 'Video: Magda Ehlers · Pexels',
      },

      // srt23 — wild-animals-montage video, replacing the static
      // simple-aerobic-animal.jpg.
      {
        type: 'photoPanel',
        start: B.srt23.start,
        end: B.srt23.end,
        fade: 0.4,
        src: 'assets/broll/wild-animals-montage.webm',
        credit: 'Video: Magda Ehlers · Pexels',
      },

      // srt25-26 — cloud timelapse.
      {
        type: 'photoPanel',
        start: B.srt25.start,
        end: B.srt26.end,
        fade: 0.3,
        src: 'assets/broll/cloud-timelapse.webm',
        credit: 'Video: Naga Sumanth L · Pexels',
      },

      // srt27 — forest canopy sunlight, the emotional-peak beat.
      {
        type: 'photoPanel',
        start: B.srt27.start,
        end: B.srt27.end,
        fade: 0.3,
        src: 'assets/broll/forest-canopy-sunlight.webm',
        credit: 'Video: LIUKAI · Pexels',
      },

      // srt5-6, srt18-20, srt24, srt28-29 — no overlay: the 3D scene
      // itself (ancientEarth or modernEarth) IS the visual, same as every
      // portrait source segment.
    ],

    captions: {
      // scrim: true — the landscape-only bottom gradient (rig/captions.js)
      // that keeps caption text legible over real full-bleed footage now
      // that there's no reserved dark band beneath it (portrait's
      // photoPanel used to reserve one via bottomPad).
      opts: { size: 46, bottom: '9%', scrim: true },
      cues: (B) => [
        { start: B.srt1.start, end: B.srt1.end, text: '2.4 billion years ago, something started poisoning the entire planet.' },
        { start: B.srt2.start, end: B.srt2.end, text: "It's still doing it right now." },
        { start: B.srt3.start, end: B.srt3.end, text: "It's called a plant." },
        { start: B.srt4.start, end: B.srt4.end, text: 'That plant is cyanobacteria — the first organism to figure out photosynthesis.' },
        { start: B.srt5.start, end: B.srt5.end, text: "Its waste product was oxygen — and it was so toxic it caused the first mass extinction in Earth's history." },
        { start: B.srt6.start, end: B.srt6.end, text: "That's the plant that nearly ended life on Earth — and started ours instead." },
        { start: B.srt7.start, end: B.srt7.end, text: "Early Earth's atmosphere was almost entirely carbon dioxide, nitrogen, and methane." },
        { start: B.srt8.start, end: B.srt8.end, text: 'There was no free oxygen at all.' },
        { start: B.srt9.start, end: B.srt9.end, text: 'Life back then was anaerobic — and oxygen was toxic to nearly everything alive.' },
        { start: B.srt10.start, end: B.srt10.end, text: 'Then a microbe called cyanobacteria rewired every one of those numbers — and nearly wiped out everything alive doing it.' },
        { start: B.srt11.start, end: B.srt11.end, text: 'Cyanobacteria evolved photosynthesis — splitting water molecules and releasing oxygen as a byproduct.' },
        { start: B.srt12.start, end: B.srt12.end, text: "But that oxygen didn't reach the air. Not yet." },
        { start: B.srt13.start, end: B.srt13.end, text: 'The ocean drank it first — dissolved iron in the water rusted, and sank.' },
        { start: B.srt14.start, end: B.srt14.end, text: 'For millions of years, the ocean and the rock absorbed almost everything cyanobacteria made.' },
        { start: B.srt15.start, end: B.srt15.end, text: 'Free oxygen kept building. For almost everything alive, that was a death sentence.' },
        { start: B.srt16.start, end: B.srt16.end, text: "Oxygen doesn't just sit there — it rips electrons off whatever it touches." },
        { start: B.srt17.start, end: B.srt17.end, text: 'For anaerobic microbes, that meant their own cells turning toxic from the inside.' },
        { start: B.srt18.start, end: B.srt18.end, text: 'Most species on Earth at the time went extinct.' },
        { start: B.srt19.start, end: B.srt19.end, text: "It's arguably the first mass extinction in Earth's history — and it was caused by photosynthesis." },
        { start: B.srt20.start, end: B.srt20.end, text: "Most life on this planet died. A minority didn't." },
        { start: B.srt21.start, end: B.srt21.end, text: 'A few organisms found a way to tolerate oxygen — then to actually use it.' },
        { start: B.srt22.start, end: B.srt22.end, text: "That's aerobic respiration: burning oxygen for energy, far more efficient than anything before it." },
        { start: B.srt23.start, end: B.srt23.end, text: 'Every complex animal alive today — everything with a brain, a heartbeat, a body built of trillions of cells — descends from those survivors.' },
        { start: B.srt24.start, end: B.srt24.end, text: 'Including you.' },
        { start: B.srt25.start, end: B.srt25.end, text: "It didn't stop — it kept going, until the air itself was transformed." },
        { start: B.srt26.start, end: B.srt26.end, text: "Plants didn't just make oxygen." },
        { start: B.srt27.start, end: B.srt27.end, text: "They ended one world to build the one you're breathing in right now." },
        { start: B.srt28.start, end: B.srt28.end, text: "That's the story of the day one microbe nearly ended the world — and built the one you're standing on." },
        { start: B.srt29.start, end: B.srt29.end, text: 'Follow for more science, explained simply.' },
      ],
    },
  };

  global.SR_CONFIG = CONFIG;
})(window);
