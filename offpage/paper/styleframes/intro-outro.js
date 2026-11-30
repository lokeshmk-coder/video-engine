/*
 * OFFPAGE intro / outro — proposal storyboard, static 1080x1920 key frames.
 * Follows the approved board (brand/reference/12-video-intro.png, 13-video-outro.png):
 * paper peels away to ink, the stacked logo arrives, the tagline settles.
 *
 * The OFFPAGE. lettering is the traced wordmark artwork. "MEDIA", the tagline and the
 * handle are set in the brand faces. The one-line OFFPAGEMEDIA. lockup shown on the
 * board is not used here: its M, D and I have not been drawn yet.
 */
(function () {
  'use strict';
  const K = window.PAPER, S = window.STYLEFRAMES, W = S.W, H = S.H, F = S.frames;

  // stacked logo, centred on (cx, cy): wordmark / M E D I A / yellow rule / tagline
  function stacked(ctx, A, cx, cy, o = {}) {
    const capH = o.capH || 150, w = K.signature(ctx, A.wordmarkReverse, cx, cy - capH, capH, { align: 'center' });
    const ivory = K.C.ivory;
    if (o.media !== false) K.text(ctx, 'MEDIA', cx + 14, cy + capH * 0.52, { font: `500 ${Math.round(capH * 0.3)}px "Space Grotesk"`, color: ivory, align: 'center', tracking: capH * 0.3 });
    if (o.rule !== false) { ctx.save(); ctx.fillStyle = K.C.signal; ctx.fillRect(cx - capH * 0.62, cy + capH * 0.74, capH * 1.24, Math.max(4, capH * 0.035)); ctx.restore(); }
    if (o.tagline) K.text(ctx, 'BEYOND THE OBVIOUS', cx + 6, cy + capH * 1.22, { font: `500 ${Math.round(capH * 0.2)}px "Space Grotesk"`, color: ivory, align: 'center', tracking: capH * 0.085 });
    return w;
  }
  // torn ivory strip with a yellow tear behind it along the bottom edge (shared by intro end and outro)
  function footer(ctx, seed) {
    K.piece(ctx, K.shape([{ x: 330, y: 1960 }, { x: 470, y: 1770, torn: true, amp: 18, core: 15, seed: seed + 1 }, { x: 1120, y: 1640 }, { x: 1120, y: 1960 }]), { kind: 'signal', lift: 0.5, texSeed: 12 });
    K.piece(ctx, K.shape([{ x: -40, y: 1700, torn: true, amp: 22, core: 17, seed: seed + 2 }, { x: 1120, y: 1860 }, { x: 1120, y: 1960 }, { x: -40, y: 1960 }]), { kind: 'ivory', lift: 0.8, texSeed: 13 });
  }

  // INTRO 1 (0.0 s): plain ivory sheet; one corner starts to lift, ink shows beneath
  F.intro1 = (ctx, A) => {
    ctx.drawImage(K.texture(W, H, 'ink', 41), 0, 0);
    K.piece(ctx, K.shape([{ x: -40, y: -40 }, { x: 1120, y: -40 }, { x: 1120, y: 1500, torn: true, amp: 26, core: 18, seed: 111 }, { x: 520, y: 1960 }, { x: -40, y: 1960 }]), { kind: 'ivory', lift: 0.9, texSeed: 14 });
  };
  // INTRO 2 (~0.8 s): the sheet has torn back across the frame; the wordmark is revealed on ink
  F.intro2 = (ctx, A) => {
    ctx.drawImage(K.texture(W, H, 'ink', 41), 0, 0);
    stacked(ctx, A, 540, 1060, { capH: 150, media: false, rule: false });
    K.piece(ctx, K.shape([{ x: 760, y: 1960 }, { x: 860, y: 1800, torn: true, amp: 16, core: 14, seed: 121 }, { x: 1120, y: 1700 }, { x: 1120, y: 1960 }]), { kind: 'signal', lift: 0.5, texSeed: 12 });
    K.piece(ctx, K.shape([{ x: -40, y: -40 }, { x: 1120, y: -40 }, { x: 1120, y: 560, torn: true, amp: 28, core: 19, seed: 113 }, { x: -40, y: 900 }]), { kind: 'ivory', lift: 1, texSeed: 14 });
  };
  // INTRO 3 (~1.6-2.5 s): stacked logo with tagline; torn ivory and yellow settle along the bottom. Holds, then cuts to the episode.
  F.intro3 = (ctx, A) => {
    ctx.drawImage(K.texture(W, H, 'ink', 41), 0, 0);
    stacked(ctx, A, 540, 900, { capH: 150, tagline: true });
    footer(ctx, 130);
  };
  // OUTRO (2-3 s): same lock-up, plus the handle. No platform buttons: one outro works on every platform.
  F.outro = (ctx, A) => {
    ctx.drawImage(K.texture(W, H, 'ink', 43), 0, 0);
    stacked(ctx, A, 540, 820, { capH: 150, tagline: true });
    K.text(ctx, '@offpagemedia', 540, 1190, { font: '500 40px "IBM Plex Mono"', color: K.C.signal, align: 'center', tracking: 2 });
    footer(ctx, 140);
  };
  S.introOutro = ['intro1', 'intro2', 'intro3', 'outro'];
})();
