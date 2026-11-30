/*
 * VIDEO CONFIG — "Why doesn't the moon fall into Earth?"
 *
 * Same structure as config/what-if-sun-disappeared.js. Everything
 * time-related is expressed relative to BEATS (B.<name>.start / .end),
 * never hard seconds.
 *
 * NOTE: this script has MULTIPLE lines under one beat name (`explain` x4,
 * `payoff` x3, `cta` x2). scripts/tts.mjs measures each line separately
 * and writes SUB-BEAT windows to timing.json: `explain_1`..`explain_4`
 * (spoken span only) plus an aggregate `explain` spanning all four. So
 * captions/camera can reference either `B.explain` (whole section) or
 * `B.explain_2` (that one sentence). `timing.json.lines[]` has the
 * ordered per-line detail.
 *
 * Beats come from config/why-doesnt-moon-fall.timing.json once
 * `npm run tts` has run; ESTIMATED_TIMING below drives `npm run preview`
 * until then.
 *
 * BODIES: Earth + Moon are the primary visual pair for most of the video
 * (Newton's cannonball is fundamentally a two-body picture). The Sun IS in
 * the scene as a third body but sits small and off to the upper-right,
 * only deliberately brought into frame by a camera move on cta_2 ("Even
 * Earth is falling around the sun...") which then returns to the pair for
 * the loop — so that line has something to reference without a third body
 * cluttering every other shot. The Sun body/material is reused verbatim
 * from what-if-sun-disappeared.js (only position + light intensity/
 * distance changed for this scene's scale) and carries the scene key
 * light itself. Earth reuses the exact textured-Earth body definition from
 * what-if-sun-disappeared.js (daymap/clouds/normalMap/nightmap all wired
 * already in rig/celestial-body.js) — only `position` changes. Moon is a
 * new body: daymap only (`nightMap:false, normalMap:false, clouds:false`),
 * ~0.27x Earth's radius, positioned close enough to read as orbiting it.
 *
 * CAMERA is one continuous CatmullRom spline (rig/camera-rig.js), last
 * keyframe == t:0 for a seamless loop. Arc: calm establishing 2-shot ->
 * sustained push in from the pair to a MOON CLOSE-UP (~1/2 frame) on
 * explain_2, brief hold, then a wide orbital arc around to the pair's
 * left through explain_3/4 -> pull back on payoff_1 ("it's an orbit") ->
 * wide/near-static on payoff_2 for the NEWTON'S CANNONBALL overlay ->
 * push-in + left arc on payoff_3/cta_1 -> cta_2 pan-and-return that
 * reveals the Sun, holds ~1.4s, then snaps back to the t:0 pose in the
 * last ~1.15s. (The payoff_2 overlay window and the cta_2 reveal are
 * unchanged; the explain and payoff_3/cta_1 spans were given real travel
 * after a render showed them reading as one static shot.)
 * OVERLAYS: a `cannonballDiagram` (rig/cannonball-diagram.js) up during
 * payoff_2. TWEENS: a small bloom bump while the Sun is in frame on
 * cta_2 (0.55 -> 0.85 -> 0.55) — the sun body position + key light
 * (intensity 1.1, distance 1600) are otherwise fixed for the whole
 * timeline, so Earth/Moon lighting only changes with viewing angle.
 * Captions: exact per-sub-beat windows from the measured timing.json.
 */
(function (global) {
  // ---- helper: a sub-window inside a beat, by fraction ----
  const lerp = (a, b, x) => a + (b - a) * x;
  const seg = (B, name, a, b) => ({
    start: lerp(B[name].start, B[name].end, a),
    end: lerp(B[name].start, B[name].end, b),
  });

  // ---- helper: the sub-beat key tts.mjs assigns each line ----
  // (bare beat name when it appears once; `<beat>_<n>` when it repeats).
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
  // VO SCRIPT
  // ---------------------------------------------------------------------
  const VO = {
    provider: 'elevenlabs',
    // Valf - Young & Energetic (same voice as what-if-sun-disappeared).
    // A newer/calmer alternative was scouted (Liam - Friendly US
    // Storyteller + a round of calm/casual candidates) but didn't land —
    // proceeding with Valf for this video per direction.
    voice: 'Valf',
    voiceId: 'nNXPmxHfg9PtGzFxr9Zd',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    lines: [
      { beat: 'hook', text: null, holdSeconds: 0.4 },
      { beat: 'question', text: "The moon is falling toward Earth. Right now.", gapAfter: 0.35 },
      { beat: 'explain', text: "Gravity never stops pulling it down.", gapAfter: 0.3 },
      { beat: 'explain', text: "But the moon is also moving sideways. Incredibly fast.", gapAfter: 0.35 },
      { beat: 'explain', text: "Fast enough that as it falls, the Earth curves away beneath it.", gapAfter: 0.35 },
      { beat: 'explain', text: "So it keeps falling. And missing.", gapAfter: 0.5 },
      { beat: 'payoff', text: "That's not a coincidence. It's an orbit.", gapAfter: 0.35 },
      { beat: 'payoff', text: "Newton imagined a cannonball fired so fast it would fall forever, circling the planet instead of hitting it.", gapAfter: 0.35 },
      { beat: 'payoff', text: "The moon has been doing exactly that. For four and a half billion years.", gapAfter: 0.5 },
      { beat: 'cta', text: "Every satellite up there is falling the same way.", gapAfter: 0.3 },
      { beat: 'cta', text: "Even Earth is falling around the sun. It's just really, really good at missing.", gapAfter: 0.0, tail: 0.7 },
    ],
  };

  const LINE_KEYS = subKeys(VO.lines); // parallel to VO.lines

  // ---- helper: FULL narration on screen, chunked across a beat window ----
  // (kept for parity with why-space-is-silent.js; the scaffold captions
  // below use a simpler per-line mapping since this script's lines are
  // already short single sentences.)
  const voText = (beat) => {
    const l = VO.lines.find((x) => x.beat === beat);
    return l && l.text ? l.text : '';
  };
  const chunkNarration = (beat, start, end, maxChars = 58) => {
    const text = voText(beat);
    if (!text) return [];
    const sentences = (text.match(/[^.!?:]+[.!?:]?/g) || [text]).map((s) => s.trim()).filter(Boolean);
    const units = [];
    const pushWrapped = (p) => {
      if (p.length <= maxChars) return void units.push(p);
      let cur = '';
      for (const w of p.split(/\s+/)) {
        if (cur && (cur + ' ' + w).length > maxChars) { units.push(cur); cur = w; }
        else cur = cur ? cur + ' ' + w : w;
      }
      if (cur) units.push(cur);
    };
    for (const s of sentences) {
      const last = units[units.length - 1];
      if (last && (last + ' ' + s).length <= maxChars) units[units.length - 1] = last + ' ' + s;
      else pushWrapped(s);
    }
    for (let i = units.length - 1; i > 0; i--) {
      if (units[i].length < 18) { units[i - 1] += ' ' + units.splice(i, 1)[0]; }
    }
    const totalLen = units.reduce((a, u) => a + u.length, 0) || 1;
    const LEAD = 0.12;
    const span = end - start;
    const out = [];
    let cursor = start;
    for (const u of units) {
      const dur = span * (u.length / totalLen);
      out.push({ start: Math.max(start, cursor - LEAD), end: cursor + dur, text: u });
      cursor += dur;
    }
    return out;
  };

  // ---- Fallback timing so `npm run preview` works before the first tts run ----
  // Estimates each line from its char count, lays them out with the real
  // gaps/tail/holds, and emits the same shape tts.mjs will (sub-beats +
  // aggregates). `npm run tts` overwrites this with measured values.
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
      id: 'why-doesnt-moon-fall',
      title: "Why doesn't the moon fall into Earth?",
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // ---- SCENE ----
    // The Sun IS a visible body (see `bodies` below) and carries the key
    // light itself, positioned where it sits in frame — so lit hemispheres
    // point at the on-screen sun. `scene.lights` is therefore empty; only a
    // dim ambient fill remains so shadow sides aren't pure black.
    // Lighting tuned (2026-09-01) off the manual test values from review:
    // key light ~1.1 (from the sun body) + low, high-threshold bloom, so
    // neither the Moon's high-albedo disc nor Earth's sub-solar point
    // clips to white, while the sun's emissive still blooms.
    scene: {
      background: 0x02030a,
      fov: 55,
      ambientColor: 0x0b0d16,
      ambientIntensity: 0.5,
      lights: [],
      starfield: {
        seed: 20260901,
        layers: [
          { count: 2600, spread: 2600, size: 1.1, opacity: 0.45, drift: 0.002, color: 0xbcd3ff },
          { count: 1500, spread: 1700, size: 1.8, opacity: 0.7,  drift: 0.005, color: 0xffffff },
          // inner layer spread widened 1000 -> 1600: this video's camera path
          // gets closer to the (camera-relative) star cloud than the other two,
          // so the nearest big points were rendering chunky. Wider spread pushes
          // them out. Per-config value only — rig/starfield.js stays untouched.
          { count: 700,  spread: 1600, size: 2.7, opacity: 0.92, drift: 0.011, color: 0xfff2df },
        ],
      },
    },

    // low strength + HIGH threshold: only the sun's emissive is bright
    // enough to bloom; the lit planet/moon surfaces sit under the threshold
    // so they never self-bloom to white (the old 1.1 / 0.22 clipped both).
    bloom: { strength: 0.55, radius: 0.55, threshold: 0.8 },

    // ---- BODIES — sun (reused from what-if-sun-disappeared) + earth (reused
    //      as-is, textured) + moon (new, daymap-only) ----
    // The sun sits well off to the upper-right, small in frame — it's only
    // deliberately revealed by a camera move on cta_2 ("Even Earth is
    // falling around the sun..."). Its `light` is the scene key light;
    // intensity/distance dialed down from the what-if-sun values (2.4/1500)
    // for this scene's scale so it doesn't blow out the two near bodies.
    bodies: [
      {
        id: 'sun',
        kind: 'star',
        radius: 7,
        position: [190, 52, -25],
        color: 0xffe4a8,
        emissive: 0xffb64a,
        emissiveIntensity: 2.4,
        rimColor: 0xffd27f,
        rimOpacity: 0.5,
        rimScale: 1.25,
        spin: 0.15,
        coronaColor: 0xffcf87,
        coronaScale: 7,
        coronaOpacity: 0.9,
        light: { color: 0xffe6c4, intensity: 1.1, distance: 1600 },
        frostColor: 0x2a2f36,
        frostEmissive: 0x05070a,
      },
      {
        id: 'earth',
        kind: 'planet',
        radius: 24,
        position: [0, -4, -80],
        // -- reused verbatim from what-if-sun-disappeared.js's earth body --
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
      {
        id: 'moon',
        kind: 'planet',
        radius: 6.5,               // ~0.27x Earth's radius (real ratio)
        position: [42, 16, -94],   // close offset from earth -> reads as orbiting it
        dayMap: '2k_moon.jpg',
        nightMap: false,           // no city lights on the moon
        normalMap: false,          // no normal map in this texture set for the moon
        clouds: false,             // airless — no cloud shell
        color: 0xffffff,
        roughness: 1.0,            // dusty airless rock, no specular highlights
        metalness: 0.0,
        rimOpacity: 0,             // no atmosphere -> Fresnel shell intensity is 0 (invisible)
        spin: 0.03,
      },
    ],

    bursts: [],

    // ---- ORBIT RING — a thin glowing cyan ellipse in the REAL 3D scene
    // (rig/orbit-ring.js), centred on Earth and passing exactly through the
    // Moon's position, in the most-horizontal plane through both. Same cyan
    // as the cannonballDiagram "orbit" arc, to tie schematic and scene
    // together. A faint hint from frame 1 (baseOpacity), tweened up to full
    // on payoff_1 ("...it's an orbit") and back out by cta_1 (see `tweens`).
    orbitRing: {
      aroundBody: 'earth',
      throughBody: 'moon',
      color: 0x5ec6ff,
      baseOpacity: 0.18,
      dashed: true,
    },

    // ---- CAMERA — one continuous spline (rig/camera-rig.js). First & last
    // keyframe coincide -> closed curve -> seamless loop. The camera-relative
    // starfield (rig/starfield.js) means travel is unconstrained now — big
    // pushes/arcs are fine, no ballooning.
    //
    // Reworked for real motion (the earlier version read as ~30s of one
    // static 2-shot). Now: establishing hold -> sustained push from the
    // pair all the way in to a MOON CLOSE-UP (~1/2 frame) on explain_2,
    // brief hold, then a wide orbital arc from the Moon's side around to
    // the pair's left through explain_3/4 -> pull back on payoff_1 ->
    // near-static wide for the payoff_2 overlay (UNCHANGED) -> push-in +
    // left arc through payoff_3/cta_1 -> cta_2 sun-reveal + loop-back
    // (UNCHANGED). Consecutive ~3s samples now differ clearly in
    // distance/angle/framing.
    camera: {
      keyframes: (B) => [
        // establishing 2-shot — Earth + Moon with margin (ref moonvid_establishing)
        { t: 0,                  pos: [10, 10, 170], look: [14, 4, -85] },
        { t: B.question.start,   pos: [10, 10, 164], look: [14, 4, -85] },

        // explain_1 "gravity never stops pulling it down" — begin the push in
        { t: B.explain_1.start,  pos: [16, 12, 120], look: [16, 3, -85] },

        // explain_2 "the moon is also moving sideways, incredibly fast" —
        // whip to the Moon and drive all the way in to a close-up (~1/2 frame),
        // then hold it to the end of the line
        { t: B.explain_2.start,  pos: [32, 18, 30],  look: [40, 15, -92] },
        { t: (B.explain_2.start + B.explain_2.end) / 2, pos: [49, 22, -68], look: [42, 16, -94] }, // MOON CLOSE-UP
        { t: B.explain_2.end,    pos: [49, 22, -68], look: [42, 16, -94] },                        // ...held

        // explain_3 "Earth curves away beneath it" — pull off the Moon and
        // arc wide: up over the pair, then around to their left side
        { t: B.explain_3.start,  pos: [46, 24, -52], look: [39, 13, -92] },
        { t: (B.explain_3.start + B.explain_3.end) / 2, pos: [8, 20, 58], look: [22, 7, -86] },
        { t: B.explain_3.end,    pos: [-16, 14, 92], look: [12, 3, -84] },

        // explain_4 "so it keeps falling. and missing." — keep drifting left/back
        { t: (B.explain_4.start + B.explain_4.end) / 2, pos: [-24, 9, 112], look: [8, 2, -83] },

        // payoff_1 "...it's an orbit" — pull back for a fuller view of the pair
        { t: B.payoff_1.start,   pos: [-10, 14, 178], look: [14, 4, -84] },

        // payoff_2 (Newton's cannonball) — wide + near-static behind the
        // near-opaque diagram panel. UNCHANGED (overlay beat).
        { t: B.payoff_2.start,   pos: [14, 15, 212], look: [19, -8, -83] },
        { t: (B.payoff_2.start + B.payoff_2.end) / 2, pos: [13, 15, 216], look: [19, -8, -83] },
        { t: B.payoff_2.end - 0.6, pos: [13, 13, 197], look: [19, -3, -84] },

        // payoff_3 "...for 4.5 billion years" — dive in hard on the real pair
        // (z 165 -> 70, Earth ~1/3 frame) while arcing left and low
        { t: B.payoff_3.start,   pos: [6, 10, 165],  look: [16, 3, -85] },
        { t: (B.payoff_3.start + B.payoff_3.end) / 2, pos: [-8, 4, 70], look: [6, 0, -84] },

        // cta_1 "every satellite is falling the same way" — swing hard to the
        // pair's LEFT while still close (viewing them side-on), then climb and
        // pull back out before the reveal swing
        { t: B.cta_1.start,      pos: [-40, 8, 60],  look: [-4, 2, -82] },
        { t: (B.cta_1.start + B.cta_1.end) / 2, pos: [-30, 14, 135], look: [12, 6, -84] },

        // cta_2 "Even Earth is falling around the sun..." — swing right to reveal
        // the Sun, HOLD ~1.4s, then snap back to the t:0 pose. UNCHANGED.
        { t: B.cta_2.start,      pos: [24, 11, 172], look: [55, 9, -72] },
        { t: B.cta_2.start + 1.4, pos: [9, 12, 178], look: [130, 24, -46] },
        { t: B.cta_2.end - 2.2,  pos: [7, 13, 184],  look: [170, 35, -34] }, // Sun framed right
        { t: B.cta_2.end - 1.15, pos: [7, 13, 185],  look: [172, 35, -33] }, // ...held
        { t: B.cta.end,          pos: [10, 10, 170], look: [14, 4, -85] },   // == t:0 -> seamless loop
      ],
    },

    // ---- TWEENS ----
    //  • bloom: a small lift while the Sun is in frame on cta_2 (0.55 ->
    //    0.72 -> 0.55; radius/threshold untouched).
    //  • orbitRing: the 3D orbit ellipse fades from its faint baseOpacity
    //    hint up to full on payoff_1 ("...it's an orbit"), holds through
    //    payoff_2 + payoff_3, then fades out over the last ~1s before
    //    cta_1.start (so it's gone before the pair is pulled close and
    //    before the cta_2 sun reveal).
    tweens: (B) => [
      { target: 'bloom', at: B.cta_2.start + 1.0, to: { strength: 0.72 }, duration: 1.4, ease: 'power2.out' },
      { target: 'bloom', at: B.cta_2.end - 1.5,   to: { strength: 0.55 }, duration: 1.3, ease: 'power2.inOut' },

      { target: 'orbitRing', at: B.payoff_1.start,   to: { opacity: 1.0 }, duration: 1.3, ease: 'power2.out' },
      { target: 'orbitRing', at: B.cta_1.start - 1.0, to: { opacity: 0.0 }, duration: 1.0, ease: 'power2.in' },
    ],

    // ---- CAPTIONS — one cue per spoken line, keyed to the EXACT measured
    //      sub-beat window (no seg() fractions). ----
    captions: {
      opts: { size: 42, bottom: '12%' },
      cues: (B) =>
        VO.lines
          .map((l, i) => ({ l, key: LINE_KEYS[i] }))
          .filter(({ l, key }) => l.text && B[key])
          .map(({ l, key }) => ({ start: B[key].start, end: B[key].end, text: l.text })),
    },

    // ---- OVERLAYS — Newton's-cannonball schematic during payoff_2 (the
    // single most re-tellable line). Fades out by payoff_2.end.
    overlays: (B) => [
      { type: 'cannonballDiagram', start: B.payoff_2.start, end: B.payoff_2.end, fade: 0.5 },
    ],
  };

  global.SR_CONFIG = CONFIG;
})(window);
