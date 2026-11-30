/*
 * VIDEO CONFIG — "What's at the Center?"
 * Compilation series "Black Holes: Everything We Know" — SEGMENT 5 of 7.
 * See PRODUCTION_STANDARDS.md.
 *
 * PROCEDURAL ONLY — deliberately no real footage. Nobody has observed a
 * singularity or Hawking radiation; there is no photograph or
 * simulation-footage equivalent the way there was for the EHT photo
 * (seg 4) or the accretion disk (seg 1). Stock footage here would be
 * decoration, not substance — fails the earns-its-place check on its face.
 *
 * CAMERA — OPEN arc, NON-LOOPING. Two parts:
 *   hook + question         the canonical HERO POSE, held DEAD STATIC
 *                           (pos [0,3,46] look [0,0,-80]) — see
 *                           PRODUCTION_STANDARDS.md "Canonical camera poses".
 *   explain_1 .. cta_sub     one continuous ORBIT PASS — azimuth AND
 *                           elevation sweep (video 4 / segment 1 technique),
 *                           dist ~90-175, so the tilted disk visibly
 *                           rotates through view the whole time. The hero
 *                           pose is NOT held for the runtime (segment 1's
 *                           original mistake). "Opens on the hero pose ->
 *                           closes on an orbit pass" per the standard.
 *
 * black-hole.js disk params are video 4's, reused verbatim. rig/black-
 * hole.js, camera-rig.js, starfield.js, orbit-ring.js, captions.js all
 * untouched (protected).
 *
 * VOICE — Valf, pinned voiceId nNXPmxHfg9PtGzFxr9Zd, settings 0.4/0.8/0.3
 * (same as shipped videos 1-5 and segments 1/4). Name lookup not relied on.
 *
 * `cta` closes the thought; `cta_sub` is the standalone-only subscribe ask,
 * trimmed by scripts/concat.mjs for the compilation.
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

      { beat: 'question', text: "So what's actually inside a black hole?", gapAfter: 0.35 },

      { beat: 'explain', text: "Nobody knows. At the center, general relativity — our best physics — simply stops giving answers.", gapAfter: 0.35 },
      { beat: 'explain', text: "Even black holes don't last forever, in theory. A process called Hawking radiation, incredibly slowly.", gapAfter: 0.35 },

      { beat: 'payoff', text: "A black hole like those would take unimaginably longer than the age of the universe to evaporate.", gapAfter: 0.35 },
      { beat: 'payoff', text: "So slow, we've never actually observed it happening.", gapAfter: 0.4 },

      { beat: 'cta', text: "Nothing lasts forever. Some things just take longer than the universe has existed so far.", gapAfter: 0.0, tail: 0.8 },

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
      id: 'whats-at-the-center-of-a-black-hole',
      title: "What's at the Center?",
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

    // ---- CAMERA — hero pose (hook/question), then one continuous orbit
    // pass explain_1..cta_sub. OPEN arc, cta_sub.end pose != t:0.
    camera: {
      keyframes: (B) => [
        // 1. HERO POSE — dead static through hook + question and into the
        //    start of explain_1
        { t: 0,                   pos: [0, 3, 46],      look: [0, 0, -80] },
        { t: B.question.end,      pos: [0, 3, 46],      look: [0, 0, -80] },
        { t: B.explain_1.start,   pos: [0, 3, 46],      look: [0, 0, -80] },

        // 2. ORBIT PASS — azimuth + elevation sweep, dist ~90-175
        { t: mid(B.explain_1),    pos: [-6, 14, 22],    look: [0, -11, -80] },  // push in, swing left
        { t: B.explain_2.start,   pos: [-92, 12, -48],  look: [-3, -10, -80] }, // far LEFT, low: disk near edge-on
        { t: mid(B.explain_2),    pos: [-88, 50, -118], look: [-3, -8, -82] },  // LEFT + HIGH: ellipse opens
        { t: B.payoff_1.start,    pos: [-18, 64, -172], look: [-2, -8, -82] },  // BEHIND + HIGH: looking down the disk
        { t: mid(B.payoff_1),     pos: [58, 46, -150],  look: [0, -8, -82] },   // round to the RIGHT side, high
        { t: B.payoff_2.start,    pos: [56, 24, -14],   look: [2, -8, -82] },   // right side, coming toward the front

        // 3. still orbiting on the close — pull back across the front, ease
        //    around (never parked; open arc)
        { t: B.cta.start,         pos: [32, 20, 60],    look: [0, -8, -80] },
        { t: mid(B.cta),          pos: [4, 18, 92],     look: [0, -8, -80] },   // front, widest
        { t: B.cta_sub.end,       pos: [-24, 12, 50],   look: [-3, -8, -80] },  // easing left — != t:0
      ],
    },

    // ---- CAPTIONS — one per spoken line, standard style/position ----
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
