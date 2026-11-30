/*
 * VIDEO CONFIG — Inside Your Phone #1: "Your Phone Never Talks to GPS".
 * See PRODUCTION_STANDARDS.md ("Inside Your Phone series").
 * Structural template: config/leftovers-06-built-from-fish.js.
 *
 * ONE hero scene (rig/orbit-shell.js, "Orbit Shell") carries every beat via
 * camera moves, highlights and relabels; readouts / dials / labels sit on top.
 *
 * VO — script from the 2026-10-22 brief, one line per beat, wording never
 * edited. Voice "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp, same settings
 * as Leftovers, speed 1.0, gaps 0.35 s. No music bed.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true, speed: 1.0 },
    wordTimestamps: true,
    // FROZEN 2026-10-22 — 66.24 s, no trims (series target <= 72 s). ElevenLabs
    // STT transcript matches the script word for word.
    frozen: true,
    frozenSha256: 'dfeff68ffb36e61379093261f2f668e21700791a480045331ffdc4e26096c2ce',
    lines: [
      { beat: 'pre', text: '', holdSeconds: 0.25 },
      { beat: 'hook', text: 'Your phone never talks to GPS satellites. It only listens.', gapAfter: 0.35 },
      { beat: 'broadcast', text: 'Twenty thousand kilometres up, satellites broadcast the same message nonstop: where they are, and the exact time.', gapAfter: 0.35 },
      { beat: 'delay', text: 'That signal takes about a fifteenth of a second to reach you. Your phone measures the delay, and because the signal moves at the speed of light, delay becomes distance.', gapAfter: 0.35 },
      { beat: 'spheres', text: "One satellite puts you somewhere on a giant sphere. Three narrow it to a single point. A fourth corrects your phone's cheap clock.", gapAfter: 0.35 },
      { beat: 'timing', text: "But the timing has to be perfect. One millionth of a second off, and you're three hundred metres wrong.", gapAfter: 0.35 },
      { beat: 'relativity', text: 'Here\'s the catch. Those satellite clocks run fast. Up there, gravity is weaker, and Einstein showed that makes time pass faster. Net result: thirty-eight millionths of a second gained every day.', gapAfter: 0.35 },
      { beat: 'drift', text: 'Leave that alone, and your blue dot drifts about ten kilometres a day.', gapAfter: 0.35 },
      { beat: 'fix', text: 'So engineers set the clocks to tick slightly slow before launch. Every time your map works, Einstein was right.', gapAfter: 0.35 },
      { beat: 'signature', text: "There's physics in your pocket. Send this to someone who'd never guess.", gapAfter: 0, tail: 0.5 },
    ],
  };

  const SERIES = 'phone';
  const EPISODE = 1;

  // ---- WORD ANCHORS — real word starts (absolute s) from timing.json ----
  const KM_AT = 5.11;            // broadcast: "kilometres up"
  const BCAST_AT = 6.66;         // "broadcast"
  const MESSAGE_AT = 7.65;       // "the same message nonstop"
  const SIGNAL_AT = 12.49;       // delay: "That signal" -> sphere 1 leaves SAT 1
  const REACH_AT = 15.35;        // "to reach you" -> sphere 1 reaches the phone
  const MEASURES_AT = 16.83;     // "measures the delay"
  const LIGHT_AT = 19.72;        // "speed of light"
  const DIST_AT = 20.76;         // "delay becomes distance"
  const SOMEWHERE_AT = 24.43;    // spheres: "somewhere on a giant sphere"
  const THREE_AT = 26.18;        // "Three narrow it"
  const SINGLE_AT = 27.34;       // "a single point"
  const FOURTH_AT = 28.42;       // "A fourth"
  const CORRECTS_AT = 28.84;     // "corrects your phone's cheap clock"
  const MILLIONTH_AT = 32.95;    // timing: "One millionth of a second off"
  const WRONG_AT = 35.13;        // "three hundred metres wrong"
  const CLOCKS_AT = 38.47;       // relativity: "satellite clocks"
  const FAST_AT = 39.35;         // "run fast"
  const GRAVITY_AT = 40.97;      // "gravity is weaker"
  const PASS_AT = 44.03;         // "pass faster"
  const THIRTY8_AT = 46.07;      // "thirty-eight millionths"
  const BLUEDOT_AT = 51.31;      // drift: "your blue dot"
  const DRIFTS_AT = 51.98;       // "drifts about ten kilometres"
  const CLOCKS8_AT = 55.84;      // fix: "set the clocks" -> satellite dial starts ticking slower
  const TICK_AT = 56.37;         // "to tick slightly slow"
  const WORKS_AT = 59.75;        // "your map works"
  const EINSTEIN_AT = 60.30;     // "Einstein was right"

  const NS_US = [[1e-6, 'µs', 1e6, 0], [0, 'ns', 1e9, 0]];   // readout unit ladders
  const CM_M = [[1, 'm', 1, 0], [0, 'cm', 100, 0]];

  const ENTER = 0.32;            // rig/captions.js pop-in: first chunk settled on frame 0
  // Caption chunks: natural phrases + real word timings (series rules:
  // inset 141 -> <= 2 lines, every line <= x 883, each chunk >= ~0.8 s).
  // No captions on the signature line: the card carries both sentences.
  const WORD_CAPTIONS = [
    // hook
    { text: 'Your phone never talks', start: -ENTER, end: 1.38 },
    { text: 'to GPS satellites.', start: 1.41, end: 2.59 },
    { text: 'It only listens.', start: 2.63, end: 3.95 },
    // broadcast
    { text: 'Twenty thousand kilometres up,', start: 4.08, end: 5.97 },
    { text: 'satellites broadcast', start: 6.09, end: 7.26 },
    { text: 'the same message nonstop:', start: 7.29, end: 8.88 },
    { text: 'where they are,', start: 8.95, end: 9.80 },
    { text: 'and the exact time.', start: 9.82, end: 11.80 },
    // delay
    { text: 'That signal takes about', start: 12.05, end: 13.42 },
    { text: 'a fifteenth of a second', start: 13.45, end: 14.86 },
    { text: 'to reach you.', start: 14.89, end: 15.95 },
    { text: 'Your phone measures the delay,', start: 16.17, end: 17.88 },
    { text: 'and because the signal', start: 17.89, end: 19.11 },
    { text: 'moves at the speed of light,', start: 19.15, end: 20.66 },
    { text: 'delay becomes distance.', start: 20.76, end: 22.98 },
    // spheres
    { text: 'One satellite puts you', start: 23.27, end: 24.39 },
    { text: 'somewhere on a giant sphere.', start: 24.43, end: 26.12 },
    { text: 'Three narrow it', start: 26.18, end: 27.08 },
    { text: 'to a single point.', start: 27.11, end: 28.12 },
    { text: 'A fourth corrects', start: 28.18, end: 29.19 },
    { text: "your phone's cheap clock.", start: 29.20, end: 30.72 },
    // timing
    { text: 'But the timing has to be perfect.', start: 31.00, end: 32.89 },
    { text: 'One millionth of a second off,', start: 32.95, end: 34.57 },
    // (re-chunked: the full clause wrapped to 3 lines)
    { text: "and you're three hundred", start: 34.60, end: 35.73 },
    { text: 'metres wrong.', start: 35.76, end: 36.84 },
    // relativity
    { text: "Here's the catch.", start: 37.11, end: 38.12 },
    { text: 'Those satellite clocks run fast.', start: 38.14, end: 40.24 },
    { text: 'Up there, gravity is weaker,', start: 40.31, end: 42.03 },
    { text: 'and Einstein showed that', start: 42.04, end: 43.45 },
    { text: 'makes time pass faster.', start: 43.49, end: 45.08 },
    { text: 'Net result:', start: 45.15, end: 46.02 },
    // (re-chunked: 'thirty-eight millionths of a second' wrapped to 3 lines)
    { text: 'thirty-eight millionths', start: 46.07, end: 47.20 },
    { text: 'of a second gained every day.', start: 47.24, end: 49.50 },
    // drift
    { text: 'Leave that alone,', start: 49.77, end: 50.85 },
    { text: 'and your blue dot drifts', start: 50.87, end: 52.32 },
    { text: 'about ten kilometres a day.', start: 52.34, end: 54.22 },
    // fix
    { text: 'So engineers set the clocks', start: 54.48, end: 56.21 },
    { text: 'to tick slightly slow', start: 56.23, end: 57.51 },
    { text: 'before launch.', start: 57.56, end: 58.58 },
    { text: 'Every time your map works,', start: 58.69, end: 60.24 },
    { text: 'Einstein was right.', start: 60.30, end: 61.80 },
  ];

  // ---- the hero scene ("Orbit Shell") ----
  const C = (t, pos, look, fov) => [t, pos, look, fov || 40];
  const ORBIT_SHELL = {
    id: 'orbitShell', kind: 'orbitShell', series: SERIES, start: 0, end: 62.4, seed: 22,
    earthRadius: 10, orbitRadius: 22, satScale: 0.5, satSpeed: 0.0025,
    sats: [
      { name: 'SAT 1', dir: [-0.40, 0.90, 0.24], move: [0, 0, 1] },
      { name: 'SAT 2', dir: [0.42, 0.89, 0.20], move: [0, 0, -1] },
      { name: 'SAT 3', dir: [0.02, 0.90, -0.44], move: [1, 0, 0] },
      { name: 'SAT 4', dir: [0.10, 0.985, 0.10], move: [-1, 0, 0.3] },
    ],
    camera: [
      C(0, [6, 16.5, 50], [3.2, 13.2, 0]),                 // L1 hook: phone lower-left, SAT 3/4 overhead
      C(3.8, [5.2, 16.7, 48.5], [3.0, 13.2, 0]),
      C(6.0, [0, 19, 68], [0, 12.5, 0]),                   // L2 pull out: all four + the 20,200 km line
      C(11.9, [-2, 19, 70], [-1, 12.6, 0]),
      C(13.0, [-3, 18, 74], [-2.5, 13, 0]),                // L3 sphere 1 SAT 1 -> phone
      C(22.6, [-2, 18.5, 72], [-2, 12.8, 0]),
      C(24.6, [0, 33, 25], [0, 9.6, 0]),                   // L4 over the top of the globe: rings
      C(30.6, [2, 30, 27], [0, 9.8, 0]),
      C(31.6, [0, 17, 26], [0, 10.8, 0]),                  // L5 push toward the phone (dimmed)
      C(36.8, [0, 16, 23], [0, 10.7, 0]),
      C(38.0, [10, 20, 58], [0, 12, 0]),                   // L6 wide, slow orbit behind the dials
      C(49.3, [-10, 20, 58], [0, 12, 0]),
      C(50.6, [0, 13.5, 14], [0, 10.6, 0]),                // L7 push in on the phone
      C(54.2, [0, 13.2, 12.5], [0, 10.6, 0]),
      C(55.6, [5, 17, 30], [1.8, 11.6, 0]),                // L8 pull back: phone + fix point
      C(62.4, [4, 16.5, 28], [1.6, 11.5, 0]),
    ],
    // zoom-in inset of the phone screen [t, cx, cy, h, alpha] + leader alpha
    inset: [
      [0, 690, 900, 540, 1], [3.7, 690, 905, 540, 1], [4.3, 560, 1050, 120, 0],
      [30.9, 540, 1020, 200, 0], [31.4, 540, 1010, 520, 1], [36.7, 540, 1010, 520, 1], [37.2, 540, 1010, 200, 0],
      [49.7, 540, 900, 260, 0], [50.4, 540, 880, 760, 1], [54.2, 540, 880, 760, 1], [54.6, 540, 880, 300, 0],
      [59.2, 720, 860, 300, 0], [59.55, 720, 860, 600, 1], [61.7, 720, 860, 600, 1], [62.0, 720, 860, 560, 0],
    ],
    insetLeader: [[0, 1], [4, 1], [4.1, 0], [59.2, 0], [59.55, 1]],
    txOff: { start: 0, end: 3.9 },
    arrows: { start: 0.2, end: 4.1 },
    satLabels: { start: 4.5, end: 30.9 },
    highlight: [{ sat: 0, at: 6.0, end: 23.0 }, { sat: 3, at: FOURTH_AT, end: 30.9 }],
    pulses: [{ sat: 0, at: BCAST_AT }, { sat: 0, at: 7.85 }, { sat: 0, at: 9.0 }, { sat: 0, at: 10.15 }],
    tag: { sat: 0, at: MESSAGE_AT, end: 11.95, dx: -40, dy: -110 },
    dimLine: { sat: 0, at: 4.4, dur: 1.0, end: 11.95, text: '~20,200 km', side: 'right' },
    spheres: [
      // fade dip 23.6-24.4: the L3->L4 swing drags this rim across Earth's limb inside the caption box (bloom guard)
      { sat: 0, at: SIGNAL_AT, dur: REACH_AT - SIGNAL_AT, end: 30.9, rest: 0.15, fade: [[23.6, 1], [23.75, 0.7], [24.15, 0.7], [24.4, 1], [27.4, 1], [28.2, 0.55]] },
      { sat: 1, at: THREE_AT, dur: 0.9, end: 30.9, rest: 0.15, fade: [[27.4, 1], [28.2, 0.55]] },
      { sat: 2, at: THREE_AT + 0.25, dur: 0.9, end: 30.9, rest: 0.15, fade: [[27.4, 1], [28.2, 0.55]] },
    ],
    rings: [
      { sat: 0, at: SOMEWHERE_AT, dur: 1.3, end: 30.9, fade: [[27.4, 1], [28.2, 0.5]] },
      { sat: 1, at: THREE_AT + 0.5, dur: 0.9, end: 30.9, fade: [[27.4, 1], [28.2, 0.5]] },
      { sat: 2, at: THREE_AT + 0.75, dur: 0.9, end: 30.9, fade: [[27.4, 1], [28.2, 0.5]] },
    ],
    converge: { at: SINGLE_AT, dur: 0.7, end: 30.9, from: 3.4 },
    clockFix: { sat: 3, at: CORRECTS_AT, end: 30.85, dx: 60, dy: -40 },
    // L5: accuracy halo on the blue dot follows POSITION ERROR (screen px)
    halo: [[31.5, 0], [32.3, 34], [33.3, 34], [34.6, 150], [36.8, 150], [37.0, 0]],
    drift: { at: DRIFTS_AT, dur: 1.7, dir: [0.62, -0.78], px: 230, zoomTo: 0.45 },
    snap: { at: WORKS_AT + 0.1, dur: 0.6 },   // inset settled at 59.55 -> dot visibly off, then snaps
    flash: { at: EINSTEIN_AT },
    scrim: [[0, 0], [30.9, 0], [31.4, 0.45], [36.8, 0.45], [37.4, 0.62], [49.4, 0.62], [50.0, 0.3], [54.3, 0.3], [54.8, 0.6], [59.2, 0.6], [59.6, 0.12]],
    bottomShade: 0.5,
  };

  const CONFIG = {
    meta: { id: 'phone-01-gps', title: 'Your Phone Never Talks to GPS', series: 'Inside Your Phone', episode: EPISODE },
    seriesKey: SERIES,
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,
    scene: {
      background: 0x05080d, fov: 40, ambientColor: 0x1a2233, ambientIntensity: 0.4, lights: [],
      starfield: { seed: 22, layers: [
        { count: 2300, spread: 2600, size: 1.1, opacity: 0.4, drift: 0.002, color: 0xbcd3ff },
        { count: 1100, spread: 1700, size: 1.7, opacity: 0.65, drift: 0.004, color: 0xffffff },
      ] },
    },
    // bloom ONLY on the hero scene's glows: threshold above every lit/textured surface
    bloom: { strength: 0.9, radius: 0.5, threshold: 0.85 },
    bodies: [ORBIT_SHELL],
    bursts: [],
    // the hero scene drives the camera from ORBIT_SHELL.camera; this only seeds frame 0
    camera: { keyframes: () => [{ t: 0, pos: [6, 16.5, 50], look: [3.2, 13.2, 0] }, { t: 90, pos: [6, 16.5, 50.01], look: [3.2, 13.2, 0] }] },
    tweens: () => [],

    overlays: (B) => [
      { type: 'seriesHookTitle', series: SERIES, start: 0, end: 3.9,
        lines: ['YOUR PHONE NEVER', 'TALKS TO GPS'], accentWords: ['GPS'] },
      { type: 'honestyLabel', series: SERIES, start: 4.4, end: 30.9, text: 'Not to scale' },

      // L3: delay -> x speed of light -> distance
      { type: 'numberReadout', series: SERIES, start: MEASURES_AT - 0.25, end: 22.95, top: 330, size: 80,
        keys: [
          { at: MEASURES_AT, label: 'DELAY', from: 0, value: 0.067, decimals: 3, unit: 's', dur: 0.7 },
          { at: LIGHT_AT, text: '× SPEED OF LIGHT', state: 'changed', size: 64 },   // JetBrains Mono is wide: keeps it left of x 883
          { at: DIST_AT, label: 'DISTANCE', from: 0, value: 20200, unit: 'km', dur: 1.0 },
        ] },

      // L5: two linked readouts — position error = timing error x c
      // (same windows + eases on both, so POSITION = TIMING x c on every frame)
      { type: 'numberReadout', series: SERIES, start: 31.3, end: 36.85, top: 320, size: 84, label: 'TIMING ERROR',
        keys: [
          { at: 31.5, from: 0, value: 1e-9, dur: 0.8, units: NS_US },
          { at: 33.3, value: 1e-6, dur: 1.3, ease: 'power2.in', units: NS_US },
        ] },
      { type: 'numberReadout', series: SERIES, start: 31.3, end: 36.85, top: 500, size: 84, label: 'POSITION ERROR',
        keys: [
          { at: 31.5, from: 0, value: 0.3, dur: 0.8, units: CM_M },
          { at: 33.3, value: 300, dur: 1.3, ease: 'power2.in', units: CM_M, state: 'changed' },
          { at: WRONG_AT, value: 300, dur: 0.01, units: CM_M, state: 'alert' },
        ] },
      { type: 'honestyLabel', series: SERIES, start: 31.8, end: 36.85, text: 'Light travels ~30 cm per nanosecond', top: 690, left: 140, width: 800, align: 'center' },

      // L6: split view — Earth vs satellite clock
      { type: 'clockDials', series: SERIES, start: CLOCKS_AT - 0.2, end: 49.5, top: 470, r: 125, divider: true,
        dials: [{ label: 'EARTH', cx: 305 }, { label: 'SATELLITE', cx: 755, sat: true }],
        lead: [[0, 0], [FAST_AT, 0], [45.0, 22], [49.5, 26]],
        chips: [
          // each breakdown chip readable >= 1.5 s (+45: 5.1 s, -7: 2.0 s), then both resolve into the result
          { text: '+45 µs gravity', at: GRAVITY_AT, x: 540, y: 860, size: 36, resolveAt: THIRTY8_AT, toY: 1000 },
          { text: '−7 µs speed', at: PASS_AT, x: 540, y: 950, size: 36, resolveAt: THIRTY8_AT, toY: 1000 },
          { text: '= +38 µs / day', at: THIRTY8_AT + 0.3, x: 540, y: 990, size: 46, accent: true },
        ] },
      { type: 'honestyLabel', series: SERIES, start: FAST_AT, end: 46.0, text: 'Hand gap exaggerated' },
      { type: 'honestyLabel', series: SERIES, start: 46.3, end: 49.6, text: '+38 µs/day', source: 'relativistic clock offset, standard GPS figure' },

      // L7: odometer as the blue dot drifts
      { type: 'numberReadout', series: SERIES, start: BLUEDOT_AT, end: 54.3, top: 300, size: 92, label: 'DRIFT',
        keys: [{ at: DRIFTS_AT, from: 0, value: 10, dur: 1.7, ease: 'power1.inOut', unit: 'km', suffix: '+', state: 'changed' }] },
      { type: 'honestyLabel', series: SERIES, start: BLUEDOT_AT, end: 54.3, text: 'Uncorrected estimate' },

      // L8 step a) ON THE GROUND the satellite clock ticks slower (pre-launch offset);
      // step b) launch: its dial lifts into orbit, the hands lock in sync -> IN ORBIT: MATCHED
      { type: 'clockDials', series: SERIES, start: 54.6, end: 59.45, top: 470, r: 125, divider: true,
        dials: [{ label: 'EARTH', cx: 305 }, { label: 'SATELLITE', cx: 755, sat: true }],
        ticks: { period: 0.5, step: 30, slowAt: CLOCKS8_AT, ratio: 0.55, launchAt: 57.25, launchDur: 0.55, lift: 90, syncAt: 57.8, syncDur: 0.35 },
        tags: [
          { text: 'PRE-LAUNCH OFFSET', at: TICK_AT, end: 57.25, dy: 44 },
          { text: 'IN ORBIT: MATCHED', at: 58.1, dy: 44, lifted: true },
        ] },
      { type: 'honestyLabel', series: SERIES, start: CLOCKS8_AT, end: 59.4, text: 'Hand gap exaggerated' },

      // END SIGNATURE — series rule: starts on the VO signature line
      { type: 'seriesSignature', series: SERIES, beats: B },
      // series badge — whole video
      { type: 'seriesBadge', series: SERIES, episode: EPISODE, start: 0, end: 1e9 },
    ],

    // = SR.Series.phone.captions (inset 141 -> 2-line wrap, x <= 883)
    captions: { opts: { size: 50, bottom: '25%', inset: 141 }, cues: () => WORD_CAPTIONS },
  };

  // SFX (scripts/sfx.mjs --stem, file@sec@dB) — minimal, reused library cues
  // only, well under the VO: whoosh = sphere emission (max 1 per beat), pop =
  // readout change ticks (L3/L5/L7 only), rise = soft "chime" (no chime exists
  // in the library) on the L4 convergence and the L8 snap-back.
  CONFIG.sfxCues = [
    ['assets/phone-01/sfx/whoosh-air.wav', SIGNAL_AT, -24], ['assets/phone-01/sfx/whoosh-air.wav', THREE_AT, -24],
    ...[MEASURES_AT, LIGHT_AT, DIST_AT, 31.5, 33.3, WRONG_AT, DRIFTS_AT].map((t) => ['assets/phone-01/sfx/pop.wav', t, -32]),
    ['assets/phone-01/sfx/rise.wav', 27.9, -22], ['assets/phone-01/sfx/rise.wav', WORKS_AT + 0.35, -22],
  ];

  global.SR_CONFIG = CONFIG;
})(window);
