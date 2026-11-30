/*
 * VIDEO CONFIG — Evolution's Leftovers #3: "You'd Die Without Fruit. Your
 * Dog Wouldn't." (the broken GULO gene / vitamin C).
 * See PRODUCTION_STANDARDS.md ("Leftovers series template rules", "audio").
 * Structural template: config/leftovers-02-goosebumps.js.
 *
 * VO — FROZEN script (2026-10-13 brief). Voice "Tony", pinned voiceId
 * 1OaX9RPWpMIJElNXQlIp, same settings as Ep1/Ep2, speed 1.0, gaps 0.35 s.
 * PRONUNCIATION: "G-U-L-O" must be four spoken letters; the TTS input may
 * differ from the script ONLY in spacing/punctuation of that token (see
 * vo.lines mechanism). On-screen spelling stays "GULO".
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN 2026-10-13 — 40.98 s, no trims. "G-U-L-O" spoken as four letters
    // (8.66-9.81 s on the timeline; ElevenLabs STT transcribes it as "GULO.").
    frozen: true,
    frozenSha256: '44213069b2e20abccd8f7f5dd982e7422c50911cf8964b76d87b2a8fcd7f5168',
    lines: [
      { beat: 'pre', text: '', holdSeconds: 0.25 },
      { beat: 'hook', text: "Your dog makes its own vitamin C. You can't, because of a mistake in your DNA.", gapAfter: 0.35 },
      { beat: 'mechanism', text: "Most mammals build vitamin C with a gene called G-U-L-O. Yours is broken. It's still in your DNA, just missing pieces.", gapAfter: 0.35 },
      { beat: 'data', text: "Dogs, cats and goats still make their own. Humans, monkeys and guinea pigs can't.", gapAfter: 0.35 },
      { beat: 'deeptime', text: 'Sixty million years ago, our fruit-eating ancestors never noticed. Fruit covered it, so the broken gene got passed down.', gapAfter: 0.35 },
      { beat: 'stakes', text: 'Go without vitamin C for a couple of months, and you get scurvy. It killed sailors for centuries.', gapAfter: 0.35 },
      { beat: 'ending', text: "That's why you need fruit, and your dog doesn't.", gapAfter: 0.35 },
      { beat: 'signature', text: 'Your body is full of leftovers. This was one. Follow for more.', gapAfter: 0, tail: 0.5 },
    ],
  };

  const SERIES = 'leftovers';
  const EPISODE = 3;

  // ---- WORD ANCHORS — real word starts (absolute s) from timing.json ----
  const MISTAKE_AT = 3.73;       // hook: "a mistake in your DNA" -> push/dissolve into the DNA
  const BUILD_AT = 6.39;         // mechanism: "build vitamin C" -> pathway strip
  const GULO_AT = 8.66;          // "G-U-L-O" (8.66-9.98) -> gene highlight + label
  const BROKEN_AT = 10.10;       // "Yours is broken." -> chunks drop out, label "— broken", pathway ✕
  const DOGS_AT = 14.46, CATS_AT = 14.96, GOATS_AT = 15.50;
  const HUMANS_AT = 17.05, MONKEYS_AT = 17.55, GUINEA_AT = 18.06;
  const SIXTY_AT = 19.55;        // deeptime: "Sixty million years ago" -> ~60,000,000 callout
  const FRUITEATING_AT = 21.52;  // "fruit-eating ancestors" -> primate marker
  const COVERED_AT = 23.66;      // "Fruit covered it, so the broken gene got passed down"
  const COUPLE_AT = 28.62;       // stakes: "a couple of months" -> months bar
  const SCURVY_AT = 29.93;       // "scurvy" -> label

  const ENTER = 0.32;            // rig/captions.js pop-in: first chunk settled on frame 0
  // Caption chunks: natural phrases + real word timings (Leftovers rules:
  // inset 141 -> <= 2 lines, every line <= x 883, each chunk >= ~0.8 s).
  // "You can't," alone would be 0.69 s -> kept with its phrase. On screen the
  // gene is spelled "GULO" (the TTS input is "G-U-L-O").
  const WORD_CAPTIONS = [
    // hook
    { text: 'Your dog makes', start: -ENTER, end: 1.10 },
    { text: 'its own vitamin C.', start: 1.13, end: 2.30 },
    { text: "You can't, because", start: 2.36, end: 3.52 },
    { text: 'of a mistake in your DNA.', start: 3.54, end: 5.27 },
    // mechanism
    { text: 'Most mammals build', start: 5.57, end: 6.62 },
    { text: 'vitamin C with a gene', start: 6.66, end: 8.20 },
    { text: 'called GULO.', start: 8.23, end: 10.02 },
    { text: 'Yours is broken.', start: 10.10, end: 11.15 },
    { text: "It's still in your DNA,", start: 11.18, end: 12.60 },
    { text: 'just missing pieces.', start: 12.67, end: 14.15 },
    // data
    { text: 'Dogs, cats and goats', start: 14.46, end: 15.85 },
    { text: 'still make their own.', start: 15.93, end: 16.98 },
    { text: 'Humans, monkeys', start: 17.05, end: 17.91 },
    { text: "and guinea pigs can't.", start: 17.93, end: 19.25 },
    // deep time
    { text: 'Sixty million years ago,', start: 19.55, end: 21.15 },
    { text: 'our fruit-eating ancestors', start: 21.26, end: 22.68 },
    { text: 'never noticed.', start: 22.73, end: 23.55 },
    { text: 'Fruit covered it,', start: 23.66, end: 24.53 },
    { text: 'so the broken gene', start: 24.55, end: 25.62 },
    { text: 'got passed down.', start: 25.63, end: 26.85 },
    // stakes
    { text: 'Go without vitamin C', start: 27.15, end: 28.22 },
    { text: 'for a couple of months,', start: 28.38, end: 29.37 },
    { text: 'and you get scurvy.', start: 29.39, end: 30.47 },
    { text: 'It killed sailors', start: 30.54, end: 31.53 },
    { text: 'for centuries.', start: 31.56, end: 32.55 },
    // ending
    { text: "That's why you need fruit,", start: 32.84, end: 34.34 },
    { text: "and your dog doesn't.", start: 34.38, end: 36.14 },
    // signature — the card itself carries "Your body is full of leftovers."
    // ("This was one." widened into the neighbouring silence -> 0.87 s)
    { text: 'This was one.', start: 38.38, end: 39.25 },
    { text: 'Follow for more.', start: 39.34, end: 40.70 },
  ];

  const CONFIG = {
    meta: { id: 'leftovers-03-vitamin-c', title: "You'd Die Without Fruit. Your Dog Wouldn't.", series: "Evolution's Leftovers", episode: EPISODE },
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    scene: { background: 0x0b0f14, fov: 45, ambientColor: 0x1a2233, ambientIntensity: 0.4, lights: [], starfield: { seed: 7, layers: [] } },
    bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 },

    // SHOT 2 — the DNA helix (axis +y, 0..220); GULO = rungs 140..172
    bodies: (B) => [
      {
        id: 'dna', kind: 'dnaHelix', series: SERIES, seed: 3, start: MISTAKE_AT + 0.3, end: B.data.start + 0.3,
        length: 220, gene: [140, 172], geneAt: GULO_AT, breakAt: BROKEN_AT, dropFrac: 0.45,
        label: 'GULO', brokenLabel: 'GULO — broken', labelDx: 120,
        pathway: { at: BUILD_AT, steps: ['glucose', '…', 'vitamin C'], top: 300 },
      },
    ],
    bursts: [],
    // camera travels UP the helix to the gene, pushes in on "broken", then
    // orbits slowly while the gaps read. (Covered by the dog plate before ~4.6 s.)
    camera: {
      keyframes: () => [
        { t: 0, pos: [0, 12, 34], look: [0, 18, 0] },
        { t: 4.2, pos: [0, 14, 44], look: [0, 20, 0] },
        { t: 5.6, pos: [6, 42, 44], look: [0, 50, 0] },
        { t: 7.4, pos: [12, 100, 46], look: [0, 108, 0] },
        { t: 9.0, pos: [18, 150, 50], look: [0, 156, 0] },
        { t: 10.3, pos: [15, 156, 42], look: [0, 156, 0] },
        { t: 12.2, pos: [-8, 158, 43], look: [0, 156, 0] },
        { t: 14.3, pos: [-26, 154, 37], look: [0, 156, 0] },
        { t: 14.9, pos: [-28, 153, 37], look: [0, 156, 0] },
        { t: 60, pos: [-28.1, 153, 37], look: [0, 156, 0] },
      ],
    },
    tweens: () => [],

    overlays: (B) => [
      // SHOT 1 — HOOK: happy dog (Pexels 32309993) + series title. Starts
      // 0.8 s early so its fade (0.8 s) is only used on the way OUT: the
      // plate dissolves into the DNA scene around "...your DNA".
      { type: 'photoPanel', start: -0.8, end: 5.45, fade: 0.8,
        src: 'assets/broll/leftovers-03-dog.webm', fullBleed: true, vignette: 0.2, loop: false, videoPushIn: 0.08,
        bottomShade: 0.55 },   // white dog under the caption band -> soft footage gradient (Leftovers caption-contrast rule)
      { type: 'seriesHookTitle', series: SERIES, start: 0, end: B.hook.end + 0.2,
        lines: ["YOU CAN'T MAKE", 'VITAMIN C'], accentWords: ["CAN'T"] },

      // SHOT 3 — who still makes it / who can't (exactly the scripted animals)
      {
        type: 'animalGrid', series: SERIES, start: B.data.start - 0.25, end: B.deeptime.start - 0.25, fadeIn: 0.3, fadeOut: 0.3,
        left: [{ id: 'dog', at: DOGS_AT }, { id: 'cat', at: CATS_AT }, { id: 'goat', at: GOATS_AT }],
        right: [{ id: 'human', at: HUMANS_AT }, { id: 'monkey', at: MONKEYS_AT }, { id: 'guineapig', at: GUINEA_AT }],
        rightHeaderAt: HUMANS_AT - 0.1, push: [1, 1.06],
      },

      // SHOT 4 — deep time: sweep back to a fruit-eating early primate, then
      // carry the broken gene forward ("passed down")
      {
        type: 'deepTimeLine', series: SERIES, start: B.deeptime.start - 0.3, end: B.stakes.start - 0.15, fadeIn: 0.3, fadeOut: 0.3,
        markers: [{ id: 'you', at: B.deeptime.start - 0.2 }, { id: 'primate', at: FRUITEATING_AT }],
        labels: { primate: ['FRUIT-EATING', 'ANCESTORS'] },
        pan: [[B.deeptime.start - 0.3, 2750], [21.6, 330], [COVERED_AT, 400], [26.6, 2600], [B.stakes.start, 2650]],
        carry: { text: 'broken GULO', from: 330, to: 2600, at: COVERED_AT, dur: 2.95 },
      },
      { type: 'seriesCallout', series: SERIES, start: SIXTY_AT, end: 22.6,
        text: '~60,000,000', sub: 'YEARS', top: 380, size: 100 },

      // SHOT 5 — stakes: stylised, non-graphic voyage + months bar
      { type: 'scurvyVoyage', series: SERIES, start: B.stakes.start - 0.25, end: B.ending.start - 0.1, fadeIn: 0.3, fadeOut: 0.3,
        fillAt: COUPLE_AT - 0.1, fillDur: 1.0, fillTo: 2, labelAt: SCURVY_AT },

      // SHOT 6 — hands peeling an orange (Pexels 3201184), then the signature
      { type: 'photoPanel', start: B.ending.start - 0.3, end: B.signature.start + 0.22, fade: 0.28,
        src: 'assets/broll/leftovers-03-orange.webm', fullBleed: true, vignette: 0.2, loop: false, videoPushIn: 0.05,
        bottomShade: 0.45 },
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
    whoosh: [4.45, 14.21, 19.25, 26.9, 32.54],   // dog->DNA, grid, timeline, ship, orange
    pop: [BROKEN_AT + 0.05],                     // the gene breaking
  };

  global.SR_CONFIG = CONFIG;
})(window);
