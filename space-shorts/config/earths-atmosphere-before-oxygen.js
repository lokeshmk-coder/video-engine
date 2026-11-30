/*
 * VIDEO CONFIG — "Earth's Atmosphere Before Oxygen"
 * Series "The Great Oxidation Event" — SEGMENT 2 of 6.
 * See PRODUCTION_STANDARDS.md.
 *
 * NEW MODULE (this series' one new rig system, used ONLY here):
 * rig/atmosphere-composition-diagram.js — an animated gas-ratio bar chart,
 * generic/reusable (opts: gases + keyframes, not scene-2-specific). Wired
 * into index.html + rig/rig.js's overlay dispatch, same pattern as every
 * prior diagram overlay (rig/gps-disruption-diagram.js etc.) — not an edit
 * to a protected file. The "visibly shifts over time" requirement is met
 * by an entrance animation (bars rise from 0 to their historical shares as
 * the panel appears) — the historical shift itself (the shares actually
 * changing as O2 appears) is segment 3/4's story, not this one; this
 * segment is a single moment (the world BEFORE the shift).
 *
 * BEATS -> VISUALS:
 *   hook + explain_1   the same "ancient Earth" body as segment 1
 *     (rig/celestial-body.js, real textured Earth + orange-brown Fresnel
 *     haze) — SAME body config verbatim, tuned/validated there.
 *   explain_2..payoff   HARD CUT to the atmosphereCompositionDiagram —
 *     CO2/N2/CH4 large, O2 at zero.
 *   cta + cta_sub   back to the ancient-Earth body, ORBIT PASS (not a
 *     static return).
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp.
 * Protected rig files untouched.
 *
 * REVISION (frame-by-frame review pass): (1) ancient-Earth body now
 * actually tinted (clouds off, ochre frost + albedo dim — see segment 1's
 * header) instead of only a warm scene light; (2) hook camera changed to a
 * wider, opposite-azimuth lateral drift instead of segment 1's exact
 * static hero angle.
 *
 * REVISION (standalone-Short pass): every segment must work as a complete
 * standalone video with zero assumed context from any other segment.
 * payoff now names "cyanobacteria" explicitly (was "one microbe" — a
 * standalone viewer hasn't met it yet). cta replaced — it used to be
 * "Next: how one microbe filled the air with poison" (a series-bridging
 * tease with no resolution of its own); now ends on a real, self-contained
 * thought. cta_sub is generic follow/like, no series reference.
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
      { beat: 'hook', text: "Before you could breathe this planet, it would've killed you.", gapAfter: 0.3 },

      { beat: 'explain', text: "Early Earth's atmosphere was almost entirely carbon dioxide, nitrogen, and methane.", gapAfter: 0.28 },
      { beat: 'explain', text: 'There was no free oxygen at all.', gapAfter: 0.3 },
      { beat: 'explain', text: 'Life back then was anaerobic — and oxygen was toxic to nearly everything alive.', gapAfter: 0.32 },

      // REVISION (standalone-Short pass): "one microbe" didn't name it — a
      // standalone viewer hasn't met cyanobacteria yet in this video.
      { beat: 'payoff', text: 'Then a microbe called cyanobacteria rewired every one of those numbers — and nearly wiped out everything alive doing it.', gapAfter: 0.3 },

      // REVISION: replaced "Next: how one microbe filled the air with
      // poison" (a series-bridging tease with no resolution of its own)
      // with a real ending for this segment.
      { beat: 'cta', text: "That thin, toxic mix is where photosynthesis began — and it changed everything that came after.", gapAfter: 0.0, tail: 0.6 },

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

  // ---- same "ancient Earth" body as segment 1 (verbatim, validated there —
  // see that config's header for the clouds/frost/tween tint fix) ----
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

  const GASES = [
    { key: 'co2', label: 'CO2', color: '#8a6a4a' },
    { key: 'n2', label: 'N2', color: '#5a7a9a' },
    { key: 'ch4', label: 'CH4', color: '#c98a3a' },
    { key: 'o2', label: 'O2', color: '#4fb0e6' },
  ];

  const CONFIG = {
    meta: {
      id: 'earths-atmosphere-before-oxygen',
      title: "Earth's Atmosphere Before Oxygen",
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

    // REVISION (visual variety): the hook establishing shot used the exact
    // same angle/zoom/static-hold as segment 1. Changed to a wider,
    // opposite-azimuth framing with a slow LATERAL DRIFT (not a static
    // hold, not a push) so this segment's shot is distinct from segment
    // 1's straight-on static hero AND from segment 4/5/6's own variants —
    // see PRODUCTION_STANDARDS.md motion-check: sampled at hook.start and
    // hook.end, the framing visibly shifts.
    camera: {
      keyframes: (B) => [
        { t: 0, pos: [-42, 16, 64], look: [0, -6, -170] },
        { t: B.hook.end, pos: [-28, 15, 56], look: [0, -6, -170] },

        // covered by the diagram panel — unseen slow drift
        { t: B.explain_2.start, pos: [10, 14, 44], look: [3, -7, -170] },
        { t: B.payoff.end, pos: [30, 18, 36], look: [5, -8, -170] },

        // ORBIT PASS on cta/cta_sub
        { t: B.cta.start, pos: [34, 20, 30], look: [6, -9, -170] },
        { t: (B.cta.start + B.cta.end) / 2, pos: [6, 26, -6], look: [0, -8, -170] },
        { t: B.cta.end, pos: [-26, 18, 16], look: [-5, -9, -170] },
        { t: B.cta_sub.end, pos: [-40, 12, 42], look: [-7, -8, -170] },
      ],
    },

    // near-instant "static" tween pinning the ancient-Earth tint from
    // frame 0 — see segment 1's ANCIENT_EARTH comment for why.
    tweens: () => [
      { target: 'body.ancientEarth', to: { frost: 0.6, albedoMul: 0.55 }, duration: 0.01, at: 0, ease: 'none' },
    ],

    // ---- OVERLAYS — the new module, entrance-animated bars ----
    overlays: (B) => [
      {
        type: 'atmosphereCompositionDiagram',
        start: B.explain_2.start,
        end: B.payoff.end,
        fade: 0.3,
        title: 'ATMOSPHERE · 2.4 BILLION YEARS AGO',
        style: 'bar',
        gases: GASES,
        keyframes: [
          { at: 0.0, values: { co2: 0, n2: 0, ch4: 0, o2: 0 } },
          { at: 1.3, values: { co2: 0.6, n2: 0.35, ch4: 0.05, o2: 0.0 } },
        ],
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
