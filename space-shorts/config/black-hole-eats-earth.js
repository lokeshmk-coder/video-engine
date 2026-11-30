/*
 * VIDEO CONFIG — "Could a Black Hole Actually Eat Earth?"
 *
 * Structure copied from config/why-doesnt-moon-fall.js. Everything
 * time-related is expressed relative to BEATS (B.<name>.start / .end),
 * never hard seconds.
 *
 * MULTIPLE lines per beat (`explain` x4, `payoff` x3, `cta` x2) — same as
 * videos 2 & 3. scripts/tts.mjs measures each line separately and writes
 * SUB-BEAT windows (`explain_1`..`explain_4`, spoken span only) plus an
 * aggregate `explain` spanning all four. Camera/captions can reference
 * either. `timing.json.lines[]` has the ordered per-line detail. Beats
 * come from config/black-hole-eats-earth.timing.json once `npm run tts`
 * has run; ESTIMATED_TIMING below drives `npm run preview` until then.
 *
 * THE ONE NEW VISUAL VARIABLE: the black hole itself (rig/black-hole.js —
 * event horizon + tilted additive accretion disk). Everything else is
 * already-validated rig: Valf voice (pinned id), one continuous
 * CatmullRom spline camera (rig/camera-rig.js untouched), hook lands
 * <1s, multi-line explain beats, rig/starfield.js reused verbatim,
 * rig/orbit-ring.js reused verbatim (aroundBody swapped to 'blackHole').
 * NO gravitational lensing / composer effect — see the TODO(v5+) note in
 * rig/black-hole.js.
 *
 * BODIES: blackHole (new, at scene centre, carries no light — it is not a
 * star) + earth (the textured Solar System Scope Earth body reused
 * verbatim from why-doesnt-moon-fall.js — only `position` changes; it
 * sits far out on its orbit). There is NO sun body: the premise is that
 * the black hole replaced it. Lighting is therefore a faint cool starlight
 * fill (as in what-if-sun-disappeared's post-blackout scene) plus one weak
 * warm point at the black hole so its accretion disk throws a subtle rim
 * on Earth's inward face — Earth still reads mostly dark ("the only thing
 * we'd lose is sunlight"); its night-lights emissive map carries it, same
 * trick as the post-blackout Earth in video 2.
 *
 * CAMERA (new spline; rig/camera-rig.js itself unchanged) — the 5 stages
 * from the brief:
 *   1. HOOK: hard cut straight to the black-hole silhouette against the
 *      starfield, disk already glowing — frame 0 is already tight on it,
 *      no dolly-in, no fade from black.
 *   2. PUSH IN toward it through `question` / into `explain_1` ("a black
 *      hole just replaced the Sun").
 *   3. ORBIT PASS around the disk through `explain_1..explain_4` — the
 *      tilted ellipse rotates in view (edge-on -> open -> from above),
 *      selling the 3D form immediately; avoids video 3's "static shot for
 *      30s" first cut.
 *   4. PULL BACK on `payoff_1..payoff_3` to reveal Earth's orbit-ring path
 *      around the black hole — the orbit is UNCHANGED (the twist). The
 *      dashed cyan ellipse (rig/orbit-ring.js) fades up here.
 *   5. TIGHT FINAL PUSH: dive back in over `cta_1` (the real-photo beat)
 *      onto the blazing inner ring, then right onto the event horizon for
 *      the closing line `cta_2`, then a quick pop back to the t:0 pose for
 *      a seamless loop.
 *
 * OVERLAYS: none (one new visual variable only). The 2019 EHT photo of
 * M87* is referenced as a spoken fact on `cta_1` over our own rendered
 * disk (whose palette is modelled on the NASA/SVS + EHT imagery) and
 * carried on the thumbnail with its separate "EHT Collaboration, CC BY
 * 4.0" credit — it is NOT composited in as a still (that would need a new
 * overlay component).
 * TWEENS: orbitRing opacity 0 -> 1 on payoff_1, back to 0 before the cta_1
 * push; a small bloom lift while diving the inner ring on cta_1/cta_2.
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
    // Valf - Young & Energetic — same voice as videos 2 & 3. The shared
    // library has five "Valf" voices (past collisions: a wrong "Aaron"
    // match, five "Valf" variants), so the id is PINNED here and the name
    // lookup must not be relied on.
    voice: 'Valf',
    voiceId: 'nNXPmxHfg9PtGzFxr9Zd',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    // Lines kept short (<=~62 chars) so each caption is a 2-3 line block,
    // not a 5-7 line wall — several land on tight camera shots where a big
    // block would cover the whole frame.
    lines: [
      { beat: 'hook', text: null, holdSeconds: 0.3 },
      { beat: 'question', text: "A black hole just replaced the Sun. Same exact mass.", gapAfter: 0.35 },
      { beat: 'explain', text: "Gravity depends on mass and distance. Nothing else.", gapAfter: 0.3 },
      { beat: 'explain', text: "Neither one changed — so Earth's orbit doesn't either.", gapAfter: 0.35 },
      { beat: 'explain', text: "We keep circling. Same speed, same path.", gapAfter: 0.35 },
      { beat: 'explain', text: "The only thing we lose is sunlight.", gapAfter: 0.5 },
      { beat: 'payoff', text: "Black holes don't suck. Same mass means the same pull.", gapAfter: 0.35 },
      { beat: 'payoff', text: "What changes is how close you can get before there's no way out.", gapAfter: 0.35 },
      { beat: 'payoff', text: "Past the event horizon, every path leads inward. Even light's.", gapAfter: 0.5 },
      { beat: 'cta', text: "In 2019 we photographed one. That ring is bent light.", gapAfter: 0.3 },
      { beat: 'cta', text: "Gravity doesn't care what makes it. Only how close you get.", gapAfter: 0.0, tail: 0.7 },
    ],
  };

  const LINE_KEYS = subKeys(VO.lines); // parallel to VO.lines

  // ---- helper: FULL narration on screen, chunked across a beat window ----
  // (kept for parity with the other configs; the captions below use a
  // simpler per-line mapping since this script's lines are already short.)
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
      id: 'black-hole-eats-earth',
      title: 'Could a Black Hole Actually Eat Earth?',
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // ---- SCENE ----
    // No star in this scene (the black hole replaced it). A faint cool
    // starlight fill keeps Earth legibly modelled; one weak warm point at
    // the black hole gives the accretion disk a subtle rim on Earth's
    // inward face. Ambient is low so the void reads as a true void.
    scene: {
      background: 0x02030a,
      fov: 55,
      ambientColor: 0x0a0c14,
      ambientIntensity: 0.4,
      lights: [
        // cool starlight fill — Earth stays modelled but clearly dim
        { color: 0xbfd4ff, intensity: 0.33, position: [140, 40, 120], distance: 1600 },
        // weak warm glow FROM the accretion disk at the black hole
        { color: 0xffb066, intensity: 0.6, position: [0, 0, -80], distance: 520 },
      ],
      starfield: {
        // seed chosen by a 30k-seed search maximising the nearest-point
        // distance in the two bright layers (L1 ~171, L2 ~362 units) — the
        // camera-relative cloud always has *some* near point and shrinking
        // size/spread alone didn't move it; this is the best available.
        seed: 20269171,
        layers: [
          { count: 2600, spread: 2600, size: 1.1, opacity: 0.45, drift: 0.002, color: 0xbcd3ff },
          { count: 1500, spread: 1700, size: 1.8, opacity: 0.7,  drift: 0.005, color: 0xffffff },
          // inner (bright/foreground) layer: widened (2600 -> 3400), points
          // shrunk (2.7 -> 1.4) and dimmed (0.92 -> 0.65) vs the moon video —
          // this camera's cta_2 push gets closer to the camera-relative
          // cloud, and a big bright near point read as a chunky square by
          // frame top. Per-config only — rig/starfield.js untouched.
          { count: 700,  spread: 3400, size: 1.4, opacity: 0.65, drift: 0.011, color: 0xfff2df },
        ],
      },
    },

    // Only the disk's thin additive inner rim (and the beamed bright limb)
    // should bloom; the disk body is normal-blended and must NOT flare into
    // a halo. threshold raised 0.82 -> 0.95 and radius tightened 0.45 -> 0.2
    // so bloom stays a local rim glow instead of washing the whole disk —
    // this scene has no other bright emitter (no star body), so it only
    // affects the black hole. Small lift on the cta_1/cta_2 inner-ring dive.
    bloom: { strength: 0.36, radius: 0.2, threshold: 0.95 },

    // ---- BODIES — blackHole (new) + earth (reused verbatim, textured) ----
    bodies: [
      {
        id: 'blackHole',
        kind: 'blackHole',
        position: [0, 0, -80],
        horizonRadius: 10,
        disk: {
          innerRadius: 17,     // clear gap between the void and the disk's inner edge
          outerRadius: 34,
          tilt: 32,            // degrees toward edge-on -> reads as an ellipse ring
          spin: 0.2,           // rad/sec about the disk normal (pure fn of t)
          colorInner: 0xf2c79c, // warm-bright, luma ~0.80 -> below the 0.95 bloom threshold
          colorMid: 0xff7a1e,   // orange
          colorOuter: 0x6e1403, // deep red
          alphaOuter: 0.55,
          midStop: 0.4,
          segments: 220,
          opacity: 1.0,
          rim: { color: 0xffe4c2, opacity: 0.55, width: 0.1 }, // thin additive white-hot inner edge
          // angular structure baked into the vertex colours (pure fn of the
          // segment angle -> disk.rotation.z sweeps it, still seek-safe):
          // Doppler-style beaming (one limb bright, opposite limb dim) plus
          // low-frequency density waves so it reads as a spinning surface,
          // not a uniform ring.
          doppler: 0.5,         // limb brightness ranges ~0.5x .. ~1.5x
          dopplerPhase: 0.0,
          waves: [
            { k: 2, amp: 0.13, phase: 0.7 },
            { k: 3, amp: 0.09, phase: 2.1 },
          ],
        },
        halo: false, // a BackSide rim shell just added a distracting seam across the void
      },
      {
        id: 'earth',
        kind: 'planet',
        radius: 24,
        position: [148, -10, -58],  // far out on its orbit — clear of the disk during the explain orbit-pass
        // -- reused verbatim from why-doesnt-moon-fall.js's earth body --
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

    // ---- ORBIT RING — rig/orbit-ring.js reused verbatim; central body
    // reference swapped to the black hole. Thin dashed cyan ellipse in the
    // real 3D scene, centred on the black hole, passing through Earth.
    // Hidden through the hook + orbit-pass (baseOpacity ~0), tweened up on
    // payoff_1 for the "orbit unchanged" reveal, faded back out before the
    // cta_1 push-in.
    orbitRing: {
      aroundBody: 'blackHole',
      throughBody: 'earth',
      color: 0x5ec6ff,
      baseOpacity: 0.0,
      dashed: true,
    },

    // ---- CAMERA — one continuous spline (rig/camera-rig.js). First & last
    // keyframe coincide -> closed curve -> seamless loop. Coordinates are a
    // first pass, to be tuned against the isolation render before the full
    // build (see the brief's review discipline).
    camera: {
      keyframes: (B) => [
        // 1. HOOK — frame 0 already on the silhouette: black disc, glowing
        //    disk-ellipse around it, starfield in the corners. No dolly-in.
        //    Viewing distance ~90-130 is where this body reads as a disk;
        //    only the final cta_2 push goes closer than that.
        { t: 0,                  pos: [10, 13, 26],   look: [0, 0, -80] },
        { t: B.question.start,   pos: [9, 11, 8],     look: [0, 0, -80] },

        // 2. PUSH IN through `question` -> `explain_1` (to ~dist 80, no closer)
        { t: B.explain_1.start,  pos: [7, 10, -4],    look: [0, 0, -80] },

        // 3. ORBIT PASS around the disk through explain_1..explain_4 —
        //    azimuth + elevation sweep at ~dist 80-110 so the tilted
        //    ellipse rotates in view (side -> from above/behind -> round
        //    to the front) and stays legible AS a disk the whole time.
        { t: B.explain_2.start,  pos: [-70, 6, -32],  look: [-4, 0, -80] },  // swung left, low: disk near edge-on
        { t: (B.explain_2.start + B.explain_2.end) / 2, pos: [-84, 34, -74], look: [-4, 0, -80] }, // left + high: ellipse opens
        { t: B.explain_3.start,  pos: [-26, 54, -142], look: [-2, 0, -82] }, // behind + high: looking down the disk
        { t: (B.explain_3.start + B.explain_3.end) / 2, pos: [52, 34, -138], look: [0, 0, -82] }, // round to the right side
        { t: B.explain_4.start,  pos: [46, 18, -8],   look: [0, 0, -82] },   // back toward the front-right
        { t: (B.explain_4.start + B.explain_4.end) / 2, pos: [34, 22, 44], look: [6, 0, -82] },  // easing outward -> pull-back

        // 4. PULL BACK on payoff — reveal Earth + the (unchanged) orbit ring
        { t: B.payoff_1.start,   pos: [22, 32, 130],  look: [58, -8, -74] },
        { t: B.payoff_2.start,   pos: [40, 50, 225],  look: [70, -10, -72] }, // widest — whole system + dashed ellipse
        { t: (B.payoff_2.start + B.payoff_2.end) / 2, pos: [42, 50, 233], look: [70, -10, -72] },
        { t: B.payoff_3.start,   pos: [24, 34, 160],  look: [46, -8, -76] }, // ease back toward the black hole

        // 5. TIGHT FINAL PUSH — dive the blazing inner ring on cta_1
        //    ("that ring is bent light"), then right onto the event horizon
        //    and HOLD there through the close on cta_2, then a fast 0.6s
        //    pop-out to the t:0 pose for the seamless loop.
        { t: B.cta_1.start,      pos: [14, 18, 74],   look: [0, 0, -80] },
        { t: (B.cta_1.start + B.cta_1.end) / 2, pos: [8, 10, 16], look: [0, 0, -80] }, // diving the inner ring
        { t: B.cta_1.end,        pos: [5, 6, -14],    look: [0, 0, -80] },
        { t: B.cta_2.start,      pos: [3, 4, -34],    look: [0, 0, -80] },   // right onto the horizon
        { t: B.cta_2.end - 0.6,  pos: [2, 3, -50],    look: [0, 0, -80] },   // HOLD tight through the closing line
        { t: B.cta.end,          pos: [10, 13, 26],   look: [0, 0, -80] },   // fast pop-out -> == t:0, seamless loop
      ],
    },

    // ---- TWEENS ----
    //  • orbitRing: faint-to-full on payoff_1 ("...orbit doesn't change"),
    //    hold through payoff_2/3, fade out over the ~1s before cta_1.
    //  • bloom: small lift while diving the blazing inner ring on cta_1,
    //    back down by the end.
    tweens: (B) => [
      { target: 'orbitRing', at: B.payoff_1.start,     to: { opacity: 1.0 }, duration: 1.3, ease: 'power2.out' },
      { target: 'orbitRing', at: B.cta_1.start - 1.0,  to: { opacity: 0.0 }, duration: 0.9, ease: 'power2.in' },

      { target: 'bloom', at: B.cta_1.start,       to: { strength: 0.55 }, duration: 1.2, ease: 'power2.out' },
      { target: 'bloom', at: B.cta_2.end - 1.2,   to: { strength: 0.36 }, duration: 1.0, ease: 'power2.inOut' },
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

    // ---- OVERLAYS — none (one new visual variable only). ----
    overlays: (B) => [],
  };

  global.SR_CONFIG = CONFIG;
})(window);
