/*
 * OFFPAGE WEEKLY 001 — carousel build (13 slides, 4:5, 1080 x 1350).
 *
 * Uses the identity kit's own helpers (wordmark, WEEKLY badge, torn paper, grain, type metrics),
 * so the brand marks are placed exactly as in the approved templates:
 *   cover  ← editorial/svg/offpage-weekly-cover-4x5.svg  (weeklyCover in _source/build-templates.mjs)
 *   slides ← social/svg/offpage-ig-carousel-slide-4x5.svg (carouselSlide)
 * All slide copy is verbatim from ../manuscript.md (Rev 3). Do not add facts here.
 *
 *   node build/build-carousel.mjs            → carousel/svg, carousel/png, carousel/mobile, qc.json
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const EP = join(HERE, '..');
const KITSRC = join(EP, '../../../brand/identity-kit/_source');
const { C, IDENT, wordmark, headline, text, measure, paper, defs, svgDoc, outlineText, fitFont, fontFaces, BRAND } = await import('file://' + join(KITSRC, 'lib.mjs').replace(/\\/g, '/'));
const { badge, horizontalTagline, WAYS } = await import('file://' + join(KITSRC, 'build-logos.mjs').replace(/\\/g, '/'));
const { chromium } = await import('file://' + join(EP, '../../../tools/lib/common.mjs').replace(/\\/g, '/'));

const W = 1080, H = 1350, M = 64, MAXW = W - 2 * M, N = 13;
const OUT = join(EP, 'carousel');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r1 = (n) => +n.toFixed(1);
const qc = [];   // per-slide measurements for the QC report

// ---------------------------------------------------------------- shared pieces (as in the kit templates)
const bgIvory = `<rect width="${W}" height="${H}" fill="${C.ivory}"/><rect width="${W}" height="${H}" fill="${C.ivory}" filter="url(#grain)"/>`;
const bgInk = `<rect width="${W}" height="${H}" fill="${C.ink}"/><rect width="${W}" height="${H}" fill="${C.ink}" filter="url(#grainInk)"/>`;
const mono = (s, x, y, size, o = {}) => text(o.weight === 600 ? 'plexmono-600' : o.weight === 400 ? 'plexmono-400' : 'plexmono-500', s.toUpperCase(), x, y, size, { ls: o.ls ?? size * 0.12, ...o });
const cornerSignal = `<g class="decor">${paper([{ x: W - 150, y: H + 30 }, { x: W - 110, y: H - 50, torn: true, amp: 10, seed: 41 }, { x: W + 30, y: H - 110 }, { x: W + 30, y: H + 30 }], { fill: C.signal, core: 8 })}</g>`;

/** geographic label: shape (not colour) distinguishes the four labels; returns {svg, w} */
function geoLabel(kind, x, y, size = 22) {
  const h = size * 2, pad = size * 0.65, ls = size * 0.12, tw = (s) => measure('plexmono-600', s, size, ls);
  const t = (s, tx, fill) => `<text x="${r1(tx)}" y="${r1(y + h / 2 + size * 0.36)}" font-family="IBM Plex Mono" font-weight="600" font-size="${size}" letter-spacing="${r1(ls)}" fill="${fill}">${esc(s)}</text>`;
  if (kind === 'INDIA') { const w = tw('INDIA') + pad * 2; return { w, svg: `<rect x="${x}" y="${y}" width="${r1(w)}" height="${h}" fill="${C.ink}"/>${t('INDIA', x + pad, C.ivory)}` }; }
  if (kind === 'GLOBAL') { const w = tw('GLOBAL') + pad * 2; return { w, svg: `<rect x="${x + 1.25}" y="${y + 1.25}" width="${r1(w - 2.5)}" height="${h - 2.5}" fill="none" stroke="${C.ink}" stroke-width="2.5"/>${t('GLOBAL', x + pad, C.ink)}` }; }
  if (kind === 'INDIA × WORLD') {   // INDIA solid + × WORLD outline: the hybrid label
    const w1 = tw('INDIA') + pad * 2, w2 = tw('× WORLD') + pad * 2;
    return { w: w1 + w2, svg: `<rect x="${x}" y="${y}" width="${r1(w1)}" height="${h}" fill="${C.ink}"/>${t('INDIA', x + pad, C.ivory)}<rect x="${r1(x + w1)}" y="${y + 1.25}" width="${r1(w2 - 1.25)}" height="${h - 2.5}" fill="none" stroke="${C.ink}" stroke-width="2.5"/>${t('× WORLD', x + w1 + pad, C.ink)}` };
  }
  throw new Error(kind);
}

/** rich paragraph: segs = string | [{t, b}] ; wraps on word boundaries with brand metrics */
function richLines(segs, size, maxW) {
  const parts = typeof segs === 'string' ? [{ t: segs }] : segs;
  const words = [];
  for (const p of parts) p.t.split(/(\s+)/).filter((w) => w && !/^\s+$/.test(w)).forEach((w, i, a) => words.push({ t: w, b: !!p.b, joinPrev: i === 0 && !/^\s/.test(p.t) && words.length > 0 && !/\s$/.test(parts[parts.indexOf(p) - 1]?.t || ' ') }));
  // 6 % safety: Chromium sets Inter (variable, optical size auto) slightly wider than the kit's static metrics
  maxW *= 0.94;
  const wW = (w) => measure(w.b ? 'inter-600' : 'inter-400', w.t, size), sp = measure('inter-400', ' ', size);
  const lines = []; let cur = [], cw = 0;
  for (const w of words) {
    const add = (cur.length && !w.joinPrev ? sp : 0) + wW(w);
    if (cur.length && cw + add > maxW) { lines.push(cur); cur = [w]; cw = wW(w); w.joinPrev = false; } else { cur.push(w); cw += add; }
  }
  if (cur.length) lines.push(cur);
  return lines;
}
function richSvg(lines, x, y, size, lh, fill) {
  return lines.map((ln, i) => `<text x="${x}" y="${r1(y + i * lh)}" font-family="Inter" font-size="${size}" fill="${fill}">` +
    ln.map((w, j) => `<tspan font-weight="${w.b ? 600 : 400}">${j && !w.joinPrev ? ' ' : ''}${esc(w.t)}</tspan>`).join('') + '</text>').join('\n');
}

/** flow layout for content slides */
function flow(y0, o = {}) {
  const size = o.size || 30, lh = o.lh || Math.round(size * 1.44), fill = o.fill || C.ink;
  let y = y0; const out = [];
  const api = {
    get y() { return y; }, set y(v) { y = v; }, out, size,
    sec(label, o2 = {}) { y += o2.before ?? 30; out.push(mono(label, M, y + 22, 22, { weight: 600, fill: o2.fill || fill })); y += 22 + 20; return api; },
    p(segs, o2 = {}) { const L = richLines(segs, size, (o2.maxW || MAXW) - (o2.indent || 0)); out.push(richSvg(L, M + (o2.indent || 0), y + size * 0.8, size, lh, o2.fill || fill)); y += L.length * lh + (o2.after ?? 16); return api; },
    bullets(items, o2 = {}) {
      items.forEach((it, i) => {
        const marker = o2.numbered ? `<text x="${M}" y="${r1(y + size * 0.8)}" font-family="IBM Plex Mono" font-weight="600" font-size="${size * 0.8}" fill="${fill}">${i + 1}.</text>` : `<rect x="${M + 2}" y="${r1(y + size * 0.32)}" width="${size * 0.32}" height="${size * 0.32}" fill="${fill}"/>`;
        out.push(marker); api.p(it, { indent: 36, after: 10 });
      });
      y += 6; return api;
    },
    pull(str, o2 = {}) {   // Playfair italic pull line on a signal block (template "pull line"); ink text on yellow only
      const fz = Math.min(o2.size || 46, fitFont('playfair-italic-700', [str], MAXW - 20, 46));
      const hl = headline('playfair-italic-700', [[{ t: str, hl: C.signal }]], M + 8, y, fz, { lineHeight: fz * 1.2, fill: C.ink });
      out.push(hl.svg); y = hl.bottom + 34; return api;
    },
    raw(svg, h) { out.push(svg); y += h; return api; },
  };
  return api;
}

/** source label box (template style), may wrap to two lines; returns {svg, top} */
function sourceBox(src, dark = false) {
  const size = 24, ls = 1.2, maxTW = MAXW - 40;
  const words = ('SOURCE: ' + src).split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure('plexmono-400', t, size, ls) > maxTW && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur);
  const lh = 34, bh = lines.length * lh + 22, bw = Math.max(...lines.map((l) => measure('plexmono-400', l, size, ls))) + 40;
  const bottom = H - 98, top = bottom - bh;
  const fg = dark ? C.ivory : C.ink, bg = dark ? C.ink : C.ivory;
  const tl = lines.map((l, i) => {
    const txt = i === 0 ? `<tspan font-weight="600">SOURCE:</tspan><tspan font-weight="400">${esc(l.slice(7))}</tspan>` : `<tspan font-weight="400">${esc(l)}</tspan>`;
    return `<text x="${M + 20}" y="${top + 11 + lh * i + size * 0.95}" font-family="IBM Plex Mono" font-size="${size}" letter-spacing="${ls}" fill="${fg}">${txt}</text>`;
  }).join('\n');
  const handle = bw < MAXW - 300 ? mono(IDENT.handle, W - M, bottom - bh / 2 + 8, 22, { anchor: 'end', weight: 400, ls: 1, fill: fg }) : '';
  return { top, svg: `<g id="source-label"><rect x="${M}" y="${top}" width="${r1(bw)}" height="${bh}" fill="${bg}" stroke="${fg}" stroke-width="2.5"/>\n${tl}</g>\n${handle}`, size, lines: lines.length };
}

/** chrome for an ivory content slide: WEEKLY badge, page number, rule, geo label, story number */
function chrome(i, geo, story, dark = false) {
  const fg = dark ? C.ivory : C.ink;
  const b = badge('weekly', M, 72, 30, dark ? { letters: C.ivory, onDark: true } : {});
  let s = b.svg + mono(`${String(i).padStart(2, '0')} / ${N}`, W - M, 72 + 28, 22, { anchor: 'end', opacity: 0.8, fill: fg }) +
    `<rect class="decor" x="${M}" y="150" width="${MAXW}" height="3" fill="${fg}"/>`;
  if (geo) { const g = geoLabel(geo, M, 184); s += g.svg + mono(story, M + g.w + 22, 184 + 44 / 2 + 8, 22, { weight: 400, opacity: 0.85 }); }
  return s;
}

function headlineBlock(str, y, max = 62) {
  // wrap to <= 3 lines at the largest size <= max that fits
  for (let fz = max; fz >= 44; fz -= 2) {
    const words = str.split(' '), L = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure('spacegrotesk-700', t, fz) > MAXW && cur) { L.push(cur); cur = w; } else cur = t; }
    L.push(cur);
    if (L.length <= 3) { const h = headline('spacegrotesk-700', L, M, y, fz, { lineHeight: fz * 1.14 }); return { ...h, fz, lines: L.length }; }
  }
  throw new Error('headline too long: ' + str);
}

function slideDoc(body, title, dark = false) {
  // Playfair defaults to old-style figures ("15,000" reads as "15,ooo" at phone size): force lining figures
  body = body.replace(/font-family="Playfair Display"/g, 'font-family="Playfair Display" style="font-variant-numeric:lining-nums"');
  return svgDoc(W, H, defs() + '\n' + (dark ? bgInk : bgIvory) + '\n' + body, { title, fontBase: '../../../../../brand/fonts/', comment: `OFFPAGE WEEKLY 001 — ${title}` });
}

/** assemble a content slide and check that copy clears the source box */
function contentSlide(i, { geo, story, head, build, src, title }) {
  let s = chrome(i, geo, story);
  let y = 262, hb = null;
  if (head) { hb = headlineBlock(head, y); s += hb.svg; y = hb.bottom + 14; } else y = 262;
  const f = flow(y, { size: 30 });
  build(f);
  const sb = sourceBox(src);
  const clear = sb.top - f.y;
  if (clear < 24) throw new Error(`slide ${i}: copy overlaps source box by ${(24 - clear).toFixed(0)} px`);
  s += f.out.join('\n') + '\n' + sb.svg + '\n' + cornerSignal;
  qc.push({ slide: i, title, headlinePx: hb?.fz ?? null, bodyPx: f.size, sourcePx: sb.size, sourceLines: sb.lines, clearanceAboveSourcePx: Math.round(clear), bottomOfCopy: Math.round(f.y) });
  return slideDoc(s, title);
}

// ---------------------------------------------------------------- graphics (data-true; no invented values)
function splitBar(f) {   // ₹3,500 cr grant vs ₹11,500 cr credit, exact proportions
  const y = f.y + 8, h = 74, gw = MAXW * 3500 / 15000;
  const svg = `<rect x="${M}" y="${y}" width="${r1(gw)}" height="${h}" fill="${C.signal}"/>
<rect x="${r1(M + gw)}" y="${y}" width="${r1(MAXW - gw)}" height="${h}" fill="${C.ink}"/>
${text('spacegrotesk-700', '23%', M + 18, y + 50, 34, { fill: C.ink })}
${text('spacegrotesk-700', '77%', M + gw + 18, y + 50, 34, { fill: C.ivory })}
${mono('₹3,500 cr · grants', M, y + h + 36, 20, { weight: 600 })}${mono('not repaid', M, y + h + 64, 20, { weight: 400 })}
${mono('₹11,500 cr · line of credit', W - M, y + h + 36, 20, { weight: 600, anchor: 'end' })}${mono('repaid · in Indian rupees', W - M, y + h + 64, 20, { weight: 400, anchor: 'end' })}`;
  f.raw(svg, h + 92);
}
function statTiles(f, tiles) {
  const y = f.y + 6, gap = 20, tw = (MAXW - gap * (tiles.length - 1)) / tiles.length, th = 128;
  const svg = tiles.map(([num, lab], k) => {
    const x = M + k * (tw + gap), fz = Math.min(46, fitFont('spacegrotesk-700', [num], tw - 36, 46));
    return `<rect x="${r1(x + 1.25)}" y="${y + 1.25}" width="${r1(tw - 2.5)}" height="${th - 2.5}" fill="none" stroke="${C.ink}" stroke-width="2.5"/>
${k === 0 ? `<rect x="${r1(x)}" y="${y}" width="${r1(tw)}" height="10" fill="${C.signal}"/>` : ''}
${text('spacegrotesk-700', num, x + 18, y + 72, fz)}${mono(lab, x + 18, y + 108, 18, { weight: 500 })}`;
  }).join('\n');
  f.raw(svg, th + 12);
}
function timeline(f) {   // FY2026-27 … FY2033-34 : 2 set-up + 5 incentive + 1 settlement = 8 years
  const y = f.y + 8, h = 54, u = MAXW / 8;
  const seg = (x0, n, fill, label, sub, dark) => `<rect x="${r1(M + x0 * u + 1.25)}" y="${y + 1.25}" width="${r1(n * u - 2.5)}" height="${h - 2.5}" fill="${fill}" stroke="${C.ink}" stroke-width="2.5"/>
${mono(label, M + x0 * u + 12, y + 35, 18, { weight: 600, fill: dark ? C.ivory : C.ink })}${mono(sub, M + x0 * u + 2, y + h + 30, 18, { weight: 400 })}`;
  f.raw(seg(0, 2, C.ivory, 'Set-up', '2026–28') + seg(2, 5, C.signal, 'Incentives paid on sales growth', '2028–33') + seg(7, 1, C.ink, 'Settle', '2033–34', true) +
    mono('Fiscal years · 8-year scheme', M, y + h + 62, 18, { weight: 400, opacity: 0.75 }), h + 78);
}
function gauges(f) {   // daily floor as share of the requirement: 99% (from 16 Oct) → 90% (from 1 Dec)
  const y = f.y + 6, bw = MAXW - 230, h = 40, rows = [['From 16 Oct', 99, C.ink], ['From 1 Dec', 90, C.signal]];
  let svg = '';
  rows.forEach(([lab, pct, fill], k) => {
    const yy = y + k * 66;
    svg += mono(lab, M, yy + 28, 20, { weight: 600 }) +
      `<rect x="${M + 200}" y="${yy}" width="${r1(bw)}" height="${h}" fill="none" stroke="${C.ink}" stroke-width="2"/>` +
      `<rect x="${M + 200}" y="${yy}" width="${r1(bw * pct / 100)}" height="${h}" fill="${fill}"/>` +
      text('spacegrotesk-700', `${pct}%`, M + 200 + bw * pct / 100 - 16, yy + 30, 26, { anchor: 'end', fill: fill === C.ink ? C.ivory : C.ink });
  });
  svg += mono('Daily minimum, as a share of the full CRR requirement', M, y + 2 * 66 + 18, 18, { weight: 400, opacity: 0.75 });
  f.raw(svg, 2 * 66 + 34);
}
function struck(f) {   // the cover decision that was not agreed
  const y = f.y + 10, fz = 92, w = measure('spacegrotesk-700', 'ANTALYA PACT', fz);
  const svg = `${text('spacegrotesk-700', 'ANTALYA PACT', M, y + 80, fz, { fill: C.ink, opacity: 0.9 })}
<rect x="${M - 10}" y="${y + 44}" width="${r1(w + 20)}" height="12" fill="${C.ink}" transform="rotate(-2 ${M + w / 2} ${y + 50})"/>
<rect x="${M}" y="${y + 110}" width="${r1(measure('plexmono-600', 'COVER DECISION · NOT AGREED', 20, 2.4) + 28)}" height="40" fill="${C.signal}"/>
${mono('Cover decision · not agreed', M + 14, y + 137, 20, { weight: 600 })}`;
  f.raw(svg, 160);
}
function ledger(f, rows) {   // stacked boxes; the "voluntary" box is visibly different (dashed)
  for (const [label, segs, style] of rows) {
    const L = richLines(segs, f.size, MAXW - 48), lh = Math.round(f.size * 1.44), bh = 22 + 26 + 14 + L.length * lh, y = f.y;
    const dash = style === 'voluntary' ? ' stroke-dasharray="10 8"' : '';
    const tagFill = style === 'adopted' ? C.ink : style === 'phased' ? C.signal : C.ivory, tagText = style === 'adopted' ? C.ivory : C.ink;
    const tw = measure('plexmono-600', label.toUpperCase(), 18, 2.2) + 24;
    f.out.push(`<rect x="${M + 1.25}" y="${y + 1.25}" width="${MAXW - 2.5}" height="${bh - 2.5}" fill="none" stroke="${C.ink}" stroke-width="2.5"${dash}/>
<rect x="${M + 22}" y="${y + 18}" width="${r1(tw)}" height="32" fill="${tagFill}" stroke="${C.ink}" stroke-width="${style === 'adopted' || style === 'phased' ? 0 : 2}"/>
${mono(label, M + 34, y + 40, 18, { weight: 600, fill: tagText })}
${richSvg(L, M + 24, y + 22 + 26 + 14 + f.size * 0.8 + 4, f.size, lh, C.ink)}`);
    f.y = y + bh + 10;
  }
}
function grid27(f) {
  const y = f.y + 6, s = 46, g = 10, cols = 9;
  let svg = '';
  for (let k = 0; k < 27; k++) {
    const x = M + (k % cols) * (s + g), yy = y + Math.floor(k / cols) * (s + g);
    svg += k < 24 ? `<rect x="${x}" y="${yy}" width="${s}" height="${s}" fill="${C.ink}"/>` : `<rect x="${x + 1.25}" y="${yy + 1.25}" width="${s - 2.5}" height="${s - 2.5}" fill="none" stroke="${C.ink}" stroke-width="2.5"/>`;
  }
  const gx = M + cols * (s + g) + 14;
  svg += text('spacegrotesk-700', '24 / 27', gx, y + 70, 54) + mono('member states', gx, y + 108, 18, { weight: 600 }) + mono('supported · not approved', gx, y + 134, 18, { weight: 400 });
  svg += mono('Illustration · one square per EU member state', M, y + 3 * (s + g) + 20, 18, { weight: 400, opacity: 0.75 });
  f.raw(svg, 3 * (s + g) + 34);
}
function twoCards(f) {
  const y = f.y + 6, g = 20, cw = (MAXW - g) / 2, ch = 214;
  const card = (x, date, amt, line1, line2, status) => `<rect x="${r1(x + 1.25)}" y="${y + 1.25}" width="${r1(cw - 2.5)}" height="${ch - 2.5}" fill="${C.ivory}" stroke="${C.ink}" stroke-width="2.5"/>
${mono(date, x + 20, y + 38, 18, { weight: 600 })}
${text('spacegrotesk-700', amt, x + 20, y + 98, 48)}
${text('inter-400', line1, x + 20, y + 136, 22)}${text('inter-400', line2, x + 20, y + 164, 22)}
<rect x="${r1(x + 20)}" y="${y + 176}" width="${r1(measure('plexmono-600', status.toUpperCase(), 18, 2.16) + 22)}" height="30" fill="${C.ink}"/>${mono(status, x + 31, y + 197, 18, { weight: 600, fill: C.ivory })}`;
  f.raw(card(M, '30 Oct · Commission proposal', '€45 bn', 'Remaining 2027 tranche of the', 'existing €90 bn loan', 'Proposal') +
    card(M + cw + g, '18 Nov · Commission proposal', 'up to €45 bn', 'Separate additional loan', 'for 2027', 'Proposal · back in December'), ch + 36);
}

// ---------------------------------------------------------------- slides
const slides = [];

// 1 — cover (WEEKLY cover template)
{
  const cap = 250 * Math.min(1, 940 / outlineText('barlowcondensed-800', 'WEEKLY', 0, 0, 250, { tracking: 2 }).width);
  const hl = 'Announced. Approved. Deferred.', hz = Math.min(64, fitFont('playfair-italic-700', [hl], 940, 64));
  const rows = [['INDIA × WORLD', '₹15,000 crore for Nepal. Most of it is credit.', 'p. 03'], ['INDIA', 'Building the machines that build India', 'p. 05'], ['INDIA', 'The RBI eases a daily rule', 'p. 07'], ['GLOBAL', 'COP31: no deal on the big picture', 'p. 09'], ['GLOBAL', 'Europe’s Ukraine loan: 24 yes, not yet a decision', 'p. 11']];
  let list = '', y = 712;
  for (const [idx, [geo, line, pg]] of rows.entries()) {
    const g = geoLabel(geo, 110, y - 20, 18);
    const fz = Math.min(34, fitFont('playfair-700', [line], 860, 34));
    list += g.svg + mono(pg, 970, y + 8, 18, { anchor: 'end', opacity: 0.8 }) + text('playfair-700', line, 110, y + 58, fz) +
      (idx < rows.length - 1 ? `<rect class="decor" x="110" y="${y + 78}" width="860" height="2" fill="${C.ink}" opacity="0.25"/>` : '');
    y += 100;
  }
  const body = `${wordmark(70, 80, 60, { letters: C.ivory, id: 'wordmark' })}
${mono('Issue 001', W - 70, 80 + 42, 26, { anchor: 'end', fill: C.signal, weight: 600 })}
<g id="series-masthead">${outlineText('barlowcondensed-800', 'WEEKLY', 66, 170 + (250 - cap) / 2, cap, { fill: C.signal, tracking: 2 }).svg}</g>
${text('playfair-italic-700', hl, 70, 500, hz, { fill: C.ivory })}
${mono('The week, in perspective · 21–28 Nov 2026', 72, 556, 22, { fill: C.ivory, opacity: 0.85 })}
<g class="decor">${paper([{ x: 60, y: 610, torn: true, amp: 12, seed: 101 }, { x: 1020, y: 600 }, { x: 1020, y: 1212, torn: true, amp: 14, seed: 102 }, { x: 60, y: 1222 }], { fill: C.ivory, core: 10 })}</g>
${mono('In this issue · five stories', 110, 668, 22, { weight: 600 })}
${list}
<g class="decor">${paper([{ x: 500, y: H + 30 }, { x: 560, y: H - 90, torn: true, amp: 12, seed: 103 }, { x: W + 30, y: H - 160 }, { x: W + 30, y: H + 30 }], { fill: C.signal, core: 8 })}</g>
${mono(IDENT.domain, W - 70, H - 72, 24, { anchor: 'end', weight: 600 })}`;
  qc.push({ slide: 1, title: 'Cover', headlinePx: hz, bodyPx: 34, sourcePx: null, note: 'cover list lines in Playfair 700, geo labels 16 px' });
  slides.push(slideDoc(body, 'Cover', true));
}

// 2 — editor's note
{
  let s = chrome(2, null);
  const f = flow(200, { size: 32 });
  f.sec('From the editor', { before: 0 });
  const hb = headline('spacegrotesk-700', ['Welcome to the first', 'OFFPAGE WEEKLY.'], M, f.y + 6, 62, { lineHeight: 70 }); f.raw(hb.svg, hb.bottom - f.y + 30);
  f.p('This week brought a ₹15,000 crore package, an ₹11,000 crore scheme, a central-bank circular, a climate summit and an EU summit.', { after: 34 });
  f.pull('Each is a decision. Few are finished.');
  f.p('For every story we separate three things: what was decided, why it matters, and what is still open.');
  f.p('We checked every figure against its source. Where we could not verify something, we left it out.', { after: 0 });
  s += f.out.join('\n') + `\n${mono('Swipe →', W - M, H - 120, 22, { anchor: 'end', weight: 600 })}` + cornerSignal;
  qc.push({ slide: 2, title: "Editor's note", headlinePx: 62, bodyPx: 32, sourcePx: null, bottomOfCopy: Math.round(f.y), clearanceAboveSourcePx: Math.round(H - 160 - f.y) });
  slides.push(slideDoc(s, "Editor's note"));
}

// 3–4 — Story 01
const SRC1 = 'India–Nepal joint statement (PIB), 23 Nov 2026; The Wire, 24 Nov 2026';
slides.push(contentSlide(3, { title: 'Story 01 (1/2)', geo: 'INDIA × WORLD', story: 'Story 01 / 05', head: '₹15,000 crore for Nepal. Most of it is credit.', src: SRC1, build: (f) => {
  f.sec('What happened', { before: 6 });
  f.p('On 23 November in New Delhi, after talks between Prime Minister Narendra Modi and Nepal’s Prime Minister Balendra Shah, India announced a ₹15,000 crore development package for Nepal.');
  f.p('It has two parts:', { after: 10 });
  f.bullets([[{ t: '₹3,500 crore in grants', b: 1 }, { t: ' for post-disaster reconstruction and new infrastructure projects' }], [{ t: '₹11,500 crore as a line of credit', b: 1 }, { t: ', in Indian rupees, for energy-sector projects' }]]);
  splitBar(f);
} }));
slides.push(contentSlide(4, { title: 'Story 01 (2/2)', geo: 'INDIA × WORLD', story: 'Story 01 / 05', src: SRC1, build: (f) => {
  f.pull('A commitment, not a payment.');
  f.sec('Why it matters', { before: 0 });
  f.p('A grant does not have to be repaid. A line of credit is a loan facility: Nepal borrows against it for agreed projects and pays it back. About three-quarters of this package is credit.');
  f.p('In the two countries’ joint statement, Prime Minister Shah expressed appreciation for India’s assistance.');
  f.sec('What happens next');
  f.p('This is a commitment, not a payment. The specific projects and financing terms will be finalised through mutual consultations. A High-Level Monitoring Group, led by Nepal’s foreign secretary and India’s ambassador to Nepal, is to meet at least every six months.');
} }));

// 5–6 — Story 02
const SRC2 = 'PIB / Ministry of Heavy Industries, 25 Nov 2026, 3:35 PM IST; Akashvani, 25 Nov 2026';
slides.push(contentSlide(5, { title: 'Story 02 (1/2)', geo: 'INDIA', story: 'Story 02 / 05', head: 'Building the machines that build India', src: SRC2, build: (f) => {
  f.sec('What happened', { before: 6 });
  f.p('On 25 November, the Union Cabinet approved an ₹11,000 crore scheme to make more construction and infrastructure equipment in India. That includes machines such as tunnel boring machines, hydraulic excavators, off-highway trucks and ship-to-shore cranes, plus their components.');
  f.p('The government puts India’s market for this equipment at about ₹97,500 crore in FY2024–25, the world’s third largest after China and the United States.', { after: 22 });
  statTiles(f, [['₹11,000 cr', 'Outlay · 8 years'], ['₹97,500 cr', 'Market · FY2024–25'], ['3rd', 'Largest worldwide']]);
} }));
slides.push(contentSlide(6, { title: 'Story 02 (2/2)', geo: 'INDIA', story: 'Story 02 / 05', src: SRC2, build: (f) => {
  f.sec('How it works', { before: 0 });
  f.bullets([[{ t: 'Sales-linked incentive:', b: 1 }, { t: ' 13% falling to 8% of a manufacturer’s additional sales, paid over five years' }], [{ t: 'Testing facility:', b: 1 }, { t: ' a grant of up to ₹375 crore for a dedicated national equipment-testing centre' }]]);
  f.sec('Why it matters', { before: 14 });
  f.p('India builds roads, ports and housing at scale, but several key types of heavy machinery are fully or largely imported, according to official reporting. The government says the scheme is meant to strengthen self-reliance and supply-chain security.');
  f.sec('What happens next', { before: 14 });
  f.p('₹11,000 crore is the budget ceiling over eight years (FY2026–27 to FY2033–34), not money already spent. Factories are set up in the first two years. Incentives are paid only from FY2028–29, on sales growth. Whether imports fall is something to measure later.', { after: 20 });
  timeline(f);
} }));

// 7–8 — Story 03
const SRC3 = 'RBI circular RBI/2026-27/310, 27 Nov 2026; RBI/2026-27/290, 9 Oct 2026';
slides.push(contentSlide(7, { title: 'Story 03 (1/2)', geo: 'INDIA', story: 'Story 03 / 05', head: 'The RBI eases a daily rule it tightened seven weeks ago', src: SRC3, build: (f) => {
  f.sec('First, the basics', { before: 6 });
  f.p([{ t: 'Banks must keep a share of their deposits as cash with the Reserve Bank of India. This is the ' }, { t: 'cash reserve ratio (CRR)', b: 1 }, { t: '. Banks meet it as an average over a two-week period, but they must also hold a minimum share of it on every single day.' }]);
  f.sec('What happened');
  f.p([{ t: 'On 27 November, the RBI lowered that daily minimum from ' }, { t: '99%', b: 1 }, { t: ' of the requirement to ' }, { t: '90%', b: 1 }, { t: '.' }]);
  f.p('On 9 October it had done the opposite, raising the floor from 90% to 99% after reviewing liquidity conditions.', { after: 22 });
  gauges(f);
} }));
slides.push(contentSlide(8, { title: 'Story 03 (2/2)', geo: 'INDIA', story: 'Story 03 / 05', src: SRC3, build: (f) => {
  f.sec('Why it matters', { before: 0 });
  f.p('Banks get more room to manage their cash day to day. They can hold less on some days, as long as the two-week average is still met.');
  f.sec('What it is not');
  f.bullets([[{ t: 'It is ' }, { t: 'not', b: 1 }, { t: ' a cut in the CRR rate. Banks must hold the same amount on average.' }], [{ t: 'It does ' }, { t: 'not', b: 1 }, { t: ' by itself change loan or deposit rates.' }]]);
  f.p('The RBI said it acted on an assessment of the “current and evolving macroeconomic situation and liquidity conditions.”');
  f.sec('What happens next');
  f.p('The change applies from the fortnight beginning', { after: 18 });
  f.pull('Tuesday, 1 December 2026.');
} }));

// 9–10 — Story 04
const SRC4 = 'UNFCCC, 23 Nov 2026; Carbon Brief, 23 Nov 2026';
slides.push(contentSlide(9, { title: 'Story 04 (1/2)', geo: 'GLOBAL', story: 'Story 04 / 05', head: 'COP31: deals on the details, no deal on the big picture', src: SRC4, build: (f) => {
  f.sec('What happened', { before: 6 });
  f.p('The UN climate talks in Antalya, Türkiye, ended on 22 November.');
  f.p([{ t: 'Countries did not agree the presidency’s proposed overarching “cover decision,” the ' }, { t: 'Antalya pact', b: 1 }, { t: '. The EU, the UK and several climate-vulnerable nations opposed it, saying it lacked clear references to fossil fuels.' }], { after: 30 });
  struck(f);
} }));
slides.push(contentSlide(10, { title: 'Story 04 (2/2)', geo: 'GLOBAL', story: 'Story 04 / 05', src: SRC4, build: (f) => {
  f.y -= 4;
  ledger({ get size() { return 27; }, out: f.out, get y() { return f.y; }, set y(v) { f.y = v; } }, [
    ['Adopted', 'Countries adopted negotiated decisions on the global goal on adaptation, a climate finance work programme and carbon markets.', 'adopted'],
    ['Phased · adoption expected at COP32', 'On just transition, they decided to make a new mechanism operational in phases. Its adoption is expected at COP32. In other words, the mechanism has been started but not finished.', 'phased'],
    ['Not settled', 'A proposed $120 billion adaptation-finance target sought by developing countries remained unsettled.', 'open'],
  ]);
  f.sec('Why it matters', { before: 8 });
  f.p('The cover decision was a political summary, not a treaty. Without it, the adopted decisions still stand, but initiatives on oceans, methane and reform of the COP process fell out of the formal outcome.', { after: 18 });
  ledger({ get size() { return 27; }, out: f.out, get y() { return f.y; }, set y(v) { f.y = v; } }, [
    ['Voluntary · outside the negotiated text', 'Separately, groups of countries backed voluntary initiatives, including roadmaps away from fossil fuels. These were not negotiated UN decisions.', 'voluntary'],
  ]);
} }));

// 11–12 — Story 05
const SRC5a = 'European Council, 27 Nov 2026; European Commission, 18 Nov 2026';
const SRC5b = 'European Council, 27 Nov 2026; European Commission, 30 Oct and 18 Nov 2026';
slides.push(contentSlide(11, { title: 'Story 05 (1/2)', geo: 'GLOBAL', story: 'Story 05 / 05', head: 'Europe’s Ukraine loan: 24 yes, not yet a decision', src: SRC5a, build: (f) => {
  f.sec('What happened', { before: 6 });
  f.p('EU leaders met in Brussels on 26–27 November to discuss two related but separate questions:', { after: 10 });
  f.bullets(['the EU’s next long-term budget, for 2028–2034', 'how to help meet Ukraine’s financing needs in 2027'], { numbered: true });
  f.p('The summit ended without approving an additional loan of up to €45 billion for Ukraine in 2027, proposed by the European Commission on 18 November. European Council President António Costa said 24 of the 27 member states supported it.', { after: 22 });
  grid27(f);
} }));
slides.push(contentSlide(12, { title: 'Story 05 (2/2)', geo: 'GLOBAL', story: 'Story 05 / 05', src: SRC5b, build: (f) => {
  f.sec('Why it matters', { before: 0 });
  f.p('Support from 24 countries is not approval. Bulgaria, one of the 24, will take part only in the non-military part.');
  f.p('This is a different €45 billion from the one already in the pipeline. On 30 October the Commission proposed releasing the remaining €45 billion of the existing €90 billion Ukraine Support Loan for 2027. Both are proposals. Neither has been approved.', { after: 18 });
  twoCards(f);
  f.p('Leaders also did not settle the EU’s 2028–2034 budget, which is a separate decision.');
  f.sec('What happens next', { before: 14 });
  f.p('Ukraine’s financing goes back to leaders in December. Costa said: “We will revert to this question in December.”');
} }));

// 13 — closing (ink)
{
  let s = chrome(13, null, null, true);
  s += mono('The week, in perspective', M, 206, 22, { weight: 600, fill: C.signal });
  const hb = headline('spacegrotesk-700', ['Announced is', 'not delivered.'], M, 250, 76, { lineHeight: 86, fill: C.ivory }); s += hb.svg;
  const items = [[false, 'Nepal’s projects are still to be chosen.'], [false, 'India’s equipment incentives begin paying out in 2028.'], [false, 'COP31’s just transition mechanism waits for COP32.'], [false, 'Europe’s budget is unsettled, and Ukraine’s loan returns in December.']];
  let y = hb.bottom + 50; const size = 30, lh = 43;
  for (const [done, line] of items) {
    const L = richLines(line, size, MAXW - 64);
    s += `<rect x="${M + 1.5}" y="${y + 3}" width="33" height="33" fill="none" stroke="${C.ivory}" stroke-width="3"/>` + richSvg(L, M + 60, y + size * 0.85, size, lh, C.ivory);
    y += L.length * lh + 24;
  }
  y += 10;
  s += `<rect x="${M}" y="${y}" width="${MAXW}" height="2" fill="${C.ivory}" opacity="0.35"/>`; y += 34;
  const L2 = richLines([{ t: 'Only one of this week’s five decisions takes effect right away: ' }, { t: 'the RBI’s change, on 1 December.', b: 1 }], size, MAXW - 64);
  s += `<rect x="${M}" y="${y + 1}" width="37" height="37" fill="${C.signal}"/><path d="M ${M + 8} ${y + 20} L ${M + 16} ${y + 29} L ${M + 30} ${y + 9}" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="square"/>` + richSvg(L2, M + 60, y + size * 0.85, size, lh, C.ivory);
  y += L2.length * lh + 30;
  s += text('playfair-italic-700', 'We will follow each of them.', M, y + 34, 40, { fill: C.ivory }); y += 60;
  const lg = horizontalTagline(M, H - 250, 64, WAYS.reverse);
  s += `<g id="primary-logo">${lg.svg}</g>` + mono('OFFPAGE WEEKLY returns next Saturday', W - M, H - 120, 20, { anchor: 'end', fill: C.ivory, weight: 400, opacity: 0.85 }) + mono(IDENT.handle, W - M, H - 210, 22, { anchor: 'end', weight: 600, fill: C.signal });
  if (y > H - 280) throw new Error('slide 13 overflow ' + y);
  qc.push({ slide: 13, title: 'Closing', headlinePx: 76, bodyPx: 30, sourcePx: null, bottomOfCopy: Math.round(y), clearanceAboveSourcePx: Math.round(H - 280 - y), logoWidthPx: Math.round(lg.w) });
  slides.push(slideDoc(s, 'Closing', true));
}

// ---------------------------------------------------------------- write + render
for (const d of ['svg', 'png', 'mobile']) fs.mkdirSync(join(OUT, d), { recursive: true });
const names = slides.map((_, i) => `offpage-weekly-001-${String(i + 1).padStart(2, '0')}`);
slides.forEach((svg, i) => fs.writeFileSync(join(OUT, 'svg', names[i] + '.svg'), svg));

const FACES = fontFaces('FONTDIR/').replace(/url\("FONTDIR\/([^"]+)"\)/g, (_, rel) =>
  `url("data:font/ttf;base64,${fs.readFileSync(join(BRAND, 'fonts', decodeURIComponent(rel))).toString('base64')}")`);
const browser = await chromium.launch();
const page = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage();
const MOBILE_W = 390;   // iPhone CSS width: what one 1080 px slide occupies on a phone feed
const sheet = [];
for (let i = 0; i < slides.length; i++) {
  const svg = slides[i].replace(/<\?xml[^>]*\?>/, '').replace(/<style>[\s\S]*?<\/style>/, '');
  for (const [w, dir] of [[W, 'png'], [MOBILE_W, 'mobile']]) {
    const h = Math.round(w * H / W);
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<!doctype html><html><head><style>${FACES} html,body{margin:0;background:#fff;overflow:hidden} svg{display:block;width:${w}px;height:${h}px}</style></head><body>${svg}</body></html>`, { waitUntil: 'load' });
    const bad = await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.fonts].map((f) => f.load().catch(() => null))); return [...document.fonts].filter((f) => f.status !== 'loaded').map((f) => f.family); });
    if (bad.length) throw new Error('fonts not loaded: ' + bad);
    if (w === W) {   // safe-area check on real rendered geometry: every text box inside x 64–1016, y 64–1286 (2 px tolerance for glyph side-bearing)
      const off = await page.evaluate(() => [...document.querySelectorAll('svg text')].map((t) => { const b = t.getBBox(); return { s: t.textContent.slice(0, 40), x0: b.x, x1: b.x + b.width, y0: b.y, y1: b.y + b.height }; })
        .filter((b) => b.x0 < 62 || b.x1 > 1018 || b.y0 < 62 || b.y1 > 1288));
      if (off.length) { console.error(`slide ${i + 1}: text outside safe area`, off); process.exitCode = 1; }
      const q = qc.find((x) => x.slide === i + 1); if (q) q.safeAreaViolations = off.length;
      // smallest rendered type on the slide (px at 1080) and text pairs whose boxes overlap
      const m = await page.evaluate(() => {
        const T = [...document.querySelectorAll('svg text')], sizes = T.map((t) => parseFloat(getComputedStyle(t).fontSize));
        const B = T.map((t) => t.getBBox()), hits = [];
        for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) {
          const ox = Math.min(B[a].x + B[a].width, B[b].x + B[b].width) - Math.max(B[a].x, B[b].x), oy = Math.min(B[a].y + B[a].height, B[b].y + B[b].height) - Math.max(B[a].y, B[b].y);
          if (T[a].parentNode === T[b].parentNode && T[a].parentNode.classList.contains('headline')) continue;   // lines of one headline block: tight leading by design
          if (ox > 2 && oy > 6) hits.push([T[a].textContent.slice(0, 30), T[b].textContent.slice(0, 30)]);
        }
        return { min: Math.min(...sizes), overlaps: hits };
      });
      if (q) { q.minTextPx = m.min; q.textOverlaps = m.overlaps.length; }
      if (m.overlaps.length) { console.error(`slide ${i + 1}: overlapping text`, m.overlaps); process.exitCode = 1; }
    }
    await page.screenshot({ path: join(OUT, dir, names[i] + '.png'), clip: { x: 0, y: 0, width: w, height: h } });
  }
  sheet.push(names[i]);
}
// contact sheet of the mobile renders (what the slides look like at phone size)
const cols = 5, mw = MOBILE_W, mh = Math.round(MOBILE_W * H / W), pad = 16;
await page.setViewportSize({ width: cols * (mw + pad) + pad, height: Math.ceil(sheet.length / cols) * (mh + pad) + pad });
await page.setContent(`<!doctype html><html><body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:${pad}px;padding:${pad}px">${sheet.map((n) => `<img src="data:image/png;base64,${fs.readFileSync(join(OUT, 'mobile', n + '.png')).toString('base64')}" width="${mw}" height="${mh}">`).join('')}</body></html>`, { waitUntil: 'load' });
await page.screenshot({ path: join(OUT, 'offpage-weekly-001-contact-sheet-mobile.png'), fullPage: true });
await browser.close();

// QC numbers: physical size on a 390 pt-wide phone feed
const k = MOBILE_W / W;
for (const q of qc) { q.bodyPt = q.bodyPx ? +(q.bodyPx * k).toFixed(1) : null; q.sourcePt = q.sourcePx ? +(q.sourcePx * k).toFixed(1) : null; q.headlinePt = q.headlinePx ? +(q.headlinePx * k).toFixed(1) : null; }
fs.writeFileSync(join(OUT, 'qc.json'), JSON.stringify(qc.sort((a, b) => a.slide - b.slide), null, 1));
console.log(`built ${slides.length} slides → ${OUT}`);
console.table(qc.map((q) => ({ slide: q.slide, head: q.headlinePx, body: q.bodyPx, src: q.sourcePx, clear: q.clearanceAboveSourcePx })));
