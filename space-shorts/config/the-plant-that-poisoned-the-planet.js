/*
 * VIDEO CONFIG — "The Plant That Poisoned the Planet"
 * Series "The Great Oxidation Event" — SEGMENT 1 of 6 (cold open).
 * See PRODUCTION_STANDARDS.md.
 *
 * BEATS -> VISUALS:
 *   hook (silent) + reveal_1..3   Static hero hold on a procedural "ancient
 *     Earth" — the rig's real textured Earth body (rig/celestial-body.js,
 *     same real Solar System Scope daymap/clouds/normal maps every other
 *     segment uses) with `nightMap:false` (no anachronistic city lights)
 *     and a thick orange-brown Fresnel atmosphere standing in for the
 *     methane/CO2 haze. Reused verbatim (same body config) in segments 2,
 *     4, and as the loop target in segment 6 — see that config's header.
 *   explain   HARD CUT to a real photo (rig/photo-panel.js) of a
 *     modern cyanobacterial/algal mat exposed on a rocky shoreline — the
 *     closest available living stand-in for the ancient oxygen-producing
 *     mat this whole series is about (NOT literally Shark Bay stromatolite
 *     domes — see assets/CREDITS.md for the exact sourcing/substitution
 *     note; filename deliberately does not claim a location it isn't).
 *     SAME photo asset reused in segment 4 (per the brief: "same
 *     cyanobacteria mat from Segment 1").
 *   cta_1/cta_2 + cta_sub   HARD CUT back to the ancient-Earth body, now on
 *     a short ORBIT PASS (not a static return). REVISION HISTORY: the old
 *     `payoff`+`cta` cliffhanger ("Here's how one microbe rewrote the
 *     entire planet" / "This is the story of the Great Oxidation Event")
 *     never resolved this segment's own hook — collapsed into cta_1
 *     (what the "poison" is, and its immediate consequence). A later pass
 *     (standalone-Short requirement: zero assumed context from any other
 *     segment, real ending required) added cta_2, a full closing line, and
 *     replaced cta_sub with a generic follow/like — no more "subscribe for
 *     the rest of the story" (there is no "rest"; these are standalone).
 *
 * PHOTO: assets/cyanobacterial-algal-mat.jpg — a real modern cyanobacterial/
 * algal mat (the real-world stand-in for the ancient mat; no photo of the
 * actual 2.4-billion-year-old event exists). Full sourcing/license in
 * assets/CREDITS.md.
 *
 * TEXTURE ATTRIBUTION: this body renders the real Solar System Scope Earth
 * daymap/cloud/normal maps (assets/textures/, CC BY 4.0) — carry
 * "Planet & Sun textures © Solar System Scope (solarsystemscope.com/textures), CC BY 4.0"
 * in this video's published description (assets/textures/CREDITS.md).
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp (per brief; NOT the
 * "Valf" voice used by the black-hole series). Name lookup not relied on.
 *
 * Protected rig files untouched. New (this series' one new module, used in
 * segment 2 only): rig/atmosphere-composition-diagram.js.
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
      { beat: 'hook', text: null, holdSeconds: 0.4 },

      { beat: 'reveal', text: '2.4 billion years ago, something started poisoning the entire planet.', gapAfter: 0.25 },
      { beat: 'reveal', text: "It's still doing it right now.", gapAfter: 0.3 },
      { beat: 'reveal', text: "It's called a plant.", gapAfter: 0.35 },

      { beat: 'explain', text: 'That plant is cyanobacteria — the first organism to figure out photosynthesis.', gapAfter: 0.3 },

      // REVISION: replaced the old two-line cliffhanger close ("Here's how
      // one microbe rewrote the entire planet." / "This is the story of
      // the Great Oxidation Event.") — neither line resolved this
      // segment's own hook, they only teased forward. This line resolves
      // it (what the "poison" actually is, and its consequence).
      { beat: 'cta', text: "Its waste product was oxygen — and it was so toxic it caused the first mass extinction in Earth's history.", gapAfter: 0.3 },
      // REVISION (standalone-Short pass): added a real closing line so the
      // segment lands fully resolved as its own video, not mid-thought.
      { beat: 'cta', text: "That's the plant that nearly ended life on Earth — and started ours instead.", gapAfter: 0.0, tail: 0.6 },

      // REVISION (standalone-Short pass): generic follow/like — no
      // "subscribe for the rest of the story" (these are watched as
      // standalone Shorts, not a series; no narrative promise of "more").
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

  // ---- shared "ancient Earth" body — reused verbatim in segments 2-6
  // (see each config's header). ----
  // REVISION: v1 relied only on a warm scene ambient/light colour + a thin
  // Fresnel rim to sell "ancient" — on the real render this still read as
  // an ordinary modern Earth (vivid blue ocean, white clouds) with a
  // slightly warm cast, because a MeshStandardMaterial lit by a moderately
  // warm light still shows the real daymap texture's own saturated blue/
  // green pixel colours. Fixed by actually tinting the globe's OWN
  // material (not just the light/background around it):
  //   - `clouds: false` — the bright white cloud shell (the single biggest
  //     "this looks modern" cue) is removed entirely.
  //   - a near-instant tween (0.01s, effectively a static base value —
  //     reuses rig.js's existing `body.<id>` tween-proxy machinery, no new
  //     mechanism) pins `frost` and `albedoMul` on the body from frame 0,
  //     lerping the daymap's own colour toward a custom desaturated ochre
  //     `frostColor` and dimming reflected brightness — see the `tweens`
  //     block below. Confirmed by placing a rendered frame from this
  //     segment next to a modern-Earth frame from segment 6 side by side.
  const ANCIENT_EARTH = {
    id: 'ancientEarth',
    kind: 'planet',
    radius: 55,
    position: [0, -6, -170],
    nightMap: false, // no city lights — this is 2.4 billion years ago
    clouds: false, // no crisp white cloud shell — biggest "looks modern" cue
    rimColor: 0xcf8347, // orange-brown haze standing in for CO2/CH4 atmosphere
    rimOpacity: 0.42,
    atmoIntensity: 0.85, // hazier glow than the original 0.55
    fresnelPower: 2.1, // slightly thicker haze reaching further from the limb
    rimScale: 1.08,
    frostColor: 0xb8935a, // desaturated ochre — pinned via the frost tween below
    spin: 0.02,
  };

  const CONFIG = {
    meta: {
      id: 'the-plant-that-poisoned-the-planet',
      title: 'The Plant That Poisoned the Planet',
      series: 'The Great Oxidation Event',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    // Daylight/hazy scene (bright orange haze, not deep space) — bloom kept
    // low-strength/high-threshold per PRODUCTION_STANDARDS' daylight pitfall.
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

    // near-instant "static" tween pinning the ancient-Earth tint from
    // frame 0 — see the ANCIENT_EARTH comment above.
    tweens: () => [
      { target: 'body.ancientEarth', to: { frost: 0.6, albedoMul: 0.55 }, duration: 0.01, at: 0, ease: 'none' },
    ],

    // ---- CAMERA — static hero hold through the cold open (stillness is
    // the point, same rationale as the black-hole series' hero pose), a
    // slow unseen drift behind the photo panel, then a short ORBIT PASS on
    // cta/cta_sub (closing beats don't return to a static hold). ----
    camera: {
      keyframes: (B) => [
        { t: 0, pos: [0, 10, 52], look: [0, -6, -170] },
        { t: B.reveal_3.end, pos: [0, 10, 52], look: [0, -6, -170] },

        // covered by the photo panel — unseen drift toward the orbit entry
        { t: B.explain.end, pos: [26, 16, 40], look: [4, -8, -170] },

        // ORBIT PASS — azimuth + elevation sweep, dist ~215-235
        { t: B.cta.start, pos: [40, 22, 30], look: [6, -9, -170] },
        { t: (B.cta.start + B.cta.end) / 2, pos: [10, 30, -10], look: [0, -8, -170] },
        { t: B.cta.end, pos: [-30, 20, 18], look: [-6, -9, -170] },
        { t: B.cta_sub.end, pos: [-46, 14, 46], look: [-8, -8, -170] },
      ],
    },

    // ---- OVERLAYS — real cyanobacterial mat photo, hard-cut in for
    // explain (REVISION: used to extend through the old `payoff` beat,
    // which Fix 3 removed — now ends at explain.end, so the new resolving
    // `cta` line plays over the 3D orbit-pass reveal instead).
    overlays: (B) => [
      {
        type: 'photoPanel',
        start: B.explain.start,
        end: B.explain.end,
        fade: 0.06,
        src: 'assets/cyanobacterial-algal-mat.jpg',
        title: 'Cyanobacteria',
        subtitle: "The organism that changed everything",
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
