/*
 * VIDEO CONFIG — "The Cell That Ate Another Cell"
 * Series "Mitochondria / Endosymbiosis" — SEGMENT 3 of 6.
 * See PRODUCTION_STANDARDS.md.
 *
 * BEATS -> VISUALS:
 *   hook..explain   the mitochondria photo (rig/photo-panel.js) — every
 *     line here ("one cell swallowed another," "the two struck a deal,"
 *     "neither has lived without the other") is about the two specific
 *     cells in the event, not the planet. A footer reveal ("Energy For
 *     Protection — A Permanent Deal.") fades in at explain.start.
 *   payoff..cta_sub   HARD CUT to a real mitochondria TEM showing two
 *     organelles in cross-section, each with a clear round double-
 *     membrane boundary — the physical-evidence beat. A second footer
 *     ("That Partnership Became Permanent.") fades in exactly when cta
 *     says the same thing.
 *
 * REVISION (Fix 1 — Earth-as-default-filler audit, series-wide): this
 * segment used to hold on the ancient-Earth body for hook/explain and cut
 * to modern Earth for cta/cta_sub — but NO line in this segment is actually
 * about the planet or "life" in general; every line names a specific pair
 * of cells and their relationship. Checked against
 * PRODUCTION_STANDARDS.md's own bar ("only if the VO line is actually
 * talking about the planet/all of life") — cta's "That partnership never
 * broke apart. It became permanent." names "that partnership," not life or
 * Earth, so it does NOT clear the bar the way segment 1/2/6's "life"-scale
 * cta lines do. Both Earth bodies are removed from this segment entirely;
 * the two mitochondria photos (the organism itself, then its physical
 * evidence) carry the whole video, HARD CUT into each other exactly at
 * payoff_1.start, and the segment closes on the double-membrane photo
 * instead of a planet.
 *
 * PHOTOS: assets/mitochondria-tem.jpg (segment 1's photo, reused for the
 * mechanism buildup) and assets/mitochondria-double-membrane-tem.jpg (real
 * TEM, public domain — Louisa Howard / Dartmouth REMF, same source/session
 * as segment 1's photo, different frame chosen for its clearer double-
 * membrane cross-sections) for the evidence beat. Full sourcing in
 * assets/CREDITS.md.
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.
 * Protected rig files untouched.
 *
 * STANDALONE-SHORT: cold open assumes zero context from any other
 * segment. Closes on a real payoff line, not a cliffhanger. cta_sub is
 * generic follow/like phrasing.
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
      { beat: 'hook', text: 'About 1.5 billion years ago, one cell swallowed another. It should have digested it.', gapAfter: 0.22 },
      { beat: 'hook', text: "It didn't.", gapAfter: 0.32 },

      { beat: 'explain', text: 'Instead, the two struck a deal: the smaller cell made energy, and the larger one kept it safe.', gapAfter: 0.3 },
      { beat: 'explain', text: 'Neither has lived without the other since.', gapAfter: 0.32 },

      { beat: 'payoff', text: 'The proof is still visible today: mitochondria have a double membrane.', gapAfter: 0.26 },
      { beat: 'payoff', text: 'One layer from the bacterium it used to be. One from the cell that swallowed it.', gapAfter: 0.34 },

      { beat: 'cta', text: 'That partnership never broke apart. It became permanent.', gapAfter: 0.0, tail: 0.6 },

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

  const CONFIG = {
    meta: {
      id: 'the-cell-that-ate-another-cell',
      title: 'The Cell That Ate Another Cell',
      series: 'Mitochondria / Endosymbiosis',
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

    // no bodies — see Fix 1 header note: no line in this segment is
    // actually about the planet, so there is nothing for a CelestialBody
    // to depict here. Both photo panels below cover the entire runtime.
    bodies: [],

    bursts: [],

    // camera is never actually seen (both photo panels are fully opaque
    // for the whole runtime) — kept static/minimal rather than deleted, so
    // camera-rig.js still has valid keyframes to seek against.
    camera: {
      keyframes: (B) => [
        { t: 0, pos: [0, 10, 52], look: [0, -6, -170] },
        { t: B.cta_sub.end, pos: [0, 10, 52], look: [0, -6, -170] },
      ],
    },

    tweens: () => [],

    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.hook_1.start,
        end: B.payoff_1.start,
        fade: 0.06,
        src: 'assets/mitochondria-tem.jpg',
        title: '1.5 Billion Years Ago',
        subtitle: 'One Cell Swallowed Another — And Didn’t Let Go',
        credit: 'Image: Louisa Howard · Dartmouth REMF · Public Domain',
        kenBurns: 0.035,
        footer: 'Energy For Protection — A Permanent Deal.',
        footerAt: B.explain_1.start,
      },
      {
        type: 'photoPanel',
        start: B.payoff_1.start,
        end: B.cta_sub.end,
        fade: 0.06,
        src: 'assets/mitochondria-double-membrane-tem.jpg',
        title: 'The Physical Evidence',
        subtitle: 'Two Membranes — One From Each Side of the Invasion',
        credit: 'Image: Louisa Howard · Dartmouth REMF · Public Domain',
        kenBurns: 0.035,
        footer: 'That Partnership Became Permanent.',
        footerAt: B.cta.start,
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
