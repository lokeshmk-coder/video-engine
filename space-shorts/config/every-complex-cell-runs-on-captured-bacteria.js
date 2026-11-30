/*
 * VIDEO CONFIG — "Every Complex Cell Runs on Captured Bacteria"
 * Series "Mitochondria / Endosymbiosis" — SEGMENT 6 of 6 (FINALE).
 * See PRODUCTION_STANDARDS.md.
 *
 * Full recap, self-contained — does NOT assume segments 1-5 were watched.
 * Reuses every photo asset from earlier in the series (no new sourcing):
 * mitochondria-tem.jpg (segment 1) and leaf-photosynthesis-macro.jpg
 * (segment 5), dissolving between them, then dissolving BACK to the
 * mitochondria photo for the "both... both... both" payoff line — a
 * deliberate visual rhyme, not just a rotation.
 *
 * BEATS -> VISUALS:
 *   hook   the "modern Earth" body, present-day recap framing, slow drift.
 *   explain_1   HARD CUT to the mitochondria TEM.
 *   explain_2   DISSOLVE to the leaf/chloroplast photo.
 *   payoff   DISSOLVE back to the mitochondria TEM (the "both" bookend).
 *   cta + cta_sub   HARD CUT back to modern Earth, ORBIT PASS — the
 *     series' final closing image.
 *
 * PHOTOS: assets/mitochondria-tem.jpg, assets/leaf-photosynthesis-
 * macro.jpg (both reused, already credited in assets/CREDITS.md).
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.
 * Protected rig files untouched.
 *
 * STANDALONE-SHORT: full self-contained recap — every claim is restated
 * from scratch, not referenced. Closes on the series' thesis line, not a
 * cliffhanger. cta_sub is the same generic follow/like phrasing as every
 * other segment (this is the series finale, but it is still published as
 * its own standalone Short, not a special-cased closer).
 *
 * AUDITED (Fix 1 — Earth-as-default-filler pass, series-wide): checked,
 * not assumed. hook's line ("...cells began capturing other cells instead
 * of eating them — and it built everything complex that followed.") and
 * cta's line ("You're not one organism. You're a partnership...") are the
 * only two lines in the whole series whose claim is explicitly about
 * "everything complex" / addressed to "you" as any complex organism — both
 * genuinely clear PRODUCTION_STANDARDS.md's bar for a "big picture"
 * moment, unlike e.g. segment 3/4's narrower per-lineage claims (which lost
 * their Earth cuts in this same pass). No changes made to this segment.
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
      { beat: 'hook', text: '1.5 billion years ago, cells began capturing other cells instead of eating them — and it built everything complex that followed.', gapAfter: 0.3 },

      { beat: 'explain', text: 'One captured bacterium became the mitochondrion — the power source inside nearly every complex cell alive today, including yours.', gapAfter: 0.28 },
      { beat: 'explain', text: 'A second capture became the chloroplast — the reason plants can turn sunlight into food.', gapAfter: 0.32 },

      { beat: 'payoff', text: 'Both still have their own DNA. Both still have a double membrane. Both still divide on their own, like bacteria.', gapAfter: 0.32 },

      { beat: 'cta', text: "You're not one organism. You're a partnership that's lasted a billion years.", gapAfter: 0.0, tail: 0.6 },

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

  const CONFIG = {
    meta: {
      id: 'every-complex-cell-runs-on-captured-bacteria',
      title: 'Every Complex Cell Runs on Captured Bacteria',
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

    bodies: [MODERN_EARTH],

    bursts: [],

    camera: {
      keyframes: (B) => [
        { t: 0, pos: [0, 10, 52], look: [0, -6, -170] },
        { t: B.hook.end, pos: [-17, 12, 45], look: [-1, -7, -170] },

        // covered by the photo sequence — unseen slow reposition
        { t: B.explain_1.start, pos: [16, 13, 42], look: [2, -7, -170] },
        { t: B.payoff.end, pos: [26, 17, 30], look: [3, -8, -170] },

        // HARD CUT back to Earth — ORBIT PASS, series' final image
        { t: B.cta.start, pos: [32, 20, 24], look: [4, -9, -170] },
        { t: (B.cta.start + B.cta.end) / 2, pos: [4, 27, -10], look: [0, -8, -170] },
        { t: B.cta.end, pos: [-28, 18, 10], look: [-4, -9, -170] },
        { t: B.cta_sub.end, pos: [-40, 13, 36], look: [-6, -8, -170] },
      ],
    },

    tweens: () => [],

    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.explain_1.start,
        end: B.explain_1.end,
        fade: 0.06,
        src: 'assets/mitochondria-tem.jpg',
        title: 'Capture One: The Mitochondrion',
        subtitle: 'Your Power Source — Still Bacterial',
        credit: 'Image: Louisa Howard · Dartmouth REMF · Public Domain',
        kenBurns: 0.035,
      },
      {
        type: 'photoPanel',
        start: B.explain_2.start,
        end: B.explain_2.end,
        fade: 0.4,
        src: 'assets/leaf-photosynthesis-macro.jpg',
        title: 'Capture Two: The Chloroplast',
        subtitle: 'Every Leaf, Running On A Captured Bacterium',
        credit: 'Image: Markus Spiske · Pexels',
        kenBurns: 0.05,
      },
      {
        // dissolve BACK to the mitochondria photo — a visual rhyme for the
        // "both... both... both" line, not just a rotation.
        type: 'photoPanel',
        start: B.payoff.start,
        end: B.payoff.end,
        fade: 0.4,
        src: 'assets/mitochondria-tem.jpg',
        subtitle: 'Own DNA. Double Membrane. Independent Division.',
        credit: 'Image: Louisa Howard · Dartmouth REMF · Public Domain',
        kenBurns: 0.035,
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
