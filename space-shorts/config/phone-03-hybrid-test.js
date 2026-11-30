/*
 * TEST CONFIG — Inside Your Phone #3 (OTP), hybrid footage pipeline test. NOT an episode.
 * RIG V2 + hybrid footage (core/footage.js), rendered through rig-v2/index-next.html.
 *
 *   0.0-2.2  real footage (Pexels 6611945, navyGold grade): a hand holding a lit phone,
 *            slow push; a gold label rides the phone's screen corner (2D track from
 *            rig-v2/scripts/track-screen.mjs)
 *   2.2-3.6  "INTO THE SCREEN" push-in: the view zooms into the tracked screen quad, the
 *            screen is cut open and the 3D world (mapped onto the screen) takes the frame
 *   3.6-7.0  3D: night city, cell tower, radio rings; a gold label pinned to the tower top
 *            (3D point projected with the camera at t)
 *
 * No VO (estimated timing, silent mux). Footage: CONFIG.footage -> footage.mjs conform.
 */
(function (global) {
  const TOWER = [0, 0, -70], TOWER_TOP = [0, 38.4, -70];
  const S = (t, bg, fog, exposure, bloom, maxblur = 0.02) => ({ t, bg, fog, exposure, bloom, bloomRadius: 0.5, grain: 0.035, vignette: 0.34, maxblur });
  const PUSH = [2.2, 3.6];

  global.SR_CONFIG = {
    meta: { id: 'phone-03-hybrid-test', title: 'Hybrid footage test (OTP)', rig: 'v2' },
    series: 'phone2', episode: 3,
    render: { width: 1080, height: 1920, fps: 30 },
    estimatedTiming: { fps: 30, duration: 7.0, beats: { test: { start: 0, end: 7.0 } }, estimated: true },
    envHdri: '../assets/phone-02/hdri/hansaplatz_1k.hdr',

    footage: {
      episode: 'phone-03',
      clips: {
        // Pexels 6611945 (Tima Miroshnichenko), 2160x3840 @ 25 -> 30 fps, source 4.2-7.9 s
        A2: { src: 'pexels-6611945.mp4', in: 4.2, dur: 3.7, oversample: 2, crop: [0.5, 0.5], grade: 'navyGold' },
      },
    },

    world: () => [
      { module: 'city', keepClear: [{ x: TOWER[0], z: TOWER[2], r: 16 }, ...Array.from({ length: 10 }, (_, i) => ({ x: 0, z: TOWER[2] + i * 15, r: 16 }))] },
      { module: 'cellTower', at: TOWER, hitAt: 5.6 },
      { module: 'radioWaves', from: [2, 9, 34], toward: [0, 34, -68], start: 3.4, end: 6.6, every: 0.3, life: 1.8 },
    ],

    camera: () => [
      { t: 0, pos: [4, 7, 62], look: [0, 24, -70], focus: TOWER_TOP, fov: 38, aperture: 0, shake: 0.004, hold: true },
      { t: 7.0, pos: [-5, 17, 24], look: [0, 30, -70], focus: TOWER_TOP, fov: 40, aperture: 0, shake: 0.004, ease: 'out' },
    ],
    look: () => [S(0, '#070d22', 0.0016, 1.05, 0.5), S(7, '#070d22', 0.0016, 1.05, 0.5)],
    quality: { shutter: 0.5, motionBlur: () => [{ start: PUSH[0], end: 7.0, samples: 4 }] },

    captions: { cues: () => [] },

    overlays: () => [
      { type: 'seriesBadge', episode: 3, start: 0, end: 7.0 },
      {
        type: 'footage', id: 'A2', clip: 'A2', start: 0, end: PUSH[1],
        view: [{ t: 0, zoom: 1.0, cx: 0.5, cy: 0.5 }, { t: PUSH[0], zoom: 1.07, cx: 0.53, cy: 0.47, ease: 'inOut' }],
        pushIn: { start: PUSH[0], end: PUSH[1], quadFile: 'A2.screen.json', reveal: [0.12, 0.42], handoff: 0.3, overshoot: 1.06, ease: 'in' },
      },
      { type: 'goldLabel', start: 0.45, end: PUSH[0] + 0.25, anchor: { layer: 'A2', track: 'screenTL' }, offset: [-70, -110], text: 'New message', sub: 'a 6-digit code' },
      { type: 'goldLabel', start: 4.3, end: 7.0, anchor: { world: TOWER_TOP }, offset: [-150, 300], text: 'Cell tower', sub: 'a few hundred metres away' },
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
