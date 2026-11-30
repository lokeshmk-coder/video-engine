/*
 * OFFPAGE NOW 006 — Marco Jansen retires from the IPL. Instagram carousel, 6 slides, 4:5, 1080 x 1350.
 * v2: blend of the approved v1 with the user's reference board (Playfair display headlines, brush highlights,
 * right-hand photo panels on torn signal paper, ink footer band). Real Commons photos only; no team logos.
 *
 * Brand marks (wordmark, NOW badge, torn paper, grain, type metrics) come from the identity kit helpers,
 * exactly as the WEEKLY 001 carousel uses them. Photos: ../photos (duotone adaptations of CC BY-SA 4.0
 * Wikimedia Commons files, made by build/prep-photos.py). Every fact is in ../SOURCES.md. Do not add facts here.
 *
 *   python -I build/prep-photos.py && node build/build-carousel-v2.mjs   → carousel/v2/{svg,png,mobile}, qc.json
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const EP = join(HERE, '..');
const OFF = join(EP, '../../..');
const KITSRC = join(OFF, 'brand/identity-kit/_source');
const imp = (p) => import('file://' + p.replace(/\\/g, '/'));
const { C, IDENT, headline, text, measure, paper, defs, svgDoc, fitFont, fontFaces, BRAND } = await imp(join(KITSRC, 'lib.mjs'));
const { badge, horizontalTagline, WAYS } = await imp(join(KITSRC, 'build-logos.mjs'));
const { chromium } = await imp(join(OFF, 'tools/lib/common.mjs'));

const W = 1080, H = 1350, M = 64, MAXW = W - 2 * M, N = 6;
const OUT = join(EP, 'carousel');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r1 = (n) => +(+n).toFixed(1);
const qc = [];

// ---------------------------------------------------------------- photos (duotone adaptations, CC BY-SA 4.0)
const PH = {
  hero: { file: 'hero-portrait.jpg', w: 1600, h: 1304, credit: 'EGilham' },
  bowling: { file: 'bowling.jpg', w: 1200, h: 1243, credit: 'EGilham' },
  batting: { file: 'batting.jpg', w: 1100, h: 1375, credit: 'EGilham' },
  mcg: { file: 'mcg-2022.jpg', w: 678, h: 640, credit: 'Storm machine' },
  heroT: { file: 'hero-tall.jpg', w: 1400, h: 1738, credit: 'EGilham' },
  bowlT: { file: 'bowling-tall.jpg', w: 1200, h: 1363, credit: 'EGilham' },
  mcgF: { file: 'mcg-full.jpg', w: 678, h: 829, credit: 'Storm machine' },
};
const uri = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(join(EP, 'photos', f)).toString('base64');
/** pattern that covers box {x,y,w,h} with the photo; focus (fx, fy) in 0–1 image coords lands as near the box centre as cover allows */
function photoFill(id, key, box, { fx = 0.5, fy = 0.5, zoom = 1 } = {}) {
  const p = PH[key], s = Math.max(box.w / p.w, box.h / p.h) * zoom, iw = p.w * s, ih = p.h * s;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const ix = clamp(box.x + box.w / 2 - fx * iw, box.x + box.w - iw, box.x), iy = clamp(box.y + box.h / 2 - fy * ih, box.y + box.h - ih, box.y);
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><image href="${uri(p.file)}" x="${r1(ix)}" y="${r1(iy)}" width="${r1(iw)}" height="${r1(ih)}" preserveAspectRatio="none"/></pattern>`;
}
/** on-image credit (attribution travels with the slide even if reposted without the caption) */
function credit(key, x, y, o = {}) {
  const s = `PHOTO: ${PH[key].credit} · CC BY-SA 4.0 · edited`.toUpperCase(), size = 15, ls = 0.8;
  const w = measure('plexmono-500', s, size, ls) + 20;
  const x0 = o.anchor === 'end' ? x - w : x;
  return `<g class="credit"><rect x="${r1(x0)}" y="${y - 24}" width="${r1(w)}" height="32" fill="${C.ink}" opacity="0.88"/>${text('plexmono-500', s, x0 + 10, y - 3, size, { fill: C.ivory, ls })}</g>`;
}

// ---------------------------------------------------------------- type helpers
const mono = (s, x, y, size, o = {}) => text(o.weight === 600 ? 'plexmono-600' : o.weight === 400 ? 'plexmono-400' : 'plexmono-500', s.toUpperCase(), x, y, size, { ls: o.ls ?? size * 0.12, ...o });
function richLines(segs, size, maxW) {
  // a word = fragments glued across segment boundaries when there is no whitespace between them (e.g. “ + bold + .”)
  const parts = typeof segs === 'string' ? [{ t: segs }] : segs, words = [];
  let glue = false;
  for (const p of parts) {
    p.t.split(/(\s+)/).forEach((tok) => {
      if (!tok) return;
      if (/^\s+$/.test(tok)) { glue = false; return; }
      if (glue && words.length) words.at(-1).push({ t: tok, b: !!p.b, hl: !!p.hl }); else words.push([{ t: tok, b: !!p.b, hl: !!p.hl }]);
      glue = true;
    });
  }
  maxW *= 0.94;   // Chromium sets Inter slightly wider than the kit's static metrics (same safety as WEEKLY 001)
  const wW = (w) => w.reduce((s, f) => s + measure(f.b ? 'inter-600' : 'inter-400', f.t, size), 0), sp = measure('inter-400', ' ', size);
  const lines = []; let cur = [], cw = 0;
  for (const w of words) { const add = (cur.length ? sp : 0) + wW(w); if (cur.length && cw + add > maxW) { lines.push(cur); cur = [w]; cw = wW(w); } else { cur.push(w); cw += add; } }
  if (cur.length) lines.push(cur);
  return lines;
}
/** runs of equal style merge into one tspan; data-hl runs get a brush highlight drawn after layout (see render) */
const richSvg = (lines, x, y, size, lh, fill) => lines.map((ln, i) => {
  const runs = [];
  ln.forEach((w, j) => w.forEach((f, k) => {
    let t = (j && !k ? ' ' : '') + f.t; const b = !!f.b, hl = !!f.hl, last = runs.at(-1);
    if (last && last.b === b && last.hl === hl) { last.t += t; return; }
    if (t.startsWith(' ') && (hl || (last && last.hl))) { if (last && !last.hl) last.t += ' '; else runs.push({ t: ' ', b, hl: false }); t = t.slice(1); }
    runs.push({ t, b, hl });
  }));
  return `<text x="${x}" y="${r1(y + i * lh)}" font-family="Inter" font-size="${size}" fill="${fill}">` +
    runs.map((r) => `<tspan font-weight="${r.b ? 600 : 400}"${r.hl ? ' data-hl="1"' : ''}>${esc(r.t)}</tspan>`).join('') + '</text>';
}).join('\n');
/** paragraph at (x, top y); returns {svg, bottom} */
function para(segs, x, y, maxW, o = {}) {
  const size = o.size || 32, lh = o.lh || Math.round(size * 1.42), L = richLines(segs, size, maxW);
  return { svg: richSvg(L, x, y + size * 0.8, size, lh, o.fill || C.ink), bottom: y + L.length * lh, lines: L.length };
}
/** Playfair italic quote with signal highlight per wrapped line; returns {svg, bottom} */
function quote(str, x, y, maxW, fz = 42, o = {}) {
  const words = str.split(' '), L = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure('playfair-italic-700', t, fz) > maxW && cur) { L.push(cur); cur = w; } else cur = t; }
  L.push(cur);
  const hl = headline('playfair-italic-700', L.map((l) => [{ t: l, hl: o.hl ?? C.signal }]), x + 6, y, fz, { lineHeight: fz * 1.3, fill: o.fill || C.ink });
  return { svg: hl.svg, bottom: hl.bottom };
}
function headBlock(str, y, { max = 64, min = 44, maxW = MAXW, lines = 3, style = 'spacegrotesk-700', fill = C.ink, x = M, hlLast = null } = {}) {
  for (let fz = max; fz >= min; fz -= 2) {
    const words = str.split(' '), L = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure(style, t, fz) > maxW && cur) { L.push(cur); cur = w; } else cur = t; }
    L.push(cur);
    if (L.length <= lines) {
      const spec = L.map((l, i) => (hlLast && i === L.length - 1 ? splitHl(l, hlLast) : l));
      return { ...headline(style, spec, x, y, fz, { lineHeight: fz * (style === 'barlowcondensed-800' ? 0.98 : 1.12), fill }), fz };
    }
  }
  throw new Error('headline too long: ' + str);
}
function splitHl(line, hl) { const i = line.lastIndexOf(hl); return i < 0 ? line : [...(i ? [{ t: line.slice(0, i).trimEnd() }] : []), { t: hl, hl: C.signal }]; }

// ---------------------------------------------------------------- chrome
const bgIvory = `<rect width="${W}" height="${H}" fill="${C.ivory}"/><rect width="${W}" height="${H}" fill="${C.ivory}" filter="url(#grain)"/>`;
const bgInk = `<rect width="${W}" height="${H}" fill="${C.ink}"/><rect width="${W}" height="${H}" fill="${C.ink}" filter="url(#grainInk)"/>`;
const cornerSignal = `<g class="decor">${paper([{ x: W - 150, y: H + 30 }, { x: W - 110, y: H - 50, torn: true, amp: 10, seed: 41 }, { x: W + 30, y: H - 110 }, { x: W + 30, y: H + 30 }], { fill: C.signal, core: 8 })}</g>`;
function chrome(i, dark = false) {
  const fg = dark ? C.ivory : C.ink;
  const b = badge('now', M, 72, 30, dark ? { letters: C.ivory } : {});
  return b.svg + mono(`${String(i).padStart(2, '0')} / ${String(N).padStart(2, '0')}`, W - M, 72 + 28, 22, { anchor: 'end', opacity: 0.8, fill: fg }) +
    `<rect class="decor" x="${M}" y="150" width="${MAXW}" height="3" fill="${fg}"/>`;
}
function kicker(label, y, fill = C.ink) {   // section label on a small signal tab
  const size = 24, w = measure('plexmono-600', label.toUpperCase(), size, size * 0.12) + 28;
  return { svg: `<rect x="${M}" y="${y}" width="${r1(w)}" height="44" fill="${C.signal}"/>` + mono(label, M + 14, y + 31, size, { weight: 600, fill: C.ink }), bottom: y + 44 };
}
function sourceBox(src, dark = false) {
  const size = 20, ls = 1, lh = 30, maxTW = MAXW - 40, words = ('SOURCE: ' + src).split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure('plexmono-400', t, size, ls) > maxTW && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur);
  const bh = lines.length * lh + 20, bw = Math.max(...lines.map((l) => measure('plexmono-400', l, size, ls))) + 40, bottom = H - 98, top = bottom - bh;
  const fg = dark ? C.ivory : C.ink, bg = dark ? C.ink : C.ivory;
  const tl = lines.map((l, i) => `<text x="${M + 20}" y="${top + 10 + lh * i + size * 0.98}" font-family="IBM Plex Mono" font-size="${size}" letter-spacing="${ls}" fill="${fg}">` +
    (i === 0 ? `<tspan font-weight="600">SOURCE:</tspan><tspan font-weight="400">${esc(l.slice(7))}</tspan>` : `<tspan font-weight="400">${esc(l)}</tspan>`) + '</text>').join('\n');
  return { top, svg: `<g id="source-label"><rect x="${M}" y="${top}" width="${r1(bw)}" height="${bh}" fill="${bg}" stroke="${fg}" stroke-width="2.5"/>\n${tl}</g>` };
}
function slideDoc(body, title, dark = false, extraDefs = '') {
  body = body.replace(/font-family="Playfair Display"/g, 'font-family="Playfair Display" style="font-variant-numeric:lining-nums"');
  return svgDoc(W, H, defs({ extra: extraDefs }) + '\n' + (dark ? bgInk : bgIvory) + '\n' + body, { title, fontBase: '../../../../../brand/fonts/', comment: `OFFPAGE NOW 006 — ${title}` });
}
const check = (i, name, bottom, limit) => { if (bottom > limit) throw new Error(`slide ${i}: ${name} overflows by ${Math.round(bottom - limit)} px`); return Math.round(limit - bottom); };

const SRC_ESPN = 'ESPNcricinfo, 30 Nov 2026';
const SRC_BOTH = 'ESPNcricinfo · The Independent (via Yahoo Sports), 30 Nov 2026';
const slides = [];

// ================================================================ v2 helpers (reference blend)
/** Playfair display headline; lines = [string | [{t, hl}]]; y = top of the cap line. hl spans get a brush highlight after layout. */
function display(lines, x, y, fz, o = {}) {
  const lh = o.lh || fz * 1.04, wt = o.weight || 700;
  let out = '', base = y + fz * 0.72;
  for (const line of lines) {
    const spans = (typeof line === 'string' ? [{ t: line }] : line).map((sp) => ({ ...sp }));
    for (let i = 1; i < spans.length; i++) { if (spans[i].hl) spans[i - 1].t += ' '; else spans[i].t = ' ' + spans[i].t; }
    out += `<text x="${x}" y="${r1(base)}" font-family="Playfair Display" font-weight="${wt}"${o.italic ? ' font-style="italic"' : ''} font-size="${fz}" fill="${o.fill || C.ink}">` +
      spans.map((sp) => `<tspan${sp.hl ? ' data-hl="1"' : ''}>${esc(sp.t)}</tspan>`).join('') + '</text>';
    base += lh;
  }
  return { svg: `<g class="headline">${out}</g>`, bottom: base - lh + fz * 0.28, fz };
}
const lineText = (l) => (typeof l === 'string' ? l : l.map((s) => s.t).join(' '));
/** largest size (<= max) at which every line fits maxW */
const fitDisplay = (lines, maxW, max, italic = false) => { for (let fz = max; fz > 30; fz -= 2) if (lines.every((l) => measure(italic ? 'playfair-italic-700' : 'playfair-700', lineText(l), fz) <= maxW * 0.96)) return fz; return 30; };

/** right-hand photo panel: torn left + bottom edges, bleeds off the right edge, torn signal paper peeking out behind */
function sidePanel(id, key, { x, y0, y1, fx = 0.5, fy = 0.45, seed = 3 }) {
  const box = { x: x - 20, y: y0, w: W + 60 - x, h: y1 - y0 + 20 };
  const dfs = photoFill(id, key, box, { fx, fy });
  const back = paper([{ x: x - 44, y: y0 + 70, torn: true, amp: 12, seed: seed + 50 }, { x: W + 40, y: y0 + 40 }, { x: W + 40, y: y1 - 150, torn: true, amp: 12, seed: seed + 60 }, { x: x - 20, y: y1 - 110, torn: true, amp: 12, seed: seed + 70 }], { fill: C.signal, core: 8 });
  const face = paper([{ x, y: y0 }, { x: W + 40, y: y0 }, { x: W + 40, y: y1 - 14, torn: true, amp: 14, seed }, { x: x - 6, y: y1 + 10, torn: true, amp: 13, seed: seed + 9 }], { image: id, core: 10 });
  return { dfs, svg: `<g class="decor">${back}</g>${face}${credit(key, W - M, y1 - 30, { anchor: 'end' })}` };
}
function chrome2(i, dark = false) {
  const fg = dark ? C.ivory : C.ink;
  return badge('now', M, 72, 30, dark ? { letters: C.ivory } : {}).svg + mono(`${String(i).padStart(2, '0')} / ${String(N).padStart(2, '0')}`, W - M, 100, 22, { anchor: 'end', opacity: 0.8, fill: fg });
}
/** Playfair italic quote, every line brush-highlighted, rule on the left, optional attribution */
function quoteBlock(str, x, y, maxW, fz, by) {
  const words = str.split(' '), L = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure('playfair-italic-700', t, fz) > maxW * 0.95 && cur) { L.push(cur); cur = w; } else cur = t; }
  L.push(cur);
  const d = display(L.map((l) => [{ t: l, hl: true }]), x + 30, y, fz, { italic: true, lh: fz * 1.34 });
  const bottom = d.bottom + (by ? 44 : 0);
  return { svg: `<rect x="${x}" y="${y - 8}" width="6" height="${r1(bottom - y + 4)}" fill="${C.ink}"/>` + d.svg + (by ? mono(by, x + 30, d.bottom + 34, 20, { weight: 500 }) : ''), bottom };
}

const SRC2 = 'ESPNcricinfo · The Independent (via Yahoo Sports), 30 Nov 2026';

// ---------------------------------------------------------------- 01 — BREAKING
{
  const P = sidePanel('ph1', 'heroT', { x: 590, y0: 140, y1: 1190, fx: 0.56, seed: 7 });
  let s = chrome2(1) + P.svg;
  s += `<rect x="${M}" y="196" width="${r1(measure('plexmono-600', 'BREAKING', 24, 7) + 24)}" height="42" fill="${C.signal}"/>` + mono('Breaking', M + 12, 226, 24, { weight: 600, ls: 7 });
  const L = ['AT JUST 26,', 'MARCO', 'JANSEN', 'WALKS', 'AWAY FROM', [{ t: 'THE IPL', hl: true }]];
  const fz = fitDisplay(L, 470, 90);   // weight 800 sets ~4 % wider than the 700 metrics: 470 of the 500 px column
  const hb = display(L, M + 4, 282, fz, { lh: fz * 1.0, weight: 800 }); s += hb.svg;
  const p = para('The South African all-rounder has announced his immediate retirement from the Indian Premier League.', M, hb.bottom + 34, 490, { size: 27 }); s += p.svg;
  s += mono('30 Nov 2026', M, p.bottom + 40, 22, { weight: 600 });
  s += mono('Swipe →', W - M, H - 92, 22, { anchor: 'end', weight: 600 });
  qc.push({ slide: 1, title: 'Breaking', headlinePx: fz, clearance: check(1, 'copy', p.bottom + 40, 1190), photo: 'hero' });
  slides.push(slideDoc(s, 'Breaking: at just 26, Marco Jansen walks away from the IPL', false, P.dfs));
}

// ---------------------------------------------------------------- 02 — WHAT HAPPENED?
{
  const P = sidePanel('ph2', 'batting', { x: 610, y0: 150, y1: 760, fx: 0.42, fy: 0.36, seed: 11 });
  let s = chrome2(2) + P.svg;
  const hb = display(['What', [{ t: 'happened?', hl: true }]], M, 190, 92); s += hb.svg;
  const p1 = para([{ t: 'Marco Jansen has announced his immediate retirement from the IPL, bringing an end to his ' }, { t: 'six-season stint', hl: true, b: 1 }, { t: ' in the league.' }], M, hb.bottom + 34, 500, { size: 29 }); s += p1.svg;
  let y = Math.max(p1.bottom, 760) + 46;
  const p2 = para([{ t: 'He announced it on social media on Monday, 30 November 2026, ' }, { t: 'two weeks after Punjab Kings retained him', b: 1 }, { t: ' for IPL 2027 on a ₹7 crore contract (about US$830,000).' }], M, y, MAXW, { size: 29 }); s += p2.svg; y = p2.bottom + 34;
  const q = quoteBlock('“This is a decision I have not taken lightly.”', M, y, MAXW - 40, 40, '— Marco Jansen, statement'); s += q.svg; y = q.bottom;
  const sb = sourceBox(SRC2); s += sb.svg + cornerSignal;
  qc.push({ slide: 2, title: 'What happened', headlinePx: 92, clearance: check(2, 'copy', y + 20, sb.top), photo: 'batting' });
  slides.push(slideDoc(s, 'What happened?', false, P.dfs));
}

// ---------------------------------------------------------------- 03 — WHY DID HE LEAVE?
{
  const P = sidePanel('ph3', 'bowlT', { x: 610, y0: 150, y1: 800, fx: 0.48, fy: 0.3, seed: 31 });
  let s = chrome2(3) + P.svg;
  const hb = display(['Why did', [{ t: 'he' }, { t: 'leave?', hl: true }]], M, 190, 92); s += hb.svg;
  const p1 = para([{ t: 'Jansen said he needs to prioritise his ' }, { t: 'mental well-being', hl: true, b: 1 }, { t: ' and his ' }, { t: 'time at home,', hl: true, b: 1 }, { t: ' as balancing ' }, { t: 'international cricket', hl: true, b: 1 }, { t: ' with the IPL’s long spells away had become “increasingly challenging”.' }], M, hb.bottom + 34, 500, { size: 28 }); s += p1.svg;
  let y = Math.max(p1.bottom, 800) + 44;
  s += mono('In his words', M, y + 20, 20, { weight: 600 }); y += 42;
  const rows = [
    [{ t: '“I feel it is important to prioritise ' }, { t: 'my mental well-being', b: 1 }, { t: '.”' }],
    [{ t: 'The IPL requires “' }, { t: 'extended periods away from home', b: 1 }, { t: '.”' }],
    [{ t: 'Balancing it with international cricket had become “' }, { t: 'increasingly challenging', b: 1 }, { t: '.”' }],
  ];
  rows.forEach((body, i) => {
    s += `<rect x="${M}" y="${y + 2}" width="36" height="36" fill="${C.signal}"/>` + text('spacegrotesk-700', String(i + 1), M + 18, y + 30, 24, { anchor: 'middle' });
    const p = para(body, M + 54, y, MAXW - 54, { size: 25, lh: 34 }); s += p.svg; y = p.bottom + 12;
  });
  const sb = sourceBox('Marco Jansen’s statement, via ESPNcricinfo, 30 Nov 2026'); s += sb.svg + cornerSignal;
  qc.push({ slide: 3, title: 'Why', headlinePx: 92, clearance: check(3, 'copy', y + 10, sb.top), photo: 'bowling' });
  slides.push(slideDoc(s, 'Why did he leave?', false, P.dfs));
}

// ---------------------------------------------------------------- 04 — HIS IPL JOURNEY (no team logos: names typeset)
{
  let s = chrome2(4);
  const hb = display([[{ t: 'His' }, { t: 'IPL journey', hl: true }]], M, 190, 88); s += hb.svg;
  const p0 = para('Jansen was a familiar figure in the IPL for six seasons, representing three franchises.', M, hb.bottom + 30, MAXW, { size: 29 }); s += p0.svg;
  let y = p0.bottom + 60;
  const teams = [['MI', 'Mumbai', 'Indians', '2021', C.ink, C.ivory], ['SRH', 'Sunrisers', 'Hyderabad', '2022–2024', C.shade1, C.ink], ['PBKS', 'Punjab', 'Kings', '2025–2026', C.signal, C.ink]];
  const cw = 252, gap = (MAXW - 3 * cw) / 2, ch = 200;
  teams.forEach(([ab, n1, n2, yrs, fill, fg], i) => {
    const x = M + i * (cw + gap), rot = [-2, 1.5, -1][i];
    s += `<g transform="rotate(${rot} ${x + cw / 2} ${y + ch / 2})">` + paper([{ x, y, torn: true, amp: 9, seed: 70 + i }, { x: x + cw, y: y + 4, torn: true, amp: 8, seed: 80 + i }, { x: x + cw - 4, y: y + ch, torn: true, amp: 9, seed: 90 + i }, { x: x + 4, y: y + ch - 6, torn: true, amp: 8, seed: 100 + i }], { fill, core: 7, grain: fill === C.ink ? 'grainInk' : 'grain' }) +
      text('barlowcondensed-800', ab, x + cw / 2, y + ch / 2 + 34, fitFont('barlowcondensed-800', [ab], cw - 60, 104), { anchor: 'middle', fill: fg }) + '</g>';
    if (i < 2) { const ax = x + cw + gap / 2, ay = y + ch / 2; s += `<path d="M ${ax - 22} ${ay} L ${ax + 20} ${ay} M ${ax + 6} ${ay - 14} L ${ax + 22} ${ay} L ${ax + 6} ${ay + 14}" fill="none" stroke="${C.ink}" stroke-width="5"/>`; }
    s += text('spacegrotesk-700', n1.toUpperCase(), x + cw / 2, y + ch + 52, 26, { anchor: 'middle' }) + text('spacegrotesk-700', n2.toUpperCase(), x + cw / 2, y + ch + 84, 26, { anchor: 'middle' }) +
      mono(yrs, x + cw / 2, y + ch + 120, 21, { anchor: 'middle', weight: 600 });
  });
  y += ch + 190;
  const tiles = [['48', 'matches'], ['45', 'wickets'], ['192', 'runs']], tg = 20, tw = (MAXW - tg * 2) / 3, th = 120;
  tiles.forEach(([num, lab], i) => {
    const x = M + i * (tw + tg);
    s += `<rect x="${r1(x + 1.25)}" y="${y + 1.25}" width="${r1(tw - 2.5)}" height="${th - 2.5}" fill="${i === 1 ? C.ink : 'none'}" stroke="${C.ink}" stroke-width="2.5"/>`;
    s += text('spacegrotesk-700', num, x + 22, y + 68, 54, { fill: i === 1 ? C.signal : C.ink }) + mono(lab, x + 22, y + 101, 19, { weight: 600, fill: i === 1 ? C.ivory : C.ink });
  });
  y += th + 40;
  const pf = para([{ t: 'IPL career totals. In 2025, his first season with Punjab Kings, ' }, { t: 'he took 16 wickets', b: 1 }, { t: ' as they reached the final.' }], M, y, MAXW, { size: 26 }); s += pf.svg; y = pf.bottom;
  const sb = sourceBox('The Independent (via Yahoo Sports) · ESPNcricinfo, 30 Nov 2026'); s += sb.svg + cornerSignal;
  qc.push({ slide: 4, title: 'Journey', headlinePx: 88, clearance: check(4, 'copy', y + 14, sb.top) });
  slides.push(slideDoc(s, 'His IPL journey'));
}

// ---------------------------------------------------------------- 05 — WHAT'S NEXT?
{
  const P = sidePanel('ph5', 'mcgF', { x: 620, y0: 150, y1: 820, fx: 0.5, fy: 0.3, seed: 43 });
  let s = chrome2(5) + P.svg;
  const hb = display(['What’s', [{ t: 'next?', hl: true }]], M, 190, 92); s += hb.svg;
  const p1 = para([{ t: 'This is ' }, { t: 'not a retirement', hl: true, b: 1 }, { t: ' from international cricket.' }], M, hb.bottom + 34, 500, { size: 30 }); s += p1.svg;
  const p2 = para('He is expected to face England in South Africa’s Tests and ODIs from December.', M, p1.bottom + 20, 500, { size: 28 }); s += p2.svg;
  let y = Math.max(p2.bottom, 820) + 50;
  const q = quoteBlock('“I am fully committed to the Proteas, my teammates, and representing my country in all formats of the game.”', M, y, MAXW - 40, 36, null); s += q.svg; y = q.bottom + 26;
  const p3 = para([{ t: 'On the IPL, he left the door open: “' }, { t: 'I will reassess my options going forward.', b: 1 }, { t: '”' }], M, y, MAXW, { size: 26 }); s += p3.svg; y = p3.bottom;
  const sb = sourceBox(SRC2); s += sb.svg + cornerSignal;
  qc.push({ slide: 5, title: 'Next', headlinePx: 92, clearance: check(5, 'copy', y + 14, sb.top), photo: 'mcg' });
  slides.push(slideDoc(s, 'What’s next?', false, P.dfs));
}

// ---------------------------------------------------------------- 06 — A DECISION BEYOND CRICKET
{
  let s = chrome2(6);
  const L = ['A decision', 'beyond cricket.'], fz = fitDisplay(L, MAXW - 40, 112, true);
  const hb = display(L.map((l) => [{ t: l, hl: true }]), M + 14, 196, fz, { italic: true, lh: fz * 1.12 }); s += hb.svg;
  let y = hb.bottom + 46;
  const p1 = para([{ t: 'At 26, Marco Jansen is walking away from a ₹7 crore IPL contract. A reminder that career decisions are not just about the game, but also about ' }, { t: 'well-being', hl: true, b: 1 }, { t: ' and ' }, { t: 'time at home.', hl: true, b: 1 }], M, y, MAXW, { size: 34 }); s += p1.svg; y = p1.bottom + 24;
  const p2 = para('Top players now juggle Tests, ODIs and T20Is for their country with franchise leagues around the world. Jansen still plays one at home: the SA20, for Sunrisers Eastern Cape.', M, y, MAXW, { size: 30 }); s += p2.svg; y = p2.bottom + 34;
  s += `<rect x="${M}" y="${y}" width="120" height="6" fill="${C.signal}"/>`; y += 30;
  const ps = para([{ t: 'Sources: ', b: 1 }, { t: 'ESPNcricinfo | The Independent (via Yahoo Sports), 30 Nov 2026' }], M, y, MAXW, { size: 23, lh: 32 }); s += ps.svg; y = ps.bottom + 4;
  const pc = para([{ t: 'Photos: ', b: 1 }, { t: 'EGilham; Storm machine — Wikimedia Commons, CC BY-SA 4.0, edited' }], M, y, MAXW, { size: 23, lh: 32 }); s += pc.svg; y = pc.bottom;
  // ink footer band
  const bandTop = Math.min(1100, Math.round(y + 80));
  s += paper([{ x: -30, y: bandTop + 10, torn: true, amp: 14, seed: 61 }, { x: W + 30, y: bandTop - 8 }, { x: W + 30, y: H + 30 }, { x: -30, y: H + 30 }], { fill: C.ink, grain: 'grainInk', core: 10 });
  const mid = Math.round((bandTop + H) / 2) + 6;   // contents centred in the band
  const lg = horizontalTagline(M, mid - 34, 58, WAYS.reverse); s += `<g id="primary-logo">${lg.svg}</g>`;
  const dx = 600; s += `<rect x="${dx}" y="${mid - 58}" width="3" height="116" fill="${C.signal}"/>`;
  s += text('inter-600', 'Follow @offpagemedia', dx + 34, mid - 8, 26, { fill: C.ivory }) + text('inter-400', 'for more stories that matter.', dx + 34, mid + 30, 26, { fill: C.ivory });
  s += `<circle cx="${W - M - 26}" cy="${mid}" r="26" fill="${C.signal}"/><path d="M ${W - M - 38} ${mid} L ${W - M - 14} ${mid} M ${W - M - 24} ${mid - 11} L ${W - M - 13} ${mid} L ${W - M - 24} ${mid + 11}" fill="none" stroke="${C.ink}" stroke-width="4"/>`;
  qc.push({ slide: 6, title: 'Beyond cricket', headlinePx: fz, clearance: check(6, 'copy', y + 20, bandTop - 10) });
  slides.push(slideDoc(s, 'A decision beyond cricket'));
}

// ---------------------------------------------------------------- write + render → carousel/v2 (approved v1 and final/ untouched)
const OUT2 = join(OUT, 'v2');
for (const d of ['svg', 'png', 'mobile']) fs.mkdirSync(join(OUT2, d), { recursive: true });
const names = ['01-cover', '02-announcement', '03-reasons', '04-ipl-journey', '05-whats-next', '06-conclusion'];
const FACES = fontFaces('FONTDIR/').replace(/url\("FONTDIR\/([^"]+)"\)/g, (_, rel) =>
  `url("data:font/ttf;base64,${fs.readFileSync(join(BRAND, 'fonts', decodeURIComponent(rel))).toString('base64')}")`);
const browser = await chromium.launch();
const page = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
const MOBILE_W = 390;
const HL = () => {   // brush highlight behind every data-hl run, measured on real glyph positions
  const ns = 'http://www.w3.org/2000/svg'; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const t of document.querySelectorAll('tspan[data-hl]')) {
    const txt = t.closest('text'), n = t.getNumberOfChars(); if (!n) continue;
    const a = t.getStartPositionOfChar(0), e = t.getEndPositionOfChar(n - 1), fs = parseFloat(getComputedStyle(txt).fontSize);
    const head = (txt.getAttribute('font-family') || '').includes('Playfair');
    const x0 = a.x - fs * 0.1, x1 = e.x + fs * 0.1, top = a.y - fs * (head ? 0.78 : 0.84), bot = a.y + fs * (head ? 0.14 : 0.24);
    let d = `M ${x0} ${top}`;
    for (let x = x0; x < x1; x += 26) d += ` L ${Math.min(x + 26, x1)} ${top + (rnd() - 0.5) * fs * 0.07}`;
    for (let k = 1; k <= 4; k++) d += ` L ${x1 + rnd() * fs * 0.08} ${top + (bot - top) * k / 4}`;
    for (let x = x1; x > x0; x -= 26) d += ` L ${Math.max(x - 26, x0)} ${bot + (rnd() - 0.5) * fs * 0.07}`;
    for (let k = 3; k >= 1; k--) d += ` L ${x0 - rnd() * fs * 0.08} ${top + (bot - top) * k / 4}`;
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d + ' Z'); p.setAttribute('fill', '#F1CC3D'); p.setAttribute('class', 'highlight');
    txt.parentNode.insertBefore(p, txt);
  }
};
for (let i = 0; i < slides.length; i++) {
  const style = slides[i].match(/<style>[\s\S]*?<\/style>/)[0];
  const svg = slides[i].replace(/<\?xml[^>]*\?>/, '').replace(/<style>[\s\S]*?<\/style>/, '');
  for (const [w, dir] of [[W, 'png'], [MOBILE_W, 'mobile']]) {
    const h = Math.round(w * H / W);
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<!doctype html><html><head><style>${FACES} html,body{margin:0;background:#fff;overflow:hidden} svg{display:block;width:${w}px;height:${h}px}</style></head><body>${svg}</body></html>`, { waitUntil: 'load' });
    const bad = await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.fonts].map((f) => f.load().catch(() => null))); return [...document.fonts].filter((f) => f.status !== 'loaded').map((f) => f.family); });
    if (bad.length) throw new Error('fonts not loaded: ' + bad);
    await page.evaluate(HL);
    if (w === W) {
      const m = await page.evaluate(() => {
        const T = [...document.querySelectorAll('svg text')].filter((t) => !t.closest('[transform]'));
        const off = T.map((t) => { const b = t.getBBox(); return { s: t.textContent.slice(0, 40), x0: b.x, x1: b.x + b.width, y0: b.y, y1: b.y + b.height }; }).filter((b) => b.x0 < 62 || b.x1 > 1018 || b.y0 < 62 || b.y1 > 1288);
        const B = T.map((t) => t.getBBox()), hits = [];
        for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) {
          const ox = Math.min(B[a].x + B[a].width, B[b].x + B[b].width) - Math.max(B[a].x, B[b].x), oy = Math.min(B[a].y + B[a].height, B[b].y + B[b].height) - Math.max(B[a].y, B[b].y);
          if (T[a].parentNode === T[b].parentNode && T[a].parentNode.classList.contains('headline')) continue;
          if (ox > 2 && oy > 6) hits.push([T[a].textContent.slice(0, 30), T[b].textContent.slice(0, 30)]);
        }
        return { off, hits, min: Math.min(...T.map((t) => parseFloat(getComputedStyle(t).fontSize))), svg: document.querySelector('svg').outerHTML };
      });
      const q = qc.find((x) => x.slide === i + 1); Object.assign(q, { safeAreaViolations: m.off.length, textOverlaps: m.hits.length, minTextPx: m.min });
      if (m.off.length) { console.error(`slide ${i + 1}: text outside safe area`, m.off); process.exitCode = 1; }
      if (m.hits.length) { console.error(`slide ${i + 1}: overlapping text`, m.hits); process.exitCode = 1; }
      // post-layout SVG (highlights included); fonts linked from brand/fonts
      fs.writeFileSync(join(OUT2, 'svg', names[i] + '.svg'), '<?xml version="1.0" encoding="UTF-8"?>\n' + m.svg.replace(/^<svg([^>]*)>/, (x) => x + '\n' + style.replace(/\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/brand/g, '../../../../../../brand')));
    }
    await page.screenshot({ path: join(OUT2, dir, names[i] + '.png'), clip: { x: 0, y: 0, width: w, height: h } });
  }
}
const mw = 540, mh = 675, pad = 24;
await page.setViewportSize({ width: 3 * (mw + pad) + pad, height: 2 * (mh + pad) + pad });
await page.setContent(`<!doctype html><html><body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:${pad}px;padding:${pad}px">${names.map((n) => `<img src="data:image/png;base64,${fs.readFileSync(join(OUT2, 'png', n + '.png')).toString('base64')}" width="${mw}" height="${mh}">`).join('')}</body></html>`, { waitUntil: 'load' });
await page.screenshot({ path: join(OUT, 'offpage-now-006-jansen-contact-sheet-v2.png'), fullPage: true });
await browser.close();
fs.writeFileSync(join(OUT2, 'qc.json'), JSON.stringify(qc, null, 1));
console.log(`built ${slides.length} slides → ${OUT2}`);
console.table(qc);
