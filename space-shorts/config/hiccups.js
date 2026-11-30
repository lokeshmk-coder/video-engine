/*
 * VIDEO CONFIG — "Your hiccups might be older than the dinosaurs".
 * See PRODUCTION_STANDARDS.md. Structural template: config/yawn.js (Tony
 * voice, word-synced caption chunks, padAudioToFrames loop).
 *
 * Design driver (analytics): frame 0 must be high-contrast, non-stock-
 * looking, with sound in the first 0.3 s, no fade-in, no face, caption on
 * frame 0 — and the runtime leans on rig-built visuals over stock. Rig
 * share: B2–B4a + B6 (rig/nerve-path.js) ≈ 17 s of 33.8 s.
 *
 * Every word-sync constant below is read off this take's real ElevenLabs
 * alignment (timing.json lines[].alignment). VO generated 2026-10-05.
 *
 * FRAME 0 / LOOP: frame 0 = the B&W T. rex skull at Ken Burns scale 1.0,
 * "HIC!" at its impact pose (rig/slam-word.js) and the first caption
 * chunk already settled (cue starts at -ENTER). SFX: thud + hic on
 * frame 0 (sfx.mjs, leading silence trimmed). The 3-frame camera shake
 * (CONFIG.shakes) runs on frames 1–3, never on frame 0. The last frame
 * renders as t = 0 via CONFIG.loopFrame, so it is pixel-identical to
 * frame 0 by construction; padAudioToFrames keeps that frame in the mp4.
 *
 * Stock (assets/hiccups/CREDITS.md):
 *   assets/hiccups/trex-skull.jpg      Pexels photo 35868273, centre 9:16 crop
 *   assets/broll/hiccups-gills.webm    Pexels 5548300, 0–2.6 s
 *   assets/broll/hiccups-tadpoles.webm Pixabay 35103, 1.0–8.1 s
 *   assets/broll/hiccups-glass.webm    Pexels 6446182, 4.6–8.2 s (native 9:16)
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
    // FROZEN — sha256(audio/hiccups/vo.wav) BEFORE scripts/sfx.mjs mixes cues
    // in (sfx.mjs keeps that pristine take as vo.wav.orig).
    frozen: true,
    frozenSha256: '3253cf082cc1943cfbe3c8238290e776c748f31d0d8a49f508b4dab759e3ee30',
    lines: [
      // 0.35 s lead-in: the thud + hic + HIC! slam own frame 0, Tony comes in after
      { beat: 'pre', text: '', holdSeconds: 0.35 },
      { beat: 'hook', text: 'Your hiccups might be older than the dinosaurs.', gapAfter: 0.6 },
      { beat: 'what', text: 'A hiccup: your diaphragm jerks, your throat snaps shut. Hic.', gapAfter: 0.6 },
      { beat: 'nerve', text: 'The nerves behind it start in your neck, then take a weird detour down to your chest.', gapAfter: 0.5 },
      { beat: 'fish', text: 'Because in your fish ancestors, breathing happened at the gills, right by the head.', gapAfter: 0.6 },
      { beat: 'tadpole', text: 'Tadpoles still do the move: pump water over the gills, throat shut so none reaches the lungs.', gapAfter: 0.7 },
      { beat: 'idea', text: 'One leading idea? Your hiccup is that reflex, still running.', gapAfter: 0.8 },
      { beat: 'cta', text: "So what's your hiccup cure? Drop it below.", gapAfter: 0, tail: 1.2 },
    ],
  };

  const FPS = 30;
  const FRAMES = 1015;                        // timing.json duration 33.8177 s
  const LAST_FRAME_T = (FRAMES - 1) / FPS;    // 33.8 — renders as t = 0
  const ENTER = 0.32;                         // rig/captions.js pop-in

  // ---- WORD ANCHORS — real word starts (absolute s) from timing.json ----
  const JERKS_AT = 5.29;      // what: "...diaphragm jerks,"
  const SNAPS_AT = 6.38;      // what: "...throat snaps shut."
  const HIC_AT = 7.07;        // what: "Hic."
  const NECK_AT = 9.91;       // nerve: "...in your neck,"
  const CHEST_AT = 12.43;     // nerve: "...down to your chest."
  const B3_HIC = 13.10;       // after "chest." (ends 13.07), before B4 (13.57)
  const FISH_AT = 14.23;      // fish: "...your fish ancestors,"
  const BREATHING_AT = 15.26; // fish: "breathing happened at the gills"
  const GILLS_AT = 16.32;     // fish: "...at the gills," -> cut to real gills
  const HICCUP_AT = 26.81;    // idea: "Your hiccup is that reflex"
  const REFLEX_AT = 27.91;    // idea: "...reflex,"
  const B6_HIC = 29.65;       // after "still running." (ends 29.59)

  // ---- BEAT CUTS (timing.json beats) ----
  const B2 = 3.7364, B3 = 8.2374, B4 = 13.5671, B5 = 18.7183, B6 = 25.6412, B7 = 30.3886;

  // ---- CAPTIONS — word-synced chunks on phrase boundaries. The first
  // starts at -ENTER so it is fully settled on frame 0; starts right at a
  // hard cut get +0.12 s so the pop lands on a settled frame. ----
  const WORD_CAPTIONS = [
    // hook
    { text: 'Your hiccups might be', start: -ENTER, end: 1.55 },
    { text: 'older than the dinosaurs.', start: 1.59, end: B2 - 0.05 },
    // what
    { text: 'A hiccup:', start: B2 + 0.12, end: 4.42 },
    { text: 'your diaphragm jerks,', start: 4.48, end: 5.80 },
    { text: 'your throat snaps shut.', start: 5.84, end: 7.03 },
    { text: 'Hic.', start: 7.07, end: 7.95, accent: '#ffe066' },
    // nerve
    { text: 'The nerves behind it', start: B3 + 0.12, end: 9.29 },
    { text: 'start in your neck,', start: 9.33, end: 10.24 },
    { text: 'then take a weird detour', start: 10.27, end: 11.85 },
    { text: 'down to your chest.', start: 11.89, end: 13.35 },
    // fish
    { text: 'Because in your', start: B4 + 0.12, end: 14.20 },
    { text: 'fish ancestors,', start: FISH_AT, end: 15.22 },
    { text: 'breathing happened', start: 15.26, end: 16.09 },
    { text: 'at the gills,', start: 16.11, end: 16.92 },
    { text: 'right by the head.', start: 16.98, end: 18.45 },
    // tadpole
    { text: 'Tadpoles still do the move:', start: B5 + 0.12, end: 20.62 },
    { text: 'pump water over the gills,', start: 20.67, end: 22.17 },
    { text: 'throat shut', start: 22.21, end: 22.93 },
    { text: 'so none reaches the lungs.', start: 22.97, end: 25.35 },
    // idea
    { text: 'One leading idea?', start: B6 + 0.12, end: 26.72 },
    { text: 'Your hiccup is that reflex,', start: 26.81, end: 28.58 },
    { text: 'still running.', start: 28.64, end: 30.05 },
    // cta — clears well before the loop frame
    { text: "So what's your hiccup cure?", start: B7 + 0.12, end: 31.62 },
    { text: 'Drop it below.', start: 31.68, end: 33.45 },
  ];

  const CONFIG = {
    meta: { id: 'hiccups', title: 'Your Hiccups Might Be Older Than the Dinosaurs', series: 'Science Shorts' },
    render: { width: 1080, height: 1920, fps: FPS },
    vo: VO,
    padAudioToFrames: true,
    loopFrame: { at: LAST_FRAME_T, to: 0 },
    // impact on frame 0; frames 1–3 jolt, decaying
    shakes: [{ at: 0, offsets: [[16, -12], [-11, 9], [5, -4]] }],

    // dark scene behind the diagram cards; footage beats are opaque panels
    scene: {
      background: 0x03040a,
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
      keyframes: (B) => [
        { t: 0, pos: [0, 0, 100], look: [0, 0, 0] },
        { t: 40, pos: [0, 0, 100.1], look: [0, 0, 0] },
      ],
    },
    tweens: () => [],

    overlays: () => [
      // B1 — B&W T. rex skull, push-in 1.00 -> 1.08 across B1 starting ON frame 0
      { type: 'photoPanel', start: 0, end: B2, fade: 0.001, src: 'assets/hiccups/trex-skull.jpg',
        fullBleed: true, kenBurns: 0.08, vignette: 0.3 },
      // B2–B4a — human hiccup machinery, nerve draw, morph to fish
      {
        type: 'nervePathDiagram', start: B2, end: GILLS_AT, fade: 0.04, top: '13%',
        jerks: [
          { at: JERKS_AT, glottis: false, hic: false },   // "jerks"
          HIC_AT,                                          // "Hic."
          B3_HIC,                                          // nerve arrives -> hiccup
        ],
        snaps: [SNAPS_AT],                                 // "snaps shut"
        nerveAt: NECK_AT, drawDur: CHEST_AT - NECK_AT,     // neck -> chest, arriving on "chest"
        morphs: [{ at: FISH_AT, to: 1, dur: 0.9 }],
        titles: [
          { at: B2, text: 'ANATOMY OF A HICCUP' },
          { at: B3, text: 'THE NERVE STARTS IN YOUR NECK', color: '#ffe066' },
          { at: FISH_AT, text: 'IN YOUR FISH ANCESTORS', color: '#6fd8ff' },
          { at: BREATHING_AT, text: 'BREATHING AT THE GILLS', color: '#6fd8ff' },
        ],
      },
      // B4b — real gills: the gill cover right behind the head
      { type: 'photoPanel', start: GILLS_AT, end: B5, fade: 0.04, src: 'assets/broll/hiccups-gills.webm',
        fullBleed: true, vignette: 0.25, loop: false },
      // B5 — tadpole macro
      { type: 'photoPanel', start: B5, end: B6, fade: 0.04, src: 'assets/broll/hiccups-tadpoles.webm',
        fullBleed: true, vignette: 0.25, loop: false },
      // B6 — fish -> human: the nerve stretches back out, same reflex fires
      {
        type: 'nervePathDiagram', start: B6, end: B7, fade: 0.04, top: '13%',
        nerveAt: B6 - 5, drawDur: 0.5,
        morphs: [{ at: B6 - 2, to: 1, dur: 0.01 }, { at: HICCUP_AT, to: 0, dur: 1.0 }],
        jerks: [{ at: REFLEX_AT, hic: false }, B6_HIC],
        titles: [
          { at: B6, text: 'ONE LEADING IDEA', color: '#6fd8ff' },
          { at: HICCUP_AT, text: 'SAME REFLEX, STILL RUNNING', color: '#ffe066' },
        ],
      },
      // B7 — the cure: a glass of water
      { type: 'photoPanel', start: B7, end: LAST_FRAME_T + 1, fade: 0.04, src: 'assets/broll/hiccups-glass.webm',
        fullBleed: true, vignette: 0.25, loop: false },
      // frame-0 "HIC!" slam, paints over the skull
      { type: 'slamWord', start: 0, end: 1.35, at: 0, text: 'HIC!', size: 225, center: '42%', fade: 0.25 },
    ],

    captions: {
      opts: { size: 39, bottom: '10%' },
      cues: () => WORD_CAPTIONS,
    },
  };

  // exposed for the SFX step
  CONFIG.sfxCues = {
    thud: [0], hic: [0, HIC_AT + 0.035, B3_HIC + 0.035, B6_HIC + 0.035],
    bubbles: [GILLS_AT + 0.05, B5 + 0.1, 20.67, 22.6],
  };

  global.SR_CONFIG = CONFIG;
})(window);
