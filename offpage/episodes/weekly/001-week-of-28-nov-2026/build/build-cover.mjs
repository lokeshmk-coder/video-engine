/*
 * OFFPAGE WEEKLY 001 — Reel cover artwork (Instagram Reel cover + YouTube Shorts thumbnail), 1080 x 1920.
 *
 * Built with the identity kit's own helpers (read-only), like build-carousel.mjs:
 *   wordmark()      ← brand/logo/offpage-wordmark.json (traced official artwork, uniform scale only)
 *   WEEKLY masthead ← outlined Barlow Condensed 800, signal, as editorial/svg/offpage-weekly-cover-4x5.svg
 *   paper(), defs() ← torn paper, grain, shadows
 * Copy (verbatim from the brief; no other text): ANNOUNCED. / APPROVED. / DEFERRED. · OFFPAGE WEEKLY ·
 * 001 · 21–28 NOVEMBER 2026 · The week, in perspective.
 *
 *   node build/build-cover.mjs   → cover/*.svg (editable, live text), cover/*.png, cover/qc/*, cover/qc.json
 * Never overwrites: if an output name exists, a -v2, -v3 … name is used.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const EP = join(HERE, '..');
const KITSRC = join(EP, '../../../brand/identity-kit/_source');
const { C, wordmark, wmWidth, text, measure, capOf, paper, defs, svgDoc, outlineText, fontFaces, BRAND } = await import('file://' + join(KITSRC, 'lib.mjs').replace(/\\/g, '/'));
const { chromium } = await import('file://' + join(EP, '../../../tools/lib/common.mjs').replace(/\\/g, '/'));

const W = 1080, H = 1920, OUT = join(EP, 'cover'), QC = join(OUT, 'qc');
fs.mkdirSync(QC, { recursive: true });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r1 = (n) => +n.toFixed(1);
const mono = (s, x, y, size, o = {}) => text(o.weight === 600 ? 'plexmono-600' : 'plexmono-500', s, x, y, size, { ls: size * 0.12, ...o });
const HOOK = ['ANNOUNCED.', 'APPROVED.', 'DEFERRED.'];
const EDITION = '001 · 21–28 NOVEMBER 2026', TAGLINE = 'The week, in perspective.';

/**
 * One cover. v: layout variables per platform.
 *   x0/x1: text column; mastTop: top of the wordmark; wmCap / weeklyCap: masthead sizes;
 *   hookTop, hookMaxW, hookMax: hook strips; tagline: show it or not; issue: ISSUE 001 at top right
 */
function cover(v) {
  const bgInk = `<rect width="${W}" height="${H}" fill="${C.ink}"/><rect width="${W}" height="${H}" fill="${C.ink}" filter="url(#grainInk)"/>`;
  // masthead: OFFPAGE. wordmark over the outlined WEEKLY (the series masthead), ISSUE 001 at the right
  const wmY = v.mastTop, weeklyY = wmY + v.wmCap + v.mastGap;
  const weekly = outlineText('barlowcondensed-800', 'WEEKLY', v.x0 - 4, weeklyY, v.weeklyCap, { fill: C.signal, tracking: 2 });
  const mast = `<g id="masthead">
${wordmark(v.x0, wmY, v.wmCap, { letters: C.ivory, id: 'wordmark' })}
<g id="series-masthead">${weekly.svg}</g>
${v.issueSize ? mono('ISSUE 001', v.x1, wmY + v.wmCap * 0.86, v.issueSize, { anchor: 'end', fill: C.signal, weight: 600, id: 'issue' }) : ''}
</g>`;
  // hook: three torn ivory strips, Space Grotesk 700, ink; one size for all three, fitted to the widest
  const fz = Math.min(v.hookMax, Math.floor(100 * (v.hookMaxW - 2 * v.padX) / Math.max(...HOOK.map((l) => measure('spacegrotesk-700', l, 100)))));
  const cap = capOf('spacegrotesk-700', fz), stripH = cap + v.padY * 2, rot = [-1.4, 0.9, -0.7], shift = [0, 22, 8];
  let y = v.hookTop, hook = '';
  HOOK.forEach((l, i) => {
    const w = measure('spacegrotesk-700', l, fz) + v.padX * 2, x = v.x0 - v.padX * 0.6 + shift[i], cx = x + w / 2, cy = y + stripH / 2;
    hook += `<g class="hook-strip" transform="rotate(${rot[i]} ${r1(cx)} ${r1(cy)})">
${paper([{ x, y, torn: true, amp: 7, seed: 401 + i * 9 }, { x: x + w, y: y - 2 }, { x: x + w + 6, y: y + stripH, torn: true, amp: 8, seed: 405 + i * 9 }, { x: x - 4, y: y + stripH + 3 }], { fill: C.ivory, core: 9 })}
${text('spacegrotesk-700', l, x + v.padX, y + v.padY + cap, fz, { fill: C.ink, id: `hook-${i + 1}` })}
</g>\n`;
    y += stripH + v.stripGap;
  });
  const hookBottom = y - v.stripGap;
  // edition + tagline under the hook
  const edY = hookBottom + v.edGap;
  const foot = `<rect class="decor" x="${v.x0}" y="${r1(edY - v.edSize - 28)}" width="96" height="8" fill="${C.signal}"/>
${mono(EDITION, v.x0, edY, v.edSize, { fill: C.ivory, weight: 600, id: 'edition' })}
${v.tagline ? text('playfair-italic-700', TAGLINE, v.x0, edY + v.tagGap, v.tagSize, { fill: C.ivory, id: 'tagline' }) : ''}`;
  // layered paper: a lifted ink sheet behind the hook, and the kit's torn footer (signal behind ivory) in the UI zone
  const sheet = `<g class="decor">${paper([{ x: -40, y: v.hookTop - 70, torn: true, amp: 16, seed: 431 }, { x: W + 40, y: v.hookTop - 110 }, { x: W + 40, y: hookBottom + 60, torn: true, amp: 18, seed: 433 }, { x: -40, y: hookBottom + 96 }], { fill: C.inkLift1, grain: 'grainInk', core: 0, shadow: 'shadowSoft' })}</g>`;
  const footer = `<g class="decor">${paper([{ x: W * 0.30, y: H + 40 }, { x: W * 0.38, y: H - v.footH * 1.5, torn: true, amp: 16, seed: 442 }, { x: W + 40, y: H - v.footH * 2.6 }, { x: W + 40, y: H + 40 }], { fill: C.signal, core: 10, seed: 5 })}${paper([{ x: -40, y: H - v.footH * 0.6, torn: true, amp: 18, seed: 443 }, { x: W + 40, y: H - v.footH * 1.7 }, { x: W + 40, y: H + 40 }, { x: -40, y: H + 40 }], { fill: C.ivory, core: 13 })}</g>`;
  return { svg: svgDoc(W, H, defs() + `\n${bgInk}\n${sheet}\n${footer}\n${mast}\n<g id="hook">\n${hook}</g>\n${foot}`, { title: v.title, fontBase: '../../../../brand/fonts/', comment: `OFFPAGE WEEKLY 001 — ${v.title}. Editable: live text (hook, edition, tagline); masthead WEEKLY is outlined as in the kit template` }), fz, cap, hookBottom, edY };
}

const VAR = {
  instagram: {   // key content inside y 300–1498 (kit SAFE.reel), so the 4:5 (y 285–1635) and 3:4 (y 240–1680) grid crops keep it all
    file: 'offpage-weekly-001-instagram-cover', title: 'OFFPAGE WEEKLY 001 · Instagram Reel cover',
    x0: 64, x1: 1016, mastTop: 344, wmCap: 50, mastGap: 26, weeklyCap: 118, issueSize: 28,
    hookTop: 716, hookMaxW: 952, hookMax: 170, padX: 30, padY: 30, stripGap: 26,
    edGap: 124, edSize: 30, tagline: true, tagGap: 86, tagSize: 54, footH: 110,
    safe: { x0: 64, x1: 1016, y0: 300, y1: 1498 },
  },
  youtube: {   // bigger hook for small Shorts shelf tiles; clear of the bottom title overlay (~ last 25 %) and the top-right menu
    file: 'offpage-weekly-001-youtube-thumbnail', title: 'OFFPAGE WEEKLY 001 · YouTube Shorts thumbnail',
    x0: 56, x1: 1024, mastTop: 280, wmCap: 58, mastGap: 30, weeklyCap: 150, issueSize: 0,   // ISSUE 001 dropped: the top-right corner carries the Shorts menu; the edition line keeps 001
    hookTop: 650, hookMaxW: 1000, hookMax: 200, padX: 28, padY: 32, stripGap: 30,
    edGap: 132, edSize: 34, tagline: false, tagGap: 0, tagSize: 0, footH: 120,
    safe: { x0: 40, x1: 1040, y0: 200, y1: 1440 },
  },
};

// ---------------------------------------------------------------- write (never overwrite) + render + checks
const free = (base, ext) => { let n = 1, p; do { p = join(OUT, `${base}${n > 1 ? `-v${n}` : ''}.${ext}`); n++; } while (fs.existsSync(p)); return p; };
const FACES = fontFaces('FONTDIR/').replace(/url\("FONTDIR\/([^"]+)"\)/g, (_, rel) => `url("data:font/ttf;base64,${fs.readFileSync(join(BRAND, 'fonts', decodeURIComponent(rel))).toString('base64')}")`);
const browser = await chromium.launch();
const page = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
const report = {};
for (const [k, v] of Object.entries(VAR)) {
  const c = cover(v), svgPath = free(v.file, 'svg'), pngPath = free(v.file, 'png');
  fs.writeFileSync(svgPath, c.svg);
  const inline = c.svg.replace(/<\?xml[^>]*\?>/, '').replace(/<style>[\s\S]*?<\/style>/, '');
  await page.setViewportSize({ width: W, height: H });
  await page.setContent(`<!doctype html><html><head><style>${FACES} html,body{margin:0;background:#fff;overflow:hidden} svg{display:block;width:${W}px;height:${H}px}</style></head><body>${inline}</body></html>`, { waitUntil: 'load' });
  const bad = await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.fonts].map((f) => f.load().catch(() => null))); return [...document.fonts].filter((f) => f.status !== 'loaded').map((f) => f.family); });
  if (bad.length) throw new Error('fonts not loaded: ' + bad);
  // real rendered boxes (transforms included) of every text, the wordmark and the WEEKLY masthead
  const boxes = await page.evaluate(() => [...document.querySelectorAll('svg text, #wordmark, #series-masthead')].map((e) => { const b = e.getBoundingClientRect(); const cap = /^hook-/.test(e.id) ? (() => { const fs = parseFloat(e.getAttribute('font-size')), base = b.top + (parseFloat(e.getAttribute('y')) - e.getBBox().y); return { y0: base - fs * 0.72, y1: base + fs * 0.02 }; })() : null; return { id: e.id || e.textContent.slice(0, 30), x0: b.left, x1: b.right, y0: b.top, y1: b.bottom, cy0: cap?.y0 ?? b.top, cy1: cap?.y1 ?? b.bottom, font: e.tagName === 'text' ? getComputedStyle(e).fontFamily : 'artwork' }; }));
  const S = v.safe, out = boxes.filter((b) => b.x0 < S.x0 - 2 || b.x1 > S.x1 + 2 || b.y0 < S.y0 || b.y1 > S.y1);
  const clipped = boxes.filter((b) => b.x0 < 0 || b.x1 > W || b.y0 < 0 || b.y1 > H);
  const hits = [];
  for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
    const A = boxes[a], B = boxes[b], ox = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), oy = Math.min(A.cy1, B.cy1) - Math.max(A.cy0, B.cy0);
    if (ox > 2 && oy > 2) hits.push(`${A.id} × ${B.id}`);
  }
  // wordmark scale: uniform (single scale() value, no skew/non-uniform)
  const wmT = c.svg.match(/<g id="wordmark" transform="translate\([^)]*\) scale\(([^)]*)\)"/);
  await page.screenshot({ path: pngPath, clip: { x: 0, y: 0, width: W, height: H } });
  report[k] = { svg: svgPath.split(/[\\/]/).pop(), png: pngPath.split(/[\\/]/).pop(), size: [W, H], hookFontPx: c.fz, hookCapPx: r1(c.cap), safeArea: S, outsideSafe: out, clipped, overlaps: hits,
    wordmarkScale: wmT ? wmT[1] : null, wordmarkUniform: !!wmT && !wmT[1].includes(' ') && !wmT[1].includes(','), boxes: boxes.map((b) => ({ ...b, x0: r1(b.x0), x1: r1(b.x1), y0: r1(b.y0), y1: r1(b.y1) })) };
  if (out.length || clipped.length || hits.length) { console.error(k, { out, clipped, hits }); process.exitCode = 1; }
}
// ---------------------------------------------------------------- previews at real viewing sizes
const ig = report.instagram.png, yt = report.youtube.png, b64 = (f) => `data:image/png;base64,${fs.readFileSync(join(OUT, f)).toString('base64')}`;
const tile = (src, w, crop, label) => {   // crop: [y0, y1] of the 1920 frame shown in a tile of width w
  const h = Math.round(w * (crop[1] - crop[0]) / W), s = w / W;
  return `<figure style="margin:0;color:#eee;font:12px monospace"><div style="width:${w}px;height:${h}px;overflow:hidden;position:relative;border:1px solid #555"><img src="${src}" style="position:absolute;left:0;top:${-crop[0] * s}px;width:${w}px;height:${H * s}px"></div><figcaption>${label}</figcaption></figure>`;
};
const html = (items) => `<!doctype html><body style="margin:0;background:#2a2a2a;display:flex;gap:28px;padding:24px;align-items:flex-start;flex-wrap:wrap">${items.join('')}</body>`;
const shots = [
  ['qc-instagram-crops.png', [tile(b64(ig), 360, [0, 1920], 'full 9:16 (Reels tab)'), tile(b64(ig), 360, [285, 1635], 'feed 4:5 crop'), tile(b64(ig), 360, [240, 1680], 'profile grid 3:4 crop'),
    tile(b64(ig), 130, [240, 1680], 'grid tile on a phone (≈130 px)')]],
  ['qc-youtube-small.png', [tile(b64(yt), 360, [0, 1920], 'full 9:16'), tile(b64(yt), 180, [0, 1920], 'Shorts shelf tile (≈180 px)'), tile(b64(yt), 120, [0, 1920], 'small tile (≈120 px)'), tile(b64(yt), 90, [0, 1920], 'very small (≈90 px)')]],
];
for (const [f, items] of shots) {
  await page.setViewportSize({ width: 1400, height: 800 });
  await page.setContent(html(items), { waitUntil: 'load' });
  await page.screenshot({ path: join(QC, f), fullPage: true });
}
await browser.close();
fs.writeFileSync(join(OUT, 'qc.json'), JSON.stringify(report, null, 1));
for (const [k, r] of Object.entries(report)) console.log(k, r.png, `hook ${r.hookFontPx}px`, `outside ${r.outsideSafe.length} clipped ${r.clipped.length} overlaps ${r.overlaps.length}`, 'wordmark scale', r.wordmarkScale);
