/*
 * VIDEO CONFIG — "The First Real Photo of a Black Hole"
 * Compilation series "Black Holes: Everything We Know" — SEGMENT 4 of 7.
 * See PRODUCTION_STANDARDS.md.
 *
 * THE POINT OF THIS SEGMENT is the cut from our own procedural black hole
 * to the real EHT photograph. It is NOT a cutaway for motion's sake — the
 * contrast (our animation vs the actual 2019 photo) IS the content.
 *
*   hook (silent) + question   REAL NASA FOOTAGE — the Schnittman
 *                              accretion-disk simulation (NASA/SVS 13326,
 *                              same clip as segment 1's b-roll), spliced
 *                              over frames 0..~161 by scripts/broll.mjs
 *                              (--at 0 --dur 5.4, audio stripped). It is a
 *                              *simulation*, not a photo, so the hook line
 *                              "…including ours — is an animation" still
 *                              holds — just a higher-fidelity animation.
 *                              The procedural camera below still holds the
 *                              canonical HERO POSE across this span, but it
 *                              is UNSEEN (covered by the footage) except
 *                              for the ~0.27s gap between question.end and
 *                              the panel cut, where the procedural hole
 *                              shows briefly before the photo takes over.
 *   explain_1..payoff_2        HARD CUT to the real photo in an opaque
 *                              photo panel (rig/photo-panel.js, fade 0.06).
 *                              The panel's title/subtitle/footer/callout
 *                              labels point at parts of the photo; the
 *                              standard burned captions ALSO run for these
 *                              four lines (panel is top-weighted so its
 *                              footer clears the caption band).
 *   cta + cta_sub              HARD CUT back to the procedural hole, now on
 *                              an ORBIT PASS — the close MOVES, proving the
 *                              opening claim by showing it.
 *
 * NEW: rig/photo-panel.js — first still-image overlay in the project.
 * Generic (takes src + labels in opts). Wired into rig.js's overlay
 * dispatch + index.html, and exposes `.ready` so rig.js gates the first
 * captured frame on the image having decoded. rig/photo-panel.js is a NEW
 * module, not an edit to a protected rig file.
 *
 * PHOTO: assets/eht-m87-eso1907a-ring.jpg — a center-crop (tight to the
 * ring) of ESO image eso1907a, the actual EHT photograph of M87*, from
 * https://www.eso.org/public/images/eso1907a/ . The page's Credit field
 * reads exactly "EHT Collaboration" (NOT "/ESO"). ESO's copyright policy
 * (eso.org/public/copyright/) licenses "the images … distributed on the
 * public ESO website … under a Creative Commons Attribution 4.0
 * International License" unless specifically noted; the only exclusions are
 * the ESO logo, non-caption text/papers/code/music, and the vt-2004 pages
 * — eso1907a is none of those -> CC BY 4.0. ESO also REQUIRES the credit
 * be burned in / overlaid for video use (a description-only credit is
 * explicitly not sufficient), so "Image: EHT Collaboration · CC BY 4.0" is
 * on the panel the whole time the photo is up. See assets/CREDITS.md.
 * (Do NOT swap in eso1907q / eso1907s — those are the "In the Shadow of
 * the Black Hole" illustration, not the photograph.)
 *
 * NON-LOOPING (cold-open-style contrast structure; open camera arc,
 * cta_sub.end pose != t:0). rig/black-hole.js, camera-rig.js, starfield.js,
 * orbit-ring.js, captions.js all untouched (protected).
 *
 * VOICE — Valf, pinned voiceId nNXPmxHfg9PtGzFxr9Zd, settings 0.4/0.8/0.3
 * (same as shipped videos 1-5 and segment 1). Name lookup not relied on.
 *
 * `cta` is the insight-close (stays in the compilation); `cta_sub` is the
 * standalone-only subscribe ask, trimmed by scripts/concat.mjs.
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
  // VO SCRIPT
  // ---------------------------------------------------------------------
  const VO = {
    provider: 'elevenlabs',
    voice: 'Valf',
    voiceId: 'nNXPmxHfg9PtGzFxr9Zd',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.4, similarity_boost: 0.8, style: 0.3, use_speaker_boost: true },
    lines: [
      { beat: 'hook', text: null, holdSeconds: 0.3 },

      { beat: 'question', text: "Every black hole image you've seen so far — including ours — is an animation.", gapAfter: 0.35 },

      // --- these four run behind the opaque photo panel; captions dropped ---
      { beat: 'explain', text: "In 2019, the Event Horizon Telescope took the first real photograph of one.", gapAfter: 0.3 },
      { beat: 'explain', text: "The target: M87*, a supermassive black hole about 55 million light-years away.", gapAfter: 0.35 },
      { beat: 'payoff', text: "That bright ring isn't the black hole itself — it's light, bent completely around it.", gapAfter: 0.3 },
      { beat: 'payoff', text: "The dark center is the actual shadow of the event horizon.", gapAfter: 0.4 },

      { beat: 'cta', text: "One photograph. The whole idea, confirmed.", gapAfter: 0.0, tail: 0.8 },

      { beat: 'cta_sub', text: "Subscribe for more like this.", gapAfter: 0.0, tail: 0.8 },
    ],
  };

  const LINE_KEYS = subKeys(VO.lines);
  // Every spoken line gets a standard burned caption — including the four
  // that run behind the photo panel. The panel's own title/subtitle/footer/
  // callout labels are ADDITIVE to these (they point at parts of the photo);
  // the burned caption carries the full sentence at the standard lower-third
  // position. The panel content block is top-weighted (see rig/photo-panel.js)
  // so the footer clears the caption band.
  const CAPTION_KEYS = null; // null => caption every spoken line (no filter)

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
      id: 'the-first-real-photo-of-a-black-hole',
      title: 'The First Real Photo of a Black Hole',
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // ---- SCENE — reused from segment 1 ----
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

    // ---- CAMERA — OPEN arc, NON-LOOPING. Three deliberate parts:
    //   hook + question : the CANONICAL HERO POSE, held DEAD STATIC (pos
    //     [0,3,46] look [0,0,-80], dist ~126) — x=0 so the hole sits
    //     dead-centre and left/right symmetric; low camera. See
    //     PRODUCTION_STANDARDS.md "Canonical camera poses" (locked).
    //     Stillness is the point: it sets up "even ours is an animation."
    //   explain_1..payoff_2 : covered by the photo panel — camera drifts
    //     unseen from the hero pose toward the cta orbit's entry pose.
    //   cta + cta_sub : an ORBIT PASS (azimuth + elevation sweep, video 4 /
    //     segment 1 technique) — the close MOVES, proving "ours is an
    //     animation" by showing it, not repeating the opening's stillness.
    // See PRODUCTION_STANDARDS.md "Canonical camera poses".
    camera: {
      keyframes: (B) => [
        // 1. HERO POSE — held static through hook + question and into the cut
        { t: 0,                   pos: [0, 3, 46],     look: [0, 0, -80] },
        { t: B.explain_1.start,   pos: [0, 3, 46],     look: [0, 0, -80] },

        // 2. (photo panel covers explain_1..payoff_2) — unseen drift toward
        //    the orbit entry pose
        { t: mid(B.explain_2),    pos: [16, 10, 26],   look: [0, -4, -80] },
        { t: B.payoff_2.end,      pos: [27, 19, 20],   look: [1, -5, -80] },

        // 3. ORBIT PASS on cta + cta_sub — big azimuth sweep left + descending
        //    elevation, dist ~85-116, so the tilted disk visibly rotates.
        { t: B.cta.start,         pos: [30, 22, 18],   look: [2, -6, -80] },
        { t: mid(B.cta),          pos: [12, 17, 8],    look: [0, -6, -80] },
        { t: B.cta.end,           pos: [-22, 12, 2],   look: [-2, -7, -80] },
        { t: B.cta_sub.end,       pos: [-40, 8, 28],   look: [-4, -8, -80] }, // still moving at the end — open arc
      ],
    },

    // ---- OVERLAYS — the real EHT photograph, hard-cut in for the middle
    // four beats. fade 0.06 => reads as a cut, not a dissolve.
    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.explain_1.start,
        end: B.payoff_2.end,
        fade: 0.06, // hard cut in/out
        src: 'assets/eht-m87-eso1907a-ring.jpg', // center-crop of eso1907a, tight to the ring
        title: 'The First Real Photo',
        subtitle: 'Event Horizon Telescope · 2019',
        // Complementary fact (not a restatement of any burned caption).
        // Mass per ESO's own eso1907 announcement of this image: "a mass
        // 6.5 billion times that of the Sun" (eso.org/public/news/eso1907/).
        footer: "M87* · about 6.5 billion times the Sun's mass",
        footerAt: B.explain_2.start,
        credit: 'Image: EHT Collaboration · CC BY 4.0',
        kenBurns: 0.06,
        // lx/ly = label position (% of photo box); tx/ty = connector target;
        // at = reveal time, so the panel builds with the narration.
        regions: [
          { label: 'LIGHT, BENT AROUND IT', lx: 50, ly: 11, anchor: 'middle', tx: 52, ty: 27, at: B.payoff_1.start },
          { label: 'THE SHADOW',            lx: 6,  ly: 33, anchor: 'start',  tx: 50, ty: 42, at: B.payoff_2.start },
        ],
      },
    ],

    // ---- CAPTIONS — one per spoken line, standard style/position, for
    // EVERY beat (the four panel beats included). The photo panel is
    // top-weighted so its footer sits above this band.
    captions: {
      opts: { size: 39, bottom: '10%' },
      cues: (B) =>
        VO.lines
          .map((l, i) => ({ l, key: LINE_KEYS[i] }))
          .filter(({ l, key }) => l.text && B[key] && (!CAPTION_KEYS || CAPTION_KEYS.has(key)))
          .map(({ l, key }) => ({ start: B[key].start, end: B[key].end, text: l.text })),
    },
  };

  global.SR_CONFIG = CONFIG;
})(window);
