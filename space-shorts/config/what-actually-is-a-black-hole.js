/*
 * VIDEO CONFIG — "What Actually Is a Black Hole?"
 * Compilation series "Black Holes: Everything We Know" — SEGMENT 1 of 7.
 * See PRODUCTION_STANDARDS.md.
 *
 * Each segment is an independent, self-contained Short on the same pipeline
 * as videos 1-5 (tts / capture / broll / sfx / mux / srt / thumbnail). Only
 * after all 7 render does scripts/concat.mjs stitch the long-form cut.
 *
 * SEGMENT 1 — the definition beat. `black-hole.js` only, no other bodies,
 * no overlay, no tweens.
 *
 * SCRIPT: standard tight scheme.
 * hook (silent) / question / explain x3 / payoff x2 / cta / cta_sub.
 *   `cta`      — insight-close / segue. Stays as the segment's final beat
 *               when stitched into the compilation.
 *   `cta_sub`  — "Subscribe for more like this." Standalone-publish only;
 *               scripts/concat.mjs trims this beat (video + audio) by
 *               default so segments 1-6 flow together on their cta closes.
 *               (Segment 7's own subscribe line is the series closer and is
 *               kept either way.)
 *
 * COLD OPEN: t:0 opens DIRECTLY on the real NASA accretion-disk footage
 * (NASA/SVS 13326, Schnittman) — not the procedural scene. The clip runs
 * under `hook` + `question` and cuts to the procedural scene at (or just
 * before) `explain_1`. Spliced by scripts/broll.mjs with `--at 0`; broll
 * re-burns the `question` caption over the footage. Because the first and
 * last frames are now different footage, THIS CONFIG DOES NOT LOOP — the
 * camera arc is OPEN (like video 5), cta.end pose != t:0 pose. Do not
 * "fix" it into a loop.
 *
 * SFX (pilot — first use of the sound-design capability): one subtle cue —
 * a low rumble/whoosh under the hard cut from the real footage back to the
 * procedural scene (~question.end / explain_1.start). Layered by
 * scripts/sfx.mjs AFTER broll and BEFORE mux. CC0 source, logged in
 * assets/sfx/CREDITS.md. Sits well under the VO. Cut it if it does not
 * clearly earn its place.
 *
 * CAMERA: a real ORBIT PASS (video 4's technique) — azimuth AND elevation
 * sweep through the explain beats so the tilted disk visibly rotates
 * through view. Establishing/static for the scene reveal at explain_1,
 * then orbit, then a returning arc to a hero close on cta. NOT a static
 * push-in. rig/camera-rig.js unchanged.
 *
 * black-hole.js disk params are video 4's, reused verbatim. rig/black-
 * hole.js itself is NOT touched.
 *
 * VOICE — Valf, pinned voiceId nNXPmxHfg9PtGzFxr9Zd ("VALF - Young &
 * Energetic", ElevenLabs, category "professional"; verified against the
 * live API 2026-09-05). Same voice + settings as shipped videos 1-5. (Tony
 * / 1OaX9RPWpMIJElNXQlIp is shelved — an untested variable removed as a
 * confound while the rest of this segment's fixes are validated.) Name
 * lookup is NOT relied on — the id is pinned.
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

  // ---------------------------------------------------------------------
  // VO SCRIPT — 7 spoken lines.
  // ---------------------------------------------------------------------
  const VO = {
    provider: 'elevenlabs',
    // Valf - Young & Energetic — same voice as videos 1-5. Five "Valf"
    // voices exist in the shared library, so the id is PINNED and the name
    // lookup is not relied on.
    voice: 'Valf',
    voiceId: 'nNXPmxHfg9PtGzFxr9Zd',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    lines: [
      // hook: silent cold-open beat — real NASA footage is on screen here
      // (spliced by broll.mjs), not the procedural scene.
      { beat: 'hook', text: null, holdSeconds: 0.3 },

      { beat: 'question', text: "There's a line around every black hole where escaping means outrunning light itself.", gapAfter: 0.35 },

      { beat: 'explain', text: "Cross it, and nothing — not even light — gets back out.", gapAfter: 0.3 },
      { beat: 'explain', text: "It forms when a massive star burns out and its core collapses under its own weight — unstoppably.", gapAfter: 0.35 },
      { beat: 'explain', text: "That line has a name: the event horizon. Its size depends only on mass — for our Sun, about 3 kilometers out.", gapAfter: 0.4 },

      { beat: 'payoff', text: "A star-sized black hole is only kilometers across. A supermassive one can be bigger than the entire Solar System.", gapAfter: 0.35 },
      { beat: 'payoff', text: "Same rule. An enormous range of scale.", gapAfter: 0.4 },

      // `cta` is the insight-close / segue — it stays as the segment's last
      // beat when this is stitched into the compilation (see header).
      { beat: 'cta', text: "Cross that line, and there's no version of physics that lets you leave.", gapAfter: 0.0, tail: 0.8 },

      // `cta_sub` is the standalone-publish-only subscribe ask. scripts/
      // concat.mjs trims this beat (video + audio) by default when building
      // the long-form cut, so segments flow together on their cta closes.
      { beat: 'cta_sub', text: "Subscribe for more like this.", gapAfter: 0.0, tail: 0.8 },
    ],
  };

  const LINE_KEYS = subKeys(VO.lines);

  // ---- Fallback timing so `npm run preview` works before the first tts run ----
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
      id: 'what-actually-is-a-black-hole',
      title: 'What Actually Is a Black Hole?',
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // ---- SCENE ----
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

    // ---- BODIES — one blackHole, video 4's disk params verbatim ----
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

    // ---- CAMERA — OPEN arc (rig/camera-rig.js unchanged, NON-LOOPING).
    // t:0..question.end is covered by the cold-open NASA footage, so those
    // keyframes are held static — the procedural scene REVEALS at
    // explain_1 on a clean establishing pose, then the ORBIT PASS runs
    // through explain_1..explain_3 (azimuth + elevation sweep so the
    // tilted disk visibly rotates), then a returning arc eases to a hero
    // close on cta. cta.end pose deliberately != t:0 pose.
    camera: {
      keyframes: (B) => [
        // 0. COLD OPEN — covered by real footage; camera parked on the pose
        //    the procedural scene will reveal on.
        { t: 0,                   pos: [12, 11, 40],    look: [0, -8, -80] },
        { t: B.question.start,    pos: [12, 11, 40],    look: [0, -8, -80] },
        { t: B.explain_1.start,   pos: [12, 11, 40],    look: [0, -8, -80] },  // SCENE REVEAL — first visible procedural frame

        // 1. ORBIT PASS explain_1..explain_3 — dist ~95-175, strong
        //    downward look so the disk stays high and the lower third
        //    stays clear for captions.
        { t: mid(B.explain_1),    pos: [0, 13, 16],     look: [0, -10, -80] }, // push in, begin swinging left
        { t: B.explain_2.start,   pos: [-88, 12, -46],  look: [-3, -10, -80] },// far LEFT, low: disk near edge-on
        { t: mid(B.explain_2),    pos: [-84, 50, -120], look: [-3, -8, -82] }, // LEFT + HIGH: ellipse opens
        { t: B.explain_3.start,   pos: [-16, 64, -170], look: [-2, -8, -82] }, // BEHIND + HIGH: looking down the disk
        { t: mid(B.explain_3),    pos: [60, 44, -150],  look: [0, -8, -82] },  // round to the RIGHT side, high
        { t: B.explain_3.end,     pos: [58, 24, -12],   look: [2, -8, -82] },  // right side, coming toward the front

        // 2. payoff — returning arc: pull back across the front (disk small
        //    & high), then ease back in (still moving throughout)
        { t: B.payoff_1.start,    pos: [34, 20, 62],    look: [0, -8, -80] },
        { t: mid(B.payoff_1),     pos: [4, 18, 92],     look: [0, -8, -80] },  // front, widest
        { t: B.payoff_2.start,    pos: [-10, 14, 66],   look: [0, -8, -80] },  // front-left, easing in

        // 3. cta — ease to a strong 3/4 hero close (NOT matched to t:0)
        { t: B.cta.start,         pos: [8, 12, 46],     look: [0, -8, -80] },
        { t: B.cta.end,           pos: [14, 11, 38],    look: [0, -8, -80] },  // hero close — open arc, no loop

        // 4. cta_sub — a gentle continued settle under the subscribe ask
        //    (this beat is trimmed for the compilation; the drift is only
        //    seen on the standalone publish).
        { t: B.cta_sub.end,       pos: [18, 13, 46],    look: [1, -8, -80] },
      ],
    },

    // ---- CAPTIONS — one cue per spoken line, EXACT measured sub-beat
    // window. The `question` cue is burned over the cold-open footage by
    // broll.mjs (same text/style, via rig/captions.js).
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
