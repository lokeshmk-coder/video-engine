/*
 * VIDEO CONFIG — Evolution's Leftovers #5: "The Nerve That Got Lost"
 * (left recurrent laryngeal nerve detour).
 * See PRODUCTION_STANDARDS.md ("Leftovers series template rules", "audio").
 * Structural template: config/leftovers-04-ear-bones.js.
 *
 * VO — FROZEN script (2026-10-14 brief). Voice "Tony", pinned voiceId
 * 1OaX9RPWpMIJElNXQlIp, same settings as Ep1-4, speed 1.0, gaps 0.35 s.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN 2026-10-14 — 45.69 s (over the 44.5 s target, within 47 s: frozen, no trims).
    frozen: true,
    frozenSha256: '6fbb3b96f97ba74c90ee12a1f52ac39f4a26c87bb44a850c1be2787a3bd96e45',
    lines: [
      { beat: 'pre', text: '', holdSeconds: 0.25 },
      { beat: 'hook', text: "There's a nerve in your neck that goes down into your chest and back up, for no good reason.", gapAfter: 0.35 },
      { beat: 'mechanism', text: 'It controls your voice box. But instead of going straight there, it loops under an artery near your heart, then climbs back up.', gapAfter: 0.35 },
      { beat: 'deeptime', text: 'Blame your fish ancestors, over four hundred million years ago. Their nerve ran straight past the gills, behind a blood vessel. As necks stretched and the heart moved into the chest, that vessel dragged the nerve down with it.', gapAfter: 0.35 },
      { beat: 'data', text: 'In a giraffe, the same detour runs over four meters, for a trip that should be a short hop.', gapAfter: 0.35 },
      { beat: 'ending', text: "Evolution can't redraw a blueprint, only stretch it. So every word you say takes the long way round.", gapAfter: 0.35 },
      { beat: 'signature', text: 'Your body is full of leftovers. This was one. Follow for more.', gapAfter: 0, tail: 0.5 },
    ],
  };

  const SERIES = 'leftovers';
  const EPISODE = 5;

  // ---- WORD ANCHORS — real word starts (absolute s) from timing.json ----
  const VOICEBOX_AT = 6.54;      // mechanism: "your voice box"
  const STRAIGHT_AT = 7.67;      // "instead of going straight there" -> SHORT ROUTE
  const LOOPS_AT = 9.45;         // "it loops under an artery" (under: 9.81-9.99, artery 10.18)
  const HEART_AT = 11.06;        // "near your heart"
  const CLIMBS_AT = 11.49;       // "then climbs back up" (-12.91)
  const OVER_AT = 15.18;         // deeptime: "over four hundred million years ago" -> callout
  const NERVE_AT = 17.81;        // "Their nerve ran straight past the gills"
  const BEHIND_AT = 19.92;       // "behind a blood vessel" -> hook highlighted from here on
  const NECKS_AT = 21.58;        // "As necks stretched" -> morph starts
  const RESHAPE_END = 25.4;      // reshape done; THE PULL starts ("dragged" 25.47)
  const PULL_END = 27.4;         // settled in the "YOU" loop ("...with it." ends 27.61)
  const DETOUR_AT = 29.20;       // data: "the same detour runs"
  const FOURM_AT = 30.32;        // "over four meters"

  const ENTER = 0.32;            // rig/captions.js pop-in: first chunk settled on frame 0
  // Caption chunks: natural phrases + real word timings (Leftovers rules:
  // inset 141 -> <= 2 lines, every line <= x 883, each chunk >= ~0.8 s).
  const WORD_CAPTIONS = [
    // hook
    { text: "There's a nerve in your neck", start: -ENTER, end: 1.57 },
    { text: 'that goes down into your chest', start: 1.60, end: 3.22 },
    { text: 'and back up,', start: 3.25, end: 4.06 },
    { text: 'for no good reason.', start: 4.09, end: 5.36 },
    // mechanism
    { text: 'It controls your voice box.', start: 5.66, end: 7.31 },
    { text: 'But instead of going straight there,', start: 7.42, end: 9.12 },
    { text: 'it loops under an artery', start: 9.20, end: 10.62 },
    { text: 'near your heart,', start: 10.65, end: 11.46 },
    { text: 'then climbs back up.', start: 11.49, end: 12.96 },
    // deep time
    { text: 'Blame your fish ancestors,', start: 13.26, end: 15.12 },
    { text: 'over four hundred million years ago.', start: 15.18, end: 17.35 },
    { text: 'Their nerve ran straight', start: 17.45, end: 18.88 },
    { text: 'past the gills,', start: 18.90, end: 19.89 },
    { text: 'behind a blood vessel.', start: 19.92, end: 21.19 },
    { text: 'As necks stretched', start: 21.58, end: 22.67 },
    { text: 'and the heart moved into the chest,', start: 22.71, end: 24.63 },
    { text: 'that vessel dragged', start: 24.70, end: 25.87 },
    { text: 'the nerve down with it.', start: 25.88, end: 27.66 },
    // data
    { text: 'In a giraffe,', start: 27.96, end: 28.97 },
    { text: 'the same detour runs', start: 29.01, end: 30.29 },
    { text: 'over four meters,', start: 30.32, end: 31.51 },
    { text: 'for a trip that should be', start: 31.54, end: 32.79 },
    { text: 'a short hop.', start: 32.81, end: 34.09 },
    // ending
    { text: "Evolution can't redraw a blueprint,", start: 34.39, end: 36.62 },
    { text: 'only stretch it.', start: 36.70, end: 37.60 },
    { text: 'So every word you say', start: 37.64, end: 39.18 },
    { text: 'takes the long way round.', start: 39.26, end: 40.94 },
    // signature — the card itself carries "Your body is full of leftovers."
    { text: 'This was one.', start: 43.08, end: 43.95 },
    { text: 'Follow for more.', start: 44.09, end: 45.50 },
  ];

  const CONFIG = {
    meta: { id: 'leftovers-05-lost-nerve', title: 'The Nerve That Got Lost', series: "Evolution's Leftovers", episode: EPISODE },
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    scene: { background: 0x0b0f14, fov: 45, ambientColor: 0x1a2233, ambientIntensity: 0.4, lights: [], starfield: { seed: 7, layers: [] } },
    bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 },
    bodies: [],
    bursts: [],
    camera: { keyframes: () => [{ t: 0, pos: [0, 0, 100], look: [0, 0, 0] }, { t: 60, pos: [0, 0, 100.1], look: [0, 0, 0] }] },
    tweens: () => [],

    overlays: (B) => [
      // SHOT 1 — HOOK: man talking in profile, neck + jaw visible (Pexels
      // 6144021), slow push toward the neck. photoPanel fades OUTSIDE
      // [start, end] (PRODUCTION_STANDARDS): start 0 = full on frame 0 (its
      // fade-in lands before 0); end 4.5 + fade 0.8 = dissolve 4.5 -> 5.3 s,
      // inside "...for no good reason".
      { type: 'photoPanel', start: 0, end: 4.5, fade: 0.8,
        src: 'assets/broll/leftovers-05-speaker.webm', fullBleed: true, vignette: 0.2, loop: false, videoPushIn: 0.12,
        bottomShade: 0.45 },   // captions sit over his white collar -> soft footage gradient
      { type: 'seriesHookTitle', series: SERIES, start: 0, end: 5.1,
        lines: ['THE NERVE THAT', 'GOT LOST'], accentWords: ['LOST'] },

      // SHOT 2 — the LEFT recurrent laryngeal nerve: short route vs the detour under the aortic arch
      {
        // holds to ~13.6 s so the nerve's name reads ~1.2 s, then cross-fades into the fish
        type: 'nerveDetour', series: SERIES, start: 4.5, end: 13.9, fadeIn: 0.6, fadeOut: 0.3,
        shortAt: STRAIGHT_AT, nameAt: 12.45,
        // [t, drawn fraction]: down the neck -> under the arch on "under an artery" -> pause -> climb on "climbs back up"
        draw: [[8.8, 0], [10.2, 0.6], [11.0, 0.7], [CLIMBS_AT + 0.05, 0.7], [12.6, 1.0]],
        camera: [[4.5, 560, 760, 1.0], [7.6, 560, 600, 1.35], [9.2, 590, 760, 1.3], [10.4, 620, 960, 1.5], [11.6, 600, 880, 1.35], [12.9, 580, 800, 1.0], [13.9, 580, 800, 0.96]],
        labels: [
          { text: 'VOICE BOX', to: 'larynx', at: VOICEBOX_AT, x: 90, y: 470 },
          { text: 'SHORT ROUTE', to: 'short', at: STRAIGHT_AT + 0.2, end: 12.5, x: 690, y: 330, size: 34, color: '#d6dbe3' },
          { text: 'aortic arch', to: 'arch', at: 10.2, x: 90, y: 1170, size: 30, color: '#d6dbe3' },
          { text: 'HEART', to: 'heart', at: HEART_AT, x: 90, y: 1240 },
          { text: 'recurrent laryngeal nerve', to: 'nerve', at: 12.45, x: 590, y: 520, lx: 700, ly: 532, size: 30, color: '#FF6B2C' },
        ],
      },

      // SHOT 3 — fish -> you: the vessel drags the hooked nerve into the loop
      {
        type: 'fishToMammal', series: SERIES, start: 13.75, end: B.data.start - 0.1, fadeIn: 0.35, fadeOut: 0.3,
        nerveAt: NERVE_AT, hookLabelAt: BEHIND_AT, morphAt: NECKS_AT + 0.02, reshapeEnd: RESHAPE_END, pullEnd: PULL_END, youAt: 26.9,
      },
      { type: 'seriesCallout', series: SERIES, start: OVER_AT, end: 17.4,
        text: '400,000,000+', sub: 'YEARS', top: 380, size: 100 },

      // SHOT 4 — giraffe: the same detour, 4+ m
      { type: 'giraffeDetour', series: SERIES, start: B.data.start - 0.25, end: B.ending.start - 0.1, fadeIn: 0.3, fadeOut: 0.3,
        drawAt: DETOUR_AT, drawDur: 1.4, barsAt: FOURM_AT, push: [1, 1.06] },

      // SHOT 5 — two people talking and laughing (Pexels 13326113), then the signature.
      // Fade-in lands 33.92 -> 34.2 (before start); fade-out after end, under the signature card.
      { type: 'photoPanel', start: B.ending.start - 0.2, end: B.signature.start + 0.22, fade: 0.28,
        src: 'assets/broll/leftovers-05-conversation.webm', fullBleed: true, vignette: 0.2, loop: false, videoPushIn: 0.05,
        bottomShade: 0.5 },   // light shirts under the caption band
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
    whoosh: [4.5, 13.75, 27.71, 33.95],                 // speaker->anatomy, fish, giraffe, footage
    tick: [10.2, RESHAPE_END],                         // nerve hooks under the arch; the pull starts
  };

  global.SR_CONFIG = CONFIG;
})(window);
