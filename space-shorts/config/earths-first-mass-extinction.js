/*
 * VIDEO CONFIG — "Earth's First Mass Extinction (Caused By Plants)"
 * Series "The Great Oxidation Event" — SEGMENT 4 of 6.
 * See PRODUCTION_STANDARDS.md.
 *
 * BEATS -> VISUALS:
 *   hook + explain   4 real Pexels VIDEO clips, one per beat (hook_1,
 *     hook_2, explain_1, explain_2), cut on each caption change instead of
 *     one static photo held across all 4 — see the overlays comment below
 *     for the full revision note and rig/photo-panel.js for the video-
 *     playback engineering (frame-accurate seek during capture). REVISION:
 *     this is watched as a standalone Short, not part of a series — the
 *     panel/hook no longer assumes the viewer has seen segment 1. hook is
 *     now two lines: a full reintroduction of the organism, then the
 *     original "free oxygen kept building" text.
 *   payoff   back to the 3D scene: the ancient-Earth body (same body
 *     config as segments 1-3) with a `scene.blackout`/`ambientIntensity`
 *     tween plus a `body.ancientEarth` albedoMul/emissiveMul dim — the lit
 *     sphere itself visibly darkens, not just the background — carrying
 *     the extinction beat on its own (REVISION: the three small "dying
 *     organism" stand-in spheres from v1 were removed; they read as
 *     unlabeled decorative dots rather than organisms, and the
 *     scene-darkening alone reads clearly as "extinction" without them —
 *     simpler than adding labels to an already-busy vertical frame).
 *   cta + cta_sub   REVISION: the darkening tween used to stay at ~75%
 *     blackout straight through the CTA card, leaving "Subscribe for the
 *     rest of the story" as near-illegible pale-on-near-black. A second
 *     tween now explicitly restores scene/body brightness back to normal
 *     AT `cta.start`, decoupled from wherever the extinction darkening
 *     tween landed — confirmed by sampling the actual last rendered
 *     frames, not just the config.
 *
 * VIDEO BROLL: assets/broll/algae-reservoir-aerial.webm, algae-river-surface.webm,
 * microscopic-organisms.webm, bacteria-cells-motion.webm — 4 real Pexels
 * clips (sourced as .mp4, transcoded to VP9/.webm — see rig/photo-panel.js's
 * ENGINEERING NOTE: Playwright's bundled Chromium has no H.264 decoder at
 * all, confirmed via a real `video.error` of DEMUXER_ERROR_NO_SUPPORTED_
 * STREAMS; VP9/WebM decodes natively, no system-Chrome dependency needed),
 * credited per-panel; see assets/CREDITS.md.
 * TEXTURE ATTRIBUTION: Solar System Scope Earth textures (CC BY 4.0) — see
 * assets/textures/CREDITS.md; carry the credit line in this video's
 * published description.
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.
 * Protected rig files untouched.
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
    lines: [
      // REVISION (standalone-Short pass): this segment used to open
      // assuming the viewer already knew "the organism" from another
      // segment (the photo panel literally said "Same organism, same
      // mat"). These are watched as standalone Shorts, not a series — a
      // viewer landing on only this one gets zero prior context. Added a
      // full reintroduction line before the original hook text.
      { beat: 'hook', text: 'For millions of years, a microbe called cyanobacteria had been pumping oxygen into the air — a gas that was toxic to nearly everything alive at the time.', gapAfter: 0.28 },
      { beat: 'hook', text: 'Free oxygen kept building. For almost everything alive, that was a death sentence.', gapAfter: 0.3 },

      { beat: 'explain', text: "Oxygen doesn't just sit there — it rips electrons off whatever it touches.", gapAfter: 0.28 },
      { beat: 'explain', text: 'For anaerobic microbes, that meant their own cells turning toxic from the inside.', gapAfter: 0.32 },

      { beat: 'payoff', text: 'Most species on Earth at the time went extinct.', gapAfter: 0.3 },
      { beat: 'payoff', text: "It's arguably the first mass extinction in Earth's history — and it was caused by photosynthesis.", gapAfter: 0.32 },

      { beat: 'cta', text: 'The organisms that caused it very nearly wiped themselves out too.', gapAfter: 0.0, tail: 0.6 },

      { beat: 'cta_sub', text: 'Follow for more science.', gapAfter: 0.0, tail: 0.6 },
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

  // see segment 1's header for the clouds/frost/tween tint fix
  const ANCIENT_EARTH = {
    id: 'ancientEarth',
    kind: 'planet',
    radius: 55,
    position: [0, -6, -170],
    nightMap: false,
    clouds: false,
    rimColor: 0xcf8347,
    rimOpacity: 0.42,
    atmoIntensity: 0.85,
    fresnelPower: 2.1,
    rimScale: 1.08,
    frostColor: 0xb8935a,
    spin: 0.02,
  };

  const CONFIG = {
    meta: {
      id: 'earths-first-mass-extinction',
      title: "Earth's First Mass Extinction (Caused By Plants)",
      series: 'The Great Oxidation Event',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    scene: {
      background: 0x6b4a34,
      fov: 52,
      ambientColor: 0xff8a4a,
      ambientIntensity: 0.62,
      lights: [
        { color: 0xffb066, intensity: 1.0, distance: 2000, position: [160, 120, 60] },
      ],
      starfield: { seed: 1, layers: [] },
    },
    bloom: { strength: 0.2, radius: 0.25, threshold: 0.96 },

    bodies: [ANCIENT_EARTH],

    bursts: [],

    // REVISION (visual variety): the payoff framing used to be the same
    // distance/angle as segments 1/2/5/6. Changed to a CLOSER hero framing
    // (per PRODUCTION_STANDARDS variety pass) — still pulls back for the
    // darkening reveal, just starts tighter.
    camera: {
      keyframes: (B) => [
        { t: 0, pos: [0, 10, 52], look: [0, -6, -170] },
        { t: B.explain_2.end, pos: [0, 10, 52], look: [0, -6, -170] }, // covered by the photo panel
        // cut to the 3D scene for payoff — closer hold through the buildup
        { t: B.payoff_1.start, pos: [4, 10, 38], look: [0, 0, -80] },
        { t: B.payoff_2.start, pos: [4, 10, 38], look: [0, 0, -80] },
        // slow pull-back as the darkening tween lands
        { t: B.cta.start, pos: [10, 26, 96], look: [0, 2, -90] },
        { t: B.cta_sub.end, pos: [16, 34, 130], look: [0, 3, -95] },
      ],
    },

    tweens: (B) => [
      // near-instant "static" tween pinning the ancient-Earth tint from
      // frame 0 — see segment 1's ANCIENT_EARTH comment.
      { target: 'body.ancientEarth', to: { frost: 0.6, albedoMul: 0.55 }, duration: 0.01, at: 0, ease: 'none' },
      // "atmosphere visibly changing" — the scene tween's `blackout` only
      // dims the flat background (rig.js applies it to scene.background,
      // NOT to ambient/body lighting), so a background-only tween read as
      // no visible change at all on the first real-frame check. Fixed by
      // ALSO tweening ambientIntensity down and the ancient-Earth body's
      // own albedoMul/emissiveMul — the lit sphere itself now visibly
      // darkens, not just the void behind it. Confirmed on a real rendered
      // frame, not just the config.
      { target: 'scene', to: { blackout: 0.75, ambientIntensity: 0.12 }, duration: 3.0, at: B.payoff_1.start, ease: 'power1.in' },
      { target: 'body.ancientEarth', to: { albedoMul: 0.16, emissiveMul: 0.3 }, duration: 3.0, at: B.payoff_1.start, ease: 'power1.in' },
      // RESTORE — the extinction darkening above must not still be active
      // when the CTA card renders (v1 bug: it stayed at ~75% blackout
      // straight through "Subscribe for the rest of the story", leaving
      // near-illegible pale-on-near-black text). Explicitly tween back to
      // the config's own base brightness AT cta.start, decoupled from
      // wherever the darkening tween above happened to land — confirmed
      // against the actual last rendered frames, not just this value.
      // NOTE: albedoMul restores to 0.55 (the segment's own ANCIENT tint
      // baseline pinned above), NOT 1.0 — restoring to 1.0 would undo the
      // ancient tint and make the CTA card's Earth look modern again.
      { target: 'scene', to: { blackout: 0, ambientIntensity: 0.62 }, duration: 0.6, at: B.cta.start, ease: 'power1.out' },
      { target: 'body.ancientEarth', to: { albedoMul: 0.55, emissiveMul: 1 }, duration: 0.6, at: B.cta.start, ease: 'power1.out' },
    ],

    // REVISION (video broll pass): this used to be ONE static photo
    // (assets/cyanobacterial-algal-mat.jpg) spanning all 4 hook/explain
    // beats untouched through every caption change — a ~9-10s freeze.
    // Replaced with 4 distinct real video clips, one per beat, cut on each
    // caption change (same fade=0.12 soft-cut across all 4, so it reads as
    // a deliberate montage rather than 3 hard jump-cuts). Title/subtitle
    // chrome stays exactly as before (same subject throughout); credit is
    // now per-panel since each clip has its own Pexels source. Same
    // rig/photo-panel.js FILL/cover sizing as every other panel in this
    // series — now video-capable (see that file's VIDEO SOURCES comment)
    // — so no dead space regardless of each clip's native aspect ratio.
    // payoff_1 onward is UNCHANGED: those beats are the code-rendered
    // ancient-Earth 3D body, not a photo panel.
    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.hook_1.start,
        end: B.hook_1.end,
        fade: 0.12,
        src: 'assets/broll/algae-reservoir-aerial.webm',
        title: 'Cyanobacteria',
        subtitle: 'The microbe that filled the air with oxygen',
        credit: 'Video: Frank Litschel · Pexels',
      },
      {
        type: 'photoPanel',
        start: B.hook_2.start,
        end: B.hook_2.end,
        fade: 0.12,
        src: 'assets/broll/algae-river-surface.webm',
        title: 'Cyanobacteria',
        subtitle: 'The microbe that filled the air with oxygen',
        credit: 'Video: Engin Akyurt · Pexels',
      },
      {
        type: 'photoPanel',
        start: B.explain_1.start,
        end: B.explain_1.end,
        fade: 0.12,
        src: 'assets/broll/microscopic-organisms.webm',
        title: 'Cyanobacteria',
        subtitle: 'The microbe that filled the air with oxygen',
        credit: 'Video: Nicola Narracci · Pexels',
      },
      {
        type: 'photoPanel',
        start: B.explain_2.start,
        end: B.explain_2.end,
        fade: 0.12,
        src: 'assets/broll/bacteria-cells-motion.webm',
        title: 'Cyanobacteria',
        subtitle: 'The microbe that filled the air with oxygen',
        credit: 'Video: Rony Way · Pexels',
      },
    ],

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
