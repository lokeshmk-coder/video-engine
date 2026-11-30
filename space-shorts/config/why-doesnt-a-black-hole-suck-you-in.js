/*
 * VIDEO CONFIG — "Why Doesn't a Black Hole Suck You In?"
 * Compilation series "Black Holes: Everything We Know" — SEGMENT 2 of 7.
 * COMPILATION-ONLY (no cta_sub, no standalone metadata pass). See
 * PRODUCTION_STANDARDS.md.
 *
 * Condensed from video 4 (`black-hole-eats-earth.js`): same structural
 * template — blackHole + textured earth body + rig/orbit-ring.js — for the
 * "same mass, same orbit" demonstration, tightened to 6 spoken lines.
 * Procedural only.
 *
 * CAMERA — OPEN arc, NON-LOOPING:
 *   hook + question   canonical HERO POSE, held DEAD STATIC on the black
 *                     hole (pos [0,3,46] look [0,0,-80]).
 *   explain_1..2      orbit pass around the disk, then pull BACK so Earth
 *                     and its orbit come into frame; the dashed cyan
 *                     orbit-ring (rig/orbit-ring.js, verbatim) tweens up
 *                     mid explain_2 — "Earth's orbit doesn't change at all".
 *   payoff_1          WIDE: black hole + Earth + the unchanged orbit ring.
 *                     Earth is dark ("the only thing you'd lose is sunlight").
 *   payoff_2 + cta    ease back in toward the event horizon — "it's how
 *                     close you're allowed to get" -> "that's where it gets
 *                     dangerous" (segues to segment 3).
 *
 * SCENE / BODIES / lights / bloom / orbitRing reused from video 4 verbatim.
 * rig/black-hole.js, camera-rig.js, starfield.js, orbit-ring.js,
 * captions.js, celestial-body.js all untouched.
 *
 * VOICE — Valf, pinned voiceId nNXPmxHfg9PtGzFxr9Zd, settings 0.4/0.8/0.3.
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

      { beat: 'question', text: "Do black holes actually suck things in?", gapAfter: 0.35 },

      { beat: 'explain', text: "No. Gravity depends only on mass and distance — same as any star.", gapAfter: 0.3 },
      { beat: 'explain', text: "Swap our Sun for a black hole of the exact same mass, and Earth's orbit doesn't change at all.", gapAfter: 0.4 },

      { beat: 'payoff', text: "The only thing you'd lose is sunlight.", gapAfter: 0.35 },
      { beat: 'payoff', text: "What's different isn't the pull. It's how close you're allowed to get.", gapAfter: 0.4 },

      { beat: 'cta', text: "And that's where it gets dangerous.", gapAfter: 0.0, tail: 0.8 },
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
      id: 'why-doesnt-a-black-hole-suck-you-in',
      title: "Why Doesn't a Black Hole Suck You In?",
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // ---- SCENE — reused from video 4 (no star; cool starlight fill + a
    // weak warm point at the black hole so the disk rims Earth's inward
    // face; Earth still reads mostly dark). ----
    scene: {
      background: 0x02030a,
      fov: 55,
      ambientColor: 0x0a0c14,
      ambientIntensity: 0.4,
      // dimmer than video 4's fill (0.33 -> 0.24) and a tighter, weaker
      // warm point at the black hole (0.6/520 -> 0.32/300) — Earth sits
      // closer to the hole here, and it must read DARK to sell "the only
      // thing you'd lose is sunlight". Its night-lights emissive carries it.
      lights: [
        { color: 0xbfd4ff, intensity: 0.24, position: [140, 40, 120], distance: 1600 },
        { color: 0xffb066, intensity: 0.32, position: [0, 0, -80], distance: 300 },
      ],
      starfield: {
        seed: 20269171,
        layers: [
          { count: 2600, spread: 2600, size: 1.1, opacity: 0.45, drift: 0.002, color: 0xbcd3ff },
          { count: 1500, spread: 1700, size: 1.8, opacity: 0.7,  drift: 0.005, color: 0xffffff },
          { count: 700,  spread: 3400, size: 1.4, opacity: 0.65, drift: 0.011, color: 0xfff2df },
        ],
      },
    },

    bloom: { strength: 0.36, radius: 0.2, threshold: 0.95 },

    // ---- BODIES — blackHole (video 4 params verbatim) + earth (video 4's
    // textured Earth body verbatim, far out on its orbit) ----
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
      {
        id: 'earth',
        kind: 'planet',
        radius: 22,
        // closer to the black hole than video 4's Earth (which sat at
        // x:148 for a dist-~305 pull-back) so the "same orbit" wide shot —
        // black hole + full orbit ellipse + Earth — fits the frame at a
        // moderate ~230-unit distance for this tighter, shorter treatment.
        position: [86, -6, -62],
        color: 0x26618f,
        emissive: 0x0a1a2c,
        emissiveIntensity: 0.34,
        roughness: 0.85,
        metalness: 0.1,
        rimColor: 0x8fd0ff,
        rimOpacity: 0.3,
        rimScale: 1.05,
        spin: 0.06,
        seed: 5,
        surface: { strength: 0.8, freq: 0.1, warp: 0.35, accent: 0x2f7d55 },
        fresnelPower: 3.0,
        frostColor: 0xcfe6f2,
        frostEmissive: 0x1a3a52,
      },
    ],

    bursts: [],

    // ---- ORBIT RING — rig/orbit-ring.js verbatim, centred on the black
    // hole, through Earth. Hidden until mid explain_2, then held, faded out
    // before the cta push-in.
    orbitRing: {
      aroundBody: 'blackHole',
      throughBody: 'earth',
      color: 0x5ec6ff,
      baseOpacity: 0.0,
      dashed: true,
    },

    // ---- CAMERA — OPEN arc, NON-LOOPING (cta.end pose != t:0) ----
    camera: {
      keyframes: (B) => [
        // 1. HERO POSE — dead static through hook + question, into explain_1
        { t: 0,                   pos: [0, 3, 46],      look: [0, 0, -80] },
        { t: B.question.end,      pos: [0, 3, 46],      look: [0, 0, -80] },
        { t: B.explain_1.start,   pos: [0, 3, 46],      look: [0, 0, -80] },

        // 2. orbit pass around the disk (explain_1)
        { t: mid(B.explain_1),    pos: [-40, 12, -14],  look: [-2, -3, -80] }, // swung left, low: disk near edge-on
        { t: B.explain_1.end,     pos: [-24, 30, 30],   look: [-2, -2, -78] }, // rising, easing outward

        // 3. one smooth PULL BACK to the "same orbit" wide shot, HELD through
        //    explain_2 + payoff_1: black hole + full dashed orbit ellipse +
        //    Earth. The orbit-ring tweens up as this settles.
        { t: B.explain_2.start,   pos: [-4, 34, 78],    look: [12, -5, -78] }, // Earth + ring entering frame
        { t: B.explain_2.end,     pos: [18, 44, 190],   look: [40, -8, -75] }, // wide: whole system in frame
        { t: B.payoff_1.start,    pos: [22, 46, 205],   look: [42, -8, -75] }, // held ~wide
        { t: B.payoff_1.end,      pos: [20, 42, 180],   look: [36, -7, -76] }, // easing in slightly

        // 4. push back in toward the event horizon (payoff_2 + cta)
        { t: mid(B.payoff_2),     pos: [8, 12, 24],     look: [0, 0, -80] },
        { t: B.cta.start,         pos: [5, 7, 5],       look: [0, 0, -80] },   // tight on the void
        { t: B.cta.end,           pos: [6, 8, 13],      look: [0, 0, -80] },   // settle — != t:0
      ],
    },

    // ---- TWEENS — orbit-ring reveal as the pull-back settles, fade out
    // before the cta push-in ----
    tweens: (B) => [
      { target: 'orbitRing', at: B.explain_2.start,  to: { opacity: 1.0 }, duration: 1.6, ease: 'power2.out' },
      { target: 'orbitRing', at: B.payoff_2.start,   to: { opacity: 0.0 }, duration: 0.8, ease: 'power2.in' },
    ],

    // ---- CAPTIONS — one per spoken line, standard style/position ----
    captions: {
      opts: { size: 39, bottom: '10%' },
      cues: (B) =>
        VO.lines
          .map((l, i) => ({ l, key: LINE_KEYS[i] }))
          .filter(({ l, key }) => l.text && B[key])
          .map(({ l, key }) => ({ start: B[key].start, end: B[key].end, text: l.text })),
    },

    overlays: (B) => [],
  };

  global.SR_CONFIG = CONFIG;
})(window);
