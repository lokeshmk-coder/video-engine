/*
 * OFFPAGE NOW 006 — Marco Jansen retires from the IPL. Instagram carousel, 6 slides, 4:5, 1080 x 1350.
 *
 * Brand marks (wordmark, NOW badge, torn paper, grain, type metrics) come from the identity kit helpers,
 * exactly as the WEEKLY 001 carousel uses them. Photos: ../photos (duotone adaptations of CC BY-SA 4.0
 * Wikimedia Commons files, made by build/prep-photos.py). Every fact is in ../SOURCES.md. Do not add facts here.
 *
 *   python -I build/prep-photos.py && node build/build-carousel.mjs   → carousel/svg, carousel/png, carousel/mobile, qc.json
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
      if (glue && words.length) words.at(-1).push({ t: tok, b: !!p.b }); else words.push([{ t: tok, b: !!p.b }]);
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
const richSvg = (lines, x, y, size, lh, fill) => lines.map((ln, i) => `<text x="${x}" y="${r1(y + i * lh)}" font-family="Inter" font-size="${size}" fill="${fill}">` +
  ln.map((w, j) => w.map((f, k) => `<tspan font-weight="${f.b ? 600 : 400}">${j && !k ? ' ' : ''}${esc(f.t)}</tspan>`).join('')).join('') + '</text>').join('\n');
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

// ---------------------------------------------------------------- 01 — BREAKING (cover)
{
  const box = { x: -40, y: 170, w: W + 80, h: 700 };
  const dfs = photoFill('ph1', 'hero', box, { fx: 0.55, fy: 0.42 });
  let s = chrome(1);
  s += paper([{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y }, { x: box.x + box.w, y: 808, torn: true, amp: 16, seed: 7 }, { x: box.x, y: 842 }], { image: 'ph1', core: 10 });
  s += credit('hero', W - M, 782, { anchor: 'end' });
  // BREAKING tab: torn signal strip across the photo's lower edge
  const bw = measure('barlowcondensed-800', 'BREAKING', 64) + 56;
  s += `<g transform="rotate(-2.5 ${M + bw / 2} 820)">${paper([{ x: M - 12, y: 782 }, { x: M + bw, y: 776, torn: true, amp: 7, seed: 19 }, { x: M + bw + 6, y: 858 }, { x: M - 8, y: 864, torn: true, amp: 6, seed: 23 }], { fill: C.signal, core: 6 })}` +
    text('barlowcondensed-800', 'BREAKING', M + 22, 843, 64, { ls: 2 }) + '</g>';
  const hb = headBlock('MARCO JANSEN WALKS AWAY FROM THE IPL AT 26.', 900, { max: 92, min: 72, lines: 3, style: 'barlowcondensed-800', hlLast: 'AT 26.' });
  s += hb.svg;
  const sub = mono('South Africa all-rounder · 30 Nov 2026', M, hb.bottom + 46, 22, { weight: 600 });
  s += sub + mono('Swipe →', W - M, H - 92, 22, { anchor: 'end', weight: 600 }) + cornerSignal;
  const clear = check(1, 'headline', hb.bottom + 46, H - 130);
  qc.push({ slide: 1, title: 'Breaking', headlinePx: hb.fz, clearance: clear, photo: 'hero' });
  slides.push(slideDoc(s, 'Breaking: Marco Jansen walks away from the IPL at 26', false, dfs));
}

// ---------------------------------------------------------------- 02 — WHAT HAPPENED?
{
  let s = chrome(2);
  const k = kicker('What happened?', 196); s += k.svg;
  const hb = headBlock('He quit the IPL with immediate effect.', k.bottom + 34, { max: 70 }); s += hb.svg;
  let y = hb.bottom + 36;
  const p1 = para([{ t: 'On Monday, 30 November 2026, ' }, { t: 'Marco Jansen announced on social media', b: 1 }, { t: ' that he is retiring from the Indian Premier League, starting now.' }], M, y, MAXW); s += p1.svg; y = p1.bottom + 22;
  const p2 = para([{ t: 'It came ' }, { t: 'two weeks after Punjab Kings retained him', b: 1 }, { t: ' for IPL 2027, on a contract worth ₹7 crore (about US$830,000).' }], M, y, MAXW); s += p2.svg; y = p2.bottom + 44;
  s += `<rect x="${M}" y="${y}" width="6" height="150" fill="${C.ink}"/>`;
  const q = quote('“This is a decision I have not taken lightly.”', M + 24, y + 10, MAXW - 40, 46); s += q.svg;
  s += mono('— Marco Jansen, statement', M + 30, q.bottom + 40, 20, { weight: 500 }); y = q.bottom + 84;
  const facts = [['26', 'age'], ['6', 'IPL seasons'], ['₹7 cr', '2027 contract']], gap = 20, tw = (MAXW - gap * 2) / 3, th = 126;
  facts.forEach(([num, lab], i) => {
    const x = M + i * (tw + gap);
    s += `<rect x="${r1(x + 1.25)}" y="${y + 1.25}" width="${r1(tw - 2.5)}" height="${th - 2.5}" fill="${i === 2 ? C.ink : 'none'}" stroke="${C.ink}" stroke-width="2.5"/>`;
    s += text('spacegrotesk-700', num, x + 22, y + 70, 54, { fill: i === 2 ? C.signal : C.ink }) + mono(lab, x + 22, y + 104, 18, { weight: 600, fill: i === 2 ? C.ivory : C.ink });
  });
  y += th;
  const sb = sourceBox(SRC_BOTH); s += sb.svg + cornerSignal;
  qc.push({ slide: 2, title: 'What happened', headlinePx: hb.fz, clearance: check(2, 'copy', y + 20, sb.top) });
  slides.push(slideDoc(s, 'What happened?'));
}

// ---------------------------------------------------------------- 03 — WHY DID HE LEAVE?
{
  const box = { x: -40, y: 170, w: W + 80, h: 400 };
  const dfs = photoFill('ph3', 'bowling', box, { fx: 0.5, fy: 0.3 });
  let s = chrome(3);
  s += paper([{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y }, { x: box.x + box.w, y: 540, torn: true, amp: 14, seed: 31 }, { x: box.x, y: 566 }], { image: 'ph3', core: 10 });
  s += credit('bowling', W - M, 520, { anchor: 'end' });
  const k = kicker('Why did he leave?', 600); s += k.svg;
  const hb = headBlock('In his words: three reasons.', k.bottom + 24, { max: 56 }); s += hb.svg;
  let y = hb.bottom + 26;
  const rows = [
    ['Mental well-being', [{ t: '“I feel it is important to prioritise ' }, { t: 'my mental well-being', b: 1 }, { t: '.”' }]],
    ['Time at home', [{ t: 'The IPL requires “' }, { t: 'extended periods away from home', b: 1 }, { t: '.”' }]],
    ['International cricket', [{ t: 'Balancing it with the demands of playing for South Africa had become “' }, { t: 'increasingly challenging', b: 1 }, { t: '.”' }]],
  ];
  rows.forEach(([lab, body], i) => {
    s += `<rect x="${M}" y="${y}" width="44" height="44" fill="${C.signal}"/>` + text('spacegrotesk-700', String(i + 1), M + 22, y + 34, 30, { anchor: 'middle' });
    s += text('spacegrotesk-700', lab, M + 66, y + 33, 34);
    const p = para(body, M + 66, y + 50, MAXW - 66, { size: 28 }); s += p.svg; y = p.bottom + 20;
  });
  const sb = sourceBox('Marco Jansen’s statement, via ' + SRC_ESPN); s += sb.svg + cornerSignal;
  qc.push({ slide: 3, title: 'Why', headlinePx: hb.fz, clearance: check(3, 'copy', y, sb.top - 12), photo: 'bowling' });
  slides.push(slideDoc(s, 'Why did he leave?', false, dfs));
}

// ---------------------------------------------------------------- 04 — HIS IPL JOURNEY
{
  const px = 640, py = 196, pw = 470, ph = 560;
  const dfs = photoFill('ph4', 'batting', { x: px, y: py, w: pw, h: ph }, { fx: 0.42, fy: 0.36 });
  let s = chrome(4);
  s += `<g transform="rotate(2 ${px + pw / 2} ${py + ph / 2})">` + paper([{ x: px, y: py, torn: true, amp: 9, seed: 5 }, { x: px + pw, y: py - 6 }, { x: px + pw, y: py + ph }, { x: px - 6, y: py + ph + 8, torn: true, amp: 10, seed: 13 }], { image: 'ph4', core: 9 }) + '</g>';
  s += credit('batting', W - M, py + ph - 26, { anchor: 'end' });
  const k = kicker('His IPL journey', 196); s += k.svg;
  const hb = { ...headline('spacegrotesk-700', ['Six seasons.', 'Three teams.'], M, k.bottom + 30, 62, { lineHeight: 70 }), fz: 62 }; s += hb.svg;
  let y = Math.max(hb.bottom + 34, 470);
  const teams = [['Mumbai Indians', '2021', false], ['Sunrisers Hyderabad', '2022–2024', false], ['Punjab Kings', '2025–2026', true]];
  const cw = 540, ch = 92;
  teams.forEach(([name, yrs, last], i) => {
    s += `<rect x="${M + 1.25}" y="${y + 1.25}" width="${cw - 2.5}" height="${ch - 2.5}" fill="${last ? C.signal : C.ivory}" stroke="${C.ink}" stroke-width="2.5"/>`;
    s += text('spacegrotesk-700', name, M + 22, y + 44, fitFont('spacegrotesk-700', [name], cw - 44, 34));
    s += mono(yrs, M + 22, y + 76, 20, { weight: 600 });
    y += ch;
    if (i < 2) { s += `<path d="M ${M + 40} ${y + 6} L ${M + 40} ${y + 30} M ${M + 30} ${y + 20} L ${M + 40} ${y + 32} L ${M + 50} ${y + 20}" fill="none" stroke="${C.ink}" stroke-width="3.5"/>`; y += 38; }
  });
  y += 40;
  const tiles = [['48', 'matches'], ['45', 'wickets'], ['192', 'runs']], gap = 20, tw = (MAXW - gap * 2) / 3, th = 126;
  tiles.forEach(([num, lab], i) => {
    const x = M + i * (tw + gap);
    s += `<rect x="${r1(x + 1.25)}" y="${y + 1.25}" width="${r1(tw - 2.5)}" height="${th - 2.5}" fill="${i === 1 ? C.ink : 'none'}" stroke="${C.ink}" stroke-width="2.5"/>`;
    s += text('spacegrotesk-700', num, x + 22, y + 72, 56, { fill: i === 1 ? C.signal : C.ink }) + mono(lab, x + 22, y + 106, 20, { weight: 600, fill: i === 1 ? C.ivory : C.ink });
  });
  y += th + 18;
  s += mono('IPL career totals · 2021–2026', M, y + 18, 18, { weight: 400, opacity: 0.8 }); y += 48;
  const pf = para([{ t: 'In 2025, his first season with Punjab Kings, ' }, { t: 'he took 16 wickets', b: 1 }, { t: ' as they reached the IPL final.' }], M, y, MAXW, { size: 28 }); s += pf.svg; y = pf.bottom;
  const sb = sourceBox('The Independent (via Yahoo Sports) · ESPNcricinfo, 30 Nov 2026'); s += sb.svg + cornerSignal;
  qc.push({ slide: 4, title: 'Journey', headlinePx: hb.fz, clearance: check(4, 'copy', y + 14, sb.top), photo: 'batting' });
  slides.push(slideDoc(s, 'His IPL journey', false, dfs));
}

// ---------------------------------------------------------------- 05 — WHAT'S NEXT?
{
  const px = 640, py = 214, pw = 380, ph = 360;
  const dfs = photoFill('ph5', 'mcg', { x: px + 16, y: py + 16, w: pw - 32, h: ph - 70 }, { fx: 0.5, fy: 0.36 });
  let s = chrome(5);
  // instant-print frame: ivory border, photo window, tilted
  s += `<g transform="rotate(-3 ${px + pw / 2} ${py + ph / 2})" filter="url(#shadow)"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${C.paperLight}"/>` +
    `<rect x="${px + 16}" y="${py + 16}" width="${pw - 32}" height="${ph - 70}" fill="url(#ph5)"/>` + mono('MCG · Dec 2022', px + 18, py + ph - 20, 18, { weight: 600 }) + '</g>';
  s += credit('mcg', W - M, py + ph + 44, { anchor: 'end' });
  const k = kicker('What’s next?', 196); s += k.svg;
  const hb = headBlock('Out of the IPL. Not out of cricket.', k.bottom + 30, { max: 60, maxW: 540, lines: 4 }); s += hb.svg;
  let y = Math.max(hb.bottom, py + ph + 70) + 34;
  const p1 = para([{ t: 'Jansen is ' }, { t: 'not retiring from international cricket.', b: 1 }, { t: ' He is expected to face England in South Africa’s Tests and ODIs from December.' }], M, y, MAXW); s += p1.svg; y = p1.bottom + 34;
  s += `<rect x="${M}" y="${y}" width="6" height="190" fill="${C.ink}"/>`;
  const q = quote('“I am fully committed to the Proteas, my teammates, and representing my country in all formats of the game.”', M + 24, y + 8, MAXW - 40, 38); s += q.svg; y = q.bottom + 22;
  const p2 = para([{ t: 'On the IPL, he left the door open: “' }, { t: 'I will reassess my options going forward.', b: 1 }, { t: '”' }], M + 24, y, MAXW - 24, { size: 28 }); s += p2.svg; y = p2.bottom;
  const sb = sourceBox(SRC_BOTH); s += sb.svg + cornerSignal;
  qc.push({ slide: 5, title: 'Next', headlinePx: hb.fz, clearance: check(5, 'copy', y + 14, sb.top), photo: 'mcg' });
  slides.push(slideDoc(s, 'What’s next?', false, dfs));
}

// ---------------------------------------------------------------- 06 — A DECISION BEYOND CRICKET (ink)
{
  let s = chrome(6, true);
  const k = kicker('A decision beyond cricket', 196); s += k.svg;
  const hb = headBlock('At 26, he put his well-being ahead of a ₹7 crore contract.', k.bottom + 30, { max: 62, fill: C.ivory }); s += hb.svg;
  let y = hb.bottom + 34;
  const p1 = para([{ t: 'Top players now juggle Tests, ODIs and T20Is for their country with franchise leagues around the world. Jansen named the cost: ' }, { t: 'time away from home and his mental well-being.', b: 1 }], M, y, MAXW, { size: 30, fill: C.ivory }); s += p1.svg; y = p1.bottom + 18;
  const p2 = para([{ t: 'He still plays franchise cricket at home, for ' }, { t: 'Sunrisers Eastern Cape in the SA20.', b: 1 }], M, y, MAXW, { size: 30, fill: C.ivory }); s += p2.svg; y = p2.bottom + 30;
  s += `<rect x="${M}" y="${y}" width="${MAXW}" height="2" fill="${C.ivory}" opacity="0.35"/>`; y += 26;
  s += mono('Sources', M, y + 20, 20, { weight: 600, fill: C.signal }); y += 34;
  for (const l of ['ESPNcricinfo — “Marco Jansen retires from IPL at the age of 26”, 30 Nov 2026', 'The Independent, via Yahoo Sports — “South Africa star Marco Jansen retires from IPL”, 30 Nov 2026', 'Photos: EGilham; Storm machine — Wikimedia Commons, CC BY-SA 4.0, edited']) {
    const p = para(l, M, y, MAXW, { size: 21, lh: 29, fill: C.ivory }); s += p.svg; y = p.bottom + 6;
  }
  const lg = horizontalTagline(M, H - 220, 58, WAYS.reverse);
  s += `<g id="primary-logo">${lg.svg}</g>` + mono(IDENT.handle, W - M, H - 108, 22, { anchor: 'end', weight: 600, fill: C.signal });
  qc.push({ slide: 6, title: 'Beyond cricket', headlinePx: hb.fz, clearance: check(6, 'copy', y + 20, H - 250) });
  slides.push(slideDoc(s, 'A decision beyond cricket', true));
}

// ---------------------------------------------------------------- write + render (same QC as WEEKLY 001)
for (const d of ['svg', 'png', 'mobile']) fs.mkdirSync(join(OUT, d), { recursive: true });
const names = slides.map((_, i) => `offpage-now-006-jansen-${String(i + 1).padStart(2, '0')}`);
slides.forEach((svg, i) => fs.writeFileSync(join(OUT, 'svg', names[i] + '.svg'), svg));
const FACES = fontFaces('FONTDIR/').replace(/url\("FONTDIR\/([^"]+)"\)/g, (_, rel) =>
  `url("data:font/ttf;base64,${fs.readFileSync(join(BRAND, 'fonts', decodeURIComponent(rel))).toString('base64')}")`);
const browser = await chromium.launch();
const page = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
const MOBILE_W = 390;
for (let i = 0; i < slides.length; i++) {
  const svg = slides[i].replace(/<\?xml[^>]*\?>/, '').replace(/<style>[\s\S]*?<\/style>/, '');
  for (const [w, dir] of [[W, 'png'], [MOBILE_W, 'mobile']]) {
    const h = Math.round(w * H / W);
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<!doctype html><html><head><style>${FACES} html,body{margin:0;background:#fff;overflow:hidden} svg{display:block;width:${w}px;height:${h}px}</style></head><body>${svg}</body></html>`, { waitUntil: 'load' });
    const bad = await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.fonts].map((f) => f.load().catch(() => null))); return [...document.fonts].filter((f) => f.status !== 'loaded').map((f) => f.family); });
    if (bad.length) throw new Error('fonts not loaded: ' + bad);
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
        return { off, hits, min: Math.min(...T.map((t) => parseFloat(getComputedStyle(t).fontSize))) };
      });
      const q = qc.find((x) => x.slide === i + 1); Object.assign(q, { safeAreaViolations: m.off.length, textOverlaps: m.hits.length, minTextPx: m.min });
      if (m.off.length) { console.error(`slide ${i + 1}: text outside safe area`, m.off); process.exitCode = 1; }
      if (m.hits.length) { console.error(`slide ${i + 1}: overlapping text`, m.hits); process.exitCode = 1; }
    }
    await page.screenshot({ path: join(OUT, dir, names[i] + '.png'), clip: { x: 0, y: 0, width: w, height: h } });
  }
}
const mw = MOBILE_W, mh = Math.round(MOBILE_W * H / W), pad = 16, cols = 3;
await page.setViewportSize({ width: cols * (mw + pad) + pad, height: 2 * (mh + pad) + pad });
await page.setContent(`<!doctype html><html><body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:${pad}px;padding:${pad}px">${names.map((n) => `<img src="data:image/png;base64,${fs.readFileSync(join(OUT, 'mobile', n + '.png')).toString('base64')}" width="${mw}" height="${mh}">`).join('')}</body></html>`, { waitUntil: 'load' });
await page.screenshot({ path: join(OUT, 'offpage-now-006-jansen-contact-sheet.png'), fullPage: true });
await browser.close();
fs.writeFileSync(join(OUT, 'qc.json'), JSON.stringify(qc, null, 1));
console.log(`built ${slides.length} slides → ${OUT}`);
console.table(qc);
