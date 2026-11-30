/*
 * VIDEO CONFIG — "Try Not to Yawn" (contagious yawning). See
 * PRODUCTION_STANDARDS.md. Structural template: why-cant-you-tickle-yourself.js
 * (hybrid: full-bleed real footage via rig/photo-panel.js + rig/brain-scene.js
 * for the mechanism beat).
 *
 * VO IS FROZEN as of the take in config/yawn.timing.json + audio/yawn/vo.wav
 * (trimmed script, review pass 2; gaps re-laid out with
 * `tts.mjs --force-tts --reuse-clips`, no re-synthesis). Every word-sync
 * constant below is read off that take's real ElevenLabs alignment
 * (timing.json lines[].alignment). Do not re-run `npm run tts` without
 * re-deriving them — tts.mjs refuses without --force-tts.
 *
 * LOOP: the last rendered frame is pixel-identical to frame 0. Both show
 * frame 0 of assets/broll/yawn-hook.webm (see the loop-frame overlay), the
 * B7 clip (yawn-loop-end.webm) is the 124 source frames immediately before
 * it on the same 30 fps grid, and neither frame carries a caption or the
 * counter. padAudioToFrames keeps that last frame in the mp4.
 *
 * Footage (Pexels, no attribution required — assets/yawn/CREDITS.md),
 * all pre-cropped to 1080x1920 VP9 (Chromium has no H.264 decoder):
 *   yawn-hook.webm / yawn-loop-end.webm  Pexels 6753380, 30fps frames 279..439 / 155..278
 *   yawn-office.webm                     Pexels 6032135, 0-5.8s slowed 1.3x (cut before the hand rises)
 *   yawn-dog.webm                        Pexels 9997807, 3.0-5.9s
 *   yawn-studio.webm                     Pexels 4867379, 0.74-1.74s (ends before her hand enters)
 *   yawn-family.webm                     Pexels 6321588, 3.0-9.9s
 *   yawn-child.webm                      Pexels 6156497, 3.0-9.9s
 *   assets/yawn/chimp-yawn.jpg           Pexels photo 36554226, 9:16 crop
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp, same provider/model/
 * voiceSettings as the other one-offs.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    wordTimestamps: true,
    // FROZEN — sha256(audio/yawn/vo.wav) BEFORE scripts/sfx.mjs mixes cues in
    // (sfx.mjs keeps that pristine take as vo.wav.orig).
    frozen: true,
    frozenSha256: 'a6efaa8fbe77f6428b12f509c43961d32455a508fff7d6700a9be95e76325835',
    // trimmed script approved in review pass 2 — one line per beat, verbatim
    lines: [
      { beat: 'hook', text: "Don't yawn. Try not to, for the next thirty seconds.", gapAfter: 0.6 },
      { beat: 'catch', text: 'Too late? About half of adults catch a yawn just by seeing one. Some, just by reading the word.', gapAfter: 0.8 },
      { beat: 'animals', text: 'Chimps catch yawns too. And maybe your dog.', gapAfter: 1.2 },
      { beat: 'why', text: 'Why yawn at all? One idea: a big gulp of air cools your brain.', gapAfter: 0.8 },
      { beat: 'closest', text: 'You catch them fastest from family. Then friends. Strangers last.', gapAfter: 0.7 },
      { beat: 'toddlers', text: 'Toddlers barely catch them at all.', gapAfter: 0.9 },
      { beat: 'cta', text: 'So... how many did you get? Comment your count.', gapAfter: 0, tail: 1.4 },
    ],
  };

  const FPS = 30;
  const DURATION = 34.3105;                   // timing.json duration (1029 frames)
  const LAST_FRAME_T = (1029 - 1) / FPS;      // 34.2667 — the frame that must equal frame 0

  // ---- WORD ANCHORS — real word starts (absolute seconds) from timing.json ----
  const READING_WORD_AT = 10.21;  // catch: "...reading the word."
  const CHIMP_YAWNS_AT = 12.49;   // animals: "Chimps catch yawns"
  const AND_MAYBE_AT = 13.28;     // animals: "And maybe your dog." — chimp still -> dog clip
  const GULP_AT = 18.80;          // why: "a big gulp of air"
  const FAMILY_AT = 23.02;        // closest: "...from family."
  const FRIENDS_AT = 24.04;       // closest: "Then friends."
  const STRANGERS_AT = 24.90;     // closest: "Strangers last."

  // ---- PANEL WINDOWS ----
  const B2_START = 4.3616;        // B.catch.start
  const B4_START = 15.8819;       // B.why.start
  const STUDIO_END = B4_START + 1.0;  // 1 s studio yawn, then the brain
  const B7_START = 30.1241;       // B.cta.start

  // ---- COUNTER — each increment on a real yawn peak on screen ----
  const YAWN_PEAKS = [
    0 + (10.3 - 9.3),               // 1  S1: source peak 10.3s, hook clip starts at 9.3s -> 1.00
    B2_START + 5.25 * 1.3,          // 2  S2 A: widest/eyes-shut at source 5.25s, slowed 1.3x -> 11.19
    CHIMP_YAWNS_AT,                 // 3  chimp still, counted on "yawns"
    AND_MAYBE_AT + (5.0 - 3.0),     // 4  dog: source peak 5.0s, clip starts at 3.0s -> 15.28
    B4_START + (1.72 - 0.74),       // 5  S1 B: widest before her hand, source 1.72s -> 16.86
    B7_START + (7.8 - 155 / FPS),   // 6  S1 in the loop-end clip (frame 155 = 5.167s), mouth wide at 7.8s -> 32.76
  ];

  // ---- CAPTIONS — word-synced chunks on phrase boundaries, from the real
  // alignment. Starts at a cut get +0.12s so the pop lands on a settled frame.
  const WORD_CAPTIONS = [
    // hook
    { text: "Don't yawn.", start: 0.12, end: 1.10 },
    { text: 'Try not to,', start: 1.15, end: 1.90 },
    { text: 'for the next thirty seconds.', start: 1.92, end: 3.76 },
    // catch
    { text: 'Too late?', start: 4.48, end: 5.30 },
    { text: 'About half of adults', start: 5.42, end: 6.53 },
    { text: 'catch a yawn', start: 6.56, end: 7.30 },
    { text: 'just by seeing one.', start: 7.38, end: 8.55 },
    { text: 'Some,', start: 8.68, end: 9.20 },
    { text: 'just by reading the word', start: 9.26, end: READING_WORD_AT },
    // animals
    { text: 'Chimps catch yawns too.', start: 11.97, end: 13.24 },
    { text: 'And maybe your dog.', start: 13.40, end: 14.68 },
    // why
    { text: 'Why yawn at all?', start: 16.00, end: 17.06 },
    { text: 'One idea:', start: 17.31, end: 18.15 },
    { text: 'a big gulp of air', start: 18.31, end: 19.45 },
    { text: 'cools your brain.', start: 19.54, end: 20.71 },
    // closest
    { text: 'You catch them fastest', start: 21.63, end: 22.78 },
    { text: 'from family.', start: 22.80, end: 23.60 },
    { text: 'Then friends.', start: 23.72, end: 24.75 },
    { text: 'Strangers last.', start: 24.90, end: 26.20 },
    // toddlers
    { text: 'Toddlers barely catch them', start: 27.02, end: 28.35 },
    { text: 'at all.', start: 28.37, end: 29.22 },
    // cta — last cue clears well before the loop frame
    { text: 'So... how many', start: 30.24, end: 31.08 },
    { text: 'did you get?', start: 31.10, end: 31.70 },
    { text: 'Comment your count.', start: 31.78, end: 33.60 },
  ];

  // shared look for both S1 panels — the loop frame must match frame 0 exactly
  const S1_LOOK = { fullBleed: true, dim: 0, vignette: 0.25, videoPushIn: 0, loop: false };

  const CONFIG = {
    meta: { id: 'yawn', title: 'Try Not to Yawn', series: 'Science Shorts' },
    render: { width: 1080, height: 1920, fps: FPS },
    vo: VO,
    // keep the final (loop) frame — see scripts/mux.mjs padAudioToFrames
    padAudioToFrames: true,

    // dark scene behind the brain beat; footage beats are opaque panels
    scene: {
      background: 0x03040a,
      fov: 50,
      ambientColor: 0x1a2233,
      ambientIntensity: 0.4,
      lights: [
        { color: 0x8fd6ff, intensity: 0.5, distance: 900, position: [80, 120, 140] },
        { color: 0xffb388, intensity: 0.22, distance: 900, position: [-100, -40, -80] },
      ],
      starfield: { seed: 7, layers: [] },
    },
    // high threshold / low strength — PRODUCTION_STANDARDS.md bloom pitfall
    bloom: { strength: 0.32, radius: 0.4, threshold: 0.9 },

    // ---- B4 BRAIN — rig/brain-scene.js. Two bodies so the brain goes warm ->
    // cool: warm orange until "gulp", then cool blue with a soft cool-blue
    // "comet" flow rising into it (opts.flow), starting just under the brain
    // so it never enters the caption band. sourcePoint stays far below the
    // frame so the module's built-in palm mesh is never in view. The arrival
    // glow is tinted and capped (opts.mergeGlow) so it can't clip to white. ----
    bodies: (B) => {
      const common = {
        kind: 'brainScene', position: [0, 30, 0], rotationDeg: [0, 24, 0], scale: 0.5,
        sourcePoint: [4, -175, 40], touchPoint: [4.5, -15, 16], transit: 0.9,
      };
      return [
        Object.assign({}, common, {
          id: 'brainWarm', color: 0xff8a4a,
          windows: [{ mode: 'lines', start: STUDIO_END, end: GULP_AT - 0.18, predictedDelay: 99, actualDelay: 99, glow: 'dim' }],
        }),
        Object.assign({}, common, {
          id: 'brainCool', color: 0x6fd8ff,
          flow: { color: 0x6fd8ff, start: [4, -55, 30], dots: 7, spacing: 0.06, size: 10, maxOpacity: 0.7 },
          mergeGlow: { color: 0x6fd8ff, max: 0.85 },
          windows: [
            // two cool pulses: arriving on "air" and on "brain"
            { mode: 'lines', start: GULP_AT - 0.18, end: 19.6, predictedDelay: 0.1, actualDelay: 0.1, glow: 'dim' },
            { mode: 'lines', start: 19.6, end: B.closest.start + 0.1, predictedDelay: 0.05, actualDelay: 0.05, glow: 'bright' },
          ],
        }),
      ];
    },
    bursts: [],

    // ---- CAMERA — static under the footage beats; a continuous orbit +
    // dolly-in + tilt across the brain (motion check). ----
    camera: {
      keyframes: (B) => {
        const pts = [{ t: 0, pos: [0, 22, 230], look: [0, 18, 0] }];
        const steps = 5;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const t = STUDIO_END + (B.closest.start - STUDIO_END) * u;
          const a = -0.4 + 0.8 * u;
          const r = 232 - 42 * u;
          pts.push({ t, pos: [Math.sin(a) * r, 22 + 8 * u, Math.cos(a) * r], look: [0, 14 + 8 * u, 0] });
        }
        pts.push({ t: B.cta.end + 1.4, pos: [0, 30, 190], look: [0, 22, 0] });
        return pts;
      },
    },
    tweens: () => [],

    overlays: (B) => [
      // B1 hook — S1 already mid-yawn on frame 0
      Object.assign({ type: 'photoPanel', start: 0, end: B.catch.start, fade: 0.06, src: 'assets/broll/yawn-hook.webm' }, S1_LOOK),
      // B2 — S2 A (office), slowed to fill the beat; cut before her hand rises
      { type: 'photoPanel', start: B.catch.start, end: B.animals.start, fade: 0.06,
        src: 'assets/broll/yawn-office.webm', fullBleed: true, vignette: 0.25, loop: false },
      // B3a — chimp still (no real chimp-yawn video exists on either source)
      { type: 'photoPanel', start: B.animals.start, end: AND_MAYBE_AT, fade: 0.06,
        src: 'assets/yawn/chimp-yawn.jpg', fullBleed: true, kenBurns: 0.08, vignette: 0.25 },
      // B3b — dog yawn
      { type: 'photoPanel', start: AND_MAYBE_AT, end: B.why.start, fade: 0.06,
        src: 'assets/broll/yawn-dog.webm', fullBleed: true, vignette: 0.25, loop: false },
      // B4 start — extra 1 s yawn (S1 B, dark studio), then into the brain
      { type: 'photoPanel', start: B.why.start, end: STUDIO_END, fade: 0.06,
        src: 'assets/broll/yawn-studio.webm', fullBleed: true, vignette: 0.25, loop: false },
      // B4 — warm glow over the head first, then the cool one as the flow arrives
      { type: 'pulseGlow', start: STUDIO_END, end: GULP_AT + 0.2, peakAt: 17.8,
        color: '#ff8a4a', maxOpacity: 0.5, peakWidth: 1.2, fade: 0.3 },
      { type: 'pulseGlow', start: GULP_AT - 0.2, end: B.closest.start, peakAt: 20.1,
        color: '#6fd8ff', maxOpacity: 0.5, peakWidth: 1.0, fade: 0.3 },
      // B5 — family footage (dimmed) under the Family > Friends > Strangers ranking
      { type: 'photoPanel', start: B.closest.start, end: B.toddlers.start, fade: 0.06,
        src: 'assets/broll/yawn-family.webm', fullBleed: true, dim: 0.35, vignette: 0.3, loop: false },
      {
        type: 'atmosphereCompositionDiagram',
        start: B.closest.start + 0.35, end: B.toddlers.start, fade: 0.3,
        title: 'WHO YOU CATCH YAWNS FROM',
        style: 'bar', independent: true, hideLabels: true, yLabel: 'CONTAGION',
        // compact card (no empty lower half), wider bars so FRIENDS /
        // STRANGERS separate, bigger text; top 11% sits under the counter
        // and the card ends above the dad's face. Card spans x ~92-867 —
        // clear of the right-side Shorts UI rail (~918+).
        sizeScale: 0.78, top: '11%', shiftX: -60,
        cardHeight: 720, trackBottom: 600, barWidth: 150,
        titleFontScale: 1.35, labelFontScale: 1.5, citationFontScale: 2.0,
        citation: 'Illustrative — based on Norscia & Palagi, 2011',
        gases: [
          { key: 'family', label: 'FAMILY', color: '#F2994A' },
          { key: 'friends', label: 'FRIENDS', color: '#ffcf6b' },
          { key: 'strangers', label: 'STRANGERS', color: '#8fd6ff' },
        ],
        // no `highlight` — its full-height outline read as the biggest value
        keyframes: [
          { at: 0, values: { family: 0.03, friends: 0.03, strangers: 0.03 } },
          { at: FAMILY_AT - (B.closest.start + 0.35), values: { family: 0.9, friends: 0.03, strangers: 0.03 } },
          { at: FRIENDS_AT - (B.closest.start + 0.35), values: { family: 0.9, friends: 0.58, strangers: 0.03 } },
          { at: STRANGERS_AT - (B.closest.start + 0.35), values: { family: 0.9, friends: 0.58, strangers: 0.26 } },
        ],
      },
      // B6 — sleepy young child
      { type: 'photoPanel', start: B.toddlers.start, end: B.cta.start, fade: 0.06,
        src: 'assets/broll/yawn-child.webm', fullBleed: true, vignette: 0.25, loop: false },
      // B7 — S1 again, the 124 frames right before the hook's frame 0
      Object.assign({ type: 'photoPanel', start: B.cta.start, end: LAST_FRAME_T - 0.5 / FPS, fade: 0.06,
        src: 'assets/broll/yawn-loop-end.webm' }, S1_LOOK),
      // loop frame — the final frame shows frame 0 of the hook file itself
      Object.assign({ type: 'photoPanel', start: LAST_FRAME_T - 0.5 / FPS, end: DURATION + 1, fade: 0.001,
        src: 'assets/broll/yawn-hook.webm' }, S1_LOOK),
      // counter last so it paints above every panel; off on frame 0 and the last frame
      { type: 'yawnCounter', start: 0.3, end: 33.95, increments: YAWN_PEAKS },
    ],

    captions: {
      opts: { size: 39, bottom: '10%' },
      cues: () => WORD_CAPTIONS,
    },
    // big kinetic "YAWN" for ~0.8s on "...reading the word." (centre frame,
    // sized so the word stays left of the right-side Shorts UI rail)
    titleCard: {
      opts: { size: 230, bottom: '44%' },
      cues: () => [{ text: 'YAWN', start: READING_WORD_AT, end: READING_WORD_AT + 0.8, accent: '#F2994A' }],
    },
  };

  // exposed for the build's SFX step (counter pops + yawn sounds)
  CONFIG.sfxCues = { yawnPeaks: YAWN_PEAKS, b7Start: B7_START };

  global.SR_CONFIG = CONFIG;
})(window);
