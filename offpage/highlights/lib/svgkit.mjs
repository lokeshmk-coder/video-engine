/*
 * OFFPAGE highlight covers — SVG kit.
 *
 * Builds editable vector masters from the same sources as the paper engine:
 *   - colours and type roles: brand/brand.mjs (ivory / ink / signal and tones mixed from them)
 *   - torn edges: PAPER.shape / PAPER.edge from paper/js/paperkit.js (loaded read-only; its
 *     geometry helpers are pure, so they run in Node without a canvas)
 * Paper grain is done with SVG filters (feTurbulence), so every master stays resolution-independent.
 *
 * Nothing here writes to, or changes, the paper engine or any other pipeline.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../../tools/lib/base.mjs';
import * as BRAND from '../../brand/brand.mjs';

// paper kit geometry (seeded rng, noise, torn edges). The kit attaches itself to `window`; give it a private one.
const win = {};
new Function('window', fs.readFileSync(join(ROOT, 'paper', 'js', 'paperkit.js'), 'utf8'))(win);
export const PAPER = win.PAPER;
PAPER.init(BRAND);

// ---------- geometry of a cover ----------
export const S = 1080;                 // master size, px
export const C0 = S / 2;               // centre
export const R_IN = 452, R_OUT = 472;  // cream ring: inner and outer radius
export const CROP_R = S / 2;           // Instagram shows the inscribed circle of the square
// artwork is authored in the coordinate space of the reference crops (ring centre 465,468; inner radius 408)
export const REF = { cx: 465, cy: 468, r: 408 };
export const K = R_IN / REF.r;

// ---------- colour ----------
export const { ivory, ink, signal } = BRAND.PALETTE;
export const paperLight = BRAND.DERIVED.paper.light;
export const WHITE = '#FFFFFF';                           // paper-fibre highlight only, as in brand.mjs
/** Monochrome ramp: 0 = ink, 1 = ivory. */
export const tone = (t) => BRAND.mix(ink, ivory, t);
export const signalShade = BRAND.DERIVED.signal.shade;

// ---------- small helpers ----------
export const n = (v) => +(+v).toFixed(1);
export const d = (pts, close = true) => 'M' + pts.map((p) => `${n(p[0])} ${n(p[1])}`).join('L') + (close ? 'Z' : '');
export const poly = (pts, attrs = '') => `<path d="${d(pts)}" ${attrs}/>`;
export const line = (pts, attrs = '') => `<path d="${d(pts, false)}" fill="none" ${attrs}/>`;
export const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
export const linear = (id, x1, y1, x2, y2, list, extra = '') => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}>${stops(list)}</linearGradient>`;
export const radial = (id, cx, cy, r, list, extra = '') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" ${extra}>${stops(list)}</radialGradient>`;
export const arc = (cx, cy, r, a0, a1) => { const p = (a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)], s = p(a0), e = p(a1); return `M${n(s[0])} ${n(s[1])}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${n(e[0])} ${n(e[1])}`; };

// ---------- grain filters ----------
const rgb01 = (hex) => [1, 3, 5].map((i) => +(parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4));
/**
 * Speckle filter: each layer is noise, thresholded into flecks of one colour, laid over the source and
 * kept inside its outline. layer = { color, freq, oct, seed, thr (0..1, higher = sparser), gain (edge hardness), amt (opacity) }
 */
export function texFilter(id, layers) {
  let s = `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">`;
  layers.forEach((L, i) => {
    const [r, g, b] = rgb01(L.color);
    s += `<feTurbulence type="fractalNoise" baseFrequency="${L.freq}" numOctaves="${L.oct || 1}" seed="${L.seed || i + 1}" result="n${i}"/>`
      + `<feColorMatrix in="n${i}" type="matrix" values="0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  0 0 0 ${L.gain} ${n(-L.thr * L.gain * 10) / 10}" result="m${i}"/>`
      + `<feComponentTransfer in="m${i}" result="a${i}"><feFuncA type="linear" slope="${L.amt}"/></feComponentTransfer>`
      + `<feComposite in="a${i}" in2="SourceAlpha" operator="in" result="c${i}"/>`;
  });
  return s + `<feMerge><feMergeNode in="SourceGraphic"/>${layers.map((_, i) => `<feMergeNode in="c${i}"/>`).join('')}</feMerge></filter>`;
}

export const FILTERS = [
  // black paper: faint dust and broad lighter patches
  texFilter('tex-ink', [
    { color: ivory, freq: 0.9, seed: 3, thr: 0.6, gain: 5, amt: 0.1 },
    { color: ivory, freq: 0.006, oct: 2, seed: 8, thr: 0.47, gain: 3, amt: 0.035 },
    { color: ivory, freq: 0.22, oct: 2, seed: 15, thr: 0.7, gain: 14, amt: 0.14 },
  ]),
  // ivory paper
  texFilter('tex-ivory', [
    { color: ink, freq: 0.95, seed: 2, thr: 0.52, gain: 4, amt: 0.14 },
    { color: ink, freq: 0.018, oct: 3, seed: 6, thr: 0.5, gain: 3, amt: 0.1 },
    { color: ink, freq: 0.4, oct: 2, seed: 9, thr: 0.69, gain: 14, amt: 0.4 },
    { color: WHITE, freq: 0.9, seed: 11, thr: 0.58, gain: 5, amt: 0.3 },
  ]),
  // signal-yellow paper: ink blots and flecks, as on the reference
  texFilter('tex-signal', [
    { color: WHITE, freq: 0.025, oct: 2, seed: 4, thr: 0.5, gain: 3, amt: 0.2 },
    { color: ink, freq: 1.0, seed: 7, thr: 0.5, gain: 4, amt: 0.1 },
    { color: ink, freq: 0.07, oct: 3, seed: 5, thr: 0.7, gain: 16, amt: 0.6 },
    { color: ink, freq: 0.5, oct: 2, seed: 12, thr: 0.76, gain: 14, amt: 0.45 },
  ]),
  // monochrome imagery: stipple grain, light and dark
  texFilter('tex-photo', [
    { color: ink, freq: 1.2, seed: 4, thr: 0.5, gain: 5, amt: 0.3 },
    { color: ivory, freq: 1.2, seed: 21, thr: 0.56, gain: 5, amt: 0.22 },
    { color: ink, freq: 0.3, oct: 2, seed: 2, thr: 0.67, gain: 10, amt: 0.28 },
  ]),
  // dark imagery (black metal, silhouettes): only a light stipple
  texFilter('tex-dark', [
    { color: ivory, freq: 1.1, seed: 17, thr: 0.57, gain: 5, amt: 0.16 },
    { color: ink, freq: 1.0, seed: 5, thr: 0.5, gain: 4, amt: 0.3 },
  ]),
  // rough grey stock (folder board, checklist sheet)
  texFilter('tex-grey', [
    { color: ink, freq: 1.1, seed: 3, thr: 0.48, gain: 4, amt: 0.26 },
    { color: ink, freq: 0.2, oct: 3, seed: 6, thr: 0.64, gain: 10, amt: 0.2 },
    { color: ivory, freq: 0.9, seed: 14, thr: 0.55, gain: 6, amt: 0.34 },
    { color: ivory, freq: 0.05, oct: 2, seed: 3, thr: 0.52, gain: 4, amt: 0.2 },
  ]),
  texFilter('tex-ring', [
    { color: ink, freq: 0.8, seed: 5, thr: 0.56, gain: 5, amt: 0.12 },
    { color: ink, freq: 0.03, oct: 2, seed: 9, thr: 0.56, gain: 4, amt: 0.08 },
  ]),
  // cast shadow under a sheet of paper; falls away from the brand light direction
  (() => { const [lx, ly] = PAPER.lightDir; return `<filter id="lift" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="${n(lx * 7)}" dy="${n(ly * 7)}" stdDeviation="6" flood-color="${ink}" flood-opacity="0.6"/></filter>`; })(),
  `<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>`,
].join('\n');

// ---------- torn paper ----------
// lighter fibre exposed along a torn edge (same construction as PAPER.piece, as a path)
function corePts(sh, t) {
  const nA = PAPER.noise1(t.seed + 400), nB = PAPER.noise1(t.seed + 433), out = [];
  const a = t.pts[0], b = t.pts[t.pts.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
  const cx = sh.pts.reduce((s, p) => s + p[0], 0) / sh.pts.length, cy = sh.pts.reduce((s, p) => s + p[1], 0) / sh.pts.length;
  const sgn = ((a[0] + b[0]) / 2 - cx) * nx + ((a[1] + b[1]) / 2 - cy) * ny > 0 ? 1 : -1;
  t.pts.forEach((p, i) => { const s = (i / (t.pts.length - 1)) * len, taper = Math.min(1, Math.min(i, t.pts.length - 1 - i) / 6), w = t.core * (0.55 + 0.45 * nA(s / 60) + 0.25 * nB(s / 9)) * taper; out.push([p[0] + nx * sgn * w, p[1] + ny * sgn * w]); });
  return t.pts.concat(out.reverse());
}
const KIND = {
  signal: { fill: signal, tex: 'tex-signal' },
  ivory: { fill: ivory, tex: 'tex-ivory' },
  shade: { fill: BRAND.DERIVED.paper.shade2, tex: 'tex-ivory' },
  grey: { fill: tone(0.86), tex: 'tex-grey' },
  ink: { fill: ink, tex: 'tex-ink' },
};
/**
 * A torn sheet. verts = [{x, y, torn, amp, core, seed}] — `torn` describes the edge leaving that vertex.
 * opts: id, kind, seed, core (false = no fibre edge), inner (SVG drawn on the sheet, clipped to it).
 * Returns { svg, d } (d = outline path data, for clipping other layers to the sheet).
 */
export function piece(verts, o = {}) {
  const sh = PAPER.shape(verts.map((v) => ({ amp: 9, core: 9, ...v })), o.seed || 1), k = KIND[o.kind || 'ivory'], path = d(sh.pts);
  const cores = o.core === false ? '' : sh.torn.map((t) => `<path class="torn-core" d="${d(corePts(sh, t))}" fill="${paperLight}"/>`).join('');
  const inner = o.inner ? `<clipPath id="${o.id}-clip"><path d="${path}"/></clipPath><g clip-path="url(#${o.id}-clip)">${o.inner}</g>` : '';
  return { d: path, svg: `<g id="${o.id}" filter="url(#lift)">${cores}<path class="face" d="${path}" fill="${k.fill}" filter="url(#${k.tex})"/>${inner}</g>` };
}

// ---------- the cover document ----------
const FONT_CSS = `@font-face{font-family:"Playfair Display";src:url("../../brand/fonts/PlayfairDisplay/PlayfairDisplay%5Bwght%5D.ttf") format("truetype");font-weight:400 900}@font-face{font-family:"Space Grotesk";src:url("../../brand/fonts/SpaceGrotesk/SpaceGrotesk%5Bwght%5D.ttf") format("truetype");font-weight:300 700}`;
export function cover({ title, desc, defs = '', art, fonts = false }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
<title>OFFPAGE highlight cover — ${title}</title>
<desc>${desc} Generated by offpage/highlights/build.mjs; edit the generator, or this file directly. Palette: ivory ${ivory}, ink ${ink}, signal ${signal}. Ring radius ${R_IN}–${R_OUT}px; Instagram crop circle radius ${CROP_R}px.</desc>
<defs>
${fonts ? `<style>${FONT_CSS}</style>` : ''}
${FILTERS}
<clipPath id="disc"><circle cx="${C0}" cy="${C0}" r="${R_IN + 2}"/></clipPath>
${defs}
</defs>
<g id="background"><rect width="${S}" height="${S}" fill="${ink}"/><rect width="${S}" height="${S}" fill="${ink}" filter="url(#tex-ink)"/></g>
<g id="artwork" clip-path="url(#disc)"><g id="art" transform="translate(${C0} ${C0}) scale(${+K.toFixed(5)}) translate(${-REF.cx} ${-REF.cy})">
${art}
</g></g>
<g id="ring"><circle cx="${C0}" cy="${C0}" r="${(R_IN + R_OUT) / 2}" fill="none" stroke="${ivory}" stroke-width="${R_OUT - R_IN}" filter="url(#tex-ring)"/></g>
</svg>
`;
}
