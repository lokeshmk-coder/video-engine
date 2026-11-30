/*
 * THUMBNAIL SCENES — phone-02-long (How UPI Works). Not a video: three one-second
 * slots in the phone-02 world, each a held camera + a static type layer (thumbText):
 *   t 0-1  (a) the gold ₹20 bursting out of the phone, a gold path into the night city
 *              "WHERE DOES / YOUR ₹20 GO?"
 *   t 1-2  (b) phone with ₹20 (left) -> the glowing NPCI switch (right), one frame
 *              "2 SECONDS. / 4 STOPS."
 *   t 2-3  (c) the token stuck short of the shop's bank, red glow, "STUCK?"
 *              "MONEY CUT, / NOT RECEIVED?"
 * Rendered at 1920x1080 (rig-v2/scripts/capture-v2.mjs --times 0.5,1.5,2.5), then scaled to
 * 1280x720 + 320x180 previews (rig-v2/scripts/thumbs-long.mjs).
 */
(function (global) {
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const PHONE_UP = [0.22, 1.25, 0.3], PH = (d) => add(PHONE_UP, d), PHONE_R = [-0.05, -0.08, 0.02];
  const HUB = [0, -20, -420];
  const VAULT = [-22, -20, -400], SHOPBANK = [22, -20, -400], SHOPDOOR = add(SHOPBANK, [0, 3, 1.5]);
  const STUCK = [12, -13, -388];
  // (b) side view of the switch (the directory panel edge-on): the light column sits 14° right of
  // the view axis, the phone 0.42 m away, 17° left and a little low
  const CB = add(HUB, [-46, 2, 16]);
  const yawH = Math.atan2(46, 16);                             // heading toward the hub (rad about y; 0 = -z, +pi/2 = +x)
  const dirAt = (yaw, d, dy = 0) => [CB[0] + Math.sin(yaw) * d, CB[1] + dy, CB[2] - Math.cos(yaw) * d];
  const LOOKB = dirAt(yawH - 0.245, 10, 1.2), PHB = dirAt(yawH - 0.245 - 0.3, 0.42, -0.02);
  const PHB_R = [-0.03, -(yawH - 0.245 - 0.3) , 0];
  const slot = (a, b) => [[a, b]];

  global.SR_CONFIG = {
    meta: { id: 'phone-02-long-thumbs', title: 'How UPI Works — thumbnails', rig: 'v2' },
    render: { width: 1920, height: 1080, fps: 30 },
    estimatedTiming: { fps: 30, duration: 3, beats: {}, placeholder: true },
    envHdri: '../assets/phone-02/hdri/hansaplatz_1k.hdr',
    world: () => [
      // (a)
      { module: 'chaiStall', at: [0, 0, 0], show: slot(0, 1) },
      { module: 'city', keepClear: [{ x: -60, z: -235, r: 16 }], show: slot(0, 1) },
      { module: 'phone', id: 'phoneA', show: slot(0, 1), keys: () => [{ t: 0, p: PHONE_UP, r: PHONE_R }, { t: 3, p: PHONE_UP, r: PHONE_R, hold: true }] },
      { module: 'returnStreams', id: 'pathA', show: slot(0, 1), streams: () => [
        { points: [[-46, 36, -200], [-14, 24, -86], [-2.5, 8, -22], [0.4, 2.4, -1.2], [0.25, 1.5, 0.15], PH([0.02, 0.04, 0.02])], start: -2, end: -1, hold: 1, radius: 0.55, headScale: 0.6 }] },
      { module: 'token', id: 'tokA', trailSpan: 0.5, show: slot(0, 1), keys: () => [
        { t: 0, p: PH([0.0, 0.02, 0.01]), s: 0.01, glow: 2.4, trail: 1 },
        { t: 0.5, p: PH([0.04, 0.09, 0.2]), s: 0.04, glow: 2.8, trail: 1, ease: 'out' },
        { t: 1, p: PH([0.04, 0.09, 0.2]), s: 0.04, glow: 2.8, trail: 1, hold: true }] },
      // (b)
      { module: 'npciSwitch', at: HUB, avoid: [{ p: add(VAULT, [0, 3, 0]), r: 14 }, { p: add(SHOPBANK, [0, 3, 0]), r: 14 }, { p: CB, r: 10 }], scrollStart: -10, lockAt: -9, show: slot(1, 3) },
      { module: 'phone', id: 'phoneB', show: slot(1, 2), keys: () => [{ t: 0, p: PHB, r: PHB_R }, { t: 3, p: PHB, r: PHB_R, hold: true }] },
      { module: 'returnStreams', id: 'pathB', show: slot(1, 2), streams: () => [
        { points: [add(HUB, [0, 9, 0]), add(HUB, [-18, 11, 10]), dirAt(yawH - 0.4, 5, -0.4), add(PHB, [0, 0.05, 0])], start: -2, end: -1, hold: 3, radius: 0.18, headScale: 0.4 }] },
      // (c)
      { module: 'vault', at: VAULT, unlockAt: -5, debitAt: -5, show: slot(2, 3) },
      { module: 'vault', id: 'shopVault', at: SHOPBANK, sign: "SHOP'S BANK", variant: 'credit', unlockAt: 1e9, debitAt: 1e9, show: slot(2, 3) },
      { module: 'returnStreams', id: 'pathC', show: slot(2, 3), streams: () => [
        { points: [add(VAULT, [0.5, 3.2, 2.5]), add(VAULT, [4, 5, 9]), add(HUB, [-4, 12, 28]), add(STUCK, [-3, 0.8, 1]), STUCK], start: -2, end: -1, hold: 3, radius: 0.16, headScale: 0.2 }] },
      { module: 'token', id: 'tokC', trailSpan: 0.4, show: slot(2, 3), keys: () => [{ t: 0, p: STUCK, s: 0.5, glow: 1.6 }, { t: 3, p: STUCK, s: 0.5, glow: 1.6, hold: true }] },
      { module: 'flicker', at: STUCK, start: 2, end: 3.5, size: 7, steady: true, show: slot(2, 3) },
    ],
    camera: () => [
      { t: 0, pos: [0.5, 1.2, 0.86], look: [-0.06, 1.5, -2], focus: PH([0.02, 0.05, 0.1]), fov: 50, aperture: 0.003 },
      { t: 0.99, pos: [0.5, 1.2, 0.86], look: [-0.06, 1.5, -2], focus: PH([0.02, 0.05, 0.1]), fov: 50, aperture: 0.003 },
      { t: 1.0, pos: CB, look: LOOKB, focus: PHB, fov: 40, aperture: 0.0025 },
      { t: 1.99, pos: CB, look: LOOKB, focus: PHB, fov: 40, aperture: 0.0025 },
      { t: 2.0, pos: [-2, -11, -372], look: add(STUCK, [-1.5, 0.6, 0]), focus: STUCK, fov: 32, aperture: 0.001 },
      { t: 3, pos: [-2, -11, -372], look: add(STUCK, [-1.5, 0.6, 0]), focus: STUCK, fov: 32, aperture: 0.001 },
    ],
    look: () => {
      const S = (t, bg, fog, exposure, bloom, maxblur) => ({ t, bg, fog, exposure, bloom, bloomRadius: 0.5, grain: 0.02, vignette: 0.3, maxblur });
      return [S(0, '#070d22', 0.012, 1.08, 0.6, 0.02), S(0.99, '#070d22', 0.012, 1.08, 0.6, 0.02),
        S(1.0, '#050914', 0.004, 0.95, 0.5, 0.014), S(1.99, '#050914', 0.004, 0.95, 0.5, 0.014),
        S(2.0, '#060b1c', 0.012, 1.0, 0.45, 0.012), S(3, '#060b1c', 0.012, 1.0, 0.45, 0.012)];
    },
    quality: { shutter: 0.5, motionBlur: () => [] },
    captions: { cues: () => [] },
    overlays: () => [
      { type: 'thumbText', start: 0, end: 0.99, right: 70, y: 70, align: 'right', lines: [{ text: 'WHERE DOES', size: 230 }, { text: 'YOUR {₹20} GO?', size: 230 }] },
      { type: 'thumbText', start: 1.0, end: 1.99, x: 70, y: 60, lines: [{ text: '{2 SECONDS.}', size: 250 }, { text: '4 STOPS.', size: 250 }] },
      { type: 'thumbText', start: 2.0, end: 3, x: 70, y: 70, lines: [{ text: 'MONEY CUT,', size: 220 }, { text: 'NOT {RECEIVED?}', size: 220 }] },
      { type: 'thumbText', start: 2.0, end: 3, right: 150, y: 640, align: 'right', lines: [{ text: 'STUCK?', size: 250, color: 'red' }] },
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
