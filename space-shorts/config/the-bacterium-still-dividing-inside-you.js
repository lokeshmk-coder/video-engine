/*
 * VIDEO CONFIG — "The Bacterium Still Dividing Inside You"
 * Series "Mitochondria / Endosymbiosis" — SEGMENT 4 of 6.
 * See PRODUCTION_STANDARDS.md.
 *
 * BEATS -> VISUALS:
 *   hook..explain   the mitochondria photo (rig/photo-panel.js, reused
 *     from segment 1) — "This organism inside your cells still splits
 *     itself in two" and the ribosome/fission lines are all about the
 *     organelle itself, from the first frame. A footer reveal ("Own
 *     Division Schedule. Own DNA.") fades in at explain_1.start.
 *   payoff..cta_sub   HARD CUT to the double-membrane photo (a different
 *     real crop, reused from segment 3) for visual variety through the
 *     maternal-inheritance payoff and the closing lines — both crops are
 *     equally accurate for every line in this segment (it's the same
 *     organelle throughout), so the mid-segment cut is honest pacing
 *     variety, not a content change. A footer echoing the cta line fades
 *     in exactly when cta speaks it.
 *
 * REVISION (Fix 1 — Earth-as-default-filler audit, series-wide): the hook
 * line ("This organism inside your cells still splits itself in two...")
 * used to hold on the modern-Earth body even though it's entirely about
 * "this organism" at organelle scale — Earth never belonged there. The
 * mitochondria photo now covers hook..explain instead of starting at
 * explain_1. Also reconsidered cta ("It's been passed down, unbroken,
 * since before animals existed.") against PRODUCTION_STANDARDS.md's bar
 * for using Earth ("only if the line is actually talking about the
 * planet/all of life") — its subject is still "it" (this one mitochondrial
 * lineage), a deep-time comparison, not a life-scale claim the way segment
 * 1/2/6's cta lines are, so it does NOT get Earth either; the segment now
 * stays on the mitochondria photo (double-membrane crop) all the way to
 * cta_sub. Both CelestialBody uses are removed from this segment entirely.
 *
 * PHOTOS: assets/mitochondria-tem.jpg (segment 1) and assets/
 * mitochondria-double-membrane-tem.jpg (segment 3), both reused. Full
 * sourcing in assets/CREDITS.md.
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.
 * Protected rig files untouched.
 *
 * STANDALONE-SHORT: cold open assumes zero context from any other
 * segment. Closes on a real payoff line, not a cliffhanger. The maternal-
 * inheritance fact is real and verifiable (mitochondrial DNA is inherited
 * matrilineally in humans) — no personal/family stock photography used to
 * illustrate it; the VO carries the claim, same "VO carries the claim,
 * photo carries real on-topic evidence" technique as segment 5 of the GOE
 * series (a deliberate choice — a generic "mother and child" stock photo
 * would be decorative, not evidentiary, per PRODUCTION_STANDARDS.md's
 * earns-its-place check). cta_sub is generic follow/like phrasing.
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
      { beat: 'hook', text: 'This organism inside your cells still splits itself in two, on its own schedule — just like bacteria do.', gapAfter: 0.3 },

      { beat: 'explain', text: 'Mitochondria divide independently of the rest of your cell, using the same binary fission bacteria use.', gapAfter: 0.28 },
      { beat: 'explain', text: 'They even build some of their own proteins, with bacteria-style ribosomes — different from the ones in the rest of your cell.', gapAfter: 0.32 },

      { beat: 'payoff', text: "And here's the strangest part: mitochondrial DNA is inherited only from your mother.", gapAfter: 0.26 },
      { beat: 'payoff', text: "Your father's mitochondria never made it into you at all.", gapAfter: 0.34 },

      { beat: 'cta', text: "It's been passed down, unbroken, since before animals existed.", gapAfter: 0.0, tail: 0.6 },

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
      id: 'the-bacterium-still-dividing-inside-you',
      title: 'The Bacterium Still Dividing Inside You',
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

    // no bodies — see Fix 1 header note: no line in this segment clears
    // PRODUCTION_STANDARDS.md's bar for using Earth. Both photo panels
    // below cover the entire runtime.
    bodies: [],

    bursts: [],

    // camera is never actually seen (both photo panels are fully opaque
    // for the whole runtime) — kept static/minimal rather than deleted.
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
        start: B.hook.start,
        end: B.payoff_1.start,
        fade: 0.06,
        src: 'assets/mitochondria-tem.jpg',
        title: 'Still Bacterial, After 1.5 Billion Years',
        subtitle: 'Its Own Division Schedule. Its Own DNA.',
        credit: 'Image: Louisa Howard · Dartmouth REMF · Public Domain',
        kenBurns: 0.035,
        footer: 'Own Division Schedule. Own DNA.',
        footerAt: B.explain_1.start,
      },
      {
        type: 'photoPanel',
        start: B.payoff_1.start,
        end: B.cta_sub.end,
        fade: 0.06,
        src: 'assets/mitochondria-double-membrane-tem.jpg',
        title: 'Maternal Line Only',
        subtitle: 'Your Father’s Mitochondria Never Made It Into You',
        credit: 'Image: Louisa Howard · Dartmouth REMF · Public Domain',
        kenBurns: 0.035,
        footer: 'Passed Down, Unbroken, Since Before Animals Existed.',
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
