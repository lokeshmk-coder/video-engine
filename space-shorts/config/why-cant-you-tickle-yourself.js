/*
 * VIDEO CONFIG — "Why Can't You Tickle Yourself?" See PRODUCTION_STANDARDS.md.
 *
 * VO IS FROZEN as of the `npm run tts` run that produced the current
 * config/why-cant-you-tickle-yourself.timing.json + audio/why-cant-you-
 * tickle-yourself/*.wav — ElevenLabs generation is NOT byte-deterministic
 * across calls (same text/voice/settings can still shift timing slightly),
 * so every word-sync constant below is keyed to THIS specific audio. DO
 * NOT re-run `npm run tts` for this config without telling the user first
 * — it would silently desync every constant in this file from the actual
 * shipped audio.
 *
 * HYBRID FORMAT: real footage (assets/broll/tickle-*) for the human beats
 * (hook/study-intro/close/payoff), rig/brain-scene.js for the brain/
 * signal mechanism (beats 2 and 4), rig/robotic-tickle-scene.js for the
 * robot-arm mechanism (beat 3) — see rig/photo-panel.js for the footage-
 * compositing approach (reused from earths-first-mass-extinction.js /
 * the-great-oxidation-event-full-landscape.js, NOT the separate
 * ocean-shorts/video-02-anglerfish pipeline).
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp. Base voiceSettings
 * matches how-your-cells-run-a-tiny-turbine.js / the-real-reason-
 * challenger-exploded.js exactly (confirmed, no drift).
 */
(function (global) {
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
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    // FROZEN — enforced by scripts/tts.mjs (refuses to run unless
    // --force-tts is passed) and scripts/build.mjs (refuses to mux unless
    // audio/why-cant-you-tickle-yourself/vo.wav's sha256 matches
    // frozenSha256 below). See the header comment's FROZEN warning for why:
    // every word-sync constant in this file is keyed to this exact audio.
    // frozenSha256 is sha256(audio/why-cant-you-tickle-yourself/vo.wav) as
    // of the verified-recovered take (2026-09-26 — see
    // audio/why-cant-you-tickle-yourself/vo.frozen.wav, the read-only
    // reference copy the hash was computed from); re-derive with
    // `node -e "import('./scripts/lib/common.mjs').then(m=>console.log(m.sha256File('audio/why-cant-you-tickle-yourself/vo.wav')))"`
    // if the frozen file is ever deliberately replaced.
    frozen: true,
    frozenSha256: '82f87d2054cfe53d9f9c17dd22173fda44be57f66c650b4314c06334bd73bece',
    // real per-line character alignment saved into timing.json.lines[].alignment
    // — see wordTime() below, which reads it instead of the proportional estimate.
    wordTimestamps: true,
    lines: [
      { beat: 'hook', text: "You can't tickle yourself. Unless a robot adds 200 milliseconds.", gapAfter: 0.3 },
      { beat: 'explain', text: 'Your brain predicts what your own hand will do and mutes the touch before it lands.', gapAfter: 0.35 },
      { beat: 'study', text: "Scientists had people tickle their own palm by moving a robot arm. No delay: barely anything. 100 milliseconds: ticklier. 200: ticklier still.", gapAfter: 0.35 },
      { beat: 'disrupt', text: "The delay disrupted the prediction. Your brain couldn't tell the touch was yours.", gapAfter: 0.3 },
      { beat: 'close', text: "So your brain isn't stopping you from tickling yourself. It's predicting you.", gapAfter: 0.0, tail: 1.0 },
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

  // ---- WORD-SYNC — REAL, FROZEN, ABSOLUTE timeline seconds, not the
  // proportional wordTime() estimate other configs use. Pulled directly
  // from config/why-cant-you-tickle-yourself.timing.json's real
  // lines[].alignment (vo.wordTimestamps:true — see scripts/tts.mjs's
  // header) after the frozen `npm run tts` run — i.e. these are exactly
  // where each word lands in the ACTUAL shipped audio.wav, not an isolated
  // pre-freeze measurement. If the VO is ever regenerated (see the FROZEN
  // warning above), re-derive every constant below the same way:
  //   const t = JSON.parse(fs.readFileSync(TIMING_FILE));
  //   const row = t.lines.find(r => r.key === '<beat>');
  //   const idx = row.alignment.characters.join('').toLowerCase().indexOf('<word>');
  //   row.alignment.starts[idx]  // -> the word's absolute start second
  const LANDS_AT = 8.45;              // explain: "...mutes the touch before it lands."
  const COULDNT_TELL_AT = 23.4773;    // disrupt: "...Your brain couldn't tell the touch was yours."
  const ROBOT_ARM_AT = 12.8175;       // study: "...moving a robot arm." (footage-C -> 3D cut point)
  const NO_DELAY_AT = 13.8385;        // study: "No delay: barely anything."
  const ONE_HUNDRED_MS_AT = 15.8125;  // study: "100 milliseconds: ticklier."
  const TWO_HUNDRED_AT = 18.1815;     // study: "200: ticklier still."
  const ITS_PREDICTING_YOU_AT = 28.7461; // close: "...It's predicting you."
  const DISRUPTED_AT = 20.9927;       // disrupt: "The delay disrupted the prediction..." — PREDICTION/TOUCH labels split here

  // item 4 (word-synced captions): 2-4 word chunks, derived OFFLINE the
  // same way the word-anchor constants above were. v2 (this pass): a
  // review caught several chunks crossing a PHRASE or SENTENCE boundary
  // mid-thought ("DO AND MUTES THE", "THE DELAY DISRUPTED THE",
  // "PREDICTION. YOUR BRAIN COULDN'T" — the last one visibly wrong: it
  // splices the tail of one sentence onto the head of the next) — chunk
  // boundaries now land on natural phrase/sentence breaks even where that
  // means more than 4 words in one chunk (e.g. "what your own hand will
  // do", 6 words) rather than forcing a break every 2-4 regardless of
  // grammar.
  //
  // PROVENANCE, mixed precision (the 2026-09-26 VO-freeze incident — see
  // that section's own note — destroyed the original per-character
  // alignment before this rebalancing pass, so not every boundary below
  // has a directly-measured timestamp):
  //   - REAL, exact: every boundary that already matched an EXISTING
  //     word-anchor constant above (DISRUPTED_AT, ITS_PREDICTING_YOU_AT)
  //     or an already-measured v1 chunk boundary (kept unchanged: hook is
  //     untouched; close's "So your brain isn't" boundary is unchanged).
  //   - ESTIMATED: any NEW internal split (e.g. "predicts"|"what",
  //     "do"|"and") that falls INSIDE a v1 chunk's own real span — placed
  //     by distributing that span's real duration across its words
  //     proportional to character count (a "Your"/"brain"/"predicts"/
  //     "what" split of a 1.265s span, roughly), the same length-based
  //     heuristic this file's own ESTIMATED_TIMING fallback already uses
  //     elsewhere, calibrated where possible against a second real anchor
  //     when one existed nearby (e.g. disrupt's "Your brain couldn't
  //     tell" start was cross-checked against COULDNT_TELL_AT's real
  //     23.4773 for "couldn't", which came out within 0.05s of the
  //     estimate — the estimate's error margin generally). Every
  //     estimated boundary gets a +0.04s safety pad so "never ahead of
  //     the voice" holds even if the estimate is a touch early; real
  //     boundaries need none. If the VO is ever regenerated (see the
  //     FROZEN warning above), re-derive this whole block for real from
  //     the new alignment instead of reusing these estimates.
  const WORD_CAPTIONS = {
    hook: [
      { text: "You can't tickle yourself.", start: 0, end: 1.451 },
      { text: 'Unless a robot adds', start: 1.451, end: 2.763 },
      { text: '200 milliseconds.', start: 2.763, end: 4.226 },
    ],
    explain: [
      { text: 'Your brain predicts', start: 4.526, end: 5.591 },
      { text: 'what your own hand will do', start: 5.591, end: 6.765 },
      { text: 'and mutes the touch', start: 6.765, end: 8.037 },
      { text: 'before it lands.', start: 8.037, end: 9.2165 },
    ],
    // beat 3: NO narration captions (voice explains, visuals demonstrate —
    // a review pass asked for the 3D rig + chart to carry beat 3 alone,
    // with text only reinforcing what's on screen, not transcribing the
    // VO). Nothing shown for "Scientists had people tickle their own palm
    // by moving a" — then "ROBOT EXPERIMENT" lands exactly on "robot arm."
    // (ROBOT_ARM_AT, the same real timestamp the 3D cut and camera use),
    // followed by the chart's own bar values as short labels, each timed
    // to its real word (NO_DELAY_AT/ONE_HUNDRED_MS_AT/TWO_HUNDRED_AT —
    // the same constants driving the chart's own keyframes/highlight).
    study: [
      { text: 'ROBOT EXPERIMENT', start: ROBOT_ARM_AT, end: NO_DELAY_AT },
      { text: '0 ms — barely', start: NO_DELAY_AT, end: ONE_HUNDRED_MS_AT },
      { text: '100 ms — ticklier', start: ONE_HUNDRED_MS_AT, end: TWO_HUNDRED_AT },
      { text: '200 ms — ticklier still', start: TWO_HUNDRED_AT, end: 20.5265 },
    ],
    disrupt: [
      { text: 'The delay', start: 20.8763, end: DISRUPTED_AT },
      { text: 'disrupted the prediction.', start: DISRUPTED_AT, end: 22.971 },
      { text: "Your brain couldn't tell", start: 22.971, end: 24.024 },
      { text: 'the touch was yours.', start: 24.024, end: 25.2881 },
    ],
    close: [
      { text: "So your brain isn't", start: 25.5881, end: 26.8301 },
      { text: 'stopping you from tickling yourself.', start: 26.8301, end: ITS_PREDICTING_YOU_AT },
      { text: "It's predicting you.", start: ITS_PREDICTING_YOU_AT, end: 30.0464 },
    ],
  };

  const CONFIG = {
    meta: {
      id: 'why-cant-you-tickle-yourself',
      title: "Why Can't You Tickle Yourself?",
      series: 'Science Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // ---- SCENE — dark background per the brief ("dark background") for
    // the brain beats; footage beats fully occlude this once overlays are
    // wired in (photoPanel is opaque). ----
    scene: {
      background: 0x03040a,
      fov: 50,
      ambientColor: 0x1a2233,
      ambientIntensity: 0.4,
      lights: [
        { color: 0x8fd6ff, intensity: 0.5, distance: 900, position: [80, 120, 140] },
        { color: 0xffb388, intensity: 0.22, distance: 900, position: [-100, -40, -80] },
      ],
      starfield: { seed: 3, layers: [] },
    },

    // kept high-threshold/low-strength — see PRODUCTION_STANDARDS.md's
    // bloom pitfall (a lit near-white surface clamps to pure white and
    // blooms into a shapeless glow at low thresholds); first pass here hit
    // exactly that on the brain mesh, fixed by this + the material tuning
    // in rig/brain-scene.js's fillMat/rimMat base intensities.
    bloom: { strength: 0.32, radius: 0.4, threshold: 0.9 },

    // ---- BODIES — rig/brain-scene.js ONLY for this verification pass
    // (beats 2 and 4 — see `windows` below). rig/robotic-tickle-scene.js
    // (beat 3) is NOT built yet; adding it is the next step after this
    // module is approved. ----
    bodies: (B) => [
      {
        // v3: brain moved to the UPPER half of frame, a static palm/hand
        // (sourcePoint) added in the LOWER half — see rig/brain-scene.js's
        // header for the full mode:'lines' vs mode:'ringdot' writeup.
        // touchPoint is the brain's own lower-front surface; both points
        // are in this body's OWN group-local units (rig/brain-scene.js's
        // v3 refactor: only the brain mesh is scaled by `scale` now, via
        // an inner brainGroup, so the hand doesn't shrink along with a
        // small brain scale) — touchPoint here is the OLD brain-native
        // value [9,-30,32] pre-multiplied by scale 0.42 to keep the same
        // brain-surface contact point; sourcePoint is placed with real
        // vertical separation below it (a review pass found the old
        // same-scale hand fused visually to the brain's own silhouette).
        id: 'brain', kind: 'brainScene',
        position: [0, 58, 0], rotationDeg: [0, 24, 0], scale: 0.42,
        color: 0x6fd8ff,
        sourcePoint: [4, -82, 20], touchPoint: [3.78, -12.6, 13.44],
        transit: 0.85,
        windows: [
          {
            // beat 2 — mode:'lines', synced: both PREDICTED and ACTUAL are
            // timed to arrive exactly when "lands" starts (LANDS_AT) —
            // "...mutes the touch before it lands." End extended to
            // B.study.start (not B.explain.end) — item 1: a 0.35s VO gap
            // otherwise left NOTHING visible (brain gone, footage C not
            // started yet), a genuine black flash caught by blackdetect.
            mode: 'lines',
            start: B.explain.start, end: B.study.start,
            predictedDelay: (LANDS_AT - 1.1) - B.explain.start, predictedTransit: 1.1,
            actualDelay: (LANDS_AT - 0.85) - B.explain.start, actualTransit: 0.85,
            glow: 'dim',
          },
          {
            // beat 4 — mode:'ringdot', replay: predictedTransit/
            // actualTransit (1.1s/0.85s) are the SAME travel-speed
            // constants as beat 2 — a property of the mechanism, not the
            // line — but the DELAYS are independently tuned to this line's
            // own words. End extended to B.close.start (item 1, same gap fix).
            mode: 'ringdot',
            start: B.disrupt.start, end: B.close.start,
            predictedDelay: 0.5, predictedTransit: 1.1,
            actualDelay: 3.0 - 0.85, actualTransit: 0.85,
            glow: 'bright',
            flicker: true,
            flickerAt: COULDNT_TELL_AT,
            labelSplitAt: DISRUPTED_AT,
          },
        ],
      },
      {
        // beat 3 — rig/robotic-tickle-scene.js: 3D takes over exactly on
        // the word "robot arm" (footage C plays before this point — see
        // `overlays` below). Lag steps 0 -> 0.4s -> 0.8s (exaggerated
        // visual gap; the on-screen LABELS below say the true "0/100/200
        // ms") timed to "No delay"/"100 milliseconds"/"200:" — each ramp
        // settles ~0.55s after its word starts, then holds till the next.
        id: 'roboticScene', kind: 'roboticTickleScene',
        position: [0, 0, 0],
        window: { start: ROBOT_ARM_AT, end: B.study.end },
        lagKeyframes: [
          { at: ROBOT_ARM_AT, lag: 0 },
          { at: NO_DELAY_AT, lag: 0 },
          { at: ONE_HUNDRED_MS_AT, lag: 0 },
          { at: ONE_HUNDRED_MS_AT + 0.55, lag: 0.4 },
          { at: TWO_HUNDRED_AT, lag: 0.4 },
          { at: TWO_HUNDRED_AT + 0.55, lag: 0.8 },
          { at: B.study.end, lag: 0.8 },
        ],
      },
    ],

    bursts: [],

    // ---- CAMERA — continuous orbit + DOLLY-IN + TILT through both brain
    // windows. The brain mesh is bilaterally symmetric, so azimuth motion
    // ALONE reads as nearly static in sampled stills (caught in review) —
    // fixed by also changing radius (~15-20% closer, start->end) and the
    // look-target's height (a genuine pitch/tilt, not just a spin) across
    // each window. camera-rig.js is protected (no per-frame `up`/roll
    // control exposed), so true roll isn't available without touching it —
    // this uses the two axes that ARE available (dolly distance + look-
    // target pitch) to make the size/angle change unmistakable in a still.
    // Holds a neutral wide frame elsewhere until footage overlays + the
    // robot-arm body exist. ----
    camera: {
      keyframes: (B) => {
        const orbit = (t0, t1, r0, r1, y0, y1, a0, a1, lookY0, lookY1) => {
          const pts = [];
          const steps = 5;
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const t = t0 + (t1 - t0) * u;
            const a = a0 + (a1 - a0) * u;
            const r = r0 + (r1 - r0) * u;
            const y = y0 + (y1 - y0) * u;
            const lookY = lookY0 + (lookY1 - lookY0) * u;
            pts.push({
              t,
              pos: [Math.sin(a) * r, y, Math.cos(a) * r],
              look: [0, lookY, 0],
            });
          }
          return pts;
        };
        return [
          { t: 0, pos: [0, 20, 220], look: [0, 6, 0] },
          // beat 2: brain center (world y~83) + hand center (world y~-24)
          // span ~107 units vertically around a midpoint of ~30 — camera
          // Y and look-Y both centered near that midpoint (a v2 pass put
          // the look target near y=4-16, far below both objects, which
          // squeezed brain+hand together into the frame's upper half with
          // a huge dead zone below; v3 recenters on the true midpoint) at
          // a distance (~220) whose half-vFOV comfortably covers the full
          // span with margin. Dolly in slightly, gentle look-Y pan as the
          // signal travels up and arrives.
          ...orbit(B.explain.start, B.explain.end, 235, 205, 22, 26, -0.35, 0.3, 26, 34),
          // footage C covers [study.start, ROBOT_ARM_AT] (opaque photoPanel) —
          // camera position doesn't matter under it (hidden), just one
          // keyframe so the curve sweeps smoothly toward the exact reveal
          // pose by ROBOT_ARM_AT (no duplicate-t keyframes — a zero-length
          // CatmullRom segment risks a degenerate tangent there).
          { t: B.study.start, pos: [10, 41, 184], look: [0, 41, 0] },
          // beat 3 (3D, v2 rebuild): a near-FRONT-ON, mostly-STATIC shot —
          // a review pass found an oblique angle read as clutter ("grey
          // sticks"); straight-on makes the side-by-side arm-A/arm-B
          // layout (rig/robotic-tickle-scene.js's own header) legible in
          // under a second. Rig itself spans x=[-31,31] (width 62,
          // binding dimension in this narrow portrait FOV) y=[-13,27]
          // (height 40) around world origin — R>=141 is the minimum for
          // >=8% side margin at fov 50/aspect 0.5625; kept in a tight
          // 184->176 band (barely any dolly) — a first pass dollying
          // 190->156 MAGNIFIED the rig enough by the end that the hands
          // dropped into the caption band despite starting clear of it.
          // lookY=41 (well ABOVE the rig's own vertical center ~7)
          // deliberately pushes the whole rig into the frame's LOWER
          // portion, leaving the top clear for the chart overlay — a
          // first pass at lookY=31 let the chart's citation line collide
          // with the rig's own base-mount plates, fixed by pushing this
          // further (see the chart overlay's own comment for its sizeScale).
          { t: ROBOT_ARM_AT, pos: [10, 41, 184], look: [0, 41, 0] },
          { t: NO_DELAY_AT, pos: [9, 41, 181], look: [0, 41, 0] },
          { t: ONE_HUNDRED_MS_AT, pos: [8, 41, 179], look: [0, 41, 0] },
          { t: TWO_HUNDRED_AT, pos: [7, 41, 177], look: [0, 41, 0] },
          { t: B.study.end, pos: [6, 41, 176], look: [0, 41, 0] },
          // beat 4: same corrected centering as beat 2 (midpoint ~30, not
          // the v2 bug's ~-6..14). ACTUAL starts near the hand (low) and
          // arrives at the brain (high) as the beat plays out, so lookY
          // still sweeps low->high across the window, just recentered.
          ...orbit(B.disrupt.start, B.disrupt.end, 232, 202, 24, 20, 0.2, -0.45, 24, 36),
          { t: B.close.end, pos: [0, 20, 220], look: [0, 6, 0] },
        ];
      },
    },

    tweens: () => [],

    // ---- OVERLAYS — footage C (rig/photo-panel.js, video FILL mode, same
    // mechanism as earths-first-mass-extinction.js) covers beat 3 up to the
    // word "robot arm", then hard-cuts to the 3D robotic-tickle-scene body.
    // The ticklishness bar chart (rig/atmosphere-composition-diagram.js's
    // new `independent`/`hideLabels`/`yLabel` opts — see that file's
    // header) runs alongside the 3D scene, each bar growing on its own
    // word via the SAME real timestamps the body/labels use. ----
    overlays: (B) => {
      return [
        // ---- BEAT 1 (hook) — footage A (already pre-trimmed to the
        // 5.0-7.5s@0.85x peak-laugh window, so this panel's own frame 0 IS
        // the thumbnail-safe peak laugh). Title fades out via
        // titleFadeOutAt at ~2.5s while the footage keeps playing; a quick
        // punch-in (punchAt) lands exactly on "Unless a robot" — see
        // rig/photo-panel.js's punchAt/titleFadeOutAt (both non-breaking
        // additive opts added for this Short). Hard-cuts to the 3D brain
        // scene at B.explain.start (no fade — matches this project's
        // "hard cut" convention for a register shift into 3D). ----
        {
          type: 'photoPanel',
          start: B.hook.start, end: B.explain.start, fade: 0.06,
          src: 'assets/broll/tickle-hook-laugh.webm',
          fullBleed: true, // no card/black bars — footage fills the full 1080x1920 frame
          title: 'A ROBOT CAN HELP YOU TICKLE YOURSELF',
          titleFadeOutAt: 2.5,
          videoPushIn: 0.05, punchAt: 1.451, punchDuration: 0.3,
          dim: 0.22, vignette: 0.35,
          loop: false,
        },
        // ---- BEAT 3 (study) — footage C, then hard-cut to 3D on "robot arm" ----
        {
          type: 'photoPanel',
          start: B.study.start, end: ROBOT_ARM_AT, fade: 0.06,
          src: 'assets/broll/tickle-robot-arm.webm',
          // fullBleed (item 3): was still sitting in an inset card with
          // dark bars — matches footage A's hook treatment now, edge to
          // edge, grade/push-in/crop unchanged.
          fullBleed: true,
          // source is 2160x3840 — under fullBleed the canvas is a TRUE
          // 1080x1920 (no card), which is EXACTLY the source's own aspect
          // ratio (2160:3840 == 1080:1920 == 1:1.778) — "cover" at
          // cropZoom:0 now shows the WHOLE source frame with literally NO
          // crop at all (board included), unlike the old card box (a
          // narrower/shorter aspect that forced some crop for free). The
          // old cropZoom:0.8/cropY:0.35 (tuned against that old, different-
          // aspect card) under-cropped here and let the board back into
          // frame at the bottom (confirmed via render at t=11.5) — these
          // values are retuned directly against the new full-frame canvas.
          cropZoom: 1.0, cropY: 0.22,
          videoPushIn: 0.04,
          dim: 0.15, vignette: 0.3,
        },
        {
          type: 'atmosphereCompositionDiagram',
          start: ROBOT_ARM_AT, end: B.study.end + 0.3, fade: 0.3,
          title: 'TICKLISHNESS BY DELAY',
          style: 'bar', independent: true, hideLabels: true, yLabel: 'TICKLISHNESS',
          // sizeScale 0.56->0.65 (item 2: "~60% frame width") — at this
          // card's fit-to-frame aspect, 0.65 puts the SVG at ~60% of the
          // 1080px frame width and the whole card (title+bars+labels) ends
          // well above the 3D rig's own lookY-pushed-down framing below
          // (see the camera keyframes' own comment) — no overlap.
          sizeScale: 0.65, labelFontScale: 1.8,
          // item 7: the citation moves HERE (drawn below the card, inside
          // its own opacity envelope, for the chart's whole [start,end])
          // instead of a separate labels.cues entry that only covered
          // [ROBOT_ARM_AT+0.15, NO_DELAY_AT-0.1].
          citation: 'Illustrative — based on Blakemore et al., 1999',
          gases: [
            { key: 'ms0', label: '0 MS', color: '#8fd6ff' },
            { key: 'ms100', label: '100 MS', color: '#ffcf6b' },
            { key: 'ms200', label: '200 MS', color: '#ff8a6b' },
          ],
          // `at` is seconds SINCE this overlay's own `start` (ROBOT_ARM_AT)
          // — each bar grows exactly when its word is spoken, same real
          // timestamps the body/labels use, converted to overlay-local.
          // `highlight` (item 7): a glowing ring around the currently-
          // active bar's track REPLACES the old separate "0 MS"/"100 MS"/
          // "200 MS" labels.cues text — the gas's own under-bar label
          // ("0 MS" etc) is already on screen, so the highlight alone
          // answers "which one is active" without duplicating the text.
          keyframes: [
            { at: 0, values: { ms0: 0.03, ms100: 0.03, ms200: 0.03 } },
            { at: NO_DELAY_AT - ROBOT_ARM_AT, values: { ms0: 0.16, ms100: 0.03, ms200: 0.03 }, highlight: 0 },
            { at: ONE_HUNDRED_MS_AT - ROBOT_ARM_AT, values: { ms0: 0.16, ms100: 0.55, ms200: 0.03 }, highlight: 1 },
            { at: TWO_HUNDRED_AT - ROBOT_ARM_AT, values: { ms0: 0.16, ms100: 0.55, ms200: 0.92 }, highlight: 2 },
          ],
        },
        // ---- BEAT 5 (close) — footage B (pre-trimmed to a 6s genuine-
        // laugh window), holding to the very end of the video (tail
        // included) so it's what's on screen when the VO finishes. ----
        {
          type: 'photoPanel',
          start: B.close.start, end: B.close.end + 1.0, fade: 0.08,
          src: 'assets/broll/tickle-payoff-laugh-trim.webm',
          // fullBleed (item 3): same edge-to-edge treatment as footage A/C
          // — the beat-5 pulse glow overlay stacks above this unaffected
          // (see rig/rig.js's overlays array, later entries paint over
          // earlier ones; pulse-glow-overlay.js doesn't care what's below).
          fullBleed: true,
          videoPushIn: 0.05,
          dim: 0.2, vignette: 0.32,
          loop: false,
        },
        // subtle brain-glow, pulsing once, peaking exactly on "It's
        // predicting you" — rig/pulse-glow-overlay.js, a plain DOM layer
        // stacked above the photoPanel entry just above (no 3D/compositing
        // change — see rig/rig.js's overlays array, later entries paint
        // over earlier ones).
        {
          // item 9: maxOpacity 0.3->0.45 and peakWidth 0.7->0.6 (closer to
          // the requested "~0.6s pulse") now that rig/pulse-glow-overlay.js
          // uses plain alpha compositing instead of an invisible screen-
          // blend — see that module's own v2 note.
          type: 'pulseGlow',
          start: B.close.start, end: B.close.end + 1.0,
          peakAt: ITS_PREDICTING_YOU_AT,
          color: '#6fd8ff', maxOpacity: 0.45, peakWidth: 0.6, fade: 0.6,
        },
      ];
    },

    // item 7: the old SECOND SR.Captions layer (`labels`, bottom:'64%')
    // that carried the truthful "0 MS"/"100 MS"/"200 MS" delay text and
    // the "Illustrative..." citation is REMOVED — the delay text was a
    // duplicate of each bar's own under-bar label (now called out instead
    // via the chart overlay's own `highlight` ring) and the citation now
    // lives in the chart overlay's own `citation` opt (drawn below the
    // card, inside the chart's own envelope). Nothing else used this
    // second layer, so it's gone rather than left with an empty cues list.

    // CTA lives in the main captions band (bottom:'10%') — the same
    // safely-low band every spoken caption already uses. No time overlap:
    // the CTA starts exactly at B.close.end, the instant the last spoken-
    // line cue below ends.
    captions: {
      opts: { size: 39, bottom: '10%' },
      // item 4: word-synced 2-4 word chunks (WORD_CAPTIONS above) replace
      // the old one-cue-per-spoken-line captions — same font/position
      // (opts unchanged), each chunk timed to the real ElevenLabs word
      // alignment so no text ever appears before it's spoken.
      cues: (B) => [
        ...Object.values(WORD_CAPTIONS).flat(),
        // text only, not spoken — last second only, no part-2/cliffhanger
        { start: B.close.end, end: B.close.end + 1.0, text: 'Follow for more everyday science' },
      ],
    },
  };

  global.SR_CONFIG = CONFIG;
})(window);
