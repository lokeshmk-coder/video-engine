/*
 * VIDEO CONFIG — "The Real Reason Challenger Exploded" (v3 — revision)
 * See PRODUCTION_STANDARDS.md. Revision history:
 *
 * v2 fixed three defects found in the v1 render:
 * 1. Breakup geometry read as unlabeled generic cylinders/planks, not a
 *    spacecraft. FIX: per-piece text labels ("External Tank" / "Orbiter"),
 *    synced to the VO word that names each piece — see `labels` below.
 * 2. The crew cabin isolating alone on screen for several seconds reading
 *    as a rendering bug. (v3 note: the "Crew Cabin" label itself was
 *    subsequently removed by request — see v3 changes below — but the
 *    cabin's isolation still reads as intentional because the tank/orbiter
 *    labels already established "each piece gets named" as the visual
 *    grammar before the unlabeled cabin appears.)
 * 3. Low-contrast/gray caption text (the CTA end-card, and at least one
 *    mid-video caption). Root cause found: captions.js itself always
 *    renders solid white/full-opacity when active (protected file,
 *    verified, not the bug) — the actual bug was a SCHEDULING collision in
 *    the v1 config: the CTA caption's own 0.32s fade-in started while
 *    `scene.blackout` was STILL mid-ramp, so dim white text briefly
 *    rendered over a not-yet-black, not-yet-stable background = read as
 *    muddy gray. FIX: `tweens` below now completes the blackout well
 *    before `cta.start`, not overlapping it — see the tweens block.
 *
 * v3 changes (this revision):
 * - Hook is now a two-shot open: a real NASA liftoff photograph
 *   (51l-s-154), cutting to the existing smoke-cloud freeze-frame exactly
 *   when the VO says "seventy-three seconds later, it broke apart" (same
 *   wordTime estimate method as the breakup labels) — see `overlays`.
 * - The "Crew Cabin" label was removed entirely, by request. Only
 *   "External Tank" and "Orbiter" fire now; the cabin itself still appears
 *   on screen (separating, falling, pulling out toward the ocean) but is
 *   never named on screen.
 *
 * WORD-SYNC METHOD (`wordTime` below): this pipeline's TTS step measures
 * only whole-line duration, not per-word timestamps (no forced alignment
 * available). Word-sync is therefore a PROPORTIONAL ESTIMATE — the word's
 * character offset within its line, scaled onto that line's measured
 * start/end — not exact forced alignment. Close enough at ElevenLabs'
 * fairly steady speech rate (confirmed empirically in v1's measured
 * ch/s), but documented here as an estimate, not a guarantee. Sample-check
 * label timing against real timing.json before shipping (see the
 * PRODUCTION_STANDARDS.md "multi-piece sync" note this build adds).
 *
 * ACCURACY-CRITICAL LINE (gutpunch_1/gutpunch_2): kept EXACTLY as the v2
 * brief worded it (which is itself the fact-checked v1 correction,
 * confirmed unchanged) — proof of survival/consciousness immediately after
 * breakup (PEAP activation evidence), explicit uncertainty about whether
 * that lasted the whole ~2:45 fall. Do not let future edits drift this
 * back toward "conscious the whole fall" — see assets/CREDITS.md /
 * description.md for the full Kerwin Report sourcing.
 *
 * BEATS -> VISUALS:
 *   hook            NASA liftoff photo (51l-s-154) + title card, cutting to
 *                   the smoke-cloud photo (S86-38989) mid-line, timed to
 *                   "seventy-three seconds later, it broke apart."
 *   accepted        NASA photo (51L-10147, ice on Pad 39B).
 *   reframe         SAME smoke-cloud photo again (a callback cut), no title.
 *   reveal_1/2      3D breakup segment begins; External Tank / Orbiter
 *                   labels fire as each is named (no Crew Cabin label).
 *   gutpunch_1/2    3D segment continues — the (unlabeled) cabin pulls out
 *                   toward the ocean.
 *   close           Blackout completes early in this beat (see tweens);
 *                   VO plays over black.
 *   cta             Held on black. Caption shows the script's text overlay
 *                   ("Most people don't know this.") instead of the quiet
 *                   spoken line — see `captions.cues` override.
 *
 * PHOTO SOURCING: assets/challenger-launch-smoke-cloud.jpg (NASA S86-38989,
 * used in hook's second shot + reframe) and assets/challenger-pad39b-ice-morning.jpg
 * (NASA 51L-10147, accepted), both from v1. NEW this pass:
 * assets/challenger-liftoff.jpg (NASA 51l-s-154, "Liftoff of the Shuttle
 * Challenger for STS 51-L mission" — images.nasa.gov, public domain),
 * hook's opening shot. Full reasoning in assets/CREDITS.md.
 *
 * NEW/CHANGED SHARED CODE — none of the 5 protected rig files touched.
 *   rig/rig.js: one small additive hook — an optional SECOND `SR.Captions`
 *     instance (`CONFIG.labels`) for the piece-name labels, positioned
 *     independently of the main caption band. Reuses the proven, protected
 *     rig/captions.js class unmodified; does not edit it.
 *   rig/breakup-sequence.js: cabin fall physics (noseOffset/cabinFallVel/
 *     cabinGravity) are now optionally overridable via opts (defaults
 *     unchanged) so this config can pass them explicitly and reuse the
 *     exact same numbers for camera tracking — v1 had to hand-sync two
 *     copies of these constants across two files; v2 has one.
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp. Name lookup not
 * relied on. gutpunch_1/2 (the consciousness line) and cta (quiet/minimal)
 * use a flattened per-line voice_settings override (scripts/tts.mjs, small
 * backward-compatible addition from v1) so neither is delivered with
 * dramatized inflection.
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

  // ---------------------------------------------------------------------
  // VO SCRIPT
  // ---------------------------------------------------------------------
  const FLAT = { stability: 0.75, similarity_boost: 0.85, style: 0.05, use_speaker_boost: true };
  // See the `captions` block below: delays every caption's fade-in start
  // slightly past its line's real start, so it never begins mid-cut.
  const CAPTION_DELAY = 0.12;

  const HOOK_TEXT = 'On January 28, 1986, seven astronauts launched aboard Space Shuttle Challenger. Seventy-three seconds later, it broke apart.';
  const REVEAL_1_TEXT = 'The O-ring leak ignited the external tank, and it ruptured.';
  const REVEAL_2_TEXT = 'Aerodynamic force tore the orbiter apart — but the crew cabin stayed intact, and kept falling.';

  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    lines: [
      { beat: 'hook', text: HOOK_TEXT, gapAfter: 0.3 },

      { beat: 'accepted', text: "Everyone blames a frozen O-ring seal — and that part's actually true.", gapAfter: 0.3 },

      { beat: 'reframe', text: "But that fireball you're picturing? That's not what killed the crew.", gapAfter: 0.3 },

      { beat: 'reveal', text: REVEAL_1_TEXT, gapAfter: 0.2 },
      { beat: 'reveal', text: REVEAL_2_TEXT, gapAfter: 0.3 },

      // accuracy-critical — kept exactly as worded in the v2 brief (the
      // fact-checked v1 correction). Do not drift toward "whole fall."
      { beat: 'gutpunch', text: 'Investigators found proof some of the crew were alive and conscious right after the breakup.', gapAfter: 0.25, voiceSettings: FLAT },
      { beat: 'gutpunch', text: "Whether that lasted the whole two-and-a-half-minute fall down — no one's ever been able to say for certain.", gapAfter: 0.35, voiceSettings: FLAT },

      { beat: 'close', text: 'NASA never fully confirmed how much they knew.', gapAfter: 0.3 },

      { beat: 'cta', text: 'Follow for the full story.', gapAfter: 0.0, tail: 0.4, voiceSettings: FLAT },
    ],
  };

  const LINE_KEYS = subKeys(VO.lines);
  const CTA_OVERLAY_TEXT = "Most people don't know this.";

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

  // ---- word-sync estimate: proportional character offset onto a line's
  // measured [start,end] window (see header — not forced alignment) ----
  function wordTime(B, key, text, word) {
    const w = B[key];
    if (!w) return 0;
    const idx = text.toLowerCase().indexOf(word.toLowerCase());
    const frac = idx < 0 ? 0 : idx / text.length;
    return w.start + frac * (w.end - w.start);
  }

  // ---------------------------------------------------------------------
  // BREAKUP GEOMETRY/MOTION CONSTANTS — single source of truth, passed
  // explicitly into both the `bodies` entry (rig/breakup-sequence.js) and
  // the camera's cabin-tracking math (cabinPosAt) below. No more
  // hand-syncing two copies across two files (v1's approach).
  // ---------------------------------------------------------------------
  const BREAKUP = {
    position: [0, -22, -55],
    heading: [0.05, 0.55, -0.15],
    speed: 5,
    scale: 1,
  };
  const CABIN_NOSE_OFFSET = [8.6, 6.5, -1.5];
  const CABIN_FALL_VEL = [0.8, BREAKUP.speed * 0.55, -0.6];
  // Solved so the cabin's y-drop reaches roughly the ocean plane's depth
  // (240 units, see `ocean` below) by the time the breakup body's active
  // window ends (~18s post-rupture at this script's estimated pacing) —
  // re-verify against REAL timing.json once TTS has run (v1 needed a
  // second pass here; expect the same this time).
  const CABIN_GRAVITY = [0, -1.7, 0.15];
  const OCEAN_DISTANCE_BELOW = 240;

  function norm3(v) {
    const m = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / m, v[1] / m, v[2] / m];
  }
  const HEADING_UNIT = norm3(BREAKUP.heading);

  // Rupture time = exactly when the VO transitions from "tank ruptured" to
  // "orbiter apart" (B.reveal_2.start) — computed from real beat times
  // rather than a guessed fraction, so it stays in sync regardless of how
  // the measured VO durations land.
  function ruptureTime(B) {
    return B.reveal_2.start;
  }

  // Exact cabin world position at time t (mirrors rig/breakup-sequence.js's
  // update() exactly, using the SAME constants passed into its opts below).
  function cabinPosAt(t, B) {
    const start = B.reveal_1.start;
    const tSep = ruptureTime(B);
    const dt = Math.max(0, Math.min(t, tSep) - start);
    const base = [
      BREAKUP.position[0] + HEADING_UNIT[0] * BREAKUP.speed * dt,
      BREAKUP.position[1] + HEADING_UNIT[1] * BREAKUP.speed * dt,
      BREAKUP.position[2] + HEADING_UNIT[2] * BREAKUP.speed * dt,
    ];
    if (t < tSep) {
      return [base[0] + CABIN_NOSE_OFFSET[0], base[1] + CABIN_NOSE_OFFSET[1], base[2] + CABIN_NOSE_OFFSET[2]];
    }
    const dtSep = t - tSep;
    return [
      base[0] + CABIN_NOSE_OFFSET[0] + CABIN_FALL_VEL[0] * dtSep + 0.5 * CABIN_GRAVITY[0] * dtSep * dtSep,
      base[1] + CABIN_NOSE_OFFSET[1] + CABIN_FALL_VEL[1] * dtSep + 0.5 * CABIN_GRAVITY[1] * dtSep * dtSep,
      base[2] + CABIN_NOSE_OFFSET[2] + CABIN_FALL_VEL[2] * dtSep + 0.5 * CABIN_GRAVITY[2] * dtSep * dtSep,
    ];
  }

  const CONFIG = {
    meta: {
      id: 'the-real-reason-challenger-exploded',
      title: 'The Real Reason Challenger Exploded',
      series: 'Space Shorts',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // ---- SCENE — daylight (see v1 notes: the breakup happened at ~48,000
    // ft in broad daylight, not in space). No starfield. ----
    scene: {
      background: 0x8fb9e0,
      fov: 50,
      ambientColor: 0xfff4e2,
      ambientIntensity: 0.62,
      lights: [
        { color: 0xfff6e0, intensity: 1.05, distance: 2000, position: [220, 320, 140] },
      ],
      starfield: { seed: 1, layers: [] },
    },

    // Bloom kept low-strength/high-threshold — see v1's PRODUCTION_STANDARDS.md
    // note on the daylight-bloom pitfall (lit white surfaces clamping to
    // pure white and blooming into shapeless glow at lower thresholds).
    bloom: { strength: 0.28, radius: 0.3, threshold: 0.92 },

    // ---- BODIES — same breakup-sequence rig/geometry as v1 (per this
    // revision's brief: no geometry rebuild). start/end retimed to the new
    // beat structure; cabin physics passed explicitly (single source of
    // truth with cabinPosAt below). ----
    bodies: (B) => [
      Object.assign({ id: 'breakup', kind: 'breakupSequence' }, BREAKUP, {
        start: B.reveal_1.start,
        end: B.close.start,
        rupture: (ruptureTime(B) - B.reveal_1.start) / Math.max(0.001, B.close.start - B.reveal_1.start),
        noseOffset: CABIN_NOSE_OFFSET,
        cabinFallVel: CABIN_FALL_VEL,
        cabinGravity: CABIN_GRAVITY,
        ocean: { distanceBelow: OCEAN_DISTANCE_BELOW, radius: 420, color: 0x1c3a52 },
      }),
    ],

    bursts: [],

    // ---- CAMERA — tight on the intact stack through reveal, visible
    // pull-back through the rupture/breakup, then a pull-out toward the
    // ocean through gutpunch, wide by the start of `close` (where the
    // blackout takes over — see tweens). `look` is the cabin's exact
    // computed position (cabinPosAt), blended toward the ocean surface as
    // `bias` rises, so it never drifts off-frame (v1 caught this bug by
    // sampling frames — see PRODUCTION_STANDARDS.md). ----
    camera: {
      keyframes: (B) => {
        const oceanY = BREAKUP.position[1] - OCEAN_DISTANCE_BELOW;
        const at = (t, off, bias) => {
          const c = cabinPosAt(t, B);
          const b = bias || 0;
          const look = [c[0], c[1] + (oceanY - c[1]) * b, c[2]];
          return { t, pos: [look[0] + off[0], look[1] + off[1], look[2] + off[2]], look };
        };
        return [
          at(0, [4, 24, 74]),
          at(B.accepted.end, [5, 22, 70]),

          // reveal: tight on the ascending stack, then a visible pull-back
          // as it ruptures and comes apart
          at(B.reveal_1.start, [6, 20, 66]),
          at(B.reveal_2.start, [8, 20, 70]),

          // gutpunch: pull-out toward the ocean, bias rising
          at(B.gutpunch_1.start, [14, 26, 92], 0.1),
          at(B.gutpunch_2.start, [20, 34, 118], 0.3),

          // wide by the start of `close`, where the blackout takes over
          at(B.close.start, [26, 58, 200], 0.55),

          // hold wide through the blackout + cta (nothing visible by then)
          at(B.cta.end, [26, 58, 200], 0.55),
        ];
      },
    },

    // ---- TWEENS — hold-on-black. Completes WELL BEFORE `cta.start` (the
    // v1 contrast bug: the CTA caption's own fade-in used to start while
    // this was still mid-ramp, reading as low-contrast gray-on-not-quite-
    // black). Starts just before `close` begins, matching the script's
    // "ocean impact point, hold on black" for that whole beat, and is long
    // finished by the time `cta`'s caption enters. ----
    tweens: (B) => [
      { target: 'scene', to: { blackout: 1 }, duration: 1.0, at: B.close.start - 0.3 },
    ],

    // ---- OVERLAYS — hook is now a two-shot open: a real liftoff photo,
    // cutting to the smoke-cloud freeze-frame exactly when the VO says
    // "seventy-three seconds later, it broke apart" (wordTime estimate,
    // same method as the breakup labels). accepted is a third real photo;
    // reframe reuses the smoke-cloud photo as a callback cut (no new
    // asset, no title). ----
    overlays: (B) => {
      const breakupCutAt = wordTime(B, 'hook', HOOK_TEXT, 'Seventy-three');
      return [
      {
        type: 'photoPanel',
        start: B.hook.start,
        end: breakupCutAt,
        fade: 0.06,
        src: 'assets/challenger-liftoff.jpg',
        title: 'January 28, 1986',
        subtitle: 'Space Shuttle Challenger',
        credit: 'Image: NASA',
        kenBurns: 0.06,
      },
      {
        type: 'photoPanel',
        start: breakupCutAt,
        end: B.hook.end,
        fade: 0.06,
        src: 'assets/challenger-launch-smoke-cloud.jpg',
        credit: 'Image: NASA',
        kenBurns: 0.05,
      },
      {
        type: 'photoPanel',
        start: B.accepted.start,
        end: B.accepted.end,
        fade: 0.06,
        src: 'assets/challenger-pad39b-ice-morning.jpg',
        subtitle: 'Pad 39B, That Morning',
        footer: 'Overnight temperatures had dropped below freezing',
        footerAt: B.accepted.start + 0.6,
        credit: 'Image: NASA',
        kenBurns: 0.06,
      },
      {
        type: 'photoPanel',
        start: B.reframe.start,
        end: B.reframe.end,
        fade: 0.06,
        src: 'assets/challenger-launch-smoke-cloud.jpg',
        subtitle: 'T+73 Seconds',
        credit: 'Image: NASA',
        kenBurns: 0.04,
      },
      ];
    },

    // ---- CAPTIONS — one per spoken line, EXCEPT cta, which shows the
    // script's text-overlay line instead of the (quiet) spoken transcript.
    // Solid white / full opacity always once settled — confirmed by
    // sampling frames that captions.js itself (protected, unmodified) is
    // not the bug. The actual v1 defect: a caption's own 0.32s fade-in
    // starting at the EXACT instant of a hard visual cut (photo panel
    // exit + 3D scene appearing simultaneously, most visibly at
    // reveal_1's start) stacks multiple transitions and reads as muddy
    // gray for a few frames. Fix: every caption's fade-in now starts
    // CAPTION_DELAY after its line's real start — by then any panel
    // fade (0.06s) is long settled — while `end` is untouched, so exit
    // timing/on-screen duration barely changes. ----
    captions: {
      opts: { size: 39, bottom: '10%' },
      cues: (B) =>
        VO.lines
          .map((l, i) => ({ l, key: LINE_KEYS[i] }))
          .filter(({ l, key }) => l.text && B[key])
          .map(({ l, key }) => ({
            start: B[key].start + CAPTION_DELAY,
            end: B[key].end,
            text: key === 'cta' ? CTA_OVERLAY_TEXT : l.text,
          })),
    },

    // ---- LABELS — a SECOND SR.Captions layer (rig.js addition, see
    // header) positioned above the main caption band, firing "External
    // Tank" / "Orbiter" at the word-sync estimate for each (see
    // `wordTime`), each a brief hold matching its fragments' own fade-out
    // in rig/breakup-sequence.js. No "Crew Cabin" label (removed on
    // request) — the cabin appears on screen unlabeled from reveal_2
    // through the close; only the tank/orbiter get named. ----
    labels: {
      opts: { size: 34, bottom: '66%' },
      cues: (B) => {
        const tankAt = wordTime(B, 'reveal_1', REVEAL_1_TEXT, 'external');
        const orbiterAt = wordTime(B, 'reveal_2', REVEAL_2_TEXT, 'orbiter');
        return [
          { text: 'External Tank', start: tankAt, end: Math.min(tankAt + 1.5, B.reveal_1.end + 0.3) },
          { text: 'Orbiter', start: orbiterAt, end: orbiterAt + 1.3 },
        ];
      },
    },
  };

  global.SR_CONFIG = CONFIG;
})(window);
