/*
 * VIDEO CONFIG — "The Survivors That Became Us"
 * Series "The Great Oxidation Event" — SEGMENT 5 of 6.
 * See PRODUCTION_STANDARDS.md.
 *
 * The brief's "branching tree animation" has no real-footage equivalent
 * and would require a second new diagram system — declined (confirmed with
 * the person directing this build) to protect the one-new-module budget.
 * Instead: a SEQUENCE OF REAL PHOTOS implying the lineage (same technique
 * as `the-real-reason-challenger-exploded.js`'s multi-panel hook) —
 * cyanobacterial mat -> aerobic microbe micrograph -> simple modern
 * aerobic animal -> complex modern animal. The VO carries the branching
 * *claim*; the photos carry real evidence at each step. Dissolve cuts
 * (fade ~0.4s) between them so it reads as a progression, not four
 * unrelated cuts.
 *
 * BEATS -> VISUALS:
 *   hook_1/2   the ancient-Earth body. REVISION (standalone-Short pass):
 *     added hook_1, a cold-open line naming the cause ("a poisonous gas
 *     called oxygen") before the original hook_2 ("Most life on this
 *     planet died...") — a standalone viewer wasn't told why beforehand.
 *   explain_1   cyanobacterial-algal-mat photo (same asset as
 *     segments 1 & 4 — the starting point of this lineage).
 *   explain_2   dissolve to an aerobic-microbe micrograph.
 *   payoff_1   dissolve to a simple modern aerobic animal.
 *   payoff_2/cta   dissolve to a complex modern animal — the "you" beat.
 *   cta_sub   held on the same photo.
 *
 * PHOTOS: assets/cyanobacterial-algal-mat.jpg (reused),
 * assets/aerobic-microbe-micrograph.jpg, assets/simple-aerobic-animal.jpg,
 * assets/complex-modern-animal.jpg. Full sourcing/license in
 * assets/CREDITS.md.
 * TEXTURE ATTRIBUTION: Solar System Scope Earth textures (CC BY 4.0) via
 * the ancient-Earth body — see assets/textures/CREDITS.md.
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
      // REVISION (standalone-Short pass): "Most life on this planet died"
      // used to open with no stated cause — fine as a series follow-on,
      // not fine as a standalone video. Added a cold-open line naming the
      // cause before the original hook line.
      { beat: 'hook', text: '2.4 billion years ago, a poisonous gas called oxygen wiped out most life on Earth.', gapAfter: 0.28 },
      { beat: 'hook', text: "Most life on this planet died. A minority didn't.", gapAfter: 0.3 },

      { beat: 'explain', text: 'A few organisms found a way to tolerate oxygen — then to actually use it.', gapAfter: 0.28 },
      { beat: 'explain', text: "That's aerobic respiration: burning oxygen for energy, far more efficient than anything before it.", gapAfter: 0.32 },

      { beat: 'payoff', text: 'Every complex animal alive today — everything with a brain, a heartbeat, a body built of trillions of cells — descends from those survivors.', gapAfter: 0.3 },
      { beat: 'payoff', text: 'Including you.', gapAfter: 0.35 },

      { beat: 'cta', text: "You're not just breathing the air plants made — you're built from the microbes that learned to survive it.", gapAfter: 0.0, tail: 0.6 },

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
      id: 'the-survivors-that-became-us',
      title: 'The Survivors That Became Us',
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

    // REVISION (visual variety): the hook used to be the exact same
    // static angle/zoom as segment 1. Changed to a WIDER full-disc,
    // opposite-azimuth static hold (still static — segment 1 already owns
    // "static hero," this just isn't the SAME static shot).
    camera: {
      keyframes: (B) => [
        { t: 0, pos: [-50, 22, 80], look: [0, -6, -170] },
        { t: B.hook.end, pos: [-50, 22, 80], look: [0, -6, -170] },
        // covered by the photo sequence — steady push, picking up pace
        { t: B.explain_2.start, pos: [-30, 18, 56], look: [-2, -7, -170] },
        { t: B.payoff_1.start, pos: [-20, 14, 30], look: [-3, -7, -170] },
        { t: B.payoff_2.start, pos: [-30, 16, 16], look: [-4, -7, -170] },
        { t: B.cta_sub.end, pos: [-40, 18, -2], look: [-5, -7, -170] },
      ],
    },

    // near-instant "static" tween pinning the ancient-Earth tint from
    // frame 0 — see segment 1's ANCIENT_EARTH comment.
    tweens: () => [
      { target: 'body.ancientEarth', to: { frost: 0.6, albedoMul: 0.55 }, duration: 0.01, at: 0, ease: 'none' },
    ],

    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.explain_1.start,
        end: B.explain_1.end,
        fade: 0.4,
        src: 'assets/cyanobacterial-algal-mat.jpg',
        title: 'Where the Survivors Started',
        subtitle: 'The cyanobacteria mat — the beginning of the lineage',
        credit: 'Image: Wei86 Travel · Pexels',
        kenBurns: 0.05,
      },
      {
        type: 'photoPanel',
        start: B.explain_2.start,
        end: B.explain_2.end,
        fade: 0.4,
        src: 'assets/aerobic-microbe-micrograph.jpg',
        subtitle: 'A survivor that learned to use oxygen',
        credit: 'Image: Berkshire Community College Bioscience Image Library · CC0',
        kenBurns: 0.05,
      },
      {
        type: 'photoPanel',
        start: B.payoff_1.start,
        end: B.payoff_1.end,
        fade: 0.4,
        src: 'assets/simple-aerobic-animal.jpg',
        subtitle: 'An early branch of aerobic, multicellular life',
        credit: 'Image: James Lee · Pexels',
        kenBurns: 0.06,
      },
      {
        type: 'photoPanel',
        start: B.payoff_2.start,
        end: B.cta.end,
        fade: 0.4,
        src: 'assets/complex-modern-animal.jpg',
        title: 'The Descendants Today',
        credit: 'Image: Mehmet Turgut Kirkgoz · Pexels',
        kenBurns: 0.06,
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
