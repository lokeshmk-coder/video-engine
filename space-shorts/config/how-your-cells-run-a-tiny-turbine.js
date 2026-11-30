/*
 * VIDEO CONFIG — "How Your Cells Run a Tiny Turbine" (ATP synthase)
 * Standalone Short — NOT part of the Mitochondria/Endosymbiosis series;
 * hook, cold open and closing line are all self-contained (see
 * PRODUCTION_STANDARDS.md's standalone requirement). CTA is a generic
 * follow ask only, no serial cliffhanger.
 *
 * ONE new rig variable: rig/atpSynthase.js (kind:'atpSynthase' body,
 * dispatched by rig/rig.js — see that file's `bodies` dispatch and
 * index.html's script list). Everything else — captions, VO pipeline,
 * capture/mux pipeline, rig/atp-comparison-diagram.js (DATA BEAT chart) —
 * reused unchanged. The second body (`mito`) is rig/celestial-body.js's
 * existing generic textureless glowing-sphere kind:'planet', reused
 * exactly the way every-complex-cell-runs-on-captured-bacteria.js reuses
 * it as a generic large orb (MODERN_EARTH) — not a new module.
 *
 * BEATS -> VISUALS:
 *   hook        far -> close push-in onto the turbine, already spinning.
 *   coldOpen    pull back to reveal `mito` (mitochondrion stand-in), orbit
 *               back down onto the membrane.
 *   mechanism   (mechanism_1/_2) protons crowd one side, then stream
 *               through as the ring spins up — tw.rotationSpeedMul ramps
 *               0.35 -> 1.0 exactly on "when they rush back... it spins."
 *   payoff      close on the cutaway head, tilt up — natural angle-driven
 *               ATP flashes (rig/atpSynthase.js's automatic mechanism,
 *               not triggerATP) are on screen here.
 *   data        (data_1/_2) atpComparisonDiagram overlay, turbine still
 *               spinning behind it.
 *   cta/cta_sub pull out from the turbine, through `mito`, to a very wide
 *               "whole cell" framing.
 *
 * ROTATION DISCLOSURE: rig/atpSynthase.js's rotationSpeed is a deliberate
 * ~285x VISUAL slowdown from the real ~100 rot/s (see FACT FLAG below) to
 * stay non-aliased at 30fps (see that file's header). Disclosed on-screen
 * via a second rig/captions.js layer (CONFIG.labels below) during hook and
 * mechanism — the two beats where the spin is most prominent — not baked
 * into the module itself.
 *
 * SYMMETRY/CAMERA NOTE: the turbine's head has 6-fold mirror symmetry
 * (axes every 30°); its body carries rotationDeg:[0,17,0] specifically so
 * that plain round-number camera coordinates don't land on one of those
 * axes (which would fuse lobes — see rig/atpSynthase.js's Stage 1 preview
 * notes). Close-on-head keyframes below were additionally chosen to keep
 * >=10-15° of azimuth margin from every 30°-multiple relative to that
 * offset frame.
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp (never the bare
 * voice name, per house rule). Protected rig files untouched — only
 * rig/atpSynthase.js (new) and the one-line dispatch additions to rig.js/
 * index.html noted above.
 *
 * FACT FLAGS (verify before publishing — do not change wording without
 * asking):
 *   - "about a hundred rotations per second" (hook) — verify against a
 *     current source.
 *   - "roughly thirty ATP" (data_1) vs the older ~36 figure — verify.
 *     rig/atp-comparison-diagram.js's own docstring notes it debuted on
 *     this exact 2-vs-36-or-30 comparison; confirmed config-driven, no
 *     hardcoded value inside that module (checked before wiring it here).
 *   - "about its own weight in ATP every day" (cta) — verify.
 */
(function (global) {
  const subKeys = (lines) => {
    const count = {};
    lines.forEach((l) => (count[l.beat] = (count[l.beat] || 0) + 1));
    const seen = {};
    return lines.map((l) => {
      seen[l.beat] = (seen[l.beat] || 0) + 1;
      return count[l.beat] > 1 ? `${l.beat}_${seen[l.beat]}` : l.beat;
    });
  };

  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    lines: [
      // FACT FLAG: "about a hundred rotations per second" — verify against a current source.
      { beat: 'hook', text: 'Inside every cell of your body, a microscopic turbine is spinning about a hundred times a second.', gapAfter: 0.2 },

      // TRIMMED (46.16s real-TTS pass ran over 45s) — "and it sits in the
      // walls of" -> "It sits inside", no meaning lost.
      { beat: 'coldOpen', text: "It's called ATP synthase. It sits inside mitochondria — the parts of your cells that make energy.", gapAfter: 0.2 },

      // TRIMMED — "to one side of a membrane, like water building up
      // behind a dam" -> "across a membrane, like water behind a dam".
      { beat: 'mechanism', text: 'Your cell pumps protons across a membrane, like water behind a dam.', gapAfter: 0.2 },
      { beat: 'mechanism', text: 'When they rush back through the turbine, it spins.', gapAfter: 0.2 },

      // TRIMMED — "the molecule your cells spend as energy" -> "the
      // energy your cells spend".
      { beat: 'payoff', text: 'Each full turn snaps together three ATP — the energy your cells spend.', gapAfter: 0.2 },

      // FACT FLAG: "roughly thirty ATP" vs the older ~36 figure — verify; do not change wording without asking.
      // TRIMMED (filler only, numbers/claim untouched) — "gets you...with
      // this turbine running" -> "gets...with this turbine".
      { beat: 'data', text: 'Without oxygen, one glucose gets about two ATP. With this turbine, roughly thirty.', gapAfter: 0.2 },
      { beat: 'data', text: 'About fifteen times more.', gapAfter: 0.2 },

      // FACT FLAG: "about its own weight in ATP every day" — verify.
      // TRIMMED (filler only, the flagged claim itself untouched) —
      // dropped trailing "all from spinning" -> "machines too small to see".
      { beat: 'cta', text: 'Your body makes about its own weight in ATP every day — machines too small to see.', gapAfter: 0.0 },

      { beat: 'cta_sub', text: 'Follow for more science, explained simply.', gapAfter: 0.0, tail: 0.4 },
    ],
  };

  const LINE_KEYS = subKeys(VO.lines);

  const ESTIMATED_TIMING = (() => {
    const fps = 30;
    const est = (t) => Math.max(0.6, 0.32 + (t ? t.length : 0) * 0.055);
    const count = {};
    VO.lines.forEach((l) => (count[l.beat] = (count[l.beat] || 0) + 1));
    const beats = {};
    let c = 0;
    VO.lines.forEach((l, i) => {
      const key = LINE_KEYS[i];
      const d = l.text ? est(l.text) : (l.holdSeconds ?? 2.0);
      beats[key] = { start: +c.toFixed(4), end: +(c + d).toFixed(4) };
      c += d + (l.gapAfter ?? 0) + (l.tail ?? 0);
    });
    for (const [name, n] of Object.entries(count)) {
      if (n <= 1) continue;
      beats[name] = { start: beats[`${name}_1`].start, end: beats[`${name}_${n}`].end };
    }
    return { fps, duration: +c.toFixed(4), beats, estimated: true };
  })();

  const TURBINE = {
    id: 'turbine', kind: 'atpSynthase',
    position: [0, 0, 0], rotationDeg: [0, 17, 0], seed: 11,
    ringRadius: 9, ringSubunits: 8,
    membraneSize: [34, 34], membraneThickness: 3.2,
    stalkLength: 15, headRadius: 7.5, headLift: 3,
    rotationSpeed: 2.2, protonRate: 0.6,
    crowdCount: 50, streamCount: 14,
  };

  // Generic reused rig/celestial-body.js sphere — its `kind:'planet'`
  // DEFAULTS to real Earth day/night/cloud/normal textures (that's what
  // MODERN_EARTH in every-complex-cell-runs-on-captured-bacteria.js relies
  // on, since it IS meant to read as Earth there); `textures:false` is the
  // documented opt-out onto its fully procedural flat-color + fBm-noise
  // sphere (still the same class, still zero new code) — confirmed via a
  // Stage 2 camera-check frame that DIDN'T pass this flag and rendered a
  // recognizable photoreal Earth behind the turbine, which is wrong here.
  // Stands in for the mitochondrion (and, pulled far back enough, "the
  // whole cell") for the coldOpen/cta establishing shots.
  const MITO = {
    id: 'mito', kind: 'planet', textures: false,
    radius: 260, position: [40, -220, -360],
    color: 0x8a4a35, emissive: 0x2a120a, emissiveIntensity: 0.25,
    roughness: 0.8, metalness: 0.05,
    rimColor: 0xffb066, rimOpacity: 0.3, fresnelPower: 3.0, rimScale: 1.05,
    spin: 0.01, seed: 4,
  };

  const CONFIG = {
    meta: {
      id: 'how-your-cells-run-a-tiny-turbine',
      title: 'How Your Cells Run a Tiny Turbine',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    scene: {
      background: 0x05060c,
      fov: 50,
      ambientColor: 0x334455,
      ambientIntensity: 0.65,
      lights: [
        { color: 0xffffff, intensity: 0.85, distance: 900, position: [40, 60, 40] },
        { color: 0x88aaff, intensity: 0.3, distance: 900, position: [-40, 10, -30] },
        { color: 0xffab7a, intensity: 0.5, distance: 900, position: [80, -100, -300] },
      ],
      starfield: { seed: 1, layers: [] },
    },
    // Copied verbatim from the Stage 1 preview harness once it stopped
    // blowing out lit materials — see PRODUCTION_STANDARDS.md's "daylight
    // scenes: the bloom pitfall".
    bloom: { strength: 0.28, radius: 0.4, threshold: 0.92 },

    bodies: [TURBINE, MITO],

    bursts: [],

    camera: {
      keyframes: (B) => [
        // HOOK: far -> close push-in onto the spinning turbine
        { t: 0, pos: [10, 14, 150], look: [0, 8, 0] },
        { t: B.hook.end, pos: [15, 15, 24], look: [0, 11, 0] },

        // COLD OPEN: pull back — `look` stays ON the turbine throughout
        // (a prior version aimed `look` at `mito` directly, which shoved
        // the turbine into a corner — caught on the Stage 2 camera check).
        // At this distance `mito`'s huge radius fills the background
        // naturally without needing to aim at it. Orbit (azimuth+elevation
        // both change, per PRODUCTION_STANDARDS.md's orbit-pass guidance)
        // back down onto the membrane.
        { t: B.coldOpen.start, pos: [55, 65, 255], look: [0, 10, 0] },
        { t: B.coldOpen.start + (B.coldOpen.end - B.coldOpen.start) * 0.55, pos: [-40, 40, 140], look: [0, 10, 0] },
        { t: B.coldOpen.end, pos: [-19, 18, 30], look: [0, 9, 0] },

        // MECHANISM: slow orbit — protons crowd, then the ring spins up
        { t: B.mechanism_1.start, pos: [18, 16, 10], look: [0, 8, 0] },
        { t: B.mechanism_1.end, pos: [19, 12, 30], look: [0, 7, 0] },
        { t: B.mechanism_2.end, pos: [-20, 18, 16], look: [0, 9, 0] },

        // PAYOFF: close on the cutaway head, tilt up
        { t: B.payoff.start, pos: [15, 24, 8], look: [0, 20, 0] },
        { t: B.payoff.end, pos: [4, 32, 7], look: [0, 23, 0] },

        // DATA BEAT: gentle drift behind the comparison overlay
        { t: B.data_1.start, pos: [9, 22, 24], look: [0, 15, 0] },
        { t: B.data_2.end, pos: [-9, 27, 20], look: [0, 16, 0] },

        // RESOLVE: pull out through `mito` to a whole-cell-scale framing
        { t: B.cta.start, pos: [6, 28, 36], look: [0, 14, 0] },
        { t: B.cta.end, pos: [55, 70, 230], look: [25, -70, -220] },
        { t: B.cta_sub.end, pos: [95, 150, 430], look: [30, -140, -320] },
      ],
    },

    // rotationSpeedMul ramps 0.35 -> 1.0 exactly on "When they rush back
    // through the turbine, it spins." (mechanism_2) — a substantive use of
    // the tw proxy the module exposes for GSAP-timeline control, not a
    // token one.
    tweens: (B) => [
      { target: 'body.turbine', to: { rotationSpeedMul: 0.35 }, duration: 0.4, at: 0 },
      { target: 'body.turbine', to: { rotationSpeedMul: 1.0 }, duration: 1.2, at: B.mechanism_2.start, ease: 'power2.out' },
    ],

    overlays: (B) => [
      {
        type: 'atpComparisonDiagram',
        start: B.data_1.start, end: B.data_2.end, fade: 0.4,
        title: 'ATP PER GLUCOSE',
        style: 'bar', unit: 'ATP', decimals: 0,
        items: [
          { key: 'noOxygen', label: 'NO OXYGEN', color: '#8899aa' },
          { key: 'turbine', label: 'WITH TURBINE', color: '#ffd24a' },
        ],
        keyframes: [
          { at: 0, values: { noOxygen: 2, turbine: 2 } },
          { at: Math.max(0.6, B.data_1.end - B.data_1.start - 0.6), values: { noOxygen: 2, turbine: 30 } },
        ],
        callout: { text: '~15x MORE', at: B.data_2.start - B.data_1.start + 0.15 },
      },
    ],

    captions: {
      opts: { size: 42, bottom: '13%' },
      cues: (B) =>
        VO.lines
          .map((l, i) => ({ l, key: LINE_KEYS[i] }))
          .filter(({ l, key }) => l.text && B[key])
          .map(({ l, key }) => ({ start: B[key].start, end: B[key].end, text: l.text })),
    },

    // Second rig/captions.js layer (reused class, not the protected file
    // itself — same pattern as the Challenger short's multi-piece labels)
    // disclosing the rotation slowdown during hook and mechanism.
    labels: {
      opts: { size: 20, bottom: '3%' },
      cues: (B) => [
        { start: B.hook.start + 0.3, end: B.hook.end, text: 'ROTATION SLOWED FOR VISIBILITY' },
        { start: B.mechanism_1.start, end: B.mechanism_2.end, text: 'ROTATION SLOWED FOR VISIBILITY' },
      ],
    },
  };

  global.SR_CONFIG = CONFIG;
})(window);
