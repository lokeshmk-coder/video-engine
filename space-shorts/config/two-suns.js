/*
 * VIDEO CONFIG — "What if Earth had two suns?".
 * See PRODUCTION_STANDARDS.md. Structural template: config/hiccups.js (Tony
 * voice, word-synced caption chunks, padAudioToFrames pixel-identical loop).
 *
 * Design driver (analytics): frame 0 = the two-sun sky at full strength,
 * sound in the first 0.3 s, no fade-in, no face, caption on frame 0; the
 * runtime leans on rig-built visuals. Rig share: B3–B5 (rig/binary-orbit.js,
 * rig/double-shadow.js) ≈ 14.6 s; the plate beats are rig composites too
 * (rig/second-sun.js); stock is only the background plate.
 *
 * Word-sync constants are read off this take's real ElevenLabs alignment
 * (timing.json lines[].alignment). VO generated 2026-10-07.
 *
 * PLATE GEOMETRY (Pexels 33546123, full 1920x1080 frame,
 * assets/broll/two-suns-plate-full.webm; measured on it):
 *   real sun (986.5, 329.7) at clip 0, disc 100x92 px (refraction-
 *   flattened), drifts ~7 px over 32 s (TRACK); horizon y = 642 + 0.0068 x.
 *   Sun angular radius 0.2665° -> 187.6 plate px per degree.
 * The plate is drawn ZOOMED OUT (K = 0.847, plate 1627x915, bottom-aligned)
 * so the frame spans ~12° of sky: 159 px per degree. The sky above the
 * plate is extended from its own top rows (rig/second-sun.js skyExtend).
 *
 * SEPARATION (Step 1): a stable close Sun-like pair seen from ~1.41 AU is
 * never more than ~8° apart. B1/B7 show 6.5° (MAX realistic range, per
 * review), offset 18° left of vertical: second sun 7.9° up, real 1.7° up.
 * B6 is a later binary phase (the projected separation changes as the
 * pair orbits): the composited sun sits 2.6° left and 0.9° LOWER than the
 * real one, and sets first — the real plate sun can't set inside 32 s, so
 * the roles are swapped (the real sun is the one still shining).
 *
 * FRAME 0 / LOOP: frame 0 = both suns at push 1.00, first caption chunk
 * settled (cue starts at -ENTER), rise + whoosh SFX on sample 0. B7 eases
 * the push back to 1.00 on the same layout; the last frame renders as t = 0
 * via CONFIG.loopFrame (pixel-identical to frame 0); padAudioToFrames keeps
 * that frame in the mp4.
 *
 * Assets (assets/two-suns/CREDITS.md):
 *   assets/broll/two-suns-plate-full.webm  Pexels 33546123 (Batu Akat), full frame
 *   assets/two-suns/kepler16-pia14724.jpg  PIA14724, Courtesy NASA/JPL-Caltech, centre 9:16 crop
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp, same provider/model/
 * voiceSettings as the other one-offs, speed 1.0.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN — sha256(audio/two-suns/vo.wav) BEFORE scripts/sfx.mjs mixes
    // cues in (sfx.mjs keeps that pristine take as vo.wav.orig).
    frozen: true,
    frozenSha256: '649aecf4d8143d36085dd21a891d1279bcdb010fa052396f94ceccfe8f944e7f',
    lines: [
      // 0.3 s lead-in: rise + whoosh own frame 0, Tony comes in after
      { beat: 'pre', text: '', holdSeconds: 0.3 },
      { beat: 'hook', text: 'Imagine looking up and seeing two suns.', gapAfter: 0.6 },
      { beat: 'found', text: "Sounds like sci-fi. But we've already found planets orbiting two stars.", gapAfter: 0.6 },
      { beat: 'orbit', text: "If Earth had two suns like ours, they'd circle each other while Earth circled both.", gapAfter: 0.8 },
      { beat: 'habitable', text: "Twice the light means we'd have to orbit about forty percent farther out, just to keep our oceans liquid.", gapAfter: 0.8 },
      { beat: 'shadow', text: 'Your shadow would split in two.', gapAfter: 0.7 },
      { beat: 'dusk', text: 'And at dusk, one sun sets... while the other is still shining.', gapAfter: 0.8 },
      { beat: 'cta', text: 'Would you want to live under two suns? Yes or no.', gapAfter: 0, tail: 1.3 },
    ],
  };

  const FPS = 30;
  const FRAMES = 952;                         // timing.json duration 31.7207 s
  const LAST_FRAME_T = (FRAMES - 1) / FPS;    // 31.7 — renders as t = 0
  const ENTER = 0.32;                         // rig/captions.js pop-in

  // ---- WORD ANCHORS — real word starts (absolute s) from timing.json ----
  const TWICE_AT = 13.31;     // habitable: "Twice"
  const LIGHT_AT = 13.97;     // "...the light"
  const ORBIT_AT = 15.13;     // "...to orbit"
  const FORTY_AT = 15.87;     // "...about forty"
  const OCEANS_AT = 18.24;    // "...our oceans"

  // ---- INSTAGRAM VARIANT (see CONFIG.platforms) ----
  const IG_CAPTION_BOTTOM = '28.5%'; // caption block bottom -> baseline y ≈ 1366
  const IG_PLATE_LIFT = 100;       // sky composite moved up (px) so the real sun clears the captions
  const IG_ORBIT_SHIFT = 150;        // binary-orbit image moved up (px) so its labels clear the raised captions

  // ---- BEAT CUTS (timing.json beats) ----
  const B2 = 3.0827, B3 = 7.9552, B5 = 20.0506, B6 = 22.5153, B7 = 27.4021;

  // ---- PLATE -> FRAME ----
  const K = 0.847;                            // plate px -> frame px
  const PW = 1920 * K, PH = 1080 * K;         // 1626.2 x 914.8
  const PX = 650 - 986.5 * K;                 // real sun lands at x = 650
  const PY = 1920 - PH;                       // bottom-aligned
  const F = (x, y) => [PX + x * K, PY + y * K];
  const PLATE = [PX, PY, PW, PH];
  const HZ = [F(-400, 642 - 0.0068 * 400), F(2400, 642 + 0.0068 * 2400)];
  const TRACK = [
    [0, 986.5, 329.7], [2, 987.3, 329.9], [4, 987.8, 330.7], [6, 988.4, 331.4], [8, 988.5, 331.6],
    [10, 989.1, 332.2], [12, 989.4, 333.2], [14, 989.6, 333.3], [16, 990.3, 333.7], [18, 990.6, 334.4],
    [20, 991.2, 334.9], [22, 991.6, 335.6], [24, 992.2, 336.7], [26, 993.1, 337.2], [28, 993.6, 337.6],
    [30, 993.9, 337.9], [31, 993.7, 338.5],
  ].map(([t, x, y]) => { const [fx, fy] = F(x, y); return { t, x: fx, y: fy }; });
  const REAL = { x: TRACK[0].x, y: TRACK[0].y, r: 41 };

  // ---- SECOND-SUN POSITIONS (frame px) ----
  const PXDEG = 187.6 * K;                    // 158.9 px per degree
  const SEP = 6.5, TILT = 18 * Math.PI / 180; // degrees apart; left of vertical
  const HIGH = { x: REAL.x - SEP * PXDEG * Math.sin(TILT), y: REAL.y - SEP * PXDEG * Math.cos(TILT) };
  const LOW0 = { x: REAL.x - 2.6 * PXDEG, y: REAL.y + 0.9 * PXDEG };   // B6 start, 0.9° below the real sun
  // B6: constant-speed set (~98 px/s from B6 + 0.45): disc touches the
  // horizon ~23.8 ("one sun"), half down ~24.2 ("sets"), gone ~24.65
  const LOW1 = { x: LOW0.x - 12, y: LOW0.y + 235 };

  // IG: the whole sky composite sits IG_PLATE_LIFT px higher so the real sun
  // clears the raised caption band; second-sun mirrors the plate's own water
  // into the strip that opens at the bottom (under the Reels UI)
  const lift = (P, pt) => (P === 'instagram' ? { x: pt.x, y: pt.y - IG_PLATE_LIFT } : pt);
  const plate = (o, P) => Object.assign({
    type: 'secondSun', src: 'assets/broll/two-suns-plate-full.webm',
    plateRect: P === 'instagram' ? [PX, PY - IG_PLATE_LIFT, PW, PH] : PLATE, skyExtend: { darken: 0.6 }, realSun: Object.assign({}, REAL, lift(P, REAL)),
    track: P === 'instagram' ? TRACK.map((k) => ({ t: k.t, ...lift(P, k) })) : TRACK,
    horizon: P === 'instagram' ? HZ.map(([x, y]) => [x, y - IG_PLATE_LIFT]) : HZ,
    radius: REAL.r, reflection: { halfWidth: 100, strength: 0.7 }, fade: 0.001,
  }, o);

  // ---- CAPTIONS — word-synced chunks on phrase boundaries, each short
  // enough to end left of the Shorts right rail (rail check: max x ≤ 918). The first
  // starts at -ENTER so it is fully settled on frame 0; starts right at a
  // hard cut get +0.12 s so the pop lands on a settled frame. ----
  const WORD_CAPTIONS = [
    // hook
    { text: 'Imagine looking up', start: -ENTER, end: 1.20 },
    { text: 'and seeing two suns.', start: 1.23, end: B2 - 0.05 },
    // found
    { text: 'Sounds like sci-fi.', start: B2 + 0.12, end: 4.24 },
    { text: "But we've already found", start: 4.28, end: 5.34 },
    { text: 'planets orbiting two stars.', start: 5.38, end: B3 - 0.05 },
    // orbit
    { text: 'If Earth had two suns', start: B3 + 0.12, end: 9.18 },
    { text: 'like ours,', start: 9.21, end: 9.84 },
    { text: "they'd circle each other", start: 9.86, end: 10.97 },
    { text: 'while Earth circled both.', start: 11.00, end: 13.20 },
    // habitable
    { text: 'Twice the light means', start: TWICE_AT, end: 14.54 },
    { text: "we'd have to orbit", start: 14.57, end: 15.49 },
    { text: 'about forty percent', start: 15.52, end: 16.57 },
    { text: 'farther out,', start: 16.60, end: 17.35 },
    { text: 'just to keep our oceans', start: 17.39, end: 18.58 },
    { text: 'liquid.', start: 18.61, end: B5 - 0.05 },
    // shadow
    { text: 'Your shadow would', start: B5 + 0.12, end: 20.84 },
    { text: 'split in two.', start: 20.86, end: B6 - 0.05 },
    // dusk
    { text: 'And at dusk,', start: B6 + 0.12, end: 23.46 },
    { text: 'one sun sets...', start: 23.50, end: 24.60 },
    { text: 'while the other', start: 24.64, end: 25.30 },
    { text: 'is still shining.', start: 25.33, end: B7 - 0.05 },
    // cta — clears before the loop frame
    { text: 'Would you want to live', start: B7 + 0.12, end: 28.31 },
    { text: 'under two suns?', start: 28.33, end: 29.48 },
    { text: 'Yes or no.', start: 29.53, end: 31.35, accent: '#ffe066' },
  ];

  const CONFIG = {
    meta: { id: 'two-suns', title: 'What If Earth Had Two Suns?', series: 'Science Shorts' },
    render: { width: 1080, height: 1920, fps: FPS },
    vo: VO,
    padAudioToFrames: true,
    loopFrame: { at: LAST_FRAME_T, to: 0 },

    // dark scene behind the overlays; every beat is an opaque overlay
    scene: {
      background: 0x02030a,
      fov: 50,
      ambientColor: 0x1a2233,
      ambientIntensity: 0.4,
      lights: [],
      starfield: { seed: 7, layers: [] },
    },
    bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 },
    bodies: [],
    bursts: [],
    camera: {
      keyframes: () => [
        { t: 0, pos: [0, 0, 100], look: [0, 0, 0] },
        { t: 40, pos: [0, 0, 100.1], look: [0, 0, 0] },
      ],
    },
    tweens: () => [],

    // P = platform ('' default, 'instagram' for the Reels variant — rig.js)
    overlays: (B, P) => [
      // B1 — both suns on frame 0, slow push-in from frame 0
      plate({ start: 0, end: B2, clipStart: 0, push: [1, 1.06], pushOrigin: [490, lift(P, { y: 820 }).y],
        sun: [{ t: 0, ...lift(P, HIGH) }] }, P),
      // B2 — the real thing: Kepler-16b crossing its two stars
      { type: 'photoPanel', start: B2, end: B3, fade: 0.04, src: 'assets/two-suns/kepler16-pia14724.jpg',
        fullBleed: true, kenBurns: 0.07, vignette: 0.2,
        title: 'Kepler-16b', titleTransform: 'none', subtitle: "FOUND 2011 · ARTIST'S CONCEPT" },
      // B3 + B4 — one continuous orbit scene; habitable extras on the VO words
      {
        type: 'binaryOrbit', start: B3, end: B5, fade: 0.04, mode: 'habitable',
        hzAt: TWICE_AT, hzShiftAt: LIGHT_AT, hzShiftDur: 1.1,
        expandAt: ORBIT_AT, expandDur: 1.9, labelAt: FORTY_AT, refFadeAt: OCEANS_AT,
        camera: { dist: 280, distTo: 400, elev: 52, az: -20, azRate: 1.2, shiftY: P === 'instagram' ? IG_ORBIT_SHIFT : 0 },
        ...(P === 'instagram' ? { footnoteTop: '73.5%', farLabelAbove: true } : {}),
        titles: [
          { at: B3, text: 'TWO SUNS, ONE ORBIT' },
          { at: TWICE_AT, text: 'TWICE THE LIGHT', color: '#ffe066' },
        ],
      },
      // B5 — two suns 8° apart (the max for a stable close pair), two shadows
      { type: 'doubleShadow', start: B5, end: B6, fade: 0.04,
        ...(P === 'instagram' ? { camera: { dist: 8.4, height: 3.7 } } : {}) },
      // B6 — dusk: the lower (composited) sun sets, the real one keeps shining
      plate({ start: B6, end: B7, clipStart: 8, push: [1, 1.035], pushOrigin: [450, lift(P, { y: 1450 }).y],
        sunEase: 'linear',
        sun: [{ t: B6 + 0.45, ...lift(P, LOW0) }, { t: 25.35, ...lift(P, LOW1) }] }, P),
      // B7 — back to the B1 sky; the push eases back to 1.00 so the loop
      // frame (= frame 0) lands on the same framing
      plate({ start: B7, end: LAST_FRAME_T + 1, clipStart: 22, push: [1.035, 1], pushOrigin: [490, lift(P, { y: 820 }).y],
        sun: [{ t: 0, ...lift(P, HIGH) }] }, P),
    ],

    captions: {
      opts: { size: 39, bottom: '10%' },
      cues: () => WORD_CAPTIONS,
    },

    // INSTAGRAM REELS VARIANT (opt-in: capture.mjs --platform instagram ->
    // frames/two-suns-ig/, out/two-suns-ig.mp4). Captions sit with their
    // baseline at ~71% of the frame (y ≈ 1365) to clear the Reels bottom UI;
    // nothing text-like below y = 1500. The default render ignores this.
    platforms: {
      instagram: { captions: { bottom: IG_CAPTION_BOTTOM } },
    },
  };

  // exposed for the SFX step (file@sec@dB) and the review checks
  CONFIG.sfxCues = {
    rise: [0], whoosh: [0], shimmerBed: [B3],
  };
  CONFIG.geometry = { REAL, HIGH, LOW0, LOW1, PXDEG, PLATE };

  global.SR_CONFIG = CONFIG;
})(window);
