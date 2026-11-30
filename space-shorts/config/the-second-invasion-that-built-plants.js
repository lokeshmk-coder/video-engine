/*
 * VIDEO CONFIG — "The Second Invasion That Built Plants"
 * Series "Mitochondria / Endosymbiosis" — SEGMENT 5 of 6.
 * See PRODUCTION_STANDARDS.md.
 *
 * Two real photos, DISSOLVE cut between them (fade 0.4s — reads as a
 * progression, same technique as the-survivors-that-became-us in the GOE
 * series): cyanobacteria (the cause) -> a leaf (the result). The
 * ancient-Earth body is present but never revealed — camera drift stays
 * hidden behind the photo sequence for the entire runtime, same pattern
 * as that same GOE segment. This segment never showed Earth on screen to
 * begin with (confirmed in the Fix-1 audit — the closest thing to a
 * "default filler" risk here was already a real, on-topic photo), so no
 * Earth-usage change was needed.
 *
 * REVISION (Fix 1 audit, series-wide): the cut point between the two
 * photos WAS misaligned with the VO subject, independent of the Earth
 * question. explain_2 ("...another ancient cell swallowed a
 * cyanobacterium — and kept it.") is still about the ancient capture
 * EVENT and the cyanobacterium, not about modern leaves — it used to cut
 * to the leaf photo a beat early. The cyanobacteria photo now holds
 * through explain_2 (the organism actually being described), and the leaf
 * photo starts at payoff, exactly when the VO shifts to "That captured
 * bacterium became the chloroplast" — the modern result.
 *
 * STANDALONE-SHORT / cross-series note: this segment explicitly does NOT
 * assume the viewer has seen the Great Oxidation Event series — explain_1
 * defines cyanobacteria and its oxygen byproduct from scratch, in-line,
 * even though it doubles as a callback for GOE viewers.
 *
 * PHOTOS: assets/cyanobacterial-algal-mat.jpg (REUSED from the GOE
 * series — already in assets/, already credited), assets/leaf-
 * photosynthesis-macro.jpg (new). Full sourcing in assets/CREDITS.md,
 * including the chloroplast-TEM substitution note (real chloroplast-
 * envelope micrographs found were CC BY-SA and/or too low-res; a real
 * high-res leaf photo carries the "every leaf" visual, the VO carries the
 * double-membrane/DNA evidence claim).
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
      { beat: 'hook', text: "Plants didn't invent photosynthesis. They stole it — from the same organism that once poisoned the entire planet.", gapAfter: 0.3 },

      { beat: 'explain', text: 'Billions of years ago, a microbe called cyanobacteria evolved photosynthesis — turning sunlight into food, and releasing the same oxygen that once wiped out most life on Earth.', gapAfter: 0.3 },
      { beat: 'explain', text: 'Separately from the mitochondria story, another ancient cell swallowed a cyanobacterium — and kept it.', gapAfter: 0.32 },

      { beat: 'payoff', text: 'That captured bacterium became the chloroplast — and it shows the same evidence: its own DNA, and a double membrane.', gapAfter: 0.32 },

      { beat: 'cta', text: 'Every leaf on Earth is running on a captured bacterium.', gapAfter: 0.0, tail: 0.6 },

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
      id: 'the-second-invasion-that-built-plants',
      title: 'The Second Invasion That Built Plants',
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

    bodies: [ANCIENT_EARTH],

    bursts: [],

    // camera drift stays hidden behind the photo sequence for the whole
    // runtime — same pattern as the-survivors-that-became-us (GOE
    // series): the body is never actually revealed on screen.
    camera: {
      keyframes: (B) => [
        { t: 0, pos: [-50, 22, 80], look: [0, -6, -170] },
        { t: B.explain_2.start, pos: [-30, 18, 56], look: [-2, -7, -170] },
        { t: B.payoff.start, pos: [-20, 14, 30], look: [-3, -7, -170] },
        { t: B.cta.start, pos: [-30, 16, 16], look: [-4, -7, -170] },
        { t: B.cta_sub.end, pos: [-40, 18, -2], look: [-5, -7, -170] },
      ],
    },

    tweens: () => [
      { target: 'body.ancientEarth', to: { frost: 0.6, albedoMul: 0.55 }, duration: 0.01, at: 0, ease: 'none' },
    ],

    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.hook.start,
        end: B.explain_2.end,
        fade: 0.4,
        src: 'assets/cyanobacterial-algal-mat.jpg',
        title: 'The Organism That Poisoned The Planet',
        subtitle: 'Cyanobacteria — The Origin of Photosynthesis',
        credit: 'Image: Wei86 Travel · Pexels',
        kenBurns: 0.05,
      },
      {
        type: 'photoPanel',
        start: B.payoff.start,
        end: B.cta_sub.end,
        fade: 0.4,
        src: 'assets/leaf-photosynthesis-macro.jpg',
        title: 'The Second Invasion',
        subtitle: 'Every Chloroplast Is A Captured Bacterium',
        credit: 'Image: Markus Spiske · Pexels',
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
