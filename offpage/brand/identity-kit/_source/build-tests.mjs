/*
 * Evidence and verification renders (run after render.mjs, before build-docs.mjs):
 *   1. size sweep: the logo files rasterised at small sizes, with feature-level pixel tests
 *      (open counters, visible letter gaps, distinct full stop) → minimum sizes
 *   2. avatars rasterised at platform display sizes × device pixel ratio → legibility verdicts
 *   3. layout check: every template's readable elements against the FINAL safe areas (safe-areas.mjs)
 *   4. contrast data: each text run's colour/opacity + a text-free background render (qc.py computes ratios)
 * Writes exports/qc/*.json and *.png, and _source/qc-cache/ (background renders).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { chromium } from '../../../tools/lib/common.mjs';
import { KIT, BRAND, C, fontFaces, WM } from './lib.mjs';
import { SAFE } from './safe-areas.mjs';
import { ODOT } from './build-logos.mjs';

const manifest = JSON.parse(fs.readFileSync(join(KIT, '_source', 'manifest.json'), 'utf8'));
const OUT = join(KIT, 'exports', 'qc'); fs.mkdirSync(OUT, { recursive: true });
const CACHE = join(KIT, '_source', 'qc-cache'); fs.mkdirSync(CACHE, { recursive: true });
const FACES = fontFaces('FONTDIR/').replace(/url\("FONTDIR\/([^"]+)"\)/g, (_, rel) => `url("data:font/ttf;base64,${fs.readFileSync(join(BRAND, 'fonts', decodeURIComponent(rel))).toString('base64')}")`);
const browser = await chromium.launch();
const svgOf = (rel) => fs.readFileSync(join(KIT, rel), 'utf8').replace(/<\?xml[^>]*\?>/, '').replace(/<style>[\s\S]*?<\/style>/, '');
const sized = (svg, w, h) => svg.replace(/(<svg[^>]*?) width="[\d.]+" height="[\d.]+"/, `$1 width="${w}" height="${h}"`);
const vb = (svg) => { const m = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); return [+m[1], +m[2]]; };
async function pageFor(w, h, body, dpr = 1, bg = 'transparent') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const p = await ctx.newPage();
  await p.setContent(`<!doctype html><html><head><style>${FACES} html,body{margin:0;background:${bg};overflow:hidden} svg{display:block}</style></head><body>${body}</body></html>`);
  await p.evaluate(async () => { await document.fonts.ready; });
  return p;
}
// pixel reader: returns RGBA array of a screenshot via an offscreen canvas in the page
async function pixels(p, w, h) {
  const b64 = (await p.screenshot({ omitBackground: false, clip: { x: 0, y: 0, width: w, height: h } })).toString('base64');
  return p.evaluate(async ({ b64 }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    return { w: img.width, h: img.height, d: Array.from(x.getImageData(0, 0, img.width, img.height).data) };
  }, { b64 });
}
const lumOf = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

// ---------------------------------------------------------------- 1. size sweep
const L = Object.fromEntries(WM.letters.map((l) => [l.name, l]));
const W0 = WM.viewBox[2];
// probe points in wordmark units: counters (should read as background), gaps between letters (background), the full stop (signal)
const PROBES = {
  'O counter': { x: 373, y: 483, want: 'bg' },
  'P counter': { x: L.P.x + 277, y: 311, want: 'bg' },
  'A counter': { x: L.A.x + 338, y: 520, want: 'bg' },
  'E arm gaps': { x: L.E.x + 340, y: 290, want: 'bg' },
  'F2|P gap': { x0: L.F2.x + 459, x1: L.P.x, y0: 20, y1: 200, want: 'bg' },
  'O|F gap': { x0: 745, x1: L.F1.x, y0: 380, y1: 580, want: 'bg' },
  'full stop': { x: WM.fullStop.cx, y: WM.fullStop.cy, want: 'signal' },
  'E|stop gap': { x0: L.E.x + 469, x1: WM.fullStop.cx - WM.fullStop.r, y0: 760, y1: 900, want: 'bg' },
};
async function sweepWordmark(file, widths, bg, ink) {
  const svg = svgOf(file), [VW, VH] = vb(svg), rows = [];
  const bgL = lumOf(...bg), inkL = lumOf(...ink);
  for (const w of widths) {
    const h = Math.max(1, Math.round(w * VH / VW)), p = await pageFor(w, h, sized(svg, w, h), 1, `rgb(${bg.join(',')})`);
    const px = await pixels(p, w, h); await p.context().close();
    const s = w / W0, at = (x, y) => { const i = (Math.min(px.h - 1, Math.max(0, Math.floor(y * s))) * px.w + Math.min(px.w - 1, Math.max(0, Math.floor(x * s)))) * 4; return px.d.slice(i, i + 3); };
    const v = (rgb) => (lumOf(...rgb) - inkL) / (bgL - inkL);                       // 1 = background, 0 = ink
    const res = {};
    for (const [name, q] of Object.entries(PROBES)) {
      if (q.want === 'signal') { const c = at(q.x, q.y); res[name] = { value: c.join(','), pass: c[0] > 200 && c[1] > 160 && c[1] < 225 && c[2] < 120 }; continue; }
      if ('x0' in q) {     // best background reading across the gap (any pixel column that opens up)
        let best = 0; for (let x = q.x0; x <= q.x1; x += 2) for (let y = q.y0; y <= q.y1; y += 20) best = Math.max(best, v(at(x, y)));
        res[name] = { value: +best.toFixed(2), pass: best >= 0.5 };
      } else { const val = v(at(q.x, q.y)); res[name] = { value: +val.toFixed(2), pass: val >= 0.5 }; }
    }
    rows.push({ width: w, cap: +(w * 962 / W0).toFixed(1), ...Object.fromEntries(Object.entries(res).map(([k, r]) => [k, r])), all: Object.values(res).every((r) => r.pass) });
    // keep a render for the evidence sheet
    const p2 = await pageFor(w, h, sized(svg, w, h)); await p2.screenshot({ path: join(OUT, `sweep-${file.split('/').pop().replace('.svg', '')}-${w}.png`), omitBackground: true }); await p2.context().close();
  }
  return rows;
}
async function sweepOdot(file, sizes, o = {}) {
  const svg = svgOf(file), rows = [];
  for (const w of sizes) {
    const p = await pageFor(w, w, sized(svg, w, w), 1, C.ivory); const px = await pixels(p, w, w); await p.context().close();
    const at = (x, y) => { const i = (Math.min(w - 1, Math.floor(y * w / 1000)) * w + Math.min(w - 1, Math.floor(x * w / 1000))) * 4; return px.d.slice(i, i + 3); };
    const map = o.map || ((x, y) => [x, y]);   // small cut uses an enlarged O; map O-dot units to file units
    const O = ODOT.o, D = ODOT.dot;
    const counter = at(...map(O.cx, O.cy)), ring = at(...map(O.cx - (O.rx + O.irx) / 2, O.cy)), dot = at(...map(D.cx, D.cy));
    const r = { 'O counter dark': lumOf(...counter) < 110, 'O ring light': lumOf(...ring) > 150, 'dot yellow': dot[0] > 180 && dot[2] < 140 && dot[1] > 140 };
    rows.push({ size: w, counter: counter.join(','), ring: ring.join(','), dot: dot.join(','), ...r, all: Object.values(r).every(Boolean) });
    const p2 = await pageFor(w, w, sized(svg, w, w)); await p2.screenshot({ path: join(OUT, `sweep-${file.split('/').pop().replace('.svg', '')}-${w}.png`), omitBackground: true }); await p2.context().close();
  }
  return rows;
}
const IVORY = [241, 237, 226], INK = [23, 23, 23];
const widths = [40, 48, 56, 64, 72, 80, 88, 96, 112, 128, 160];
const sweep = {
  primary: await sweepWordmark('logos/svg/offpage-logo-horizontal-primary.svg', widths, IVORY, INK),
  reverse: await sweepWordmark('logos/svg/offpage-logo-horizontal-reverse.svg', widths, INK, IVORY),
  odot: await sweepOdot('logos/svg/offpage-mark-odot-primary.svg', [12, 16, 20, 24, 28, 32, 48]),
  odotSmallCut: await sweepOdot('favicon/offpage-icon-small.svg', [12, 16, 20, 24, 32], { map: (x, y) => [-289 + x * 1.5, -256 + y * 1.5] }),
};
const firstStable = (rows, key = 'width') => { for (let i = 0; i < rows.length; i++) if (rows.slice(i).every((r) => r.all)) return rows[i][key]; return null; };
sweep.minimum = { wordmarkPrimary: firstStable(sweep.primary), wordmarkReverse: firstStable(sweep.reverse), odot: firstStable(sweep.odot, 'size'), odotSmallCut: firstStable(sweep.odotSmallCut, 'size') };
fs.writeFileSync(join(OUT, 'size-sweep.json'), JSON.stringify(sweep, null, 1));
console.log('size sweep minimums', sweep.minimum);

// ---------------------------------------------------------------- 2. avatars at display sizes
// Typical display sizes in CSS px / pt, checked against current layouts (Nov 2026); approximate, platforms change them.
const DISPLAY = [
  ['Instagram', 'profile header (app)', 86, 3], ['Instagram', 'profile header (web)', 150, 1], ['Instagram', 'story tray (app)', 62, 3],
  ['Instagram', 'feed post / comments (app)', 32, 3], ['Instagram', 'feed post (web)', 32, 1],
  ['YouTube', 'channel header (web)', 160, 1], ['YouTube', 'channel header (app)', 72, 3], ['YouTube', 'watch page (web)', 40, 1],
  ['YouTube', 'watch page (app)', 36, 3], ['YouTube', 'comments / home (web)', 24, 1],
];
const AVATARS = { instagram: 'avatars/svg/offpage-avatar-instagram.svg', 'instagram-wordmark': 'avatars/svg/offpage-avatar-instagram-wordmark.svg', youtube: 'avatars/svg/offpage-avatar-youtube.svg' };
// legibility rule from the sweep: the wordmark needs >= the minimum width in *device* pixels; the O-dot needs >= its minimum disc size.
const wmShare = { instagram: 0.135 * 4425 / 962, 'instagram-wordmark': 0.168 * 4425 / 962 };            // wordmark width / avatar size
const avatarRows = [];
for (const [plat, place, css, dpr] of DISPLAY) for (const [name, file] of Object.entries(AVATARS)) {
  const dev = css * dpr, svg = svgOf(file);
  const p = await pageFor(css, css, `<div style="width:${css}px;height:${css}px;border-radius:50%;overflow:hidden">${sized(svg, css, css)}</div>`, dpr, '#FFFFFF');
  const shot = join(OUT, 'avatars', `avatar-${name}-${css}css-${dpr}x.png`); fs.mkdirSync(join(OUT, 'avatars'), { recursive: true });
  await p.screenshot({ path: shot }); await p.context().close();
  let need, have, verdict;
  if (name === 'youtube') { have = dev * 1.3 * 420 / 1000; need = sweep.minimum.odotSmallCut * 1.5 * 420 / 1000; verdict = have >= need; }   // O height in device px vs small-cut O height at its minimum
  else { have = dev * wmShare[name]; need = sweep.minimum.wordmarkReverse; verdict = have >= need; }
  avatarRows.push({ platform: plat, place, css, dpr, device: dev, avatar: name, feature: name === 'youtube' ? 'O height (device px)' : 'wordmark width (device px)', have: +have.toFixed(1), need: +need.toFixed(1), legible: verdict, file: shot.replace(KIT, '').replace(/\\/g, '/').replace(/^\//, '') });
}
fs.writeFileSync(join(OUT, 'avatar-display-test.json'), JSON.stringify(avatarRows, null, 1));
console.log('avatars legible:', avatarRows.filter((r) => r.legible).length, '/', avatarRows.length);

// ---------------------------------------------------------------- 3 + 4. layout check and contrast data
const KEY = 'text, g[aria-label="OFFPAGE."], g[id^="badge-"], g[id^="label-"], #lower-third, #watermark, #series-masthead, #primary-logo, #source-label';
const layout = [], contrast = [];
for (const item of manifest.filter((m) => m.safe && !m.svg.startsWith('exports/guides'))) {
  const svg = svgOf(item.svg), [W, H] = vb(svg), S = SAFE[item.safe];
  const p = await pageFor(W, H, svg, 1);
  const els = await p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => !e.closest('.decor, #guides, pattern, defs')).map((e) => {
    const r = e.getBoundingClientRect();
    let y0 = r.top, y1 = r.bottom;
    if (e.tagName === 'text') {      // ink bounds, not the em box: baseline ∓ the font's actual ascent/descent for this string
      const cs = getComputedStyle(e), ctx = document.createElement('canvas').getContext('2d');
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} "${cs.fontFamily.replace(/"/g, '')}"`;
      const m = ctx.measureText(e.textContent), pt = e.ownerSVGElement.createSVGPoint();
      pt.x = 0; pt.y = parseFloat(e.getAttribute('y')); const base = pt.matrixTransform(e.getScreenCTM()).y;
      y0 = base - m.actualBoundingBoxAscent; y1 = base + m.actualBoundingBoxDescent;
    }
    return { tag: e.tagName, id: e.id || e.getAttribute('aria-label') || (e.textContent || '').trim().slice(0, 40), aria: e.getAttribute('aria-label') || '', x0: r.left, y0, x1: r.right, y1 };
  }), KEY);
  const issues = [];
  for (const e of els) {
    const t = S.text, slack = 2;
    if (e.x0 < t.x0 - slack || e.y0 < t.y0 - slack || e.x1 > t.x1 + slack || e.y1 > t.y1 + slack) issues.push(`${e.id}: outside text-safe (${e.x0.toFixed(0)},${e.y0.toFixed(0)})–(${e.x1.toFixed(0)},${e.y1.toFixed(0)})`);
    for (const x of S.exclude) if (e.x0 < x.x1 && e.x1 > x.x0 && e.y0 < x.y1 && e.y1 > x.y0) issues.push(`${e.id}: overlaps ${x.why}`);
    for (const c of S.crops) {
      if (c.coverOnly && !item.cover) continue;
      if (c.logoOnly && !(item.ogSite && e.id === 'primary-logo')) continue;
      if (e.x0 < c.x0 - slack || e.y0 < c.y0 - slack || e.x1 > c.x1 + slack || e.y1 > c.y1 + slack) issues.push(`${e.id}: cut by ${c.name}`);
    }
  }
  layout.push({ file: item.svg, safe: item.safe, elements: els.length, issues, boxes: els });
  // contrast: every text run (tspans separately), with its own fill and effective opacity
  const runs = await p.evaluate(() => {
    const out = [];
    for (const t of document.querySelectorAll('text')) {
      if (t.closest('.decor, #guides, pattern, defs')) continue;
      const parts = t.querySelectorAll('tspan').length ? [...t.querySelectorAll('tspan')] : [t];
      for (const e of parts) {
        if (!(e.textContent || '').trim()) continue;
        const cs = getComputedStyle(e); let op = 1, n = e;
        while (n && n.nodeType === 1 && n.tagName !== 'svg') { op *= parseFloat(getComputedStyle(n).opacity || '1'); n = n.parentNode; }
        const r = e.getBoundingClientRect();
        out.push({ text: e.textContent.trim().slice(0, 40), fill: cs.fill, opacity: +op.toFixed(3), size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10), x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
      }
    }
    return out;
  });
  await p.addStyleTag({ content: 'text{visibility:hidden !important}' });
  const bgFile = join(CACHE, item.svg.replace(/[\\/]/g, '__').replace('.svg', '.png'));
  await p.screenshot({ path: bgFile, clip: { x: 0, y: 0, width: W, height: H } });
  contrast.push({ file: item.svg, background: bgFile, runs });
  await p.context().close();
}
fs.writeFileSync(join(OUT, 'layout-check.json'), JSON.stringify(layout, null, 1));
fs.writeFileSync(join(CACHE, 'contrast-runs.json'), JSON.stringify(contrast, null, 1));
console.log('layout issues:', layout.reduce((n, l) => n + l.issues.length, 0));
for (const l of layout) for (const i of l.issues) console.log('  ', l.file, '→', i);
await browser.close();
