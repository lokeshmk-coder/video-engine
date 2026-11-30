/*
 * OFFPAGE intro and outro — reusable, time-based drawing (Canvas2D, 1080x1920).
 * Each is a pure function of time: draw(ctx, assets, t, options). Nothing here runs on
 * its own; an episode decides whether to use them via brand/bumpers.mjs (bumpersFor).
 *
 *   OFFPAGE_BUMPERS.intro.draw(ctx, A, t)                   paper reveal, OFFPAGE FILES only, opt-in
 *   OFFPAGE_BUMPERS.outro.draw(ctx, A, t, { seconds, handleEffect })
 *
 * The OFFPAGE. lettering is the traced wordmark artwork and is only ever scaled uniformly.
 */
(function () {
  'use strict';
  const K = window.PAPER, W = 1080, H = 1920;
  const cfg = () => window.OFFPAGE_BUMPER_CONFIG.BUMPERS;
  const clamp = K.clamp, lerp = (a, b, t) => a + (b - a) * t;
  const ease = (x) => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const step = (t, s) => Math.floor(t / s + 1e-6) * s;          // hold each pose for one step

  // lock-up, centred on (cx, cy). `a` = { media, rule, tagline } opacities 0..1
  function lockup(ctx, A, cx, cy, capH, a) {
    K.signature(ctx, A.wordmarkReverse, cx, cy - capH, capH, { align: 'center' });
    const ivory = K.C.ivory, al = (v, fn) => { if (v <= 0) return; ctx.save(); ctx.globalAlpha = v; fn(); ctx.restore(); };
    al(a.media, () => K.text(ctx, 'MEDIA', cx + 14, cy + capH * 0.52 + (1 - a.media) * 10, { font: `500 ${Math.round(capH * 0.3)}px "Space Grotesk"`, color: ivory, align: 'center', tracking: capH * 0.3 }));
    al(a.rule, () => { ctx.fillStyle = K.C.signal; const w = capH * 1.24 * a.rule; ctx.fillRect(cx - w / 2, cy + capH * 0.74, w, Math.max(4, capH * 0.035)); });
    al(a.tagline, () => K.text(ctx, 'BEYOND THE OBVIOUS', cx + 6, cy + capH * 1.22 + (1 - a.tagline) * 10, { font: `500 ${Math.round(capH * 0.2)}px "Space Grotesk"`, color: ivory, align: 'center', tracking: capH * 0.085 }));
  }
  // torn ivory strip with the yellow tear behind it; `rise` 0..1 (0 = below the frame)
  function footer(ctx, seed, rise) {
    const dy = (1 - rise) * 420; if (dy > 400) return;
    K.piece(ctx, K.shape([{ x: 330, y: 1960 + dy }, { x: 470, y: 1770 + dy, torn: true, amp: 18, core: 15, seed: seed + 1 }, { x: 1120, y: 1640 + dy }, { x: 1120, y: 1960 + dy }]), { kind: 'signal', lift: 0.5, texSeed: 12 });
    K.piece(ctx, K.shape([{ x: -40, y: 1700 + dy * 1.15, torn: true, amp: 22, core: 17, seed: seed + 2 }, { x: 1120, y: 1860 + dy * 1.15 }, { x: 1120, y: 1960 + dy * 1.15 }, { x: -40, y: 1960 + dy * 1.15 }]), { kind: 'ivory', lift: 0.8, texSeed: 13 });
  }

  // ---------- INTRO: an ivory sheet tears back off an ink ground, revealing the lock-up ----------
  function intro(ctx, A, t) {
    const c = cfg().intro, b = c.beats, ts = step(t, c.stepSeconds);
    ctx.drawImage(K.texture(W, H, 'ink', 41), 0, 0);
    lockup(ctx, A, 540, 900, 150, { media: ease(prog(t, b.media, b.media + 0.2)), rule: ease(prog(t, b.rule, b.rule + 0.2)), tagline: ease(prog(t, b.tagline, b.tagline + 0.25)) });
    footer(ctx, 130, ease(prog(ts, b.footerIn[0], b.footerIn[1])));
    // the sheet: its torn edge runs from the right side to a point that travels along the bottom, then up the left side
    const x = prog(ts, b.tearStart, b.tearEnd), p = x * x * (3 - 2 * x);                 // smooth in and out
    const ry = lerp(1500, -40, p), d = lerp(0, 560 + 2000, Math.pow(p, 0.82));          // distance travelled by the left end
    const left = d <= 560 ? [520 - d, 1960] : [-40, 1960 - (d - 560)];
    if (p < 0.995) {                                 // the sheet stays within one texture tile (2000 px tall)
      const v = [{ x: -40, y: -40 }, { x: 1120, y: -40 }, { x: 1120, y: ry, torn: true, amp: 27, core: 19, seed: 111 }, { x: left[0], y: left[1] }];
      if (d <= 560) v.push({ x: -40, y: 1960 });
      K.piece(ctx, K.shape(v), { kind: 'ivory', lift: 0.9 + 0.1 * p, texSeed: 14 });
    }
  }

  // ---------- OUTRO: lock-up, tagline, then the handle last ----------
  function outro(ctx, A, t, o = {}) {
    const c = cfg().outro, total = o.seconds || c.seconds, k = total / c.seconds, b = c.beats, ts = step(t, c.stepSeconds);
    const effect = o.handleEffect || c.handleEffect, handle = o.handle || c.handle;
    ctx.drawImage(K.texture(W, H, 'ink', 43), 0, 0);
    lockup(ctx, A, 540, 820, 150, { media: 1, rule: 1, tagline: ease(prog(t, b.tagline[0] * k, b.tagline[1] * k)) });
    footer(ctx, 140, 0.72 + 0.28 * ease(prog(ts, b.footerIn[0] * k, b.footerIn[1] * k)));
    const hp = prog(ts, b.handle[0] * k, b.handle[1] * k), font = '500 40px "IBM Plex Mono"', full = K.measure(ctx, handle, { font, tracking: 2 }).width, x0 = 540 - full / 2;
    if (effect === 'fade') { if (hp > 0) { ctx.save(); ctx.globalAlpha = ease(hp); K.text(ctx, handle, x0, 1190, { font, color: K.C.signal, tracking: 2 }); ctx.restore(); } }
    else {                                           // type-on: characters arrive left to right, with a block cursor while typing
      const n = Math.round(hp * handle.length), shown = handle.slice(0, n);
      if (n > 0) K.text(ctx, shown, x0, 1190, { font, color: K.C.signal, tracking: 2 });
      if (hp > 0 && hp < 1) { const w = n ? K.measure(ctx, shown, { font, tracking: 2 }).width : 0; ctx.save(); ctx.fillStyle = K.C.signal; ctx.fillRect(x0 + w + 3, 1190 - 32, 20, 40); ctx.restore(); }
    }
  }

  window.OFFPAGE_BUMPERS = {
    intro: { draw: intro, get seconds() { return cfg().intro.seconds; } },
    outro: { draw: outro, get seconds() { return cfg().outro.seconds; } },
  };
})();
