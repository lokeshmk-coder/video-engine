/*
 * VIDEO CONFIG — "Why is space silent?"
 *
 * This is the only file you write for a new short (plus a matching
 * VO script). No engine code changes. See README.md.
 *
 * Everything time-related is expressed relative to BEATS (B.<name>.start /
 * .end), never hard seconds, so when the real VO comes out a little
 * longer or shorter the camera moves and captions slide with it.
 *
 * Beats come from config/why-space-is-silent.timing.json, which
 * `npm run build` regenerates by measuring the actual VO clips. Until
 * that file exists, ESTIMATED_TIMING below drives `npm run preview`.
 */
(function (global) {
  // ---- helper: a sub-window inside a beat, by fraction ----
  const lerp = (a, b, x) => a + (b - a) * x;
  const seg = (B, name, a, b) => ({
    start: lerp(B[name].start, B[name].end, a),
    end: lerp(B[name].start, B[name].end, b),
  });

  // ---------------------------------------------------------------------
  // VO SCRIPT  — consumed by scripts/tts.mjs (one clip per line with vo).
  // `hook` has no VO (silent visual). `gapAfter` is added after the clip.
  // ---------------------------------------------------------------------
  const VO = {
    provider: 'elevenlabs',
    // "Valf – Young & Energetic" (ElevenLabs shared library): descriptive
    // "hyped", American young male, "youthful, energetic, funny and happy".
    // High-energy hook voice for Shorts. Not in the account's personal
    // voice list but synthesizes by id fine. Swap `voiceId` + re-run
    // `npm run tts` to change.
    voice: 'Valf',
    voiceId: 'nNXPmxHfg9PtGzFxr9Zd',
    modelId: 'eleven_multilingual_v2',
    // TUNING STARTING POINT — not final. Energetic voice already very
    // dynamic; stability 0.4 (not 0.35) to keep it from getting erratic,
    // style 0.3 keeps the energy. Adjust after a listen of the full track.
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    lines: [
      { beat: 'hook', text: null, holdSeconds: 2.0 },
      { beat: 'question', text: "Why can't you hear anything in space?", gapAfter: 0.45 },
      {
        beat: 'explain',
        text:
          "Sound is a vibration. It needs stuff to travel through: air, water, molecules passing the wave along. " +
          "Space is a vacuum. Almost nothing is out there, so there's nothing to carry the vibration.",
        gapAfter: 0.5,
      },
      {
        beat: 'payoff',
        text:
          "If a star exploded right next to you, you'd feel the heat, and see the blinding light. But you would hear absolutely nothing.",
        gapAfter: 0.5,
      },
      {
        beat: 'cta',
        text:
          "So how do astronauts talk up there? Radio waves. Not sound. Light can cross a vacuum. Sound never will.",
        gapAfter: 0.0,
        tail: 0.7,
      },
    ],
  };

  // ---- helper: put a beat's FULL narration on screen ----
  // Splits that beat's exact VO text into readable caption-sized lines and
  // lays them across [start,end] in proportion to length. Deterministic:
  // no randomness, pure function of the beat window, so it stays
  // frame-locked. (Not word-level synced — this pipeline has no forced
  // aligner — but each line lands within the window it's spoken in.)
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
    // fold any runt (< 18 chars, usually a trailing "the vibration.") back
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

  // Fallback timing so `npm run preview` works before the first build.
  // `npm run build` overwrites this with measured values.
  const ESTIMATED_TIMING = (() => {
    const fps = 30;
    const d = { hook: 2.0, question: 2.6, explain: 15.5, payoff: 9.0, cta: 8.2 };
    let c = 0;
    const beats = {};
    for (const k of ['hook', 'question', 'explain', 'payoff', 'cta']) {
      beats[k] = { start: c, end: c + d[k] };
      c += d[k];
    }
    return { fps, duration: c, beats, estimated: true };
  })();

  const CONFIG = {
    meta: {
      id: 'why-space-is-silent',
      title: 'Why is space silent?',
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    scene: {
      background: 0x02030a,
      fov: 55,
      ambientColor: 0x0a0a15,
      ambientIntensity: 0.9,
      lights: [
        { color: 0xbfd4ff, intensity: 0.5, position: [-120, 60, 40], distance: 1200 },
      ],
      starfield: {
        seed: 20240509,
        layers: [
          { count: 2600, spread: 2600, size: 1.1, opacity: 0.5, drift: 0.002, color: 0xbcd3ff },
          { count: 1500, spread: 1700, size: 1.8, opacity: 0.75, drift: 0.005, color: 0xffffff },
          { count: 700, spread: 1000, size: 2.7, opacity: 0.95, drift: 0.011, color: 0xfff2df },
        ],
      },
    },

    bloom: { strength: 1.35, radius: 0.65, threshold: 0.2 },

    bodies: [
      {
        id: 'planet',
        kind: 'planet',
        radius: 24,
        position: [-46, -2, -60],
        color: 0x2e5a86,
        emissive: 0x0a1626,
        emissiveIntensity: 0.35,
        roughness: 0.85,
        metalness: 0.1,
        rimColor: 0x6bb3ff,
        rimOpacity: 0.28,
        rimScale: 1.05,
        spin: 0.05,
        // --- surface / atmosphere (rig/celestial-body.js planet branch) ---
        seed: 7,
        surface: { strength: 0.85, freq: 0.09, warp: 0.35, accent: 0x244f77 },
        fresnelPower: 3.0,
        // atmoIntensity defaults to rimOpacity*3; set explicitly to override
      },
      {
        id: 'star',
        kind: 'star',
        radius: 7,
        position: [60, 10, 0],
        color: 0xffe4a8,
        emissive: 0xffb64a,
        emissiveIntensity: 2.4,
        rimColor: 0xffd27f,
        rimOpacity: 0.5,
        rimScale: 1.25,
        spin: 0.15,
        coronaColor: 0xffcf87,
        coronaScale: 7,
        coronaOpacity: 0.85,
        light: { color: 0xffe6c4, intensity: 2.2, distance: 1400 },
      },
    ],

    // the silent explosion — fires just after frame 0 so the hook opens on the flash
    bursts: [
      {
        id: 'blast',
        origin: [60, 10, 0],
        startTime: 0.12,
        count: 620,
        seed: 424242,
        speedMin: 10,
        speedMax: 74,
        drag: 0.16,
        size: 2.3,
        color: 0xff9a3c,
        colorCore: 0xffe9c9,
        life: 26,
        flashColor: 0xfff4d6,
        flashSize: 120,
        flashDuration: 0.6,
      },
    ],

    // ---- CAMERA (function of beats) ----
    camera: {
      keyframes: (B) => [
        { t: 0, pos: [0, 18, 244], look: [22, 6, -44], ease: 'none' },
        { t: B.question.start, pos: [6, 16, 214], look: [42, 8, -14], ease: 'power1.inOut' },
        { t: B.explain.start, pos: [14, 13, 168], look: [56, 9, -2], ease: 'power1.inOut' },
        { t: lerp(B.explain.start, B.explain.end, 0.55), pos: [30, 9, 116], look: [60, 10, 0], ease: 'power1.inOut' },
        { t: B.explain.end, pos: [24, 12, 132], look: [40, 6, -20], ease: 'power1.inOut' },
        { t: B.payoff.start, pos: [-8, 14, 150], look: [-44, -1, -60], ease: 'power1.inOut' },
        { t: lerp(B.payoff.start, B.payoff.end, 0.6), pos: [-104, 8, -34], look: [-46, -2, -60], ease: 'sine.inOut' },
        { t: B.cta.start, pos: [-66, 18, 116], look: [-18, 3, -52], ease: 'power1.inOut' },
        { t: B.cta.end, pos: [0, 18, 244], look: [22, 6, -44], ease: 'power2.inOut' }, // == t:0  → loop
      ],
    },

    // ---- generic tweens (optional). Ramp bloom up on the blast, back down. ----
    tweens: (B) => [
      { target: 'bloom', at: 0, to: { strength: 2.1 }, duration: 0.01, ease: 'none' },
      { target: 'bloom', at: 0.7, to: { strength: 1.45 }, duration: 2.2, ease: 'power2.out' },
      { target: 'bloom', at: B.payoff.start, to: { strength: 1.7 }, duration: 1.5, ease: 'sine.inOut' },
      { target: 'bloom', at: B.cta.start, to: { strength: 1.45 }, duration: 2.0, ease: 'sine.inOut' },
    ],

    // ---- CAPTIONS (function of beats) ----
    // Full narration burned in (Shorts are watched muted). Each spoken
    // beat's exact VO text is chunked and spread across its beat window by
    // `chunkNarration`. `hook` has no caption (silent visual).
    captions: {
      opts: { size: 44, bottom: '12%' },
      cues: (B) => [
        ...chunkNarration('question', B.question.start, B.question.end),
        ...chunkNarration('explain', B.explain.start, B.explain.end),
        ...chunkNarration('payoff', B.payoff.start, B.payoff.end),
        ...chunkNarration('cta', B.cta.start, B.cta.end),
      ],
    },

    // ---- OVERLAYS (function of beats) ----
    overlays: (B) => [
      { type: 'ringDiagram', start: lerp(B.explain.start, B.explain.end, 0.30), end: lerp(B.explain.start, B.explain.end, 0.60), fade: 0.45 },
    ],
  };

  global.SR_CONFIG = CONFIG;
})(window);
