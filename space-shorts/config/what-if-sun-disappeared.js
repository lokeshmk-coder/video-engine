/*
 * VIDEO CONFIG — "What if the sun disappeared?"
 *
 * Same structure as config/why-space-is-silent.js. Everything
 * time-related is expressed relative to BEATS (B.<name>.start / .end),
 * never hard seconds.
 *
 * NOTE: this script has MULTIPLE lines under one beat name (`explain` ×4,
 * `payoff` ×3, `cta` ×2). scripts/tts.mjs measures each line separately
 * and writes SUB-BEAT windows to timing.json: `explain_1`..`explain_4`
 * (spoken span only) plus an aggregate `explain` spanning all four. So
 * captions/camera can reference either `B.explain` (whole section) or
 * `B.explain_2` (that one sentence). `timing.json.lines[]` has the
 * ordered per-line detail.
 *
 * Beats come from config/what-if-sun-disappeared.timing.json once
 * `npm run tts` has run; ESTIMATED_TIMING below drives `npm run preview`
 * until then.
 *
 * Built against the measured sub-beats in
 * what-if-sun-disappeared.timing.json. Central event: the sun's light
 * cuts out ABRUPTLY at ~explain_4.end (the word "out") — a `body.sun`
 * tween drops emissive/light + a `bloom` tween drops strength, both
 * `power4.in` over 0.22 s. The sun stays in the scene as a cold dark
 * sphere. Earth then drifts off in a straight line (`body.earth` dx/dz
 * tween) with the camera trailing it; a `body.earth` frost tween cools
 * its colour during cta_1. Camera is one continuous spline that returns
 * to the exact t:0 frame for a seamless loop.
 *
 * Engine features this leans on (all generic, added alongside this
 * config): tween targets `body.<id>` and `scene`; per-keyframe `fov`;
 * `?video=<id>` on index.html / capture.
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
    // "Valf – Young & Energetic" — descriptive "hyped", American young
    // male ("Young Youthful, Energetic, Funny and Happy"). NOTE: the
    // shared library has 5 different "Valf" voices, so a name-only lookup
    // is ambiguous — `voiceId` is pinned. (id verified against
    // /v1/shared-voices: nNXPmxHfg9PtGzFxr9Zd == "Valf - Young & Energetic".)
    voice: 'Valf',
    voiceId: 'nNXPmxHfg9PtGzFxr9Zd',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    lines: [
      { beat: 'hook', text: null, holdSeconds: 0.4 },
      { beat: 'question', text: "What if the sun just disappeared? Right now.", gapAfter: 0.35 },
      { beat: 'explain', text: "You wouldn't notice. Not instantly.", gapAfter: 0.35 },
      { beat: 'explain', text: "Sunlight takes eight minutes to reach Earth.", gapAfter: 0.3 },
      { beat: 'explain', text: "So for eight more minutes, the sky looks completely normal.", gapAfter: 0.35 },
      { beat: 'explain', text: "Then the light just... goes out.", gapAfter: 0.5 },
      { beat: 'payoff', text: "But here's the twist: gravity has the same eight-minute delay.", gapAfter: 0.35 },
      { beat: 'payoff', text: "Earth won't fall toward the sun's old spot. There's nothing pulling it there anymore.", gapAfter: 0.35 },
      { beat: 'payoff', text: "Instead, we fly off in a straight line. Into the dark.", gapAfter: 0.5 },
      { beat: 'cta', text: "Within a week, the oceans start freezing over.", gapAfter: 0.3 },
      { beat: 'cta', text: "The sun isn't just giving us light. It's the only thing keeping us from drifting into nothing.", gapAfter: 0.0, tail: 0.7 },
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
      id: 'what-if-sun-disappeared',
      title: 'What if the sun disappeared?',
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // ---- SCENE ----
    // ambient starts low (bright sun dominates), then a `scene` tween ticks
    // it + the starfield up after the light goes out ("darker but starrier").
    scene: {
      background: 0x02030a,
      fov: 55,
      ambientColor: 0x0b0d16,
      ambientIntensity: 0.7,
      lights: [
        // faint cool fill so the Earth stays legibly modelled after the
        // sun dies (starlight) — dark, but not murky-dark. Bumped
        // 0.28 -> 0.35 after preview review.
        { color: 0xbfd4ff, intensity: 0.35, position: [-140, 50, 60], distance: 1400 },
      ],
      starfield: {
        seed: 19770902,
        layers: [
          { count: 2600, spread: 2600, size: 1.1, opacity: 0.45, drift: 0.002, color: 0xbcd3ff },
          { count: 1500, spread: 1700, size: 1.8, opacity: 0.7,  drift: 0.005, color: 0xffffff },
          { count: 700,  spread: 1000, size: 2.7, opacity: 0.92, drift: 0.011, color: 0xfff2df },
        ],
      },
    },

    // bright while the sun is lit; the light-out tween drops it to ~0.
    bloom: { strength: 1.3, radius: 0.65, threshold: 0.2 },

    // ---- BODIES — sun (star) + earth (planet), why-space-is-silent scale ----
    bodies: [
      {
        id: 'sun',
        kind: 'star',
        radius: 7,
        position: [58, 9, -4],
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
        light: { color: 0xffe6c4, intensity: 2.4, distance: 1500 },
        // after the light-out tween sets frost:1, the dark sphere reads cold
        frostColor: 0x2a2f36,
        frostEmissive: 0x05070a,
      },
      {
        id: 'earth',
        kind: 'planet',
        radius: 24,
        position: [-46, -3, -58],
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
        // cta_1 frost tween shifts the material toward this
        frostColor: 0xcfe6f2,
        frostEmissive: 0x1a3a52,
      },
    ],

    bursts: [],

    // ---- CAMERA — one continuous spline (rig/camera-rig.js). Loop: last kf
    // == t:0 kf exactly. Tuned after preview review:
    //   • explain barely moves (was pushing in) and looks between the two
    //     bodies (x~10-16), so BOTH stay in frame through the light-out at
    //     ~explain_4.end — the "sun there, then gone" beat.
    //   • a hold-near-Earth keyframe at cta_2.end-1.15s, then a quick pull
    //     back to origin in the last ~1.15s, so the closing line isn't over
    //     empty starfield.
    camera: {
      keyframes: (B) => [
        { t: 0,                     pos: [0, 16, 250],    look: [10, 4, -42] },  // establishing 2-shot (pulled back for margin)
        { t: B.question.start,      pos: [1, 15, 246],    look: [11, 4, -42] },
        { t: B.explain_1.start,     pos: [2, 15, 241],    look: [12, 4, -42] },  // explain: hold, drift subtly
        { t: B.explain_2.start,     pos: [3, 14, 237],    look: [13, 4, -42] },
        { t: B.explain_3.start,     pos: [4, 14, 233],    look: [13, 4, -42] },
        { t: B.explain_4.start,     pos: [5, 13, 230],    look: [14, 4, -42] },
        { t: B.explain_4.end,       pos: [7, 12, 226],    look: [16, 3, -41], fov: 53 }, // FLINCH — small kick + slight punch-in, paired with light-out
        { t: B.payoff_1.start,      pos: [4, 14, 224],    look: [13, 4, -42], fov: 55 }, // HOLD the 2-shot — sun now a dark sphere, both still framed
        { t: B.payoff_2.start,      pos: [-2, 13, 172],   look: [-20, 1, -54] },  // now swing over to trail Earth
        { t: B.payoff_3.start,      pos: [-38, 8, 95],    look: [-64, -4, -70] }, // following it into the dark
        { t: B.cta_1.start,         pos: [-74, 5, 45],    look: [-91, -7, -85] }, // hold on Earth (frost begins)
        { t: B.cta_2.start,         pos: [-104, 7, 35],   look: [-115, -10, -99] },
        { t: B.cta_2.end - 1.15,    pos: [-134, 4, 18],   look: [-147, -13, -118] }, // still trailing Earth for the closing line
        { t: B.cta_2.end,           pos: [0, 16, 250],    look: [10, 4, -42] },   // quick pull-back → == t:0, seamless loop
      ],
    },

    // ---- TWEENS ----
    tweens: (B) => [
      // THE LIGHT GOES OUT — abrupt, on the word "out" (~explain_4.end).
      { target: 'body.sun', at: B.explain_4.end - 0.1, to: { emissiveMul: 0.02, lightMul: 0, frost: 1 }, duration: 0.22, ease: 'power4.in' },
      { target: 'bloom',    at: B.explain_4.end - 0.1, to: { strength: 0.06 }, duration: 0.22, ease: 'power4.in' },

      // space reads darker-but-starrier once the glare is gone
      { target: 'scene', at: B.explain_4.end + 0.05, to: { ambientIntensity: 1.0, starfieldOpacity: 1.4 }, duration: 1.4, ease: 'power2.out' },

      // EARTH FLIES OFF in a straight line — brief accel, then constant velocity
      { target: 'body.earth', at: B.payoff_2.start, to: { dx: -18, dy: -1, dz: -12 }, duration: B.payoff_3.start - B.payoff_2.start, ease: 'power2.in' },
      { target: 'body.earth', at: B.payoff_3.start, to: { dx: -110, dy: -12, dz: -66 }, duration: B.cta_2.end - B.payoff_3.start, ease: 'none' },

      // oceans start freezing — cool colour shift on the planet
      { target: 'body.earth', at: B.cta_1.start + 0.15, to: { frost: 0.85 }, duration: (B.cta_1.end - B.cta_1.start) - 0.3, ease: 'power1.inOut' },

      // Earth falls to a near-silhouette for the closing thesis — the scene
      // ambient lift (tuned for the old flat material) over-reveals the real
      // daymap by the cta beats, contradicting "the oceans start freezing
      // over". albedoMul dims only reflected light; the city-lights emissive
      // map is untouched and does the visual work. Starts before cta_1 so it's
      // settled by the time that line lands; holds through cta_2.
      { target: 'body.earth', at: B.cta_1.start - 0.5, to: { albedoMul: 0.35 }, duration: 1.5, ease: 'power2.out' },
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

    overlays: (B) => [],
  };

  global.SR_CONFIG = CONFIG;
})(window);
