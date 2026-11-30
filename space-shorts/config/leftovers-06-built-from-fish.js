/*
 * VIDEO CONFIG — Evolution's Leftovers #6 (series finale): "You Were Built
 * From a Fish" (pharyngeal arches).
 * See PRODUCTION_STANDARDS.md ("Leftovers series template rules", "audio").
 * Structural template: config/leftovers-05-lost-nerve.js.
 *
 * VO — FROZEN script (2026-10-16 brief). Voice "Tony", pinned voiceId
 * 1OaX9RPWpMIJElNXQlIp, same settings as Ep1-5, speed 1.0, gaps 0.35 s.
 * PRONUNCIATION: "pharyngeal" = "fuh-RIN-jee-ul"; only the TTS input
 * spelling may change if needed; on screen it stays "PHARYNGEAL ARCHES".
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN 2026-10-16 — 39.96 s, no trims. "pharyngeal" at 7.60-8.18 s
    // (ElevenLabs STT transcribes it as "pharyngeal"; stress to be confirmed by ear).
    frozen: true,
    frozenSha256: '1cda6b8afd111161eecad36edb079c654af656b6013ed671568cff7709e775e7',
    lines: [
      { beat: 'pre', text: '', holdSeconds: 0.25 },
      { beat: 'hook', text: "About a month into your life, your neck looked a lot like a fish's.", gapAfter: 0.35 },
      { beat: 'mechanism', text: "Every human embryo grows a row of ridges here, called pharyngeal arches. They're the same structures that become gills in a fish.", gapAfter: 0.35 },
      { beat: 'notgills', text: 'You never had working gills. In you, those arches got rebuilt into something else.', gapAfter: 0.35 },
      { beat: 'data', text: 'The first became your jaw, and two tiny bones in your ear. Others became your voice box, and even the odd nerve that runs to it.', gapAfter: 0.35 },
      { beat: 'deeptime', text: 'Fish and humans share this blueprint, from animals that lived over five hundred million years ago.', gapAfter: 0.35 },
      { beat: 'ending', text: "Your body didn't start from scratch. It started from a fish.", gapAfter: 0.35 },
      { beat: 'signature', text: 'Your body is full of leftovers. This was one. Follow for more.', gapAfter: 0, tail: 0.5 },
    ],
  };

  const SERIES = 'leftovers';
  const EPISODE = 6;

  // ---- WORD ANCHORS — real word starts (absolute s) from timing.json ----
  const ROW_AT = 6.06;           // mechanism: "a row of ridges here" -> arches light up on both
  const BECOME_AT = 10.31;       // "become gills in a fish" -> fish arches grow gills
  const NEVER_AT = 12.50;        // notgills: "never had working gills"
  const REBUILT_AT = 15.45;      // "rebuilt into something else" -> shimmer / reshape
  const JAW_AT = 18.76;          // data: "your jaw"
  const TWOBONES_AT = 19.63;     // "two tiny bones in your ear"
  const VOICEBOX_AT = 22.57;     // "Others became your voice box"
  const ODD_AT = 24.22;          // "the odd nerve that runs to it" (-26.01)
  const SHARE_AT = 27.45;        // deeptime: "share this blueprint"
  const ANIMALS_AT = 28.86;      // "from animals that lived"
  const OVER_AT = 29.89;         // "over five hundred million years ago"

  const ENTER = 0.32;            // rig/captions.js pop-in: first chunk settled on frame 0
  // Caption chunks: natural phrases + real word timings (Leftovers rules:
  // inset 141 -> <= 2 lines, every line <= x 883, each chunk >= ~0.8 s).
  const WORD_CAPTIONS = [
    // hook
    { text: 'About a month into your life,', start: -ENTER, end: 1.74 },
    { text: 'your neck looked a lot', start: 1.81, end: 2.99 },
    { text: "like a fish's.", start: 3.00, end: 3.88 },
    // mechanism
    { text: 'Every human embryo', start: 4.18, end: 5.40 },
    { text: 'grows a row of ridges here,', start: 5.43, end: 7.13 },
    { text: 'called pharyngeal arches.', start: 7.16, end: 8.78 },
    { text: "They're the same structures", start: 8.81, end: 10.08 },
    { text: 'that become gills in a fish.', start: 10.11, end: 11.98 },
    // not gills
    { text: 'You never had working gills.', start: 12.28, end: 13.83 },
    { text: 'In you, those arches', start: 13.85, end: 15.18 },
    { text: 'got rebuilt into something else.', start: 15.20, end: 17.16 },
    // data
    { text: 'The first became your jaw,', start: 17.46, end: 19.24 },
    { text: 'and two tiny bones in your ear.', start: 19.27, end: 21.39 },
    { text: 'Others became your voice box,', start: 21.49, end: 23.35 },
    { text: 'and even the odd nerve', start: 23.38, end: 24.91 },
    { text: 'that runs to it.', start: 24.93, end: 26.06 },
    // deep time
    // (re-chunked: 'Fish and humans share this blueprint,' wrapped to 3 lines)
    { text: 'Fish and humans', start: 26.36, end: 27.40 },
    { text: 'share this blueprint,', start: 27.45, end: 28.56 },
    { text: 'from animals that lived', start: 28.59, end: 29.86 },
    { text: 'over five hundred million years ago.', start: 29.89, end: 31.93 },
    // ending
    { text: "Your body didn't start from scratch.", start: 32.23, end: 34.11 },
    { text: 'It started from a fish.', start: 34.18, end: 35.44 },
    // signature — the card itself carries "Your body is full of leftovers."
    { text: 'This was one.', start: 37.46, end: 38.27 },
    { text: 'Follow for more.', start: 38.38, end: 39.70 },
  ];

  const CONFIG = {
    meta: { id: 'leftovers-06-built-from-fish', title: 'You Were Built From a Fish', series: "Evolution's Leftovers", episode: EPISODE },
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    scene: { background: 0x0b0f14, fov: 45, ambientColor: 0x1a2233, ambientIntensity: 0.4, lights: [], starfield: { seed: 7, layers: [] } },
    bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 },
    bodies: [],
    bursts: [],
    camera: { keyframes: () => [{ t: 0, pos: [0, 0, 100], look: [0, 0, 0] }, { t: 60, pos: [0, 0, 100.1], look: [0, 0, 0] }] },
    tweens: () => [],

    overlays: (B) => [
      // SHOT 1 — HOOK: fish in side view, gill cover in view (Pexels 35356749,
      // from 4.5 s), slow push toward the gills. photoPanel fades OUTSIDE
      // [start, end]: start 0 = full on frame 0; end 3.2 + fade 0.8 = dissolve
      // 3.2 -> 4.0 s, across "...like a fish's".
      { type: 'photoPanel', start: 0, end: 3.2, fade: 0.8,
        src: 'assets/broll/leftovers-06-fish.webm', fullBleed: true, vignette: 0.2, loop: false, videoPushIn: 0.12,
        bottomShade: 0.4 },   // light gravel under the caption band
      { type: 'seriesHookTitle', series: SERIES, start: 0, end: 3.9,
        lines: ['YOU WERE BUILT', 'FROM A FISH'], accentWords: ['FISH'] },

      // SHOTS 2-3 — line-art embryos: arches lit on both; gills only on the fish;
      // then focus on YOU ("no working gills"), arches shimmer -> Shot 4
      {
        type: 'archEmbryos', series: SERIES, start: 3.2, end: B.data.start - 0.05, fadeIn: 0.8, fadeOut: 0.35,
        labelsAt: 4.0, archAt: ROW_AT, gillAt: BECOME_AT, focusAt: B.notgills.start - 0.2, noGillAt: NEVER_AT, rebuildAt: REBUILT_AT,
        // visible drift + push throughout (no near-static holds)
        camera: [[3.2, 545, 820, 0.92], [6.0, 560, 800, 1.02], [8.6, 500, 790, 1.13], [11.9, 590, 800, 1.06], [13.0, 300, 790, 1.5], [15.2, 340, 770, 1.68], [17.4, 280, 790, 1.82]],
      },

      // SHOT 4 — what the arches became (first arch: jaw + hammer + anvil;
      // lower arches: voice box + its nerve). No arch numbers.
      {
        type: 'archMap', series: SERIES, start: B.data.start - 0.3, end: B.deeptime.start - 0.1, fadeIn: 0.4, fadeOut: 0.3,
        jawAt: JAW_AT, earAt: TWOBONES_AT, larynxAt: VOICEBOX_AT, nerveLabelAt: ODD_AT + 0.1,
        // [t, frac]: down the neck into the chest, under the arch, back up to the voice box
        // brainstem -> down (fast) -> loop under the arch -> up to the voice box, done by 25.5 s
        nerveDraw: [[ODD_AT, 0], [24.75, 0.52], [25.05, 0.7], [25.45, 1.0]],
      },

      // SHOT 5 — shared blueprint: branching tree from a common ancestor
      {
        type: 'blueprintTree', series: SERIES, start: B.deeptime.start - 0.25, end: B.ending.start - 0.1, fadeIn: 0.35, fadeOut: 0.3,
        growAt: 26.3, growEnd: 27.6, tipsAt: SHARE_AT, rootLabelAt: ANIMALS_AT,
        camera: [[26.1, 540, 1120, 1.6], [27.0, 540, 1080, 1.45], [28.4, 540, 900, 1.0], [32.2, 540, 880, 0.95]],
      },
      { type: 'seriesCallout', series: SERIES, start: OVER_AT, end: B.ending.start - 0.15,
        text: '500,000,000+', sub: 'YEARS', top: 380, size: 100 },

      // SHOT 6 — a child watching a fish at the aquarium (Pexels 8837925), then
      // the signature. Fade-in lands before start; fade-out after end, under the card.
      { type: 'photoPanel', start: B.ending.start - 0.15, end: B.signature.start + 0.22, fade: 0.28,
        src: 'assets/broll/leftovers-06-aquarium.webm', fullBleed: true, vignette: 0.2, loop: false, videoPushIn: 0.05,
        bottomShade: 0.3 },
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
    whoosh: [3.2, 17.16, 26.1, 31.93],               // fish->embryos, map, tree, footage
    tick: [ROW_AT, REBUILT_AT],                      // arches light up; arches reshape
  };

  global.SR_CONFIG = CONFIG;
})(window);
