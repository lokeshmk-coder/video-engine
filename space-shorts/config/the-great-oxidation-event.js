/*
 * VIDEO CONFIG — "The Great Oxidation Event"
 * Series "The Great Oxidation Event" — SEGMENT 3 of 6.
 * See PRODUCTION_STANDARDS.md.
 *
 * BEATS -> VISUALS:
 *   hook   static hold on the ancient-Earth body. REVISION HISTORY: a
 *     first pass cut the original hook line ("Then the ocean started
 *     fighting back" — redundant + anthropomorphized the ocean's passive-
 *     sink role) entirely, opening cold on `explain`. A later pass
 *     (standalone-Short requirement: every segment must work with zero
 *     assumed context from any other segment) restored a hook — but a NEW
 *     line, a real cold-open naming the organism and the stakes, not the
 *     removed one.
 *   explain_1/2   HARD CUT to a real clear/green ocean-water photo.
 *   explain_3/payoff   a SLOW DISSOLVE (fade ~0.5s, not the usual 0.06
 *     hard cut) to a real rust/iron-oxide water photo — reads as a
 *     time-lapse colour shift, not a scene change.
 *   cta_1/cta_2   HARD CUT to a real banded-iron-formation rock-strata
 *     photo — the physical evidence beat, so it lands as a cut to proof.
 *     cta_1 resolves the oxidation mechanism; cta_2 (added for the
 *     standalone-Short pass) ties the physical evidence to the present
 *     day, so the segment has a real ending rather than only a
 *     series-bridging cliffhanger.
 *   cta_sub   back to the ancient-Earth body — generic follow/like, no
 *     series/"rest of the story" reference.
 *
 * PHOTOS: assets/clear-ocean-water.jpg, assets/rust-colored-iron-water.jpg,
 * assets/banded-iron-formation.jpg. Full sourcing/license in
 * assets/CREDITS.md.
 *
 * TEXTURE ATTRIBUTION: renders the real Solar System Scope Earth textures
 * (CC BY 4.0) via the ancient-Earth body — carry the credit line from
 * assets/textures/CREDITS.md in this video's published description.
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
      // REVISION (standalone-Short pass): this segment used to open cold
      // on "cyanobacteria evolved photosynthesis" with zero setup — fine
      // inside a series, not fine as a standalone video. Added a real
      // cold-open line naming the organism and the stakes before diving in.
      { beat: 'hook', text: '2.4 billion years ago, a microbe called cyanobacteria started pumping a gas into the ocean that would poison the entire planet.', gapAfter: 0.3 },

      { beat: 'explain', text: 'Cyanobacteria evolved photosynthesis — splitting water molecules and releasing oxygen as a byproduct.', gapAfter: 0.28 },
      { beat: 'explain', text: "But that oxygen didn't reach the air. Not yet.", gapAfter: 0.3 },
      { beat: 'explain', text: 'The ocean drank it first — dissolved iron in the water rusted, and sank.', gapAfter: 0.32 },

      { beat: 'payoff', text: 'For millions of years, the ocean and the rock absorbed almost everything cyanobacteria made.', gapAfter: 0.32 },

      // was two lines ("Then the sinks filled up." / "And there was nowhere
      // left for the oxygen to go but up.") — a cliffhanger split across
      // payoff_2+cta with no resolution of its own. Now one line, landing
      // as a complete thought while still bridging forward.
      { beat: 'cta', text: "Once the sinks filled, that oxygen had nowhere left to go but the air — and that's when everything changed.", gapAfter: 0.3 },
      // REVISION (standalone-Short pass): added a real ending — this
      // segment's spoken content now resolves fully on its own, tying the
      // physical rock evidence back to the present day, instead of ending
      // on a series-bridging cliffhanger alone.
      { beat: 'cta', text: 'That rock is still there today — solid proof that one microbe once rewrote the sky.', gapAfter: 0.0, tail: 0.6 },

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
      id: 'the-great-oxidation-event',
      title: 'The Great Oxidation Event',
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

    // REVISION (standalone-Short pass): the hook line is back (a real
    // cold-open reintroduction, not the removed anthropomorphic "ocean
    // fighting back" line) — so there's a brief static establishing hold
    // on the ancient-Earth body again before the photo sequence takes over.
    camera: {
      keyframes: (B) => [
        { t: 0, pos: [0, 10, 52], look: [0, -6, -170] },
        { t: B.hook.end, pos: [0, 10, 52], look: [0, -6, -170] },
        // covered by the photo sequence — unseen slow drift
        { t: B.cta.start, pos: [-20, 16, 38], look: [-3, -8, -170] },
        // back on the ancient-Earth body for cta_sub, gentle continuing drift
        { t: B.cta.end, pos: [-30, 18, 30], look: [-5, -8, -170] },
        { t: B.cta_sub.end, pos: [-42, 14, 44], look: [-7, -8, -170] },
      ],
    },

    tweens: () => [
      { target: 'body.ancientEarth', to: { frost: 0.6, albedoMul: 0.55 }, duration: 0.01, at: 0, ease: 'none' },
    ],

    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.explain_1.start,
        end: B.explain_2.end,
        fade: 0.06,
        src: 'assets/clear-ocean-water.jpg',
        title: 'The Oxidation Begins',
        subtitle: 'Cyanobacteria split water, release O2',
        credit: 'Image: Tahir Osman · Pexels',
        kenBurns: 0.06,
      },
      {
        // slow dissolve — reads as a colour shift over time, not a cut
        type: 'photoPanel',
        start: B.explain_3.start,
        end: B.payoff.end,
        fade: 0.5,
        src: 'assets/rust-colored-iron-water.jpg',
        subtitle: 'Dissolved iron rusts — and sinks',
        credit: 'Image: Emilio Sánchez Hernández · Pexels',
        kenBurns: 0.05,
      },
      {
        // hard cut to physical evidence — now spans just the single
        // (renamed/replaced) `cta` beat, since the old payoff_2+cta split
        // this used to cover was collapsed into one line (Fix 3b).
        type: 'photoPanel',
        start: B.cta.start,
        end: B.cta.end,
        fade: 0.06,
        src: 'assets/banded-iron-formation.jpg',
        title: 'The Proof Is in the Rock',
        subtitle: 'Banded iron formations — layers of rust laid down over millions of years',
        credit: 'Image: James St. John · CC BY 2.0',
        kenBurns: 0.05,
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
