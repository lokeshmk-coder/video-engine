/*
 * VIDEO CONFIG — "How Plants Ended One World to Build Ours"
 * Series "The Great Oxidation Event" — SEGMENT 6 of 6 (payoff / loop).
 * See PRODUCTION_STANDARDS.md.
 *
 * BEATS -> VISUALS:
 *   hook + explain   HARD CUT to the cyanobacterial-mat photo (same asset
 *     as segments 1, 4 & 5) — a quick recap for standalone
 *     viewers.
 *   payoff_1/2   the panel closes, REVEALING a modern-Earth 3D body — same
 *     rig/celestial-body.js class as the ancient-Earth body used
 *     throughout this series, but with real city-lights + a blue Fresnel
 *     atmosphere instead of the orange haze: literally "the same planet
 *     mesh/texture, atmosphere recoloured," which is the visual argument
 *     of this whole payoff. ORBIT PASS (not a static hold) — closing beat.
 *   cta   HARD CUT back to segment 1's EXACT opening shot (same
 *     ancient-Earth body, same static hero pose, same camera keyframe) —
 *     the loop/rewatch cut. If this segment is ever played back-to-back
 *     with segment 1 (or on repeat), the cut is seamless. REVISION
 *     (standalone-Short pass): the spoken line here no longer says "this
 *     is where it all started" (a series-loop reference) — it's now a
 *     self-contained closing statement; the visual callback stays.
 *   cta_sub   held on the ancient-Earth hero pose — generic follow/like,
 *     not "watch the whole series."
 *
 * PHOTO: assets/cyanobacterial-algal-mat.jpg (reused).
 * TEXTURE ATTRIBUTION: both Earth bodies render the real Solar System
 * Scope textures (CC BY 4.0) — see assets/textures/CREDITS.md; carry the
 * credit line in this video's published description.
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
      { beat: 'hook', text: '2.4 billion years ago, one microbe nearly destroyed every living thing on Earth.', gapAfter: 0.3 },

      { beat: 'explain', text: "It didn't stop — it kept going, until the air itself was transformed.", gapAfter: 0.32 },

      { beat: 'payoff', text: "Plants didn't just make oxygen.", gapAfter: 0.22 },
      { beat: 'payoff', text: "They ended one world to build the one you're breathing in right now.", gapAfter: 0.35 },

      // REVISION (standalone-Short pass): replaced "This is where it all
      // started" (a series-loop reference) with a real, self-contained
      // closing line. cta_sub is generic follow/like — "watch the whole
      // series" assumed serialized viewing, which these are not.
      { beat: 'cta', text: "That's the story of the day one microbe nearly ended the world — and built the one you're standing on.", gapAfter: 0.0, tail: 0.5 },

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

  // same body id/params as segments 1-5 — the loop cut needs the EXACT
  // same static hero pose to look seamless. See segment 1's header for the
  // clouds/frost/tween tint fix (this is the OTHER half of this segment's
  // whole point — "ancient" must look visibly different from "modern"
  // below, not just differently coloured background).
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

  // modern Earth — same class, real city-lights map + CLOUDS ON (left at
  // defaults deliberately, untouched by any frost/albedo tween) + a blue
  // Fresnel atmosphere. Different id so both can coexist in the scene (the
  // modern body is simply positioned off to the side, hidden behind the
  // panel / out of frame until its own beat's camera keyframes bring it
  // in). This body must stay visually untouched/bright/vivid — it's the
  // "modern" half of the segment's central contrast.
  const MODERN_EARTH = {
    id: 'modernEarth',
    kind: 'planet',
    radius: 55,
    position: [140, -6, -170],
    // nightMap omitted -> defaults to the real city-lights map (hasNight
    // is true unless explicitly `false`; passing `true` here would try to
    // load a texture literally named "true" — celestial-body.js treats
    // nightMap as either a filename string or `false`, never a boolean).
    rimColor: 0x6bb3ff,
    rimOpacity: 0.32,
    fresnelPower: 3.0,
    rimScale: 1.05,
    spin: 0.02,
  };

  const CONFIG = {
    meta: {
      id: 'how-plants-ended-one-world-to-build-ours',
      title: 'How Plants Ended One World to Build Ours',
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

    bodies: [ANCIENT_EARTH, MODERN_EARTH],

    bursts: [],

    camera: {
      keyframes: (B) => [
        // hook/explain — covered by the photo panel; camera pre-positioned
        // toward the modern-Earth body's establishing pose
        { t: 0, pos: [140 + 10, 10, 52], look: [140, -6, -170] },
        { t: B.explain.end, pos: [140 + 10, 10, 52], look: [140, -6, -170] },

        // payoff — reveal the modern Earth, ORBIT PASS (closing beat)
        { t: B.payoff_1.start, pos: [140 + 26, 16, 40], look: [140 + 3, -8, -170] },
        { t: B.payoff_2.start, pos: [140 + 6, 26, 4], look: [140, -8, -170] },
        { t: B.payoff_2.end, pos: [140 - 24, 18, 18], look: [140 - 4, -9, -170] },

        // HARD CUT back to segment 1's exact opening pose for the loop
        { t: B.cta.start, pos: [0, 10, 52], look: [0, -6, -170] },
        { t: B.cta_sub.end, pos: [0, 10, 52], look: [0, -6, -170] },
      ],
    },

    // near-instant "static" tween pinning the ancient-Earth tint from
    // frame 0 — see segment 1's ANCIENT_EARTH comment. Deliberately NOT
    // applied to modernEarth (it must stay bright/untinted for contrast).
    tweens: () => [
      { target: 'body.ancientEarth', to: { frost: 0.6, albedoMul: 0.55 }, duration: 0.01, at: 0, ease: 'none' },
    ],

    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.hook.start,
        end: B.explain.end,
        fade: 0.06,
        src: 'assets/cyanobacterial-algal-mat.jpg',
        title: 'Where It Started',
        credit: 'Image: Wei86 Travel · Pexels',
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
