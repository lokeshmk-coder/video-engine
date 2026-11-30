/*
 * VIDEO CONFIG — "What Happens If You Fall Into a Black Hole?"  (video 5)
 *
 * Direct sequel to config/black-hole-eats-earth.js (video 4). Same
 * structure. Everything time-related is relative to BEATS
 * (B.<name>.start/.end), never hard seconds.
 *
 * MULTIPLE lines per beat (`explain` x4, `payoff` x3, `cta` x2) — same as
 * videos 2-4. scripts/tts.mjs writes SUB-BEAT windows explain_1..4 etc.
 * plus aggregates. Camera/captions reference either.
 *
 * ============================================================= NON-LOOPING
 * THIS CONFIG DOES NOT LOOP. The final camera keyframe is deliberately NOT
 * equal to the t:0 keyframe — this video is a one-way plunge into a black
 * hole, and it ends on black with the camera still drifting inward. Every
 * other video in the series ends on a seamless loop (t:B.cta.end pose ==
 * t:0 pose); this one intentionally breaks that. camera-rig.js builds an
 * OPEN CatmullRom curve when first != last keyframe — that is correct here.
 * DO NOT "fix" this into a loop.
 * ============================================================================
 *
 * TWO new things vs video 4, both content-only within existing patterns
 * (no new rig modules, no black-hole.js changes):
 *   1. rig/scale-comparison-diagram.js — a new STATIC 2D schematic overlay
 *      (same "opaque panel takes over the frame" convention as
 *      cannonball-diagram.js / ring-diagram.js), keyed `type:
 *      'scaleComparisonDiagram'`. Two schematic circles (solar-mass vs
 *      supermassive horizon) with the two tidal-acceleration numbers.
 *   2. The non-looping camera arc (above).
 *
 * NOT done (out of scope, same as video 4): no new black-hole geometry, no
 * rendering two black holes at true relative scale in 3D (the scale
 * contrast lives in the 2D overlay), no gravitational lensing.
 * rig/black-hole.js is reused EXACTLY as fixed in video 4 (asymmetric
 * disk, Part A/B bloom containment) — not re-touched.
 *
 * BODIES: one `blackHole`, reusing video 4's disk params verbatim. The
 * "which black hole" (solar-mass in the first plunge, supermassive in the
 * second) is carried by the narration + the 2D overlay, NOT by rendering
 * two different bodies.
 *
 * CAMERA — one continuous OPEN spline (rig/camera-rig.js unchanged). Five
 * phases:
 *   1. HOOK (t:0..question): already mid-fall — camera moving inward from
 *      frame 0, disk sliding past at an angle. No static establishing
 *      hold. (NB: rig/starfield.js is camera-relative and does NOT
 *      parallax on camera translation — "streaking stars" aren't
 *      available; the motion cue is the disk sliding past + the hole
 *      looming. Same documented limitation as video 4.)
 *   2. question..explain_2: continue the plunge toward the (implied
 *      solar-mass) hole, keyframes spaced for visible ACCELERATION
 *      (no camera shake — camera-rig.js has no shake and is protected).
 *   3. explain_3..explain_4: hard cut to a STATIC hold behind the
 *      scale-comparison-diagram overlay (the jump between the phase-2-end
 *      pose and the hold pose reads as a cut under the overlay's fade-in).
 *   4. payoff_1..payoff_3: cut back, resume the plunge toward the (implied
 *      supermassive) hole using the SAME black-hole.js asset. Cross the
 *      horizon during payoff_1 (camera passes through the black shell).
 *      A fade-to-black colour grade runs payoff_1.end..payoff_3 via
 *      EXISTING tween proxies only (body.blackHole.diskOpacity -> 0,
 *      scene.starfieldOpacity -> a faint hint, scene.ambientIntensity ->
 *      0, bloom.strength -> 0). No new geometry.
 *   5. cta_1..cta_2: near-total darkness, a faint starfield still ahead
 *      (implying the fall continues), end on black. Camera does NOT return
 *      to t:0.
 *
 * OVERLAYS: scaleComparisonDiagram up during explain_3..explain_4.
 */
(function (global) {
  const lerp = (a, b, x) => a + (b - a) * x;
  const seg = (B, name, a, b) => ({
    start: lerp(B[name].start, B[name].end, a),
    end: lerp(B[name].start, B[name].end, b),
  });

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
    // Valf - Young & Energetic — same voice as videos 2-4. Five "Valf"
    // voices exist in the shared library, so the id is PINNED and the name
    // lookup is not relied on.
    voice: 'Valf',
    voiceId: 'nNXPmxHfg9PtGzFxr9Zd',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    // Lines trimmed to <=~68 chars (2-3 caption lines each) from the
    // build-prompt's verbatim script, which estimated to ~51s with 7-9
    // line caption walls. Every beat + key phrase kept; the precise tidal
    // figures (19.6 billion m/s^2 vs 0.0000019 m/s^2) live in the
    // description and the scale-comparison overlay, not the captions.
    lines: [
      { beat: 'hook', text: null, holdSeconds: 0.3 },
      { beat: 'question', text: "Last video: a black hole the Sun's mass. This time, you fall in.", gapAfter: 0.35 },
      { beat: 'explain', text: "You never reach the edge. Your feet get pulled harder than your head.", gapAfter: 0.3 },
      { beat: 'explain', text: "That stretch is billions of g's. You rip apart hundreds of km out.", gapAfter: 0.4 },
      { beat: 'explain', text: "Make it supermassive, though, and the math flips.", gapAfter: 0.3 },
      { beat: 'explain', text: "Its horizon is so far from the center, the stretch there is tiny.", gapAfter: 0.45 },
      { beat: 'payoff', text: "You could cross that horizon feeling less than standing up.", gapAfter: 0.35 },
      { beat: 'payoff', text: "From outside, no one sees it. You just fade — redder, dimmer, forever.", gapAfter: 0.35 },
      { beat: 'payoff', text: "From inside, you're still falling — toward a center no math agrees on.", gapAfter: 0.4 },
      { beat: 'cta', text: "Even Einstein's own math gives up right there.", gapAfter: 0.3 },
      { beat: 'cta', text: "That's the next one. Subscribe so you don't miss it.", gapAfter: 0.0, tail: 0.8 },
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
      id: 'what-happens-if-you-fall-into-a-black-hole',
      title: 'What Happens If You Fall Into a Black Hole?',
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // ---- SCENE ----
    // No star body. The disk is unlit (MeshBasicMaterial) so it needs no
    // light; nothing else is in the scene. A faint ambient only so the
    // scene-darkening tween has something to pull to zero.
    scene: {
      background: 0x02030a,
      fov: 55,
      ambientColor: 0x0a0c14,
      ambientIntensity: 0.4,
      lights: [],
      starfield: {
        // reuses video 4's tuned block; inner layer shrunk a touch more
        // (1.4 -> 1.2) because this plunge camera closes hard on the
        // camera-relative cloud repeatedly. Per-config only — starfield.js
        // untouched. Verified for chunky near-points in isolation review.
        seed: 20269171,
        layers: [
          { count: 2600, spread: 2600, size: 1.1, opacity: 0.45, drift: 0.002, color: 0xbcd3ff },
          { count: 1500, spread: 1700, size: 1.8, opacity: 0.7,  drift: 0.005, color: 0xffffff },
          { count: 700,  spread: 3400, size: 1.2, opacity: 0.62, drift: 0.011, color: 0xfff2df },
        ],
      },
    },

    // video 4's fixed bloom values (Part A containment). Faded to 0 by the
    // darkening tween during the second plunge.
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

    // ---- CAMERA — one continuous OPEN spline. NON-LOOPING (see header).
    // First keyframe (t:0) and last keyframe (t:B.cta.end) are deliberately
    // different poses. Coordinates are a first pass, tuned against the
    // isolation render before the full build.
    camera: {
      keyframes: (B) => [
        // 1. HOOK — already mid-fall: low + close so the disk rakes past near edge-on
        { t: 0,                  pos: [17, 4, 86],    look: [-6, 0, -90] },
        { t: B.question.start,   pos: [13, 3, 58],    look: [-4, 0, -88] },

        // 2. PLUNGE — accelerating toward the (implied solar-mass) hole
        { t: B.explain_1.start,  pos: [9, 3, 30],     look: [-2, 0, -84] },
        { t: B.explain_2.start,  pos: [4, 2, -16],    look: [0, 0, -82] },
        { t: (B.explain_2.start + B.explain_2.end) / 2, pos: [2, 1, -42], look: [0, 0, -82] },
        { t: B.explain_2.end,    pos: [1, 0, -58],    look: [0, 0, -82] },  // hole looming, near frame-fill

        // 3. DIAGRAM — hard cut to a STATIC hold behind the overlay. Held
        //    well back (dist ~126) so the re-plunge in phase 4 starts on a
        //    COMPACT, recognisable black-hole-with-disk, not a black blob.
        { t: B.explain_3.start,  pos: [7, 4, 40],     look: [0, 0, -80] },  // jump == cut under the fade-in
        { t: B.explain_4.end,    pos: [7, 4, 40],     look: [0, 0, -80] },  // ...held

        // 4. RE-PLUNGE — the black hole + disk stay CLEARLY VISIBLE and
        //    UNDIMMED for ~2.9s of payoff_1's 3.4s: it starts small/compact
        //    and grows as the camera closes. Only in the last ~0.5s does the
        //    horizon sphere get close enough to overfill the frame -> the
        //    frame goes fully black. THAT is the crossing beat. The
        //    fade-to-black tween is payoff_2/3 ONLY — nothing dims the hole
        //    during payoff_1.
        { t: B.payoff_1.start,   pos: [7, 4, 46],      look: [0, 0, -82] },  // compact BH + full disk ring (dist ~126)
        { t: lerp(B.payoff_1.start, B.payoff_1.end, 0.5),  pos: [5, 3, 6],   look: [0, 0, -81] }, // growing, disk ring still clear (dist ~86)
        { t: lerp(B.payoff_1.start, B.payoff_1.end, 0.72), pos: [3, 1.8, -22], look: [0, 0, -81] }, // BH large, disk wrapping toward the edges (dist ~59)
        { t: lerp(B.payoff_1.start, B.payoff_1.end, 0.85), pos: [1.5, 1, -40], look: [0, 0, -80] }, // looming (dist ~41)
        { t: lerp(B.payoff_1.start, B.payoff_1.end, 0.93), pos: [0.4, 0.3, -52], look: [0, 0, -80] }, // sphere ~70% of frame — nearly black
        { t: B.payoff_1.end,     pos: [0.1, 0.1, -61], look: [0, 0, -80] },  // horizon overfills -> BLACK WALL begins
        { t: B.payoff_2.start,   pos: [0, 0, -71],     look: [0, 0, -80] },  // still BLACK (the crossing straddles the payoff_1/2 gap)
        { t: lerp(B.payoff_2.start, B.payoff_2.end, 0.08), pos: [0, -0.3, -80], look: [0, -1, -100] }, // punch through the shell -> starfield
        { t: B.payoff_2.end,     pos: [0, -1.6, -124], look: [0, -3, -165] }, // drifting on; stars dimming via the payoff_2/3 tween
        { t: B.payoff_3.end,     pos: [0, -3, -168],   look: [0, -4, -210] },

        // 5. END — near-black, faint stars ahead, NO return to t:0
        { t: B.cta_1.start,      pos: [0, -3, -202],  look: [0, -4, -302] },
        { t: B.cta.end,          pos: [0, -4, -230],  look: [0, -5, -332] }, // != t:0 — one-way, intentional
      ],
    },

    // ---- TWEENS — fade-to-black colour grade. Runs ACROSS payoff_2 +
    // payoff_3 ONLY. payoff_1 keeps the black hole fully visible and
    // undimmed — the camera crosses the horizon by proximity in the last
    // ~0.6s of payoff_1 (see the camera phase-4 comment), which is the
    // crossing beat, NOT a fade. Nothing here is keyed at or near
    // B.payoff_1 — do not move these earlier.
    // Existing proxies only (no new geometry / no new tween target):
    //   body.blackHole.diskOpacity -> 0   (cleanup; hole is already behind us)
    //   bloom.strength             -> 0
    //   scene.starfieldOpacity     -> 0.15 (a faint hint still ahead)
    //   scene.ambientIntensity     -> 0
    tweens: (B) => [
      { target: 'body.blackHole', at: B.payoff_2.start, to: { diskOpacity: 0 }, duration: (B.payoff_2.end - B.payoff_2.start), ease: 'power1.in' },
      { target: 'bloom', at: B.payoff_2.start, to: { strength: 0.0 }, duration: (B.payoff_2.end - B.payoff_2.start), ease: 'power1.in' },
      { target: 'scene', at: B.payoff_2.start, to: { starfieldOpacity: 0.15, ambientIntensity: 0 }, duration: (B.payoff_3.end - B.payoff_2.start), ease: 'power1.inOut' },
    ],

    // ---- CAPTIONS — one cue per spoken line, EXACT measured sub-beat window.
    // explain_3 / explain_4 cues are DROPPED on purpose: those two beats run
    // behind the near-opaque scale-comparison overlay, whose own labels
    // ("BIGGER MEANS GENTLER", the two horizon sizes, both tidal numbers)
    // already carry the narration for a muted viewer. A burned caption there
    // just collides with the overlay's lower content.
    captions: {
      opts: { size: 42, bottom: '12%' },
      cues: (B) =>
        VO.lines
          .map((l, i) => ({ l, key: LINE_KEYS[i] }))
          .filter(({ l, key }) => l.text && B[key] && key !== 'explain_3' && key !== 'explain_4')
          .map(({ l, key }) => ({ start: B[key].start, end: B[key].end, text: l.text })),
    },

    // ---- OVERLAYS — the new scale-comparison schematic, explain_3..explain_4 ----
    overlays: (B) => [
      { type: 'scaleComparisonDiagram', start: B.explain_3.start, end: B.explain_4.end, fade: 0.45 },
    ],
  };

  global.SR_CONFIG = CONFIG;
})(window);
