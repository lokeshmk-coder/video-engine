/*
 * OFFPAGE NOW 006 — Marco Jansen retires from the IPL. Instagram carousel, 6 slides, 4:5, 1080 x 1350.
  * v3: collage pass on top of v2 (torn figure cutouts, layered paper, stadium textures) — blend of the approved v1 with the user's reference board (Playfair display headlines, brush highlights,
 * right-hand photo panels on torn signal paper, ink footer band). Real Commons photos only; no team logos.
 *
 * Brand marks (wordmark, NOW badge, torn paper, grain, type metrics) come from the identity kit helpers,
 * exactly as the WEEKLY 001 carousel uses them. Photos: ../photos (duotone adaptations of CC BY-SA 4.0
 * Wikimedia Commons files, made by build/prep-photos.py). Every fact is in ../SOURCES.md. Do not add facts here.
 *
 *   python -I build/prep-photos.py && node build/build-carousel-v3.mjs   → carousel/v3/{svg,png,mobile}, qc.json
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

// ================================================================ v3 collage helpers
Object.assign(PH, {
  standsA: { file: 'stands-a.jpg', w: 1800, h: 502, credit: 'EGilham' },
  standsB: { file: 'stands-b.jpg', w: 1800, h: 570, credit: 'EGilham' },
  pitch: { file: 'pitch.jpg', w: 1800, h: 1118, credit: 'EGilham' },
});
/** pattern holding the photo at an exact place (x, y, width w); optional ink tint for texture use */
function photoAt(id, key, x, y, w, o = {}) {
  const p = PH[key], h = p.h * w / p.w;
  return { h, def: `<pattern id="${id}" patternUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><image href="${uri(p.file)}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" preserveAspectRatio="none"/>${o.tint ? `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${C.ink}" opacity="${o.tint}"/>` : ''}</pattern>` };
}
/** torn figure cutout: poly in 0–1 image coordinates, every edge torn, ivory fibre core + drop shadow */
function cutout(id, key, x, y, w, poly, o = {}) {
  const ph = photoAt(id, key, x, y, w), h = ph.h;
  const verts = poly.map(([u, v], i) => ({ x: x + Math.min(1, Math.max(0, u)) * w, y: y + Math.min(1, Math.max(0, v)) * h, torn: true, amp: o.amp ?? 9, seed: (o.seed ?? 5) + i * 3 }));
  return { def: ph.def, svg: paper(verts, { image: id, core: o.core ?? 11 }), h };
}
/** a torn paper sheet; verts [{x,y}] all edges torn unless {straight:true} */
const sheet = (verts, fill, o = {}) => paper(verts.map((v, i) => ({ ...v, torn: !v.straight, amp: v.amp ?? o.amp ?? 12, seed: (o.seed ?? 21) + i * 7 })), { fill, core: o.core ?? 9, grain: fill === C.ink ? 'grainInk' : 'grain', shadow: o.shadow, image: o.image });
const rot = (deg, cx, cy, inner) => `<g transform="rotate(${deg} ${r1(cx)} ${r1(cy)})">${inner}</g>`;
/** torn tape / tag: rectangle with ragged ends */
function tape(x, y, w, h, fill = C.signal, seed = 3) {
  return paper([{ x, y }, { x: x + w, y: y - 2, torn: true, amp: 5, seed }, { x: x + w + 3, y: y + h }, { x: x - 2, y: y + h + 2, torn: true, amp: 5, seed: seed + 5 }], { fill, core: 5, shadow: 'shadowSoft' });
}

// figure outlines (0–1 of each prepared photo), traced from grid overlays of hero-tall / bowling-tall / batting
const POLY = {
  hero: [[0.40, 0.07], [0.62, 0.07], [0.71, 0.16], [0.84, 0.23], [0.81, 0.33], [0.84, 0.50], [0.81, 0.75], [0.78, 1], [0.08, 1], [0.0, 0.88], [0.02, 0.58], [0.05, 0.42], [0.16, 0.36], [0.25, 0.39], [0.29, 0.31], [0.26, 0.24], [0.33, 0.18]],
  bowl: [[0.35, 0.15], [0.46, 0.16], [0.53, 0.20], [0.63, 0.23], [0.67, 0.35], [0.73, 0.44], [0.79, 0.62], [0.83, 1], [0.38, 1], [0.39, 0.80], [0.29, 0.70], [0.25, 0.58], [0.33, 0.53], [0.31, 0.47], [0.22, 0.51], [0.11, 0.49], [0.11, 0.39], [0.21, 0.35], [0.29, 0.26]],
  bat: [[0.16, 0.06], [0.37, 0.05], [0.45, 0.13], [0.45, 0.27], [0.62, 0.29], [0.66, 0.23], [0.86, 0.20], [1, 0.13], [1, 0.27], [0.92, 0.34], [0.85, 0.52], [0.80, 0.70], [0.83, 0.85], [0.77, 1], [0.21, 1], [0.17, 0.75], [0.11, 0.52], [0.09, 0.38], [0.14, 0.28], [0.13, 0.18]],
};

/** Playfair display headline; lines = [string | [{t, hl}]]; y = top of the cap line. hl spans get a torn-paper highlight after layout. */
function display(lines, x, y, fz, o = {}) {
  const lh = o.lh || fz * 1.0, wt = o.weight || 800;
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
/** largest size at which every line fits maxW (800 weight sets ~4 % wider than the 700 metrics) */
const fitDisplay = (lines, maxW, max, italic = false) => { for (let fz = max; fz > 30; fz -= 2) if (lines.every((l) => measure(italic ? 'playfair-italic-700' : 'playfair-700', lineText(l), fz) <= maxW * 0.93)) return fz; return 30; };
function chrome3(i) { return badge('now', M, 72, 30).svg + mono(`${String(i).padStart(2, '0')} / ${String(N).padStart(2, '0')}`, W - M, 100, 22, { anchor: 'end', opacity: 0.85 }); }
function kick(label, x, y, deg = -2) {   // Space Grotesk label on a torn signal tape
  const w = measure('spacegrotesk-700', label, 24, 5) + 34;
  return rot(deg, x + w / 2, y + 22, tape(x, y, w, 44) + text('spacegrotesk-700', label, x + 17, y + 31, 24, { ls: 5 }));
}
function quoteBlock(str, x, y, maxW, fz, by) {
  const words = str.split(' '), L = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure('playfair-italic-700', t, fz) > maxW * 0.93 && cur) { L.push(cur); cur = w; } else cur = t; }
  L.push(cur);
  const d = display(L.map((l) => [{ t: l, hl: true }]), x + 30, y, fz, { italic: true, weight: 700, lh: fz * 1.36 });
  const bottom = d.bottom + (by ? 44 : 0);
  return { svg: `<rect x="${x}" y="${y - 8}" width="6" height="${r1(bottom - y + 4)}" fill="${C.ink}"/>` + d.svg + (by ? mono(by, x + 30, d.bottom + 34, 20, { weight: 500 }) : ''), bottom };
}
const SRC2 = 'ESPNcricinfo · The Independent (via Yahoo Sports), 30 Nov 2026';

// ---------------------------------------------------------------- 01 — BREAKING: big portrait cutout over layered paper, stadium below
{
  const st = photoAt('st1', 'standsA', -40, 1000, 1900, { tint: 0.12 });   // wide: the batsman at the crop's right edge falls outside the slide
  const cut = cutout('ph1', 'heroT', 500, 160, 790, POLY.hero, { seed: 7, amp: 10 });
  let s = chrome3(1);
  s += `<g class="decor">${sheet([{ x: -40, y: 1060 }, { x: W + 40, y: 1020 }, { x: W + 40, y: H + 40, straight: true }, { x: -40, y: H + 40, straight: true }], C.ink, { image: 'st1', seed: 3, amp: 16 })}</g>`;
  s += `<g class="decor">${rot(-3, 900, 340, sheet([{ x: 720, y: 150 }, { x: W + 40, y: 140, straight: true }, { x: W + 40, y: 560 }, { x: 760, y: 590 }], C.ink, { seed: 9 }))}</g>`;
  s += `<g class="decor">${rot(3, 820, 640, sheet([{ x: 560, y: 240 }, { x: W + 30, y: 220, straight: true }, { x: W + 30, y: 1000 }, { x: 600, y: 1040 }], C.signal, { seed: 13, amp: 14 }))}</g>`;
  s += cut.svg;
  s += kick('BREAKING', M, 186);
  const L = ['AT JUST 26,', 'MARCO', 'JANSEN', 'WALKS', 'AWAY FROM', [{ t: 'THE IPL', hl: true }]];
  const fz = fitDisplay(L, 470, 96);
  const hb = display(L, M + 4, 266, fz, { lh: fz * 0.98 }); s += hb.svg;
  const p = para('The South African all-rounder has announced his immediate retirement from the Indian Premier League.', M, hb.bottom + 28, 430, { size: 26, lh: 36 }); s += p.svg;
  s += mono('30 Nov 2026', M, p.bottom + 34, 22, { weight: 600 });
  s += credit('heroT', W - M, 975, { anchor: 'end' });
  s += `<rect x="${W - M - 150}" y="${H - 132}" width="150" height="46" fill="${C.signal}"/>` + mono('Swipe →', W - M - 18, H - 101, 22, { anchor: 'end', weight: 600 });
  s += `<rect x="${M}" y="${H - 132}" width="${r1(measure('plexmono-500', 'NEWLANDS, CAPE TOWN · OCT 2026', 18, 2.2) + 24)}" height="40" fill="${C.ink}"/>` + mono('Newlands, Cape Town · Oct 2026', M + 12, H - 106, 18, { fill: C.ivory });
  qc.push({ slide: 1, title: 'Breaking', headlinePx: fz, clearance: check(1, 'copy', p.bottom + 34, 1000), photo: 'hero cutout + stands' });
  slides.push(slideDoc(s, 'Breaking: at just 26, Marco Jansen walks away from the IPL', false, st.def + cut.def));
}

// ---------------------------------------------------------------- 02 — WHAT HAPPENED? typography-led, pitch photo on torn ink
{
  const pi = photoAt('pi2', 'pitch', 520, 380, 760, { tint: 0.25 });
  let s = chrome3(2);
  s += `<g class="decor">${rot(4, 860, 690, sheet([{ x: 600, y: 400 }, { x: W + 50, y: 380, straight: true }, { x: W + 50, y: 1000 }, { x: 640, y: 1010 }], C.ink, { image: 'pi2', seed: 17, amp: 16 }))}</g>`;
  s += `<g class="decor">${rot(-6, 960, 380, tape(860, 360, 220, 46))}</g>`;
  s += rot(-4, 860, 925, `<rect x="690" y="880" width="${r1(measure('barlowcondensed-800', 'IMMEDIATE EFFECT', 46) + 28)}" height="64" fill="${C.ivory}"/>` + text('barlowcondensed-800', 'IMMEDIATE EFFECT', 704, 929, 46));
  const hb = display(['What', [{ t: 'happened?', hl: true }]], M + 4, 180, 124, { lh: 120 }); s += hb.svg;
  const p1 = para([{ t: 'Marco Jansen has announced his immediate retirement from the IPL, ending a ' }, { t: 'six-season stint', hl: true, b: 1 }, { t: ' in the league.' }], M, hb.bottom + 36, 500, { size: 32, lh: 45 }); s += p1.svg;
  const p2 = para([{ t: 'He posted it on social media on Monday, 30 November 2026, ' }, { t: 'two weeks after Punjab Kings retained him', b: 1 }, { t: ' for IPL 2027 on a ₹7 crore contract (about US$830,000).' }], M, p1.bottom + 24, 500, { size: 28, lh: 40 }); s += p2.svg;
  let y = Math.max(p2.bottom, 1010) + 40;
  const q = quoteBlock('“This is a decision I have not taken lightly.”', M, y, MAXW - 40, 42, '— Marco Jansen, statement'); s += q.svg; y = q.bottom;
  s += credit('pitch', W - M, 860, { anchor: 'end' });
  const sb = sourceBox(SRC2); s += sb.svg;
  qc.push({ slide: 2, title: 'What happened', headlinePx: 124, clearance: check(2, 'copy', y + 16, sb.top), photo: 'pitch' });
  slides.push(slideDoc(s, 'What happened?', false, pi.def));
}

// ---------------------------------------------------------------- 03 — WHY DID HE LEAVE? bowling cutout bursting out of stands + yellow
{
  const st = photoAt('st3', 'standsB', 430, 130, 900, { tint: 0.2 });
  const cut = cutout('ph3', 'bowlT', 470, 120, 700, POLY.bowl, { seed: 31, amp: 10 });
  let s = chrome3(3);
  s += `<g class="decor">${rot(-2, 820, 300, sheet([{ x: 520, y: 150 }, { x: W + 40, y: 130, straight: true }, { x: W + 40, y: 420 }, { x: 560, y: 450 }], C.ink, { image: 'st3', seed: 29 }))}</g>`;
  s += `<g class="decor">${rot(4, 830, 640, sheet([{ x: 600, y: 330 }, { x: W + 40, y: 300, straight: true }, { x: W + 40, y: 900 }, { x: 640, y: 940 }], C.signal, { seed: 33, amp: 14 }))}</g>`;
  s += cut.svg;
  const hb = display(['Why did', [{ t: 'he' }, { t: 'leave?', hl: true }]], M + 4, 180, 104, { lh: 104 }); s += hb.svg;
  const p1 = para([{ t: 'Jansen said he needs to prioritise his ' }, { t: 'mental well-being', hl: true, b: 1 }, { t: ' and his ' }, { t: 'time at home,', hl: true, b: 1 }, { t: ' as balancing ' }, { t: 'international cricket', hl: true, b: 1 }, { t: ' with the IPL’s long spells away had become “increasingly challenging”.' }], M, hb.bottom + 34, 470, { size: 29, lh: 42 }); s += p1.svg;
  s += credit('bowlT', W - M, 900, { anchor: 'end' });
  let y = Math.max(p1.bottom + 30, 940);
  s += text('spacegrotesk-700', 'IN HIS WORDS', M, y + 22, 22, { ls: 4 }); y += 38;
  const rows = [
    [{ t: '“I feel it is important to prioritise ' }, { t: 'my mental well-being', b: 1 }, { t: '.”' }],
    [{ t: 'The IPL requires “' }, { t: 'extended periods away from home', b: 1 }, { t: '.”' }],
    [{ t: 'Balancing it with international cricket: “' }, { t: 'increasingly challenging', b: 1 }, { t: '.”' }],
  ];
  rows.forEach((body, i) => {
    s += `<g class="decor">${sheet([{ x: M - 10, y: y - 4 }, { x: W - M + 10, y: y - 6 + i * 3 }, { x: W - M + 6, y: y + 52 }, { x: M - 8, y: y + 54 - i * 2 }], C.paperLight, { seed: 40 + i * 5, amp: 4, core: 4, shadow: 'shadowSoft' })}</g>`;
    s += `<rect x="${M + 8}" y="${y + 3}" width="34" height="34" fill="${C.signal}"/>` + text('spacegrotesk-700', String(i + 1), M + 25, y + 28, 23, { anchor: 'middle' });
    const p = para(body, M + 58, y + 6, MAXW - 70, { size: 24, lh: 32 }); s += p.svg; y += 62;
  });
  const sb = sourceBox('Marco Jansen’s statement, via ESPNcricinfo, 30 Nov 2026'); s += sb.svg;
  qc.push({ slide: 3, title: 'Why', headlinePx: 104, clearance: check(3, 'copy', y + 6, sb.top), photo: 'bowling cutout + stands' });
  slides.push(slideDoc(s, 'Why did he leave?', false, st.def + cut.def));
}

// ---------------------------------------------------------------- 04 — HIS IPL JOURNEY: batting cutout beside a torn-chip timeline
{
  const cut = cutout('ph4', 'batting', 470, 150, 640, POLY.bat, { seed: 51, amp: 9 });
  let s = chrome3(4);
  s += `<g class="decor">${rot(-3, 860, 520, sheet([{ x: 600, y: 200 }, { x: W + 40, y: 180, straight: true }, { x: W + 40, y: 860 }, { x: 640, y: 890 }], C.signal, { seed: 53, amp: 14 }))}</g>`;
  s += `<g class="decor">${rot(5, 980, 820, sheet([{ x: 860, y: 700 }, { x: W + 40, y: 690, straight: true }, { x: W + 40, y: 960 }, { x: 880, y: 980 }], C.ink, { seed: 57 }))}</g>`;
  s += cut.svg;
  s += credit('batting', W - M, 930, { anchor: 'end' });
  const hb = display(['His IPL', [{ t: 'journey', hl: true }]], M + 4, 176, 104, { lh: 102 }); s += hb.svg;
  const p0 = para('Six seasons. Three franchises.', M, hb.bottom + 24, 420, { size: 28, lh: 38 }); s += p0.svg;
  let y = p0.bottom + 30;
  const teams = [['MI', 'Mumbai Indians', '2021', C.ink, C.ivory], ['SRH', 'Sunrisers Hyderabad', '2022–2024', C.shade1, C.ink], ['PBKS', 'Punjab Kings', '2025–2026', C.signal, C.ink]];
  const cw = 420, ch = 96;
  teams.forEach(([ab, name, yrs, fill, fg], i) => {
    const deg = [-1.5, 1, -1][i];
    s += rot(deg, M + cw / 2, y + ch / 2, sheet([{ x: M - 6, y }, { x: M + cw, y: y + 3 }, { x: M + cw - 3, y: y + ch }, { x: M - 3, y: y + ch - 4 }], fill, { seed: 70 + i * 9, amp: 7, core: 6, shadow: 'shadowSoft' }) +
      text('barlowcondensed-800', ab, M + 16, y + 66, 56, { fill: fg }) +
      text('spacegrotesk-700', name.toUpperCase(), M + 150, y + 44, fitFont('spacegrotesk-700', [name.toUpperCase()], cw - 170, 22), { fill: fg }) +
      mono(yrs, M + 150, y + 76, 19, { weight: 600, fill: fg }));
    y += ch;
    if (i < 2) { s += `<path d="M ${M + 46} ${y + 4} L ${M + 46} ${y + 28} M ${M + 36} ${y + 18} L ${M + 46} ${y + 30} L ${M + 56} ${y + 18}" fill="none" stroke="${C.ink}" stroke-width="4"/>`; y += 34; }
  });
  y = Math.max(y + 40, 990);
  const tiles = [['48', 'matches'], ['45', 'wickets'], ['192', 'runs']], tg = 22, tw = (MAXW - tg * 2) / 3, th = 104;
  tiles.forEach(([num, lab], i) => {
    const x = M + i * (tw + tg), deg = [1, -1.2, 0.8][i], dark = i === 1;
    s += rot(deg, x + tw / 2, y + th / 2, sheet([{ x, y }, { x: x + tw, y: y + 2 }, { x: x + tw - 2, y: y + th }, { x: x + 2, y: y + th - 2 }], dark ? C.ink : C.paperLight, { seed: 90 + i * 4, amp: 5, core: 5, shadow: 'shadowSoft' }) +
      text('spacegrotesk-700', num, x + 20, y + 62, 52, { fill: dark ? C.signal : C.ink }) + mono(lab, x + 20, y + 90, 18, { weight: 600, fill: dark ? C.ivory : C.ink }));
  });
  y += th + 24;
  const pf = para([{ t: 'IPL career totals. In 2025, his first Punjab Kings season, ' }, { t: 'he took 16 wickets', b: 1 }, { t: ' as they reached the final.' }], M, y, MAXW, { size: 23, lh: 32 }); s += pf.svg; y = pf.bottom;
  const sb = sourceBox('The Independent (via Yahoo Sports) · ESPNcricinfo, 30 Nov 2026'); s += sb.svg;
  qc.push({ slide: 4, title: 'Journey', headlinePx: 104, clearance: check(4, 'copy', y + 10, sb.top), photo: 'batting cutout' });
  slides.push(slideDoc(s, 'His IPL journey', false, cut.def));
}

// ---------------------------------------------------------------- 05 — WHAT'S NEXT? MCG as a layered editorial photo card
{
  const st = photoAt('st5', 'standsA', 480, 150, 760, { tint: 0.18 });
  const cx = 580, cy = 250, cw = 410, chh = 540, win = { x: cx + 18, y: cy + 18, w: cw - 36, h: chh - 96 };
  const ph = photoFill('ph5', 'mcgF', win, { fx: 0.5, fy: 0.3 });
  let s = chrome3(5);
  s += `<g class="decor">${rot(-3, 850, 280, sheet([{ x: 520, y: 160 }, { x: W + 40, y: 150, straight: true }, { x: W + 40, y: 400 }, { x: 540, y: 430 }], C.ink, { image: 'st5', seed: 61 }))}</g>`;
  s += `<g class="decor">${rot(-6, 800, 600, sheet([{ x: 600, y: 360 }, { x: 1010, y: 350 }, { x: 1030, y: 880 }, { x: 620, y: 900 }], C.signal, { seed: 63, amp: 13 }))}</g>`;
  s += rot(4, cx + cw / 2, cy + chh / 2, `<g filter="url(#shadow)"><rect x="${cx}" y="${cy}" width="${cw}" height="${chh}" fill="${C.paperLight}"/></g><rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" fill="url(#ph5)"/>` +
    text('playfair-italic-700', 'MCG, December 2022', cx + 22, cy + chh - 30, 26) +
    rot(-8, cx + 40, cy + 6, tape(cx - 30, cy - 14, 130, 36, C.signal, 71)) + rot(10, cx + cw - 40, cy + 4, tape(cx + cw - 100, cy - 16, 130, 36, C.signal, 73)));
  s += credit('mcgF', W - M, 860, { anchor: 'end' });
  const hb = display(['What’s', [{ t: 'next?', hl: true }]], M + 4, 180, 112, { lh: 110 }); s += hb.svg;
  const p1 = para([{ t: 'This is ' }, { t: 'not a retirement', hl: true, b: 1 }, { t: ' from international cricket.' }], M, hb.bottom + 36, 470, { size: 33, lh: 45 }); s += p1.svg;
  const p2 = para('He is expected to face England in South Africa’s Tests and ODIs from December.', M, p1.bottom + 20, 460, { size: 29, lh: 41 }); s += p2.svg;
  let y = Math.max(p2.bottom, 880) + 44;
  const q = quoteBlock('“I am fully committed to the Proteas, my teammates, and representing my country in all formats of the game.”', M, y, MAXW - 40, 36, null); s += q.svg; y = q.bottom + 22;
  const p3 = para([{ t: 'On the IPL, he left the door open: “' }, { t: 'I will reassess my options going forward.', b: 1 }, { t: '”' }], M, y, MAXW, { size: 25, lh: 34 }); s += p3.svg; y = p3.bottom;
  const sb = sourceBox(SRC2); s += sb.svg;
  qc.push({ slide: 5, title: 'Next', headlinePx: 112, clearance: check(5, 'copy', y + 12, sb.top), photo: 'mcg card + stands' });
  slides.push(slideDoc(s, 'What’s next?', false, st.def + ph));
}

// ---------------------------------------------------------------- 06 — A DECISION BEYOND CRICKET: type-led, torn pitch strip, ink footer
{
  const pi = photoAt('pi6', 'pitch', -40, 330, 1160, { tint: 0.1 });
  let s = chrome3(6);
  s += `<g class="decor">${rot(-2, 540, 560, sheet([{ x: -40, y: 470 }, { x: W + 40, y: 450 }, { x: W + 40, y: 650 }, { x: -40, y: 680 }], C.ink, { image: 'pi6', seed: 81, amp: 15 }))}</g>`;
  const L = ['A decision', 'beyond cricket.'], fz = fitDisplay(L, MAXW - 30, 118, true);
  const hb = display(L.map((l) => [{ t: l, hl: true }]), M + 14, 176, fz, { italic: true, weight: 800, lh: fz * 1.1 }); s += hb.svg;
  s += credit('pitch', W - M, 640, { anchor: 'end' });
  let y = 720;
  const p1 = para([{ t: 'At 26, Marco Jansen is walking away from a ₹7 crore IPL contract. A reminder that career decisions are not just about the game, but about ' }, { t: 'well-being', hl: true, b: 1 }, { t: ' and ' }, { t: 'time at home.', hl: true, b: 1 }], M, y, MAXW, { size: 29, lh: 42 }); s += p1.svg; y = p1.bottom + 16;
  const p2 = para('Top players juggle Tests, ODIs and T20Is for their country with franchise leagues worldwide. Jansen still plays one at home: the SA20, for Sunrisers Eastern Cape.', M, y, MAXW, { size: 25, lh: 35 }); s += p2.svg; y = p2.bottom + 22;
  s += `<rect x="${M}" y="${y}" width="110" height="6" fill="${C.signal}"/>`; y += 22;
  const ps = para([{ t: 'Sources: ', b: 1 }, { t: 'ESPNcricinfo | The Independent (via Yahoo Sports), 30 Nov 2026' }], M, y, MAXW, { size: 21, lh: 28 }); s += ps.svg; y = ps.bottom;
  const pc = para([{ t: 'Photos: ', b: 1 }, { t: 'EGilham; Storm machine — Wikimedia Commons, CC BY-SA 4.0, edited' }], M, y, MAXW, { size: 21, lh: 28 }); s += pc.svg; y = pc.bottom;
  const bandTop = Math.min(1150, Math.round(y + 50));
  s += paper([{ x: -30, y: bandTop + 10, torn: true, amp: 14, seed: 61 }, { x: W + 30, y: bandTop - 8 }, { x: W + 30, y: H + 30 }, { x: -30, y: H + 30 }], { fill: C.ink, grain: 'grainInk', core: 10 });
  const mid = Math.round((bandTop + H) / 2) + 4;
  const lg = horizontalTagline(M, mid - 30, 52, WAYS.reverse); s += `<g id="primary-logo">${lg.svg}</g>`;
  const dx = 600; s += `<rect x="${dx}" y="${mid - 52}" width="3" height="104" fill="${C.signal}"/>`;
  s += text('inter-600', 'Follow @offpagemedia', dx + 30, mid - 8, 25, { fill: C.ivory }) + text('inter-400', 'for more stories that matter.', dx + 30, mid + 28, 25, { fill: C.ivory });
  s += `<circle cx="${W - M - 26}" cy="${mid}" r="26" fill="${C.signal}"/><path d="M ${W - M - 38} ${mid} L ${W - M - 14} ${mid} M ${W - M - 24} ${mid - 11} L ${W - M - 13} ${mid} L ${W - M - 24} ${mid + 11}" fill="none" stroke="${C.ink}" stroke-width="4"/>`;
  qc.push({ slide: 6, title: 'Beyond cricket', headlinePx: fz, clearance: check(6, 'copy', y + 16, bandTop - 10), photo: 'pitch strip' });
  slides.push(slideDoc(s, 'A decision beyond cricket', false, pi.def));
}

// ---------------------------------------------------------------- write + render → carousel/v3 (v1 final/, v2 untouched)
const OUT3 = join(OUT, 'v3');
for (const d of ['svg', 'png', 'mobile']) fs.mkdirSync(join(OUT3, d), { recursive: true });
const names = ['01-cover', '02-announcement', '03-reasons', '04-ipl-journey', '05-whats-next', '06-conclusion'];
const FACES = fontFaces('FONTDIR/').replace(/url\("FONTDIR\/([^"]+)"\)/g, (_, rel) =>
  `url("data:font/ttf;base64,${fs.readFileSync(join(BRAND, 'fonts', decodeURIComponent(rel))).toString('base64')}")`);
const browser = await chromium.launch();
const page = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
const MOBILE_W = 390;
/** torn-paper highlight behind every data-hl run, measured on real glyph positions: ivory fibre core + signal face, slight tilt */
const HL = ({ signal, light }) => {
  const ns = 'http://www.w3.org/2000/svg'; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const t of document.querySelectorAll('tspan[data-hl]')) {
    const txt = t.closest('text'), n = t.getNumberOfChars(); if (!n) continue;
    const a = t.getStartPositionOfChar(0), e = t.getEndPositionOfChar(n - 1), fs = parseFloat(getComputedStyle(txt).fontSize);
    const head = (txt.getAttribute('font-family') || '').includes('Playfair');
    const x0 = a.x - fs * 0.12, x1 = e.x + fs * 0.12, top = a.y - fs * (head ? 0.8 : 0.86), bot = a.y + fs * (head ? 0.16 : 0.26);
    const pts = [];
    for (let x = x0; x < x1; x += 7) pts.push([x, top + (rnd() - 0.5) * fs * 0.07]);
    for (let k = 0; k <= 6; k++) pts.push([x1 + (rnd() - 0.3) * fs * 0.12, top + (bot - top) * k / 6]);
    for (let x = x1; x > x0; x -= 7) pts.push([x, bot + (rnd() - 0.5) * fs * 0.07]);
    for (let k = 6; k >= 0; k--) pts.push([x0 - (rnd() - 0.3) * fs * 0.12, top + (bot - top) * k / 6]);
    const d = (dx, dy) => 'M ' + pts.map(([x, y]) => `${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`).join(' L ') + ' Z';
    const g = document.createElementNS(ns, 'g'), deg = ((rnd() - 0.5) * 2.4).toFixed(2);
    g.setAttribute('transform', `rotate(${deg} ${((x0 + x1) / 2).toFixed(1)} ${((top + bot) / 2).toFixed(1)})`); g.setAttribute('class', 'highlight');
    const c = document.createElementNS(ns, 'path'); c.setAttribute('d', d(head ? 3 : 2, head ? 5 : 3)); c.setAttribute('fill', light);
    const f = document.createElementNS(ns, 'path'); f.setAttribute('d', d(0, 0)); f.setAttribute('fill', signal);
    g.append(c, f); txt.parentNode.insertBefore(g, txt);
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
    await page.evaluate(HL, { signal: C.signal, light: C.paperLight });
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
      fs.writeFileSync(join(OUT3, 'svg', names[i] + '.svg'), '<?xml version="1.0" encoding="UTF-8"?>\n' + m.svg.replace(/^<svg([^>]*)>/, (x) => x + '\n' + style.replace(/\.\.\/\.\.\/\.\.\/\.\.\/\.\.\/brand/g, '../../../../../../brand')));
    }
    await page.screenshot({ path: join(OUT3, dir, names[i] + '.png'), clip: { x: 0, y: 0, width: w, height: h } });
  }
}
const mw = 540, mh = 675, pad = 24;
await page.setViewportSize({ width: 3 * (mw + pad) + pad, height: 2 * (mh + pad) + pad });
await page.setContent(`<!doctype html><html><body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:${pad}px;padding:${pad}px">${names.map((n) => `<img src="data:image/png;base64,${fs.readFileSync(join(OUT3, 'png', n + '.png')).toString('base64')}" width="${mw}" height="${mh}">`).join('')}</body></html>`, { waitUntil: 'load' });
await page.screenshot({ path: join(OUT, 'offpage-now-006-jansen-contact-sheet-v3.png'), fullPage: true });
await browser.close();
fs.writeFileSync(join(OUT3, 'qc.json'), JSON.stringify(qc, null, 1));
console.log(`built ${slides.length} slides → ${OUT3}`);
console.table(qc);
