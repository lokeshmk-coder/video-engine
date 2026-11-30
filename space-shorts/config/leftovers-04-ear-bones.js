/*
 * VIDEO CONFIG — Evolution's Leftovers #4: "Your Ear Bones Used to Be a Jaw".
 * See PRODUCTION_STANDARDS.md ("Leftovers series template rules", "audio").
 * Structural template: config/leftovers-03-vitamin-c.js.
 *
 * VO — FROZEN script (2026-10-14 brief). Voice "Tony", pinned voiceId
 * 1OaX9RPWpMIJElNXQlIp, same settings as Ep1-3, speed 1.0, gaps 0.35 s.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN 2026-10-14 — 44.04 s, no trims.
    frozen: true,
    frozenSha256: 'bb355592b439b31222ac1c560adff1df84e1ef129874cbcabf511808e782b891',
    lines: [
      { beat: 'pre', text: '', holdSeconds: 0.25 },
      { beat: 'hook', text: "Two of the bones you're hearing me with right now used to be part of a jaw.", gapAfter: 0.35 },
      { beat: 'mechanism', text: 'Deep in your ear, three tiny bones carry sound from your eardrum inward. The hammer, the anvil, and the stirrup.', gapAfter: 0.35 },
      { beat: 'data', text: 'Reptiles and birds have just one of these bones. Mammals have three.', gapAfter: 0.35 },
      { beat: 'deeptime', text: "Over two hundred million years ago, our ancestors' jaws hinged on two small bones near the ear. As a new jaw joint formed, those two bones shrank and moved into the ear.", gapAfter: 0.35 },
      { beat: 'fossil', text: 'Some fossils even catch the in-between stage: animals with two jaw joints at once.', gapAfter: 0.35 },
      { beat: 'ending', text: "The hammer and the anvil still carry every sound you hear. You're listening with an old jaw.", gapAfter: 0.35 },
      { beat: 'signature', text: 'Your body is full of leftovers. This was one. Follow for more.', gapAfter: 0, tail: 0.5 },
    ],
  };

  const SERIES = 'leftovers';
  const EPISODE = 4;

  // ---- WORD ANCHORS — real word starts (absolute s) from timing.json ----
  const CARRY_AT = 6.77;         // mechanism: "carry sound" -> pulse through the chain
  const EARDRUM_AT = 7.94;       // "eardrum"
  const HAMMER_AT = 9.17, ANVIL_AT = 9.85, STIRRUP_AT = 10.69;
  const ONE_AT = 13.30, MAMMALS_AT = 14.49, THREE_AT = 15.20;
  const OVER_AT = 16.16;         // deeptime: "Over two hundred million years ago" -> callout
  const HINGED_AT = 19.77;       // "hinged on two small bones" -> old joint + its two bones
  const NEAR_EAR_AT = 21.52;     // "near the ear"
  const NEWJOINT_AT = 22.86;     // "a new jaw joint formed" -> new joint starts forming
  const MIGRATE_AT = 24.0;       // shrink + slide starts (new joint still finishing)
  const MIGRATE_END = 27.5;      // settled beside the stirrup ("...moved into the ear." ends 27.54)
  const FOSSILS_AT = 28.29;      // fossil: "fossils"
  const TWOJOINTS_AT = 31.43;    // "two jaw joints at once"

  const ENTER = 0.32;            // rig/captions.js pop-in: first chunk settled on frame 0
  // Caption chunks: natural phrases + real word timings (Leftovers rules:
  // inset 141 -> <= 2 lines, every line <= x 883, each chunk >= ~0.8 s).
  // "right now" (0.55 s) and "The hammer," (0.65 s) are kept with their phrases.
  const WORD_CAPTIONS = [
    // hook
    { text: 'Two of the bones', start: -ENTER, end: 1.03 },
    { text: "you're hearing me with right now", start: 1.05, end: 2.45 },
    { text: 'used to be part of a jaw.', start: 2.64, end: 4.43 },
    // mechanism
    { text: 'Deep in your ear,', start: 4.73, end: 5.66 },
    // (re-chunked: 'carry sound from your eardrum inward.' wrapped to 3 lines)
    { text: 'three tiny bones carry sound', start: 5.67, end: 7.53 },
    { text: 'from your eardrum inward.', start: 7.55, end: 8.93 },
    { text: 'The hammer, the anvil,', start: 8.97, end: 10.38 },
    { text: 'and the stirrup.', start: 10.39, end: 11.28 },
    // data
    { text: 'Reptiles and birds', start: 11.58, end: 12.75 },
    { text: 'have just one of these bones.', start: 12.78, end: 14.28 },
    { text: 'Mammals have three.', start: 14.49, end: 15.86 },
    // deep time
    { text: 'Over two hundred million years ago,', start: 16.16, end: 18.30 },
    { text: "our ancestors' jaws", start: 18.37, end: 19.73 },
    { text: 'hinged on two small bones', start: 19.77, end: 21.47 },
    { text: 'near the ear.', start: 21.52, end: 22.40 },
    { text: 'As a new jaw joint formed,', start: 22.44, end: 24.16 },
    { text: 'those two bones shrank', start: 24.22, end: 25.77 },
    { text: 'and moved into the ear.', start: 25.82, end: 27.59 },
    // fossil
    { text: 'Some fossils even catch', start: 27.89, end: 29.42 },
    { text: 'the in-between stage:', start: 29.43, end: 30.62 },
    { text: 'animals with two jaw joints at once.', start: 30.76, end: 33.37 },
    // ending
    { text: 'The hammer and the anvil', start: 33.67, end: 35.05 },
    { text: 'still carry every sound you hear.', start: 35.11, end: 37.24 },
    { text: "You're listening with an old jaw.", start: 37.34, end: 39.30 },
    // signature — the card itself carries "Your body is full of leftovers."
    { text: 'This was one.', start: 41.45, end: 42.27 },
    { text: 'Follow for more.', start: 42.44, end: 43.90 },
  ];

  const CONFIG = {
    meta: { id: 'leftovers-04-ear-bones', title: 'Your Ear Bones Used to Be a Jaw', series: "Evolution's Leftovers", episode: EPISODE },
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    scene: { background: 0x0b0f14, fov: 45, ambientColor: 0x1a2233, ambientIntensity: 0.4, lights: [], starfield: { seed: 7, layers: [] } },
    bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 },

    // SHOT 2 — middle-ear cutaway (canal -> eardrum -> hammer/anvil/stirrup -> cochlea)
    bodies: (B) => [
      {
        id: 'ear', kind: 'middleEar', series: SERIES, start: 3.55, end: B.data.start - 0.1,
        pulses: [CARRY_AT, EARDRUM_AT + 0.1], pulseDur: 1.4,
        labels: [
          { text: 'EARDRUM', part: 'eardrum', at: EARDRUM_AT, end: HAMMER_AT - 0.2, dy: 40, size: 36, color: '#d6dbe3' },
          { text: 'HAMMER', part: 'hammer', at: HAMMER_AT, dy: -46, color: '#FF6B2C' },
          { text: 'ANVIL', part: 'anvil', at: ANVIL_AT, dx: 70, dy: -46, color: '#FF6B2C' },
          { text: 'STIRRUP', part: 'stirrup', at: STIRRUP_AT, dy: 56 },
        ],
      },
    ],
    bursts: [],
    // dissolve from the ear plate onto a side view of the chain, pulse runs,
    // then the camera closes in on the three bones for their names
    camera: {
      keyframes: () => [
        { t: 0, pos: [-4, 2, 40], look: [0, 0.6, 0] },
        { t: 4.4, pos: [-4, 2, 38], look: [0, 0.6, 0] },
        { t: 6.6, pos: [2, 3, 31], look: [1.5, 0.6, 0] },
        { t: 8.9, pos: [3.6, 2.4, 22], look: [2.9, 0.9, 0] },
        { t: 11.4, pos: [6.2, 1.4, 20.5], look: [3.1, 0.9, 0] },
        { t: 60, pos: [6.3, 1.4, 20.4], look: [3.1, 0.9, 0] },
      ],
    },
    tweens: () => [],

    overlays: (B) => [
      // SHOT 1 — HOOK: ear in side profile (Pexels 7477554), slow push-in.
      // photoPanel's fade envelope sits OUTSIDE [start, end] (in over the
      // `fade` s before start, out over the `fade` s after end), so the
      // dissolve into the cutaway runs end -> end + 0.8 = 3.6 -> 4.4 s, inside
      // "...part of a jaw". start -0.8 = the clip plays from 0.8 s at frame 0.
      { type: 'photoPanel', start: -0.8, end: 3.6, fade: 0.8,
        src: 'assets/broll/leftovers-04-ear.webm', fullBleed: true, vignette: 0.2, loop: false, videoPushIn: 0.14,
        bottomShade: 0.5 },   // captions sit over light neck skin -> soft footage gradient
      { type: 'seriesHookTitle', series: SERIES, start: 0, end: 4.3,
        lines: ['YOUR EAR BONES', 'WERE A JAW'], accentWords: ['JAW'] },

      // SHOT 3 — one ear bone vs three (living animals = comparison only)
      { type: 'ossicleCompare', series: SERIES, start: B.data.start - 0.25, end: B.deeptime.start - 0.15, fadeIn: 0.3, fadeOut: 0.3,
        oneAt: ONE_AT, threeAt: THREE_AT, rightAt: MAMMALS_AT - 0.1, push: [1, 1.06] },

      // SHOT 4 — the key visual: old joint -> new joint -> the two bones move into the ear
      {
        type: 'synapsidSkull', mode: 'migrate', series: SERIES, start: B.deeptime.start - 0.2, end: B.fossil.start + 0.15, fadeIn: 0.35, fadeOut: 0.3,
        oldJointAt: HINGED_AT, newJointAt: NEWJOINT_AT, newJointDur: 1.3, migrateAt: MIGRATE_AT, migrateEnd: MIGRATE_END,
        camera: [
          [B.deeptime.start - 0.2, 560, 760, 0.95], [19.6, 600, 772, 1.0], [22.6, 720, 800, 1.4],
          [MIGRATE_AT, 884, 812, 2.3], [MIGRATE_END, 896, 806, 2.45], [28.0, 897, 806, 2.46],
        ],
        labels: [
          { text: 'OLD JAW JOINT', to: 'old', at: HINGED_AT + 0.2, end: MIGRATE_AT + 0.8, x: 90, y: 1170 },
          { text: 'NEW JAW JOINT', to: 'new', at: NEWJOINT_AT + 0.3, x: 90, y: 1250, color: '#FF6B2C' },
          { text: 'EAR', to: 'ear', at: NEAR_EAR_AT + 0.2, x: 640, y: 470, lx: 700, ly: 486 },
        ],
      },
      { type: 'seriesCallout', series: SERIES, start: OVER_AT, end: 19.5,
        text: '~200,000,000', sub: 'YEARS', top: 380, size: 100 },

      // SHOT 5 — fossil with BOTH jaw joints at once
      {
        type: 'synapsidSkull', mode: 'fossil', series: SERIES, start: B.fossil.start - 0.15, end: B.ending.start - 0.1, fadeIn: 0.3, fadeOut: 0.3,
        labelAt: TWOJOINTS_AT,
        camera: [[B.fossil.start - 0.3, 600, 770, 0.92], [B.ending.start, 720, 800, 1.18]],
        labels: [
          { text: 'FOSSIL', to: 'old', at: FOSSILS_AT, end: TWOJOINTS_AT - 0.1, x: 90, y: 470, size: 34, color: '#d6dbe3' },
          { text: '2 JAW JOINTS AT ONCE', to: 'new', at: TWOJOINTS_AT, x: 90, y: 1200, color: '#FF6B2C' },
          { text: '', to: 'old', at: TWOJOINTS_AT, x: 90, y: 1200, lx: 520, ly: 1188, color: '#FF6B2C' },
        ],
      },

      // SHOT 6 — someone listening (Pexels 34488759), then the signature
      { type: 'photoPanel', start: B.ending.start - 0.3, end: B.signature.start + 0.22, fade: 0.28,
        src: 'assets/broll/leftovers-04-listening.webm', fullBleed: true, vignette: 0.2, loop: false, videoPushIn: 0.05 },
      // END SIGNATURE — series rule: starts on the VO signature line
      { type: 'seriesSignature', series: SERIES, beats: B },
      // series badge — whole video
      { type: 'seriesBadge', series: SERIES, episode: EPISODE, start: 0, end: 1e9 },
    ],

    // = SR.Series.leftovers.captions + Leftovers caption rules (inset 141 -> 2-line wrap, x <= 883)
    captions: { opts: { size: 50, bottom: '25%', inset: 141 }, cues: () => WORD_CAPTIONS },
  };

  // SFX (scripts/sfx.mjs, file@sec@dB) — minimal, well under the VO
  CONFIG.sfxCues = {
    whoosh: [3.65, 11.35, 15.96, 27.6, 33.4],          // ear->cutaway, data, skull, fossil, footage
    tick: [7.32, 7.47, 7.65, MIGRATE_END - 0.1],        // pulse passing hammer/anvil/stirrup; bones settle
  };

  global.SR_CONFIG = CONFIG;
})(window);
