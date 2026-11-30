/*
 * VIDEO CONFIG — "The Invasion Inside Your Cells"
 * Series "Mitochondria / Endosymbiosis" — SEGMENT 1 of 6.
 * See PRODUCTION_STANDARDS.md.
 *
 * BEATS -> VISUALS:
 *   hook..payoff   the mitochondria photo (rig/photo-panel.js) from the
 *     very first frame — every one of these lines is about the organism
 *     itself ("a foreign organism living inside every one of your cells",
 *     "it's called a mitochondrion", "another cell swallowed it") at
 *     cellular/organelle scale, not the planet. A footer reveal
 *     ("Its Own DNA — Still Dividing Inside You Today.") fades in at
 *     explain.start as a second visible change partway through the ~27s
 *     hold, on top of the panel's own entrance fade and Ken Burns drift.
 *   cta + cta_sub   HARD CUT to the "modern Earth" body (rig/celestial-
 *     body.js), ORBIT PASS. Earth is used here ONLY because the cta line's
 *     claim is explicitly planet/life-scale ("what life could ever
 *     become"), not as a default filler — see the Fix-1 audit note below.
 *
 * REVISION (Fix 1 — Earth-as-default-filler audit, series-wide): this
 * segment's hook used to hold on Earth for its first ~9.4s even though
 * both hook lines are entirely about "a foreign organism...inside every
 * one of your cells" — cellular scale, not the planet. The mitochondria
 * photo now covers the FULL hook..payoff span instead (same real photo
 * that was already the explain/payoff visual, just no longer artificially
 * delayed behind a planet shot). cta/cta_sub keep Earth because that beat's
 * own line is genuinely planet/life-scale ("what life could ever
 * become") — checked against the actual line, not assumed by beat name.
 *
 * PHOTO: assets/mitochondria-tem.jpg — real TEM, public domain (Louisa
 * Howard / Dartmouth REMF). Full sourcing in assets/CREDITS.md. Resolution
 * (640x480) is the true original scan resolution — no higher-res public-
 * domain/CC alternative of comparable pedigree was found; kenBurns kept
 * low on this panel to avoid exaggerating the upscale softness (see
 * CREDITS.md note).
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
      { beat: 'hook', text: "Right now, there's a foreign organism living inside every one of your cells.", gapAfter: 0.28 },
      { beat: 'hook', text: "It has its own DNA. It isn't yours. And you can't live without it.", gapAfter: 0.32 },

      { beat: 'explain', text: "It's called a mitochondrion — and about 1.5 billion years ago, it was a free-living bacterium.", gapAfter: 0.3 },

      { beat: 'payoff', text: 'One day, another cell swallowed it. It never left.', gapAfter: 0.3 },
      { beat: 'payoff', text: 'Every mitochondrion in your body today is a direct descendant of that one ancient bacterium.', gapAfter: 0.34 },

      { beat: 'cta', text: 'That single invasion changed what life could ever become.', gapAfter: 0.0, tail: 0.6 },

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

  // present-day Earth — same body used as "modernEarth" in
  // how-plants-ended-one-world-to-build-ours.js / segment 2 of this series.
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
      id: 'the-invasion-inside-your-cells',
      title: 'The Invasion Inside Your Cells',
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
      // Earth is hidden (behind the photo panel) for the entire hook..
      // payoff span, so its own repositioning is unseen until the hard cut
      // — only the cta/cta_sub orbit-pass choreography needs real thought.
      keyframes: (B) => [
        { t: 0, pos: [0, 10, 52], look: [0, -6, -170] },
        { t: B.payoff_2.end, pos: [26, 16, 32], look: [3, -8, -170] },

        // HARD CUT to Earth — ORBIT PASS on cta/cta_sub
        { t: B.cta.start, pos: [32, 19, 26], look: [4, -9, -170] },
        { t: (B.cta.start + B.cta.end) / 2, pos: [5, 26, -8], look: [0, -8, -170] },
        { t: B.cta.end, pos: [-26, 17, 12], look: [-4, -9, -170] },
        { t: B.cta_sub.end, pos: [-38, 13, 36], look: [-6, -8, -170] },
      ],
    },

    tweens: () => [],

    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.hook.start,
        end: B.payoff_2.end,
        fade: 0.06,
        src: 'assets/mitochondria-tem.jpg',
        title: 'Mitochondria',
        subtitle: 'An Ancient Bacterium, Still Alive Inside You',
        credit: 'Image: Louisa Howard · Dartmouth REMF · Public Domain',
        kenBurns: 0.035,
        footer: 'Its Own DNA — Still Dividing Inside You Today.',
        footerAt: B.explain.start,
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
