/*
 * OFFPAGE style frames — static 1080x1920 compositions, one per content pillar.
 * Layout follows the approved cover templates (brand/reference/07, 08, 09).
 * Sample copy is illustrative; nothing here is a published headline.
 */
(function () {
  'use strict';
  const K = window.PAPER, W = 1080, H = 1920;
  const F = {};

  // ----- imagery made for the frames -----
  // office tower at night: generic architecture, no signage or logos (monochrome source for the duotone)
  function tower(w, h, seed) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), r = K.rng(seed);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a3a3a'); g.addColorStop(1, '#0c0c0c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const face = (pts, cols, rows, base, lit) => {       // quad p0..p3 (tl, tr, br, bl) filled with a window grid
      const P = (u, v) => { const tx = pts[0][0] + (pts[1][0] - pts[0][0]) * u, ty = pts[0][1] + (pts[1][1] - pts[0][1]) * u, bx = pts[3][0] + (pts[2][0] - pts[3][0]) * u, by = pts[3][1] + (pts[2][1] - pts[3][1]) * u; return [tx + (bx - tx) * v, ty + (by - ty) * v]; };
      x.fillStyle = base; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fill();
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const a = P((i + 0.12) / cols, (j + 0.14) / rows), b = P((i + 0.88) / cols, (j + 0.14) / rows), cc = P((i + 0.88) / cols, (j + 0.86) / rows), d = P((i + 0.12) / cols, (j + 0.86) / rows);
        const v = r(), tone = v < lit ? 150 + r() * 95 : 22 + r() * 46;
        x.fillStyle = `rgb(${tone},${tone},${tone})`; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.lineTo(...cc); x.lineTo(...d); x.closePath(); x.fill();
      }
    };
    face([[w * 0.02, h * 0.34], [w * 0.5, h * 0.06], [w * 0.5, h * 1.25], [w * 0.02, h * 1.1]], 9, 22, '#1b1b1b', 0.2);
    face([[w * 0.5, h * 0.06], [w * 1.04, h * 0.3], [w * 1.04, h * 1.1], [w * 0.5, h * 1.25]], 11, 22, '#101010', 0.42);
    const v = x.createRadialGradient(w * 0.55, h * 0.45, h * 0.15, w * 0.5, h * 0.5, h * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
    return c;
  }
  // satellite as a paper cut-out: body, two solar wings, dish. Drawn in neutral greys, then duotoned.
  function satellite(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.translate(w / 2, h / 2);
    const wing = (sx) => {
      x.save(); x.translate(sx * w * 0.29, 0);
      x.fillStyle = '#d9d9d9'; x.fillRect(-w * 0.17, -h * 0.2, w * 0.34, h * 0.4);
      x.fillStyle = '#3c3c3c'; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) x.fillRect(-w * 0.16 + i * w * 0.054, -h * 0.185 + j * h * 0.125, w * 0.046, h * 0.108);
      x.restore();
      x.fillStyle = '#9a9a9a'; x.fillRect(sx > 0 ? w * 0.075 : -w * 0.12, -h * 0.03, w * 0.045, h * 0.06);
    };
    wing(-1); wing(1);
    x.fillStyle = '#eeeeee'; x.fillRect(-w * 0.085, -h * 0.3, w * 0.17, h * 0.6);
    x.fillStyle = '#8c8c8c'; x.fillRect(-w * 0.085, -h * 0.06, w * 0.17, h * 0.035); x.fillRect(-w * 0.085, h * 0.12, w * 0.17, h * 0.03);
    x.fillStyle = '#5a5a5a'; x.fillRect(-w * 0.05, -h * 0.25, w * 0.1, h * 0.13);
    x.fillStyle = '#f4f4f4'; x.beginPath(); x.ellipse(0, -h * 0.37, w * 0.075, h * 0.07, 0, Math.PI, 0); x.closePath(); x.fill();
    x.fillStyle = '#7a7a7a'; x.fillRect(-w * 0.006, -h * 0.47, w * 0.012, h * 0.1); x.beginPath(); x.arc(0, -h * 0.47, w * 0.012, 0, 7); x.fill();
    x.fillStyle = '#b5b5b5'; x.fillRect(-w * 0.03, h * 0.3, w * 0.06, h * 0.07);
    return c;
  }

  // ===================== OFFPAGE NOW =====================
  F.now = (ctx, A, opt = {}) => {
    ctx.drawImage(K.texture(W, H, 'ivory', 11), 0, 0);
    // photo sheet across the lower frame, its top edge torn
    const photo = K.duotone(tower(1080, 900, 5), { contrast: 1.35, grain: 0.09, halftone: 5 });
    K.piece(ctx, K.shape([{ x: -40, y: 1010, torn: true, amp: 20, core: 16, seed: 21 }, { x: 1120, y: 960 }, { x: 1120, y: 1960 }, { x: -40, y: 1960 }]), { image: photo, lift: 0.35, imageAlign: [0.5, 0.2] });
    // torn yellow corner over the photo
    K.piece(ctx, K.shape([{ x: 640, y: 1960 }, { x: 560, y: 1830, torn: true, amp: 16, core: 15, seed: 33 }, { x: 1120, y: 1560 }, { x: 1120, y: 1960 }]), { kind: 'signal', lift: 0.75, texSeed: 4 });
    K.badge(ctx, 'OFFPAGE NOW', 76, 190, { size: 34 });
    // final: Barlow Condensed ExtraBold (the approved NOW headline face), set larger to use the column. Default = original v1 values.
    const L = opt.final ? { role: 'nowHeadline', size: 236, lh: 244, y: 486, tr: -2, sub: [836, 900], label: 928 } : { role: 'headline', size: 204, lh: 216, y: 470, tr: -4, sub: [790, 858], label: 906 };
    K.headline(ctx, [{ t: 'OUTLOOK' }, { t: 'IS DOWN.', hl: true }], 76, L.y, { role: L.role, size: L.size, lineHeight: L.lh, tracking: L.tr, seed: 5, face: opt.headlineFace });   // opt.headlineFace: typography comparison only
    K.text(ctx, 'Microsoft confirms', 78, L.sub[0], { role: 'caption', size: 54, tracking: -0.5 });
    K.text(ctx, 'a global outage.', 78, L.sub[1], { role: 'caption', size: 54, tracking: -0.5 });
    K.label(ctx, 'source', 78, L.label, { text: 'Microsoft', size: 26 });
    if (opt.signature) K.signature(ctx, A.wordmark, 1004, 203, 34, { align: 'right' });   // v2: subtle brand signature, level with the pillar badge
  };

  // ===================== OFFPAGE DISCOVER =====================
  F.discover = (ctx, A, opt = {}) => {
    ctx.drawImage(K.texture(W, H, 'ivory', 23), 0, 0);
    // black sheet, torn along the top, carrying the moon
    K.piece(ctx, K.shape([{ x: -40, y: 1130, torn: true, amp: 22, core: 17, seed: 41 }, { x: 1120, y: 1040 }, { x: 1120, y: 1960 }, { x: -40, y: 1960 }]), { kind: 'ink', lift: 0.4, texSeed: 2 });
    const moon = K.duotone(K.sphere(A.moon, 1180, { lon: 18, lat: 8, light: [-0.6, -0.55, 0.58], ambient: 0.05 }), { contrast: 1.5, gamma: 0.9, grain: 0.06, halftone: 5 });
    ctx.save(); ctx.beginPath(); ctx.rect(0, 1000, W, H - 1000); ctx.clip();
    K.cutout(ctx, moon, 640, 1790, { w: 1180, lift: 0.55 });
    ctx.restore();
    // yellow torn strip, lower left, over the black sheet
    K.piece(ctx, K.shape([{ x: -40, y: 1790, torn: true, amp: 15, core: 14, seed: 55 }, { x: 420, y: 1960 }, { x: -40, y: 1960 }]), { kind: 'signal', lift: 0.7, texSeed: 6 });
    K.badge(ctx, 'OFFPAGE DISCOVER', 76, 190, { size: 34 });
    K.headline(ctx, [{ t: 'The Moon' }, { t: 'Still Has' }, { t: 'Secrets.', hl: true }], 76, 480, { role: 'editorial', size: 196, lineHeight: 206, tracking: -6, seed: 9 });
    K.label(ctx, 'explainer', 78, 1010, { size: 26 });
    if (opt.signature) K.signature(ctx, A.wordmark, 1004, 203, 34, { align: 'right' });   // v2: subtle brand signature, level with the pillar badge
  };

  // ===================== OFFPAGE FILES =====================
  F.files = (ctx, A, opt = {}) => {
    ctx.drawImage(K.texture(W, H, 'ink', 31), 0, 0);
    // earth limb, lower right
    const earth = K.duotone(K.sphere(A.earth, 1500, { lon: 78, lat: 18, light: [-0.7, -0.45, 0.55], ambient: 0.04 }), { contrast: 1.6, gamma: 0.85, grain: 0.07, halftone: 5 });
    K.cutout(ctx, earth, 900, 2100, { w: 1500, lift: 0.3 });
    // ivory torn strip along the bottom with a yellow tear beneath it
    K.piece(ctx, K.shape([{ x: 300, y: 1960 }, { x: 420, y: 1800, torn: true, amp: 18, core: 15, seed: 71 }, { x: 1120, y: 1700 }, { x: 1120, y: 1960 }]), { kind: 'signal', lift: 0.5, texSeed: 8 });
    K.piece(ctx, K.shape([{ x: -40, y: 1840, torn: true, amp: 20, core: 16, seed: 77 }, { x: 760, y: 1960 }, { x: -40, y: 1960 }]), { kind: 'ivory', lift: 0.8, texSeed: 9 });
    // satellite cut-out, upper right
    const sat = K.duotone(satellite(620, 520), { contrast: 1.15, grain: 0.06, halftone: 4 });
    // keep the cut-out's transparency: duotone recolours pixels but preserves alpha
    if (opt.satellitePhoto) {            // v2: photographic cut-out (GPS Block IIIA, U.S. Air Force, public domain), same monochrome treatment
      const photo = K.duotone(K.keyCutout(A.gpsSatellite, [200, 300, 2560, 1760], { out: 900, threshold: 30 }), { contrast: 1.3, gamma: 0.8, grain: 0.07, halftone: 4 });
      K.cutout(ctx, photo, 590, 590, { w: 860, rot: -0.1, lift: 0.9 });
    } else K.cutout(ctx, sat, 760, 520, { w: 620, rot: -0.42, lift: 0.9, border: 7 });
    // signal arcs
    ctx.save(); ctx.strokeStyle = K.C.signal; ctx.lineWidth = 9; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(118, 1560, 70 + i * 46, -0.2, 0.95); ctx.stroke(); }
    ctx.restore();
    K.badge(ctx, 'OFFPAGE FILES', 76, 190, { size: 34 });
    K.headline(ctx, [{ t: 'The Real' }, { t: 'Story Behind' }, { t: 'GPS.', hl: true }], 76, 960, { role: 'editorial', size: 150, lineHeight: 164, tracking: -4, color: K.C.ivory, seed: 13 });
    K.label(ctx, 'deepDive', 78, 1408, { size: 26 });
    if (opt.signature) K.signature(ctx, A.wordmarkReverse, 1004, 203, 34, { align: 'right' });   // v2: subtle brand signature, level with the pillar badge
  };

  window.STYLEFRAMES = { W, H, frames: F, order: ['now', 'discover', 'files'] };
})();
