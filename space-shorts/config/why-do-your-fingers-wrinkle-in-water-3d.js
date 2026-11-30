/*
 * STAGE 1 DRAFT — camera/composition preview only for the v2 hand+water
 * rebuild (rig/finger-wrinkle.js). NOT the locked segment config yet.
 * VO is the real, already-frozen shared track (see
 * config/why-do-your-fingers-wrinkle-in-water.js for how it was generated
 * and copied here) — reused as-is so beat windows are real from the start.
 */
(function (global) {
  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    frozen: true,
    frozenSha256: '030656255810ea0967898133765d42e756efe970eeb7edeeecd8d306c2c644a1',
    lines: [
      { beat: 'hook', text: "Your fingers don't wrinkle from water. Your nervous system does it on purpose.", gapAfter: 0.2 },
      { beat: 'cold_open', text: "It's not your skin soaking up water. It's a signal from your brain, triggered within minutes of getting wet.", gapAfter: 0.2 },
      { beat: 'mechanism', text: 'Nerves trigger blood vessels under your skin to narrow. That pulls the skin down in specific spots, forming channels — like tire treads.', gapAfter: 0.2 },
      { beat: 'data', text: "One study found wrinkled fingers moved wet objects about 12% faster than smooth ones. Later research couldn't repeat it — so this part's still debated.", gapAfter: 0.2 },
      { beat: 'close', text: "So next time you're pruney from the bath, it's not damage. It's your nervous system building rain treads, on purpose.", gapAfter: 0.0, tail: 0.4 },
    ],
  };

  const CONFIG = {
    meta: {
      id: 'why-do-your-fingers-wrinkle-in-water-3d',
      title: 'Why Do Your Fingers Wrinkle in Water? (3D — STAGE 1 DRAFT)',
    },
    render: { width: 1080, height: 1920, fps: 30 },
    vo: VO,

    scene: {
      background: 0x0a1218,
      fov: 50,
      ambientColor: 0x4a6070,
      ambientIntensity: 0.4,
      lights: [
        { color: 0xffe8c8, intensity: 0.42, distance: 400, position: [40, 80, 60] },
        { color: 0x9fd0ff, intensity: 0.22, distance: 400, position: [-40, 40, -30] },
        { color: 0x6fc8e8, intensity: 0.14, distance: 400, position: [0, -20, 40] },
      ],
      starfield: { seed: 1, layers: [] },
    },
    bloom: { strength: 0.22, radius: 0.4, threshold: 0.95 },

    bodies: [
      {
        id: 'finger', kind: 'fingerWrinkle',
        position: [0, -10, 0], rotationDeg: [0, 20, 0], seed: 11,
        handScale: 1.0, waterLevel: 42, waterRadius: 140,
        padColatMaxDeg: 68, ringCount: 6, grooveDepth: 1.6,
        vesselConstrictAmount: 0.55, nerveSpeed: 0.7, nervePulseCount: 4,
        initialWrinkle: 0.35, skinOpacity: 0.88,
      },
    ],

    bursts: [],
    camera: {
      keyframes: (B) => [
        // angle 1: hook — pulled back enough to see the disturbed water
        // surface AND the hand looming just beneath/breaking it (a first
        // pass framed so close the camera itself was fully underwater,
        // showing isolated fingertips with no water visible at all)
        { t: 0, pos: [30, 58, 72], look: [0, 26, 0] },
        // angle 2: mechanism — close on the hero (middle) finger's cutaway
        { t: (B.mechanism.start + B.mechanism.end) / 2, pos: [8, 22, 16], look: [0, 18, 0] },
        // angle 3: wide — whole hand + water, silhouette check (more
        // level/front-on than the first pass so finger-length variation
        // and the new wrist are actually visible, not foreshortened)
        { t: B.close.start, pos: [35, 15, 95], look: [0, -5, 0] },
      ],
    },
    tweens: [],
    overlays: [],
    captions: { opts: { size: 42, bottom: '13%' }, cues: [] },
  };

  global.SR_CONFIG = CONFIG;
})(window);
