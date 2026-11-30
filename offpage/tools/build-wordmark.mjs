/*
 * Build the OFFPAGE. wordmark as clean, editable SVG from measurements of the approved
 * reference board (brand/reference/16-logo-horizontal.png; see tools/measure-wordmark.mjs).
 *
 *   node tools/build-wordmark.mjs [--force]
 *
 * The lettering is drawn, not typeset: every stem width, arm position, counter and curve
 * below is a measurement of the board's letterforms, redrawn with straight lines and
 * four-arc superellipses. Units: 10 = 1 px of the reference crop; cap height = 962.
 * The full stop is a true circle in Signal Yellow sitting on the baseline.
 *
 * Writes brand/logo/offpage-wordmark.svg, -reverse.svg and .json (per-letter paths + proportions).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib/base.mjs';
import { PALETTE } from '../brand/brand.mjs';

const FORCE = process.argv.includes('--force');
const OUT = join(ROOT, 'brand', 'logo');
fs.mkdirSync(OUT, { recursive: true });

const r1 = (v) => +v.toFixed(1);
const pt = (p) => `${r1(p[0])} ${r1(p[1])}`;

// ---- superellipse quarter as one cubic: |x/rx|^n + |y/ry|^n = 1 ----
// control offset k chosen so the cubic passes through the 45-degree point of the superellipse
const kappa = (n) => (Math.pow(2, -1 / n) - 0.5) / 0.375;
// quarter from axis point A to axis point B around centre c (A, B on perpendicular axes)
function quarter(c, A, B, n) {
  const k = kappa(n);
  return [A, [A[0] + (B[0] - c[0]) * k, A[1] + (B[1] - c[1]) * k], [B[0] + (A[0] - c[0]) * k, B[1] + (A[1] - c[1]) * k], B];
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function split(q, t) {                            // de Casteljau -> [first, second]
  const a = lerp(q[0], q[1], t), b = lerp(q[1], q[2], t), c = lerp(q[2], q[3], t), d = lerp(a, b, t), e = lerp(b, c, t), f = lerp(d, e, t);
  return [[q[0], a, d, f], [f, e, c, q[3]]];
}
const at = (q, t) => split(q, t)[0][3];
function tAtY(q, y) { let lo = 0, hi = 1; const inc = q[3][1] > q[0][1]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; ((at(q, m)[1] < y) === inc) ? (lo = m) : (hi = m); } return (lo + hi) / 2; }
const rev = (q) => [q[3], q[2], q[1], q[0]];
const C = (q) => ` C ${pt(q[1])} ${pt(q[2])} ${pt(q[3])}`;
const poly = (pts) => `M ${pts.map(pt).join(' L ')} Z`;
function superellipse(cx, cy, rx, ry, n) {       // closed, 4 cubics
  const T = [cx, cy - ry], R = [cx + rx, cy], B = [cx, cy + ry], L = [cx - rx, cy], c = [cx, cy];
  return `M ${pt(T)}${C(quarter(c, T, R, n))}${C(quarter(c, R, B, n))}${C(quarter(c, B, L, n))}${C(quarter(c, L, T, n))} Z`;
}

// ---- shared vertical metrics (measured) ----
const TOP = 4, BASE = 958;            // flat-topped letters
const RTOP = 0, RBASE = 962;          // round letters overshoot slightly

const L = {};

// O — outer superellipse 745 x 962, counter 254 x 486
L.O = { x: 0, w: 745, d: () => `${superellipse(372.5, 481, 372.5, 481, 2.15)} ${superellipse(373, 483, 127, 243, 2.3)}` };

// F — stem 218; top arm to 459 (205 thick); middle arm to 431 (y 379-581)
const F = () => poly([[0, TOP], [459, TOP], [459, 209], [218, 209], [218, 379], [431, 379], [431, 581], [218, 581], [218, BASE], [0, BASE]]);
L.F1 = { x: 798, w: 459, d: F };
L.F2 = { x: 1298, w: 459, d: F };

// P — stem 216; bowl to x 555, y 4-616; counter 216-339 x 197-425
L.P = {
  x: 1796, w: 555,
  d: () => {
    const c = [272, 310], T = [272, TOP], R = [555, 310], B = [272, 616];
    const ci = [270, 311], Ti = [270, 197], Ri = [339, 311], Bi = [270, 425];
    return `M ${pt([0, TOP])} L ${pt(T)}${C(quarter(c, T, R, 2.2))}${C(quarter(c, R, B, 2.2))} L ${pt([216, 616])} L ${pt([216, BASE])} L ${pt([0, BASE])} Z`
      + ` M ${pt([216, 197])} L ${pt(Ti)}${C(quarter(ci, Ti, Ri, 2.2))}${C(quarter(ci, Ri, Bi, 2.2))} L ${pt([216, 425])} Z`;
  },
};

// A — apex flat 235 wide; feet 216 / 223; crossbar y 589-783; counter triangle
L.A = {
  x: 2246, w: 687,
  d: () => `${poly([[225, TOP], [460, TOP], [687, BASE], [464, BASE], [422, 783], [255, 783], [216, BASE], [0, BASE]])} ${poly([[333, 310], [341, 310], [389, 589], [288, 589]])}`,
};

// G — outer 631 x 962 (left radius 326, right 305); counter pill 182 x 547; terminal cut slanting y 333 (inside) to 301 (outside); bar y 408-586 from x 320
L.G = {
  x: 2890, w: 631,
  d: () => {
    const cx = 326, cy = 481, c = [cx, cy], T = [cx, RTOP], B = [cx, RBASE], Lp = [0, cy], Rp = [631, cy], n = 2.6;
    const qTR = quarter(c, T, Rp, n), qRB = quarter(c, Rp, B, 2.8), qBL = quarter(c, B, Lp, n), qLT = quarter(c, Lp, T, n);
    const [topToCut] = split(qTR, tAtY(qTR, 301));                 // top -> terminal cut (outer end; the cut slants 301 -> 333)
    const [, barToRight] = split(qTR, tAtY(qTR, 408));             // bar top -> rightmost point
    // counter (pill): centre (320, 476.5), rx 91, ry 273.5
    const ic = [320, 476.5], iT = [320, 203], iB = [320, 750], iL = [229, 476.5], iR = [411, 476.5], m = 3.4;
    const iTR = quarter(ic, iT, iR, m), iRB = quarter(ic, iR, iB, m), iBL = quarter(ic, iB, iL, m), iLT = quarter(ic, iL, iT, m);
    const [iTopToCut] = split(iTR, tAtY(iTR, 333));                // counter top -> terminal cut
    const [, iBarToBottom] = split(iRB, tAtY(iRB, 586));           // bar bottom -> counter bottom
    const S1 = topToCut[3], S2 = barToRight[0];
    return `M ${pt(S1)}${C(rev(topToCut))}${C(rev(qLT))}${C(rev(qBL))}${C(rev(qRB))}${C(rev(barToRight))}`   // outer, anticlockwise from the terminal
      + ` L ${pt([320, 408])} L ${pt([320, 586])} L ${pt(iBarToBottom[0])}${C(iBarToBottom)}${C(iBL)}${C(iLT)}${C(iTopToCut)} L ${pt(S1)} Z`;
  },
};

// E — stem 217; top arm to 466 (y 4-208); middle to 428 (y 373-565); bottom to 469 (y 748-958)
L.E = { x: 3570, w: 469, d: () => poly([[0, TOP], [466, TOP], [466, 208], [217, 208], [217, 373], [428, 373], [428, 565], [217, 565], [217, 748], [469, 748], [469, BASE], [0, BASE]]) };

// full stop — true circle on the baseline, Signal Yellow
const DOT = { cx: 4258, r: 165 }; DOT.cy = RBASE - DOT.r;

const VW = DOT.cx + DOT.r + 2, VH = RBASE + 2;
const order = ['O', 'F1', 'F2', 'P', 'A', 'G', 'E'];
const paths = order.map((k) => ({ name: k, x: L[k].x, d: L[k].d() }));
const svg = (fill, title) => `<?xml version="1.0" encoding="UTF-8"?>
<!-- OFFPAGE. wordmark. Drawn from measurements of the approved reference board
     (offpage/brand/reference/16-logo-horizontal.png) by offpage/tools/build-wordmark.mjs.
     Lettering is artwork, not typeset text. 10 units = 1 px of the reference crop. -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="${VW}" height="${VH}" role="img" aria-label="OFFPAGE.">
  <title>${title}</title>
  <g id="letters" fill="${fill}" fill-rule="evenodd">
${paths.map((p) => `    <path id="${p.name}" transform="translate(${p.x} 0)" d="${p.d}"/>`).join('\n')}
  </g>
  <circle id="full-stop" cx="${DOT.cx}" cy="${DOT.cy}" r="${DOT.r}" fill="${PALETTE.signal}"/>
</svg>
`;
const write = (name, text) => { const f = join(OUT, name); if (fs.existsSync(f) && !FORCE) { console.error(`[wordmark] ${name} exists; not overwritten (use --force)`); return; } fs.writeFileSync(f, text); console.log(`[wordmark] wrote brand/logo/${name}`); };
write('offpage-wordmark.svg', svg(PALETTE.ink, 'OFFPAGE. wordmark (ink, for ivory and light grounds)'));
write('offpage-wordmark-reverse.svg', svg(PALETTE.ivory, 'OFFPAGE. wordmark (ivory, for ink grounds)'));
const cap = RBASE - RTOP;
write('offpage-wordmark.json', JSON.stringify({
  source: 'offpage/brand/reference/16-logo-horizontal.png', referenceOriginPx: [33, 37], unitsPerReferencePx: 10,
  viewBox: [0, 0, VW, VH], capHeight: cap, widthToCapHeight: +(VW / cap).toFixed(3),
  letters: order.map((k, i) => ({ name: k, x: L[k].x, width: L[k].w, widthToCap: +(L[k].w / cap).toFixed(3), gapBefore: i ? L[k].x - (L[order[i - 1]].x + L[order[i - 1]].w) : 0 })),
  stem: { F: 218, P: 216, E: 217 },
  fullStop: { cx: DOT.cx, cy: DOT.cy, r: DOT.r, diameterToCap: +((2 * DOT.r) / cap).toFixed(3), gapFromE: DOT.cx - DOT.r - (L.E.x + L.E.w), sitsOnBaseline: true, fill: PALETTE.signal },
  fills: { letters: PALETTE.ink, lettersReverse: PALETTE.ivory, fullStop: PALETTE.signal },
  paths,
}, null, 1));
console.log(`[wordmark] ${order.length} letters; viewBox ${VW} x ${VH}; width/cap ${(VW / cap).toFixed(3)}; full stop diameter/cap ${((2 * DOT.r) / cap).toFixed(3)}`);
