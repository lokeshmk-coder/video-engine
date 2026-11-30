/*
 * VIDEO CONFIG — "How Close Is the Nearest One to Earth?"
 * Compilation series "Black Holes: Everything We Know" — SEGMENT 6 of 7.
 * See PRODUCTION_STANDARDS.md.
 *
 *   hook (silent) + question   procedural black hole on the canonical HERO
 *                              POSE, held DEAD STATIC (pos [0,3,46] look
 *                              [0,0,-80]).
 *   explain_1 .. payoff_2      an opaque schematic panel (NEW module
 *                              rig/nearest-diagram.js, type
 *                              'nearestDiagram', fade 0.4) — Gaia BH1's
 *                              ~1,600 ly against the ~100,000 ly Milky Way,
 *                              then a zoom into our corner. Its bottom
 *                              (zoom) half reveals at explain_2.start, when
 *                              the narration first says "1,600 light-years".
 *                              Standard burned captions run for all these
 *                              lines too (the panel labels are additive).
 *   cta + cta_sub              HARD CUT back to the procedural hole, now on
 *                              an ORBIT PASS — the close MOVES.
 *
 * NEW: rig/nearest-diagram.js — same opaque-panel pattern as
 * rig/scale-comparison-diagram.js (video 5), new content. Wired into
 * rig.js's overlay dispatch + index.html. A new module, not an edit to a
 * protected rig file.
 *
 * FACTS (verified 2026-09-08): Gaia BH1 is "by far the black hole closest
 * to Earth that astronomers have yet found" (still nearest as of 2024;
 * Gaia BH3 is farther). ~478 pc ≈ 1,560 ly -> "about 1,600" per BBC Sky at
 * Night's own headline. Announced 2022, lead Kareem El-Badry (CfA
 * Harvard & Smithsonian). Found via ESA's Gaia astrometry: the wobble of
 * a Sun-like companion star in a ~186-day orbit around an unseen ~9.6 M_sun
 * object. "Almost certainly closer ones" — El-Badry: "there are probably a
 * lot that are closer". Milky Way stellar disc ~100,000 ly across.
 *
 * NON-LOOPING (open camera arc, cta_sub.end pose != t:0). rig/black-hole.js,
 * camera-rig.js, starfield.js, orbit-ring.js, captions.js all untouched.
 *
 * VOICE — Valf, pinned voiceId nNXPmxHfg9PtGzFxr9Zd, settings 0.4/0.8/0.3.
 *
 * `cta` closes the thought; `cta_sub` is standalone-only, trimmed by
 * scripts/concat.mjs for the compilation.
 */
(function (global) {
  const lerp = (a, b, x) => a + (b - a) * x;
  const mid = (w) => (w.start + w.end) / 2;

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
    voice: 'Valf',
    voiceId: 'nNXPmxHfg9PtGzFxr9Zd',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    lines: [
      { beat: 'hook', text: null, holdSeconds: 0.3 },

      // declarative-tension hook (same structure as segment 4's), not a
      // literal question — the Gaia BH1 name + 1,600 ly figure stay the
      // reveal in explain_1 / explain_2.
      { beat: 'question', text: "The nearest black hole to Earth is a lot closer than you'd think.", gapAfter: 0.35 },

      { beat: 'explain', text: "The closest one we know of is called Gaia BH1.", gapAfter: 0.3 },
      { beat: 'explain', text: "About 1,600 light-years away — found in 2022 by watching a star orbit something invisible.", gapAfter: 0.35 },

      { beat: 'payoff', text: "That sounds far. On a galactic scale, it's practically next door.", gapAfter: 0.3 },
      { beat: 'payoff', text: "And there are almost certainly closer ones we just haven't found yet.", gapAfter: 0.4 },

      { beat: 'cta', text: "The nearest black hole isn't some far-off exotic thing. It's a neighbor we just met.", gapAfter: 0.0, tail: 0.8 },

      { beat: 'cta_sub', text: "Subscribe for more like this.", gapAfter: 0.0, tail: 0.8 },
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

  const CONFIG = {
    meta: {
      id: 'how-close-is-the-nearest-black-hole',
      title: 'How Close Is the Nearest One?',
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    scene: {
      background: 0x02030a,
      fov: 55,
      ambientColor: 0x0a0c14,
      ambientIntensity: 0.4,
      lights: [],
      starfield: {
        seed: 20269171,
        layers: [
          { count: 2600, spread: 2600, size: 1.1, opacity: 0.45, drift: 0.002, color: 0xbcd3ff },
          { count: 1500, spread: 1700, size: 1.8, opacity: 0.7,  drift: 0.005, color: 0xffffff },
          { count: 700,  spread: 3400, size: 1.2, opacity: 0.62, drift: 0.011, color: 0xfff2df },
        ],
      },
    },

    bloom: { strength: 0.36, radius: 0.2, threshold: 0.95 },

    bodies: [
      {
        id: 'blackHole',
        kind: 'blackHole',
        position: [0, 0, -80],
        horizonRadius: 10,
        disk: {
          innerRadius: 17,
          outerRadius: 34,
          tilt: 32,
          spin: 0.2,
          colorInner: 0xf2c79c,
          colorMid: 0xff7a1e,
          colorOuter: 0x6e1403,
          alphaOuter: 0.55,
          midStop: 0.4,
          segments: 220,
          opacity: 1.0,
          rim: { color: 0xffe4c2, opacity: 0.55, width: 0.1 },
          doppler: 0.5,
          dopplerPhase: 0.0,
          waves: [
            { k: 2, amp: 0.13, phase: 0.7 },
            { k: 3, amp: 0.09, phase: 2.1 },
          ],
        },
        halo: false,
      },
    ],

    bursts: [],

    // ---- CAMERA — hero pose (hook/question), panel covers explain/payoff,
    // orbit-pass close on cta/cta_sub. OPEN arc, cta_sub.end != t:0.
    camera: {
      keyframes: (B) => [
        // 1. HERO POSE — dead static through hook + question, into the panel fade
        { t: 0,                   pos: [0, 3, 46],     look: [0, 0, -80] },
        { t: B.question.end,      pos: [0, 3, 46],     look: [0, 0, -80] },
        { t: B.explain_1.start,   pos: [0, 3, 46],     look: [0, 0, -80] },

        // 2. (panel covers explain_1..payoff_2) — unseen drift toward the
        //    orbit entry pose
        { t: mid(B.explain_2),    pos: [16, 10, 26],   look: [0, -4, -80] },
        { t: B.payoff_2.end,      pos: [27, 19, 20],   look: [1, -5, -80] },

        // 3. ORBIT PASS on cta + cta_sub — azimuth sweep left + descending
        { t: B.cta.start,         pos: [30, 22, 18],   look: [2, -6, -80] },
        { t: mid(B.cta),          pos: [10, 17, 6],    look: [0, -6, -80] },
        { t: B.cta.end,           pos: [-22, 12, 2],   look: [-2, -7, -80] },
        { t: B.cta_sub.end,       pos: [-40, 8, 28],   look: [-4, -8, -80] }, // still moving — open arc
      ],
    },

    // ---- OVERLAY — the distance schematic, faded in for the middle four
    // beats; its zoom half reveals at explain_2.start.
    overlays: (B) => [
      {
        type: 'nearestDiagram',
        start: B.explain_1.start,
        end: B.payoff_2.end,
        fade: 0.4,
        title: 'THE NEAREST BLACK HOLE',
      },
    ],

    // ---- CAPTIONS — one per spoken line, standard style/position, every
    // beat (panel beats included; the panel labels are additive).
    captions: {
      opts: { size: 39, bottom: '10%' },
      cues: (B) =>
        VO.lines
          .map((l, i) => ({ l, key: LINE_KEYS[i] }))
          .filter(({ l, key }) => l.text && B[key])
          .map(({ l, key }) => ({ start: B[key].start, end: B[key].end, text: l.text })),
    },
  };

  global.SR_CONFIG = CONFIG;
})(window);
