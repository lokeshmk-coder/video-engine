/*
 * VIDEO CONFIG — Evolution's Leftovers #1: "There's a Hole in Your Vision"
 * (blind spot / backwards-wired retina). See PRODUCTION_STANDARDS.md.
 * Structural template: config/two-suns.js (Tony voice, word-synced caption
 * chunks off real ElevenLabs alignment).
 *
 * SERIES: everything shared by all 6 episodes (palette, badge, end
 * signature, caption band, music bed) lives in rig/leftovers-series.js —
 * this file only sets `episode` and the episode's own content.
 *
 * SHOT 1 — TEST CARD (0 -> end of "The dot just vanished."): fully static.
 * The instruction text is NOT the word-pop caption layer: it is a static
 * phrase inside rig/blind-spot-test-card.js that swaps instantly on a VO
 * line boundary, below the symbols. Word-synced captions resume at Shot 2.
 * Geometry: cross at x = 10 %, dot at x = 87 % (right eye open -> blind
 * spot is to the RIGHT of fixation), both at y = 37 %, 80 px.
 *
 * VO — script is FROZEN wording; the TEST section is split into one line
 * per instruction so the pauses are real silence (gapAfter), not ellipsis
 * guesses. Voice "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp, same model/
 * voiceSettings as two-suns (the most recent Tony render).
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN 2026-10-13 — sha256(audio/leftovers-01-blind-spot/vo.wav)
    // BEFORE scripts/music-bed.mjs mixes the bed in (it keeps vo.wav.orig).
    frozen: true,
    frozenSha256: '610b084c02aeb166bc71962b1f985d43d6c528358de72c5967aaf762f14c1dea',
    lines: [
      { beat: 'pre', text: '', holdSeconds: 0.25 },
      { beat: 'hook', text: "There's a hole in what you're seeing right now. Let's find it.", gapAfter: 0.5 },
      // TEST — speak slowly, leave pauses (nothing here may be trimmed)
      { beat: 'test', text: 'Close your left eye.', gapAfter: 0.8 },
      { beat: 'test', text: 'Stare at the cross with your right eye.', gapAfter: 0.9 },
      { beat: 'test', text: 'Now bring your phone slowly closer...', gapAfter: 1.2 },
      { beat: 'test', text: 'closer...', gapAfter: 1.3 },
      { beat: 'test', text: 'The dot just vanished.', gapAfter: 1.0 },
      // non-TEST lines: revised frozen script (2026-10-13 revision)
      { beat: 'mechanism', text: "That's your blind spot. Your eye is wired backwards. The nerves run in front of your light sensors, then punch out through the back. Right there, no sensors at all.", gapAfter: 0.35 },
      { beat: 'data', text: 'That hole is about ten full moons wide.', gapAfter: 0.35 },
      { beat: 'compare', text: 'An octopus eye is wired the other way. No hole.', gapAfter: 0.35 },
      { beat: 'ending', text: "It's a design over five hundred million years old, and your brain paints over the hole every second.", gapAfter: 0.35 },
      { beat: 'signature', text: 'Your body is full of leftovers. This was one. Follow for more.', gapAfter: 0, tail: 0.5 },
    ],
  };

  const SERIES = 'leftovers';
  const EPISODE = 1;

  // ---- TEST CARD GEOMETRY (frame px) ----
  const CROSS = [108, 710];   // x = 10 %, y = 37 %
  const DOT = [940, 710];     // x = 87 %, y = 37 %

  // ---- WORD ANCHORS — real word starts (absolute s) from timing.json ----
  const LETS_AT = 2.166;      // hook: "Let's find it."
  const RIGHT_THERE_AT = 24.491; // mechanism: "Right there, no sensors at all." -> BLIND SPOT label
  const TEN_AT = 28.173;      // data: "ten full moons wide." starts
  const WIDE_END = 29.613;    //   ...ends — moon count must finish by here
  const OCTOPUS_AT = 29.963;  // compare: "An octopus"
  const NO_HOLE_AT = 32.331;  // compare: "No hole."
  const YEARS_AT = 34.666;    // ending: "five hundred million years" (34.67-35.87) -> 500,000,000+ YEARS
  const YEARS_END = 35.874;

  // ---- SHOT TIMES ----
  const VANISH_END = 16.232;  // test_5 end ("...vanished.")
  const PUSH_AT = VANISH_END + 1.05;  // ring ~1 s, then the push into the dot
  const MOON_IN = 26.95;      // Shot 3 -> 4 crossfade
  const COMPARE_IN = 29.61;   // Shot 5 animates in during the post-"wide" gap
  const ACCENT = '#FF6B2C';   // = SR.Series.leftovers.palette.accent
  const D2R = Math.PI / 180;

  // pupil (z = 9.3) projected onto the dot at frame px (940, 710)
  const F = 960 / Math.tan(22.5 * D2R);
  const pupilLook = (D) => [-(DOT[0] - 540) * (D - 9.3) / F, -(960 - DOT[1]) * (D - 9.3) / F, 9.3];

  // Original phrase chunks + real word timings. Width is constrained instead
  // of splitting: captions.opts.inset (141 px each side) caps the wrap box at
  // 686 px centred, so a long chunk wraps to <= 2 lines with every line
  // ending at or left of x = 883. Every chunk is on screen >= ~0.8 s.
  const WORD_CAPTIONS = [
    // mechanism
    { text: "That's your blind spot.", start: 17.23, end: 18.60 },
    { text: 'Your eye is wired backwards.', start: 18.68, end: 20.36 },
    { text: 'The nerves run in front', start: 20.44, end: 21.56 },
    { text: 'of your light sensors,', start: 21.58, end: 22.60 },
    { text: 'then punch out', start: 22.63, end: 23.45 },
    { text: 'through the back.', start: 23.48, end: 24.42 },
    // window widened into the silences either side (words 24.49-25.18) so
    // it stays up >= 0.8 s
    { text: 'Right there,', start: 24.43, end: 25.26 },
    { text: 'no sensors at all.', start: 25.29, end: 26.98 },
    // data
    { text: 'That hole is about', start: 27.20, end: 28.15 },
    { text: 'ten full moons wide.', start: 28.17, end: 29.66 },
    // compare
    { text: 'An octopus eye', start: 29.96, end: 31.06 },
    { text: 'is wired the other way.', start: 31.09, end: 32.29 },
    { text: 'No hole.', start: 32.33, end: 33.30 },
    // ending
    { text: "It's a design over", start: 33.52, end: 34.62 },
    { text: 'five hundred million years old,', start: 34.67, end: 36.36 },
    { text: 'and your brain paints', start: 36.39, end: 37.46 },
    { text: 'over the hole every second.', start: 37.49, end: 39.30 },
    // signature — the card itself carries "Your body is full of leftovers."
    { text: 'This was one.', start: 41.39, end: 42.20 },
    { text: 'Follow for more.', start: 42.26, end: 43.80 },
  ];

  const CONFIG = {
    meta: { id: 'leftovers-01-blind-spot', title: "There's a Hole in Your Vision", series: "Evolution's Leftovers", episode: EPISODE },
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,

    scene: {
      background: 0x0b0f14,
      fov: 45,
      ambientColor: 0x1a2233,
      ambientIntensity: 0.4,
      lights: [],
      starfield: { seed: 7, layers: [] },
    },
    bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 },
    bodies: (B) => [
      // SHOTS 2-3 — the 3D eye; hidden under the opaque test card until the
      // push fades it, then the cutaway opens and the mechanism plays out
      {
        id: 'eye', kind: 'eyeAnatomy', series: SERIES, seed: 11,
        start: PUSH_AT + 0.3, end: MOON_IN + 0.45,
        openAt: 19.0, tiltAt: 19.0, tiltDur: 1.6,
        fibresAt: 20.5,            // "The nerves" 20.44
        raysAt: 21.75,             // "light sensors" 21.82
        pulseAt: 22.97,            // "punch out" 22.97
        spotAt: RIGHT_THERE_AT,    // "Right there, no sensors at all."
        discDeg: 20,
        labels: [
          { text: 'NERVE FIBERS', local: [0, 7.85 * Math.sin(100 * D2R), -7.85 * Math.cos(100 * D2R)], at: 20.7, end: 24.3, dx: -28, dy: -26, align: 'right', size: 36 },
          { text: 'LIGHT SENSORS', local: [0, 8.9 * Math.sin(100 * D2R), -8.9 * Math.cos(100 * D2R)], at: 21.6, end: 24.3, dx: -28, dy: 34, align: 'right', size: 36, color: '#C7B8FF' },
          { text: 'BLIND SPOT', sub: 'no sensors', anchor: 'disc', at: RIGHT_THERE_AT, end: MOON_IN + 0.3, dy: -150, align: 'center', size: 52, color: ACCENT },
        ],
      },
    ],
    bursts: [],
    // One continuous path. 0 -> PUSH_AT: parked (fully covered by the opaque
    // test card). PUSH_AT -> 18.78: push in on the pupil, which is projected
    // onto the card's dot (frame px 940,710) — look offset = -(dot - centre)
    // * d / f, f = 960 / tan(22.5°). Then pull back, swing to the cut face
    // while the eye tilts optical-axis-up, slow orbit, dolly to the disc.
    camera: {
      keyframes: () => [
        { t: 0, pos: [0, 0, 30], look: pupilLook(30) },
        { t: PUSH_AT - 0.6, pos: [0, 0, 30.2], look: pupilLook(30.2) },
        { t: PUSH_AT, pos: [0, 0, 30], look: pupilLook(30) },
        { t: 18.11, pos: [0, 0, 24.5], look: pupilLook(24.5) },
        { t: 18.78, pos: [0, 0, 19.6], look: pupilLook(19.6) },
        { t: 19.5, pos: [6, 2, 27], look: [-0.6, -0.8, 4] },
        { t: 20.4, pos: [26, 3, 30], look: [0, -2.5, 0] },
        { t: 21.4, pos: [44, 1, 16], look: [0, -3, 0] },
        { t: 22.9, pos: [50, 0, 3], look: [0, -3, 0] },
        { t: 24.4, pos: [48, -2, -10], look: [0, -5.5, -0.5] },
        { t: 26.85, pos: [30, -6, -8], look: [0, -9, -2.5] },
        { t: 27.6, pos: [28, -6.3, -8.2], look: [0, -9.2, -2.6] },
        { t: 60, pos: [27.9, -6.3, -8.2], look: [0, -9.2, -2.6] },
      ],
    },
    tweens: () => [],

    overlays: (B) => [
      // SHOT 1 — static test card; the hook IS the card. Nothing moves until
      // ringAt; the push into the dot is Shot 2.
      {
        type: 'blindSpotTestCard', series: SERIES, start: 0, end: PUSH_AT + 1.5,
        title: ["THERE'S A HOLE", 'IN YOUR VISION'], titleAccentWord: 'HOLE',
        cross: CROSS, dot: DOT, size: 80,
        phrases: [
          { at: 0, text: "There's a hole in what you're seeing right now." },
          { at: LETS_AT, text: "Let's find it." },
          { at: B.test_1.start, text: 'Close your left eye.' },
          { at: B.test_2.start, text: 'Stare at the cross with your right eye.' },
          { at: B.test_3.start, text: 'Now bring your phone slowly closer…' },
          { at: B.test_5.start, text: 'The dot just vanished.' },
        ],
        ringAt: B.test_5.end + 0.05,
        pushAt: PUSH_AT, pushDur: 1.5,
      },
      // SHOT 4 — ten full moons (cascade done by "ten", label on "ten")
      {
        type: 'moonCountDiagram', series: SERIES, start: MOON_IN, end: COMPARE_IN + 0.24, fade: 0.3,
        moonsAt: B.data.start, moonStep: 0.095, moonPop: 0.12, labelAt: TEN_AT, push: [1, 1.05],
      },
      // SHOT 5 — YOU vs OCTOPUS, in during the gap, fully up by "An octopus"
      {
        type: 'eyeCompareDiagram', series: SERIES, start: COMPARE_IN, end: B.compare.end + 0.28,
        enterDur: OCTOPUS_AT - COMPARE_IN, checkAt: NO_HOLE_AT, fadeOut: 0.28, drift: [14, -14],
      },
      // SHOT 6 — real eye macro (Pexels 30267351, trimmed from 1.0 s)
      { type: 'photoPanel', start: B.compare.end, end: B.signature.start + 0.22, fade: 0.28,
        src: 'assets/broll/leftovers-01-eye-macro.webm', fullBleed: true, vignette: 0.25, loop: false },
      { type: 'seriesCallout', series: SERIES, start: YEARS_AT, end: YEARS_END + 0.75,
        text: '500,000,000+', sub: 'YEARS', top: 380, size: 100 },
      // END SIGNATURE — series rule: starts on the VO signature line
      { type: 'seriesSignature', series: SERIES, beats: B },
      // series badge — whole video
      { type: 'seriesBadge', series: SERIES, episode: EPISODE, start: 0, end: 1e9 },
    ],

    // word-synced chunks from Shot 2 on (none on the test card — its
    // instructions are static phrases inside the card). Values from
    // timing.json alignment. opts = SR.Series.leftovers.captions.
    captions: {
      opts: { size: 50, bottom: '25%', inset: 141 },
      cues: () => WORD_CAPTIONS,
    },
  };

  CONFIG.geometry = { CROSS, DOT };
  global.SR_CONFIG = CONFIG;
})(window);
