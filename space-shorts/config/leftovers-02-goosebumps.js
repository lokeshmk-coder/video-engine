/*
 * VIDEO CONFIG — Evolution's Leftovers #2: "Your Goosebumps Are Ghost Fur".
 * See PRODUCTION_STANDARDS.md ("Leftovers series template rules").
 * Structural template: config/leftovers-01-blind-spot.js — same series
 * components (rig/leftovers-series.js), same caption opts, same signature
 * rule. Built on the Three.js rig, not the old goosebumps-2d SVG pipeline
 * (unpublished; its VO is NOT reused).
 *
 * VO — FROZEN script (2026-10-13 brief). Voice "Tony", pinned voiceId
 * 1OaX9RPWpMIJElNXQlIp, same settings as Ep1, speed 1.0.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN 2026-10-13 — 46.22 s (≤ 47 s: no trims applied). sha256 of
    // audio/leftovers-02-goosebumps/vo.wav (before any SFX mix -> vo.wav.orig).
    frozen: true,
    frozenSha256: '3c36a8fba0c93c86f6ff2ab07cda22ea252699e4fdc67df751c32f5c676e6230',
    lines: [
      { beat: 'pre', text: '', holdSeconds: 0.25 },
      { beat: 'hook', text: "Every goosebump is a tiny muscle trying to fluff up fur you don't have.", gapAfter: 0.35 },
      { beat: 'mechanism', text: "Each hair on your skin has its own muscle. When you're cold or scared, they all pull at once, and every hair stands up.", gapAfter: 0.35 },
      { beat: 'animals', text: 'On a furry animal, that works. Raised fur traps a layer of warm air, and makes a scared cat look bigger.', gapAfter: 0.35 },
      { beat: 'data', text: 'And you kept the hardware. You have roughly as many hair follicles as a chimpanzee. Your hairs are just too fine to notice.', gapAfter: 0.35 },
      { beat: 'deeptime', text: 'Your ancestors lost their thick fur. But the reflex is far older, inherited from furry mammals over a hundred and fifty million years ago.', gapAfter: 0.35 },
      { beat: 'ending', text: "So when a song gives you chills, your body is still trying to puff up a coat that's long gone.", gapAfter: 0.35 },
      { beat: 'signature', text: 'Your body is full of leftovers. This was one. Follow for more.', gapAfter: 0, tail: 0.5 },
    ],
  };

  const SERIES = 'leftovers';
  const EPISODE = 2;

  // ---- WORD ANCHORS — real word starts (absolute s) from timing.json ----
  const TINY_AT = 1.56;          // hook: "tiny muscle" -> bumps rise on the illustrated surface
  const COLD_AT = 7.87;          // mechanism: "cold or scared" -> nerve signal
  const PULL_AT = 9.46;          // "pull at once" -> contraction
  const FURRY_AT = 12.63;        // animals: "furry animal" -> fur
  const RAISED_AT = 14.22;       // "Raised fur"
  const LAYER_AT = 15.49;        // "a layer of warm air"
  const CAT_AT = 17.33;          // "a scared cat" ("cat" 17.87)
  const BIGGER_AT = 18.21;       // "look bigger"
  const FOLLICLES_AT = 22.22;    // data: "hair follicles"
  const CHIMP_AT = 23.34;        // "chimpanzee"
  const HAIRS_AT = 24.51;        // "Your hairs"
  const FINE_AT = 25.58;         // "too fine"
  const ANCESTORS_AT = 27.30;    // deeptime: "ancestors"
  const MAMMALS_AT = 32.41;      // "furry mammals"
  const HUNDRED_AT = 33.75;      // "a hundred and fifty million years" (33.75-35.23)
  const AGO_END = 35.83;

  // Caption chunks: natural phrases + real word timings (Leftovers rule:
  // inset 141 -> <= 2 lines, every line <= x 883, each chunk >= ~0.8 s).
  const ENTER = 0.32;            // rig/captions.js pop-in: first chunk settled on frame 0
  const WORD_CAPTIONS = [
    // hook
    { text: 'Every goosebump is', start: -ENTER, end: 1.42 },
    { text: 'a tiny muscle', start: 1.46, end: 2.36 },
    { text: 'trying to fluff up', start: 2.39, end: 3.32 },
    { text: "fur you don't have.", start: 3.37, end: 4.85 },
    // mechanism
    { text: 'Each hair on your skin', start: 5.15, end: 6.38 },
    { text: 'has its own muscle.', start: 6.41, end: 7.42 },
    { text: "When you're cold or scared,", start: 7.45, end: 8.82 },
    { text: 'they all pull at once,', start: 8.84, end: 10.25 },
    { text: 'and every hair stands up.', start: 10.27, end: 12.02 },
    // animals ("that works." widened into the neighbouring silence -> 0.80 s)
    { text: 'On a furry animal,', start: 12.33, end: 13.38 },
    { text: 'that works.', start: 13.40, end: 14.21 },
    { text: 'Raised fur traps', start: 14.22, end: 15.30 },
    { text: 'a layer of warm air,', start: 15.33, end: 16.69 },
    { text: 'and makes a scared cat', start: 16.70, end: 18.16 },
    { text: 'look bigger.', start: 18.21, end: 19.05 },
    // data
    { text: 'And you kept the hardware.', start: 19.37, end: 20.75 },
    { text: 'You have roughly as many', start: 20.91, end: 22.18 },
    { text: 'hair follicles as a chimpanzee.', start: 22.22, end: 24.14 },
    { text: 'Your hairs are just', start: 24.28, end: 25.31 },
    { text: 'too fine to notice.', start: 25.33, end: 26.70 },
    // deep time
    { text: 'Your ancestors lost', start: 27.01, end: 28.42 },
    { text: 'their thick fur.', start: 28.46, end: 29.50 },
    { text: 'But the reflex is far older,', start: 29.61, end: 31.50 },
    { text: 'inherited from furry mammals', start: 31.55, end: 33.20 },
    { text: 'over a hundred and fifty', start: 33.25, end: 34.57 },
    { text: 'million years ago.', start: 34.62, end: 35.88 },
    // ending
    { text: 'So when a song', start: 36.18, end: 36.99 },
    { text: 'gives you chills,', start: 37.02, end: 37.90 },
    { text: 'your body is still trying', start: 37.96, end: 39.15 },
    { text: 'to puff up a coat', start: 39.16, end: 39.98 },
    { text: "that's long gone.", start: 40.01, end: 41.30 },
    // signature — the card itself carries "Your body is full of leftovers."
    { text: 'This was one.', start: 43.60, end: 44.52 },
    { text: 'Follow for more.', start: 44.61, end: 45.95 },
  ];

  const CONFIG = {
    meta: { id: 'leftovers-02-goosebumps', title: 'Your Goosebumps Are Ghost Fur', series: "Evolution's Leftovers", episode: EPISODE },
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    scene: { background: 0x0b0f14, fov: 45, ambientColor: 0x1a2233, ambientIntensity: 0.4, lights: [], starfield: { seed: 7, layers: [] } },
    bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 },
    bodies: [],
    bursts: [],
    camera: { keyframes: () => [{ t: 0, pos: [0, 0, 100], look: [0, 0, 0] }, { t: 60, pos: [0, 0, 100.1], look: [0, 0, 0] }] },
    tweens: () => [],

    overlays: (B) => [
      // SHOT 1a — real skin (Pexels 7477915), 0 -> ~1.8 s, slow push-in. No
      // bumps are ever composited onto this footage.
      { type: 'photoPanel', start: 0, end: 1.85, fade: 0.001,
        src: 'assets/broll/leftovers-02-skin-hook.webm', fullBleed: true, vignette: 0.25, loop: false, videoPushIn: 0.05 },
      // SHOT 1b — dissolve into the illustrated skin surface (same framing,
      // plate tones); bumps rise on "tiny muscle"; it pushes in and hands
      // off to the cross-section
      { type: 'goosebumpSurface', series: SERIES, start: 1.3, end: 5.6, fadeIn: 0.5,
        riseAt: TINY_AT + 0.3, riseDur: 1.1, push: [1.04, 1.12], exitAt: 4.9, exitDur: 0.65 },
      { type: 'seriesHookTitle', series: SERIES, start: 0, end: B.hook.end + 0.2,
        lines: ['GOOSEBUMPS', 'ARE GHOST FUR'], accentWords: ['GHOST', 'FUR'] },

      // SHOTS 2-3 — cross-section: follicles + arrector pili, contraction,
      // fur + trapped air, then the cat puffs up
      {
        type: 'follicleSection', series: SERIES, seed: 7, start: 4.95, end: B.data.start - 0.02, fadeIn: 0.5, fadeOut: 0.3,
        nerveAt: COLD_AT, pullAt: PULL_AT, furAt: FURRY_AT, raiseAt: RAISED_AT, airAt: LAYER_AT,
        catAt: CAT_AT - 0.4, puffAt: BIGGER_AT,
        // [t, camera-space x, y, scale] — continuous drift/push, no static holds
        camera: [
          [4.95, 540, 740, 1.75], [6.3, 520, 900, 1.0], [9.3, 450, 900, 1.07], [11.9, 470, 860, 1.15],
          [12.7, 540, 800, 0.96], [15.4, 520, 760, 1.0], [16.9, 500, 740, 1.04], [19.4, 500, 740, 1.06],
        ],
        labels: [
          { text: 'hair follicle', at: 5.5, end: 12.2, x: 60, y: 470, lx: 140, ly: 486, follicle: 1, part: 'tube' },
          { text: 'arrector pili muscle', at: B.mechanism.start + 1.26, end: 12.2, x: 420, y: 560, lx: 640, ly: 574, follicle: 2, part: 'muscle' },
          { text: 'nerve signal', at: COLD_AT, end: PULL_AT + 0.6, x: 60, y: 1290, lx: 150, ly: 1262, tx: 220, ty: 1160, size: 30, color: '#ffe9b0' },
          { text: 'trapped warm air', at: LAYER_AT + 0.4, end: CAT_AT - 0.45, x: 330, y: 360, lx: 520, ly: 374, tx: 560, ty: 640, color: '#FF6B2C' },
        ],
      },

      // SHOT 4 — YOU vs CHIMP: same follicle density, very different hair
      {
        type: 'follicleCompare', series: SERIES, seed: 5, start: B.data.start - 0.25, end: B.deeptime.start - 0.2, fadeIn: 0.3, fadeOut: 0.3,
        dotsAt: FOLLICLES_AT - 0.2, dotsDur: 0.9, chimpHairAt: CHIMP_AT, youHairAt: HAIRS_AT,
        bars1At: FOLLICLES_AT + 0.8, bars2At: FINE_AT, push: [0.97, 1.12],
      },

      // SHOT 5 — deep time: sweep back along the timeline; callout on the number
      {
        type: 'deepTimeLine', series: SERIES, start: B.deeptime.start - 0.3, end: B.ending.start + 0.25, fadeIn: 0.3, fadeOut: 0.3,
        markers: [{ id: 'you', at: B.deeptime.start - 0.2 }, { id: 'ancestor', at: ANCESTORS_AT + 0.5 }, { id: 'mammal', at: MAMMALS_AT }],
        pan: [[B.deeptime.start - 0.3, 2750], [29.4, 1650], [31.4, 1350], [33.2, 300], [B.ending.start + 0.25, 220]],
      },
      { type: 'seriesCallout', series: SERIES, start: HUNDRED_AT, end: AGO_END + 0.5,
        text: '150,000,000+', sub: 'YEARS', top: 380, size: 100 },

      // SHOT 6 — listening with headphones (Pexels 8005850, Pavel Danilyuk,
      // source 11.3-16.8 s: eyes clearly closed), then the signature
      { type: 'photoPanel', start: B.ending.start - 0.2, end: B.signature.start + 0.22, fade: 0.28,
        src: 'assets/broll/leftovers-02-listening.webm', fullBleed: true, vignette: 0.25, loop: false },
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
    whoosh: [4.85, CAT_AT - 0.45, 19.12, 26.71, 35.98],   // into section, cat, data, timeline, footage
    pop: [TINY_AT + 0.45, TINY_AT + 0.8, TINY_AT + 1.1, PULL_AT],
  };

  global.SR_CONFIG = CONFIG;
})(window);
