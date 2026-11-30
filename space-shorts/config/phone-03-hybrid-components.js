/*
 * TEST CONFIG — hybrid footage COMPONENTS (rig v2, core/footage.js + ui/overlays-hybrid.js).
 * Not an episode: every reusable piece in one 6 s strip, checked as stills.
 *
 *   0.0-2.0  footage A2 with brand-safety masks (blur over the window band, pixelate over
 *            the hand); 1.0-2.0 X-RAY WIPE (gold scanline, 3D underneath)
 *   2.0-3.6  3D city + tower; footage A2 on a 3D plane (world 'footagePlane')
 *   3.6      LIGHT-LEAK / FLASH CUT into a photo
 *   3.6-6.0  photo (Pexels 12571179) as KEN BURNS, entering by MATCH CUT ('in')
 */
(function (global) {
  const TOWER = [0, 0, -70];
  const S = (t) => ({ t, bg: '#070d22', fog: 0.0016, exposure: 1.05, bloom: 0.5, bloomRadius: 0.5, grain: 0.035, vignette: 0.34, maxblur: 0.02 });
  global.SR_CONFIG = {
    meta: { id: 'phone-03-hybrid-components', title: 'Hybrid components test', rig: 'v2' },
    series: 'phone2', episode: 3,
    render: { width: 1080, height: 1920, fps: 30 },
    estimatedTiming: { fps: 30, duration: 6.0, beats: { test: { start: 0, end: 6.0 } }, estimated: true },
    envHdri: '../assets/phone-02/hdri/hansaplatz_1k.hdr',
    footage: {
      episode: 'phone-03',
      clips: {
        A2: { src: 'pexels-6611945.mp4', in: 4.2, dur: 3.7, oversample: 2, grade: 'navyGold' },
        T1: { src: 'pexels-photo-12571179.jpg', oversample: 1.4, crop: [0.5, 0.4], grade: 'navyGold' },
      },
    },
    world: () => [
      { module: 'city', keepClear: [{ x: TOWER[0], z: TOWER[2], r: 16 }, ...Array.from({ length: 10 }, (_, i) => ({ x: 0, z: TOWER[2] + i * 15, r: 16 }))] },
      { module: 'cellTower', at: TOWER, hitAt: 99 },
      { module: 'footagePlane', clip: 'A2', start: 2.0, at: [-4, 24, -10], rot: [0, 0.15, 0], height: 8, brightness: 1.2 },
    ],
    camera: () => [
      { t: 0, pos: [4, 7, 62], look: [0, 22, -50], fov: 40, aperture: 0, hold: true },
      { t: 6, pos: [-4, 12, 30], look: [4, 22, -50], fov: 42, aperture: 0, ease: 'out' },
    ],
    look: () => [S(0), S(6)],
    quality: { shutter: 0.5, motionBlur: () => [] },
    captions: { cues: () => [] },
    overlays: () => [
      {
        type: 'footage', id: 'A2', clip: 'A2', start: 0, end: 2.0,
        masks: [
          { mode: 'blur', amount: 26, feather: 24, radius: 30, keys: [{ t: 0, x: 0, y: 0, w: 2160, h: 640 }] },
          { mode: 'pixelate', amount: 22, feather: 10, radius: 20, keys: [{ t: 0, x: 1150, y: 2650, w: 700, h: 700 }, { t: 2, x: 1150, y: 2600, w: 700, h: 700 }] },
        ],
        wipe: { start: 1.0, end: 2.0, dir: 'down' },
      },
      { type: 'lightLeak', at: 3.6, dur: 0.8 },
      {
        type: 'kenBurns', id: 'T1', clip: 'T1', start: 3.6, end: 6.0,
        view: [{ t: 3.6, zoom: 1.0, cx: 0.5, cy: 0.45 }, { t: 6.0, zoom: 1.16, cx: 0.52, cy: 0.4, ease: 'inOut' }],
        matchCut: { at: 3.6, dir: 'in', rect: [500, 500, 500, 500], to: [340, 260, 400, 400], lead: 0.6 },
      },
      { type: 'goldLabel', start: 4.0, end: 6.0, anchor: { x: 540, y: 700 }, offset: [-120, -160], text: 'Photo', sub: 'Ken Burns + match cut in' },
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
