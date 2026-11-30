/*
 * VIDEO CONFIG — "Why Your Cells Needed an Invader"
 * Series "Mitochondria / Endosymbiosis" — SEGMENT 2 of 6.
 * See PRODUCTION_STANDARDS.md.
 *
 * THE ONE NEW RIG MODULE THIS SERIES: rig/atp-comparison-diagram.js — an
 * animated magnitude-comparison bar/pie overlay (generic opts: items +
 * keyframes of RAW values, not shares of a whole — deliberately NOT the
 * same normalization as rig/atmosphere-composition-diagram.js, since the
 * whole point of an ATP-yield comparison is that the two bars are wildly
 * different heights, not that they share a pie). Wired into index.html +
 * rig/rig.js's overlay dispatch, same non-protected-file pattern as every
 * prior diagram (rig/atmosphere-composition-diagram.js etc.). Appears
 * EXACTLY ONCE in this whole series — here, per the build brief — so this
 * segment gets EXTRA motion-check scrutiny (multiple sampled timestamps,
 * same precedent as the GOE series' segment 2 atmosphere-diagram debut).
 *
 * BEATS -> VISUALS:
 *   hook + explain_1   the atpComparisonDiagram, from frame one. Both hook
 *     lines literally STATE the "2 units" figure the fermentation bar
 *     shows, so the diagram is on-topic from t=0 — the fermentation bar
 *     rises to 2 right as hook_1 speaks "2 units," well before it's
 *     formally named in payoff_1.
 *   explain_2   HARD CUT to the mitochondria photo (rig/photo-panel.js) —
 *     this is the one line that names "aerobic respiration," which
 *     happens IN mitochondria, so the real organelle is the correct visual
 *     the instant it's introduced, not the abstract chart.
 *   payoff_1..cta (first ~2.5s)   HARD CUT back to the atpComparisonDiagram
 *     (a fresh instance, already showing ferm=2 so there's no visible
 *     reset) — the aerobic bar rises to 36 exactly when payoff_2 names it,
 *     then an "18x MORE EFFICIENT" callout holds through the start of cta.
 *   cta (remainder) + cta_sub   HARD CUT to the "modern Earth" body, ORBIT
 *     PASS. Earth is used here ONLY because cta's claim is explicitly
 *     life-scale ("the reason complex life exists at all") — see the
 *     Fix-1 audit note below, not a default.
 *
 * REVISION (Fix 1 — Earth-as-default-filler audit, series-wide): hook_1,
 * hook_2 and explain_1 used to hold on Earth even though every one of
 * those lines is about a cell's biochemistry (fermentation, ATP yield),
 * not the planet. The diagram now covers that whole span instead — it was
 * already the correct visual for this content, just artificially delayed
 * behind Earth and then behind an idle wait for the numbers. Also fixed
 * during the same pass: explain_2 (aerobic respiration, i.e. mitochondria)
 * now cuts to the real mitochondria photo instead of staying on the still-
 * empty diagram, which both grounds the claim in a real organelle AND
 * breaks up what was otherwise a long uneventful diagram hold. cta/cta_sub
 * keep Earth because that line's own claim is explicitly life-scale.
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.
 * Protected rig files untouched (rig.js is NOT in the protected list — it
 * is the overlay dispatcher, edited the same way for every new diagram
 * module, same as when atmosphereCompositionDiagram was added).
 *
 * STANDALONE-SHORT: cold open assumes zero context from any other segment
 * (states the 2-ATP fact directly, no "as we said before"). Closes on a
 * real payoff line ("...the reason complex life exists at all"), not a
 * cliffhanger. cta_sub is generic follow/like phrasing.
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
      { beat: 'hook', text: 'Without oxygen, a cell can only squeeze about 2 units of energy out of one sugar molecule.', gapAfter: 0.28 },
      { beat: 'hook', text: 'That was never going to be enough to build something like you.', gapAfter: 0.32 },

      { beat: 'explain', text: 'For two billion years, that was the only option — fermentation, breaking down sugar without oxygen.', gapAfter: 0.3 },
      { beat: 'explain', text: 'Then some cells learned a new trick: burning oxygen for energy. It’s called aerobic respiration.', gapAfter: 0.32 },

      { beat: 'payoff', text: 'Fermentation nets a cell about 2 ATP per glucose molecule.', gapAfter: 0.3 },
      { beat: 'payoff', text: 'Aerobic respiration nets around 36.', gapAfter: 0.35 },

      { beat: 'cta', text: 'That eighteen-times efficiency jump is the reason complex life exists at all.', gapAfter: 0.0, tail: 0.6 },

      { beat: 'cta_sub', text: 'Follow for more science, explained simply.', gapAfter: 0.0, tail: 0.6 },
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

  // present-day Earth — real city-lights map + clouds ON + blue Fresnel
  // atmosphere, untouched/bright (no frost/albedo tween) — same body used
  // as "modernEarth" in how-plants-ended-one-world-to-build-ours.js, here
  // as the sole body (this segment has no "ancient" beat to contrast).
  const MODERN_EARTH = {
    id: 'modernEarth',
    kind: 'planet',
    radius: 55,
    position: [0, -6, -170],
    rimColor: 0x6bb3ff,
    rimOpacity: 0.32,
    fresnelPower: 3.0,
    rimScale: 1.05,
    spin: 0.02,
  };

  const ATP_ITEMS = [
    { key: 'ferm', label: 'FERMENTATION', color: '#e0574c' },
    { key: 'aerobic', label: 'AEROBIC RESP.', color: '#49d17c' },
  ];

  const CONFIG = {
    meta: {
      id: 'why-your-cells-needed-an-invader',
      title: 'Why Your Cells Needed an Invader',
      series: 'Mitochondria / Endosymbiosis',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // same warm backdrop/lighting/bloom every segment in this series uses —
    // proven-safe numbers carried over from the GOE series (see
    // PRODUCTION_STANDARDS.md's daylight-bloom-pitfall note: these values
    // are already tuned so lit near-white materials stay under threshold).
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

    bodies: [MODERN_EARTH],

    bursts: [],

    camera: {
      // Earth is hidden (behind the diagram, then the photo, then the
      // diagram again) until the hard cut inside cta — only the
      // cta/cta_sub orbit-pass choreography is ever actually seen.
      keyframes: (B) => [
        { t: 0, pos: [0, 10, 52], look: [0, -6, -170] },
        { t: B.payoff_2.end, pos: [30, 18, 30], look: [3, -8, -170] },

        // HARD CUT to Earth partway through cta — ORBIT PASS
        { t: B.cta.start + 2.5, pos: [34, 20, 24], look: [4, -9, -170] },
        { t: (B.cta.start + 2.5 + B.cta.end) / 2, pos: [4, 27, -10], look: [0, -8, -170] },
        { t: B.cta.end, pos: [-28, 18, 10], look: [-4, -9, -170] },
        { t: B.cta_sub.end, pos: [-40, 13, 36], look: [-6, -8, -170] },
      ],
    },

    // ---- OVERLAYS — the new module's only appearance in the series ----
    // REVISION (motion-check, extra scrutiny per this module's debut): a
    // first pass held both bars flat at zero for the whole explain_2 line
    // (~7s of a "new module" sitting motionless) and gave the closing
    // callout under 0.1s of dwell before the panel cut away — both caught
    // by sampling frames at several timestamps, not by reading the config.
    //
    // REVISION (Fix 1 — Earth-as-default-filler audit): the diagram now
    // starts at hook_1.start instead of explain_2.start (see header), split
    // into TWO instances (A: hook_1..explain_1, B: payoff_1..mid-cta) with
    // a real photo of the mitochondria cut in between for explain_2 — see
    // the standalone photoPanel entry below. Instance A's single value
    // change (ferm 0->2) is timed to the exact word "2 units" inside
    // hook_1, proportional to its position in the line (same wordTime
    // estimation technique PRODUCTION_STANDARDS.md documents for caption
    // labels — an estimate, not forced alignment). Instance B picks up
    // already at ferm=2 (no visible reset across the photo cutaway) and the
    // aerobic bar rises to 36 exactly when payoff_2 names it; the callout
    // keeps its dwell time into the first part of cta before the hard cut
    // to Earth.
    overlays: (B) => {
      const hook1Dur = B.hook_1.end - B.hook_1.start;
      const twoUnitsAt = hook1Dur * (47 / 93); // "...squeeze about |2 units..." char offset
      const dEndB = B.cta.start + Math.min(2.5, (B.cta.end - B.cta.start) * 0.5);
      return [
        {
          type: 'atpComparisonDiagram',
          start: B.hook_1.start,
          end: B.explain_1.end,
          fade: 0.3,
          title: 'ATP YIELD · PER GLUCOSE',
          style: 'bar',
          unit: 'ATP',
          items: ATP_ITEMS,
          keyframes: [
            { at: 0, values: { ferm: 0, aerobic: 0 } },
            { at: Math.max(0.3, twoUnitsAt), values: { ferm: 2, aerobic: 0 } },
          ],
        },
        {
          type: 'photoPanel',
          start: B.explain_2.start,
          end: B.explain_2.end,
          fade: 0.06,
          src: 'assets/mitochondria-tem.jpg',
          title: 'Where Aerobic Respiration Happens',
          subtitle: 'Mitochondria — The Organelle That Burns Oxygen For Energy',
          credit: 'Image: Louisa Howard · Dartmouth REMF · Public Domain',
          kenBurns: 0.035,
        },
        {
          type: 'atpComparisonDiagram',
          start: B.payoff_1.start,
          end: dEndB,
          fade: 0.06,
          title: 'ATP YIELD · PER GLUCOSE',
          style: 'bar',
          unit: 'ATP',
          items: ATP_ITEMS,
          keyframes: [
            { at: 0, values: { ferm: 2, aerobic: 0 } },
            { at: Math.max(0.3, B.payoff_2.start - B.payoff_1.start), values: { ferm: 2, aerobic: 36 } },
          ],
          callout: { text: '18× MORE EFFICIENT', at: Math.max(0.6, B.payoff_2.end - B.payoff_1.start + 0.3) },
        },
      ];
    },

    tweens: () => [],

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
