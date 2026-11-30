/*
 * The five OFFPAGE Instagram highlight covers, as vector artwork.
 * Each function returns { title, desc, defs, art, fonts } for svgkit.cover().
 *
 * Coordinates are in the reference-crop space (ring centre 465,468; inner radius 408); svgkit scales
 * that onto the 1080 master. Compositions follow the reference sheet in highlights/reference/.
 */
import { PAPER, piece, poly, line, d, n, arc, linear, radial, tone, ivory, ink, signal, WHITE, REF } from './lib/svgkit.mjs';
import { LAND, WATER } from './lib/land.mjs';
import { IDENTITY } from '../brand/brand.mjs';

const RAD = Math.PI / 180;

// =====================================================================================
// 01 ABOUT — globe
// =====================================================================================
function about() {
  const G = { cx: 475, cy: 548, r: 337, lon0: 78, lat0: 21 };
  const s0 = Math.sin(G.lat0 * RAD), c0 = Math.cos(G.lat0 * RAD);
  const proj = (lon, lat) => { const l = (lon - G.lon0) * RAD, p = lat * RAD, cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l); return [cp * Math.sin(l), c0 * sp - s0 * cp * cl, s0 * sp + c0 * cp * cl]; };
  const scr = ([x, y]) => [G.cx + G.r * x, G.cy - G.r * y];
  // a coastline ring -> screen path; points behind the globe are pushed onto the limb
  const ring = (pts) => {
    const out = []; let seen = false;
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], steps = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 2));
      for (let k = 0; k < steps; k++) {
        let [x, y, z] = proj(a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps);
        if (z < 0) { const l = Math.hypot(x, y) || 1; x /= l; y /= l; } else seen = true;
        out.push(scr([x, y]));
      }
    });
    return seen ? d(out) : '';
  };
  const landD = Object.values(LAND).map(ring).join(''), waterD = Object.values(WATER).map(ring).join('');
  // graticule every 15 degrees: only the visible part of each line
  const grat = [];
  const trace = (fn) => { let seg = []; for (let t = 0; t <= 120; t++) { const [x, y, z] = fn(t / 120); if (z > 0.01) seg.push(scr([x, y])); else { if (seg.length > 1) grat.push(d(seg, false)); seg = []; } } if (seg.length > 1) grat.push(d(seg, false)); };
  for (let lon = 0; lon < 360; lon += 15) trace((t) => proj(lon, -90 + 180 * t));
  for (let lat = -75; lat <= 75; lat += 15) trace((t) => proj(-180 + 360 * t, lat));
  const gratD = grat.join('');

  const yR = piece([{ x: 566, y: 232, torn: true, amp: 10, core: 11, seed: 11 }, { x: 716, y: 122 }, { x: 940, y: 150 }, { x: 940, y: 380 }, { x: 874, y: 384, torn: true, amp: 7, core: 6, seed: 17 }, { x: 786, y: 414 }, { x: 680, y: 330 }], { id: 'yellow-right', kind: 'signal', seed: 3 });
  const yL = piece([{ x: 10, y: 450 }, { x: 56, y: 462, torn: true, amp: 6, core: 12, seed: 23 }, { x: 142, y: 495 }, { x: 262, y: 560 }, { x: 240, y: 786 }, { x: 150, y: 772 }, { x: 10, y: 700 }], { id: 'yellow-left', kind: 'signal', seed: 5 });

  const defs = [
    radial('ocean', 0.36, 0.3, 0.8, [[0, tone(0.13)], [0.5, tone(0.03)], [1, ink]]),
    radial('globe-shade', 0.4, 0.34, 0.72, [[0, WHITE, 0.1], [0.45, ink, 0], [0.8, ink, 0.32], [1, ink, 0.78]]),
    `<clipPath id="globe-clip"><circle cx="${G.cx}" cy="${G.cy}" r="${G.r}"/></clipPath>`,
    `<clipPath id="land-clip"><path d="${landD}"/></clipPath>`,
  ].join('\n');

  const art = `
${yR.svg}
${yL.svg}
<g id="globe">
  <circle cx="${G.cx + 6}" cy="${G.cy + 8}" r="${G.r + 4}" fill="${ink}" opacity="0.55" filter="url(#soft)"/>
  <circle id="ocean" cx="${G.cx}" cy="${G.cy}" r="${G.r}" fill="url(#ocean)" filter="url(#tex-dark)"/>
  <g clip-path="url(#globe-clip)">
    <path id="graticule" d="${gratD}" fill="none" stroke="${ivory}" stroke-width="1.5" stroke-opacity="0.72"/>
    <path id="land" d="${landD}" fill="${tone(0.97)}" stroke="${tone(1)}" stroke-width="1" filter="url(#tex-ivory)"/>
    <path id="inland-water" d="${waterD}" fill="${tone(0.07)}"/>
    <g clip-path="url(#land-clip)"><path id="graticule-on-land" d="${gratD}" fill="none" stroke="${ink}" stroke-width="1.2" stroke-opacity="0.38"/></g>
    <circle id="shading" cx="${G.cx}" cy="${G.cy}" r="${G.r}" fill="url(#globe-shade)"/>
  </g>
  <circle id="limb" cx="${G.cx}" cy="${G.cy}" r="${G.r - 1}" fill="none" stroke="${ivory}" stroke-width="2.2" stroke-opacity="0.55"/>
</g>`;
  return { title: 'ABOUT', desc: 'Engraved globe centred on Asia and the Indian Ocean, with two torn signal-yellow sheets behind it.', defs, art };
}

// =====================================================================================
// 02 NOW — satellite dish, newsprint, signal arcs
// =====================================================================================
function now() {
  const r = PAPER.rng(202);
  // newsprint: three columns of small type (Playfair Display). Copy is the brand positioning line, shuffled; it is texture, not a headline.
  const vocab = (IDENTITY.positioning + ' ' + IDENTITY.descriptor + ' ' + IDENTITY.tagline).toLowerCase().replace(/[.,]/g, '').split(' ');
  let words = '';
  [56, 262, 468].forEach((x, ci) => {
    for (let y = 500, li = 0; y < 900; y += 15.4, li++) {
      let t = ''; while (t.length < 30) t += vocab[Math.floor(r() * vocab.length)] + ' ';
      const head = li % 9 === (ci * 3) % 9;
      words += `<text x="${x}" y="${n(y)}" textLength="190" lengthAdjust="spacingAndGlyphs"${head ? ' font-weight="800" font-size="15.5"' : ''}>${head ? t.trim().slice(0, 20).toUpperCase() : t.trim().slice(0, 34)}</text>`;
    }
  });
  const news = piece([{ x: 20, y: 482, torn: true, amp: 5, core: 9, seed: 31 }, { x: 132, y: 487, torn: true, amp: 8, core: 9, seed: 37 }, { x: 256, y: 548 }, { x: 652, y: 672 }, { x: 652, y: 930 }, { x: 20, y: 930 }], {
    id: 'newsprint', kind: 'shade', seed: 7,
    inner: `<g id="newsprint-type" transform="rotate(-1.5 300 700)" font-family="'Playfair Display'" font-size="12.5" fill="${tone(0.22)}" opacity="0.78" filter="url(#tex-photo)">${words}</g><path d="M252 480V930M458 480V930" stroke="${tone(0.3)}" stroke-width="1" opacity="0.5" transform="rotate(-1.5 300 700)"/><rect x="20" y="480" width="640" height="450" fill="url(#news-shade)"/>`,
  });
  const yel = piece([{ x: 348, y: 866, torn: true, amp: 8, core: 13, seed: 41 }, { x: 478, y: 786, torn: true, amp: 8, core: 12, seed: 43 }, { x: 562, y: 760, torn: true, amp: 9, core: 12, seed: 47 }, { x: 650, y: 668, torn: true, amp: 8, core: 12, seed: 53 }, { x: 772, y: 590, torn: true, amp: 7, core: 11, seed: 59 }, { x: 872, y: 546 }, { x: 940, y: 540 }, { x: 940, y: 940 }, { x: 348, y: 940 }], { id: 'yellow', kind: 'signal', seed: 9 });

  // dish, in its own frame: origin = centre of the rim ellipse, x along the rim's long axis
  const RX = 262, RY = 118, V = [-5, 62], A = [13, -133];
  const rim = (t) => [RX * Math.cos(t * RAD), RY * Math.sin(t * RAD)];
  let ribs = '';
  for (let t = 0; t < 360; t += 15) ribs += `M${V[0]} ${V[1]}L${rim(t).map(n).join(' ')}`;
  let rings = '';
  for (const k of [0.22, 0.42, 0.62, 0.82]) rings += `<ellipse cx="${n(V[0] * (1 - k))}" cy="${n(V[1] * (1 - k))}" rx="${n(RX * k)}" ry="${n(RY * k)}"/>`;
  const strut = (t, w) => `<path d="M${rim(t).map(n).join(' ')}L${A[0]} ${A[1]}" stroke="${ink}" stroke-width="${w + 2.2}"/><path d="M${rim(t).map(n).join(' ')}L${A[0]} ${A[1]}" stroke="${tone(0.82)}" stroke-width="${w}"/>`;

  const defs = [
    linear('news-shade', 0, 0, 1, 1, [[0, ink, 0], [0.6, ink, 0.05], [1, ink, 0.3]]),
    radial('dish-face', 0.42, 0.62, 0.75, [[0, tone(1)], [0.45, tone(0.9)], [0.8, tone(0.66)], [1, tone(0.42)]]),
    linear('dish-back', 0, 0, 1, 1, [[0, tone(0.3)], [0.35, tone(0.1)], [1, ink]]),
    `<clipPath id="face-clip"><ellipse rx="${RX}" ry="${RY}"/></clipPath>`,
  ].join('\n');

  const art = `
${news.svg}
<g id="tower" fill="${ink}" stroke="${ink}" filter="url(#tex-dark)">
  <path d="M300 598H382L396 668H286Z"/>
  <rect x="318" y="610" width="46" height="196"/>
  <rect x="232" y="668" width="200" height="40"/>
  <rect x="246" y="650" width="34" height="20"/><rect x="386" y="650" width="34" height="20"/>
  <path d="M302 708L222 798M380 708L460 798M302 708L384 798M380 708L298 798" fill="none" stroke-width="9"/>
  <path d="M212 756H460M212 776H460M212 798H460" fill="none" stroke-width="4"/>
  <path d="${Array.from({ length: 13 }, (_, i) => `M${214 + i * 20.4} 756V798`).join('')}" fill="none" stroke-width="3"/>
  <rect x="268" y="798" width="174" height="70"/>
</g>
<g id="dish" transform="translate(425 462) rotate(31)">
  <path id="dish-back" d="M-262 0C-262 132 -92 222 50 206C172 194 262 92 262 0Z" fill="url(#dish-back)" stroke="${ink}" stroke-width="2" filter="url(#tex-dark)"/>
  <path id="dish-back-ribs" d="M-200 96C-120 150 -20 170 60 160M-236 52C-150 110 -40 128 80 118M150 150C190 120 222 80 240 40" fill="none" stroke="${tone(0.45)}" stroke-width="1.6" opacity="0.7"/>
  <ellipse id="dish-face" rx="${RX}" ry="${RY}" fill="url(#dish-face)" filter="url(#tex-photo)"/>
  <g clip-path="url(#face-clip)" fill="none" stroke="${tone(0.28)}" stroke-width="1.3" opacity="0.75">
    <path id="panel-ribs" d="${ribs}"/>
    <g id="panel-rings">${rings}</g>
    <ellipse id="inner-shadow" rx="${RX}" ry="${RY}" cx="-26" cy="-34" stroke="${ink}" stroke-width="46" opacity="0.3" filter="url(#soft)"/>
  </g>
  <ellipse id="rim" rx="${RX}" ry="${RY}" fill="none" stroke="${tone(0.98)}" stroke-width="3.2"/>
  <ellipse rx="${RX + 2.4}" ry="${RY + 2.4}" fill="none" stroke="${ink}" stroke-width="1.6"/>
  <g id="feed" fill="none" stroke-linecap="round">
    ${strut(150, 2.6)}${strut(268, 2.2)}${strut(38, 2.6)}
    <path d="M${V[0]} ${V[1]}L${A[0]} ${A[1]}" stroke="${ink}" stroke-width="11"/>
    <path d="M${V[0] - 2.5} ${V[1]}L${A[0] - 2.5} ${A[1]}" stroke="${tone(0.5)}" stroke-width="2.4"/>
    <ellipse cx="${V[0]}" cy="${V[1]}" rx="17" ry="9" fill="${ink}"/>
    <path d="M${A[0] - 20} ${A[1] + 16}L${A[0]} ${A[1] - 20}L${A[0] + 20} ${A[1] + 16}Z" fill="${tone(0.16)}" stroke="${tone(0.8)}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="${A[0]}" cy="${A[1] + 16}" rx="20" ry="7" fill="${ink}" stroke="${tone(0.8)}" stroke-width="2"/>
  </g>
</g>
${yel.svg}
<g id="signal-arcs" fill="none" stroke="${signal}" stroke-width="15" stroke-linecap="round" filter="url(#tex-ring)">
  <path d="${arc(497, 367, 86, -97, -4)}"/><path d="${arc(497, 367, 144, -97, -4)}"/><path d="${arc(497, 367, 204, -97, -4)}"/>
</g>`;
  return { title: 'NOW', desc: 'Satellite dish on its tower in front of torn newsprint (Playfair Display), three signal-yellow broadcast arcs, torn signal-yellow sheet.', defs, art, fonts: true };
}

// =====================================================================================
// 03 DISCOVER — telescope, moon, stars
// =====================================================================================
function discover() {
  const r = PAPER.rng(303), M = { cx: 262, cy: 195, r: 152 };
  let stars = '';
  for (let i = 0; i < 230; i++) {
    const a = r() * 6.2832, q = Math.sqrt(r()) * REF.r, x = REF.cx + Math.cos(a) * q, y = REF.cy + Math.sin(a) * q, big = r();
    if (Math.hypot(x - M.cx, y - M.cy) < M.r + 6) continue;
    stars += `<circle cx="${n(x)}" cy="${n(y)}" r="${(0.7 + big * big * big * 2.3).toFixed(2)}" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  }
  // moon: maria, craters, one rayed crater
  const maria = [[-0.28, -0.34, 0.36, 0.27], [0.2, -0.42, 0.2, 0.17], [0.44, -0.2, 0.2, 0.19], [0.3, 0.1, 0.2, 0.23], [-0.52, 0.06, 0.24, 0.42], [-0.14, 0.36, 0.26, 0.17], [0.64, -0.38, 0.11, 0.09], [0.04, -0.08, 0.16, 0.12]]
    .map(([x, y, rx, ry]) => `<ellipse cx="${n(x * M.r)}" cy="${n(y * M.r)}" rx="${n(rx * M.r)}" ry="${n(ry * M.r)}"/>`).join('');
  let craters = '';
  for (let i = 0; i < 54; i++) {
    const a = r() * 6.2832, q = Math.sqrt(r()) * 0.93, x = Math.cos(a) * q * M.r, y = Math.sin(a) * q * M.r, cr = (0.012 + r() * r() * 0.055) * M.r, sq = Math.sqrt(1 - q * q * 0.75);
    craters += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(cr * sq)}" ry="${n(cr)}" transform="rotate(${n(a / RAD)} ${n(x)} ${n(y)})" fill="${tone(0.5)}" fill-opacity="0.55" stroke="${tone(1)}" stroke-opacity="0.8" stroke-width="${n(0.6 + cr * 0.12)}"/>`;
  }
  let rays = '';
  for (let i = 0; i < 16; i++) { const a = r() * 6.2832, l = (0.2 + r() * 0.5) * M.r; rays += `M${n(-18 + Math.cos(a) * 6)} ${n(92 + Math.sin(a) * 6)}L${n(-18 + Math.cos(a) * l)} ${n(92 + Math.sin(a) * l)}`; }

  const yel = piece([{ x: 296, y: 866, torn: true, amp: 8, core: 11, seed: 61 }, { x: 472, y: 790, torn: true, amp: 8, core: 10, seed: 67 }, { x: 640, y: 716, torn: true, amp: 9, core: 8, seed: 71 }, { x: 706, y: 652, torn: true, amp: 8, core: 7, seed: 73 }, { x: 846, y: 592 }, { x: 940, y: 590 }, { x: 940, y: 940 }, { x: 296, y: 940 }], { id: 'yellow', kind: 'signal', seed: 13 });

  // tube sections in the telescope's own frame: x along the tube (towards the objective), y across it
  const tube = (x0, x1, h, fill, extra = '') => `<rect x="${x0}" y="${-h}" width="${x1 - x0}" height="${h * 2}" fill="url(#${fill})" ${extra}/>`;
  const leg = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), px = -dy / l * w / 2, py = dx / l * w / 2; return poly([[x0 + px, y0 + py], [x1 + px * 0.8, y1 + py * 0.8], [x1 - px * 0.8, y1 - py * 0.8], [x0 - px, y0 - py]], `fill="url(#leg)" stroke="${ink}" stroke-width="1.6"`) + line([[x0 - px * 0.5, y0 - py * 0.5], [x1 - px * 0.4, y1 - py * 0.4]], `stroke="${tone(0.15)}" stroke-width="${n(w * 0.22)}" opacity="0.8"`); };

  const defs = [
    radial('moon-face', 0.4, 0.62, 0.8, [[0, tone(1)], [0.6, tone(0.84)], [1, tone(0.6)]]),
    radial('moon-shade', 0.36, 0.64, 0.82, [[0, ink, 0], [0.62, ink, 0.05], [0.9, ink, 0.42], [1, ink, 0.7]]),
    `<clipPath id="moon-clip"><circle r="${M.r}"/></clipPath>`,
    `<filter id="mare" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="6" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="46" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="3.2"/></filter>`,
    linear('tube', 0, 0, 0, 1, [[0, tone(0.5)], [0.1, tone(0.86)], [0.28, tone(1)], [0.55, tone(0.82)], [0.82, tone(0.42)], [1, tone(0.12)]]),
    linear('tube-dark', 0, 0, 0, 1, [[0, tone(0.22)], [0.2, tone(0.42)], [0.45, tone(0.1)], [1, ink]]),
    linear('leg', 0, 0, 1, 0, [[0, tone(0.98)], [0.55, tone(0.8)], [1, tone(0.4)]]),
    radial('knob', 0.35, 0.3, 0.8, [[0, tone(0.7)], [0.5, tone(0.2)], [1, ink]]),
  ].join('\n');

  const art = `
<g id="stars" fill="${ivory}">${stars}</g>
<g id="moon" transform="translate(${M.cx} ${M.cy})" filter="url(#tex-photo)">
  <circle r="${M.r}" fill="url(#moon-face)"/>
  <g clip-path="url(#moon-clip)">
    <g id="maria" transform="rotate(-52)" fill="${tone(0.4)}" opacity="0.72" filter="url(#mare)">${maria}</g>
    <g id="craters">${craters}</g>
    <path id="rays" d="${rays}" fill="none" stroke="${tone(1)}" stroke-width="1.2" opacity="0.5"/>
    <circle cx="-18" cy="92" r="7" fill="${tone(1)}" stroke="${tone(0.5)}" stroke-width="1"/>
    <circle r="${M.r}" fill="url(#moon-shade)"/>
  </g>
</g>
<g id="tripod">
  ${leg(500, 578, 562, 760, 13)}
  ${leg(430, 574, 320, 852, 19)}
  ${leg(466, 584, 490, 790, 21)}
  <path d="M352 800L474 728" stroke="${tone(0.3)}" stroke-width="3" fill="none"/>
  <path id="hub" d="M418 556H512L504 596H426Z" fill="${tone(0.14)}" stroke="${tone(0.6)}" stroke-width="1.6" filter="url(#tex-dark)"/>
  <rect x="446" y="530" width="38" height="30" fill="${tone(0.2)}" stroke="${ink}" stroke-width="1.5"/>
  <circle cx="463" cy="522" r="24" fill="url(#knob)" stroke="${tone(0.75)}" stroke-width="2.4"/>
  <circle cx="463" cy="522" r="9" fill="${tone(0.8)}" stroke="${ink}" stroke-width="2"/>
  <path d="M484 520H512" stroke="${tone(0.15)}" stroke-width="12" stroke-linecap="round"/><circle cx="514" cy="520" r="10" fill="url(#knob)" stroke="${tone(0.6)}" stroke-width="1.5"/>
  <path id="saddle" d="M418 470L506 432L512 486L436 512Z" fill="${tone(0.12)}" stroke="${tone(0.5)}" stroke-width="1.4"/>
</g>
<g id="telescope" transform="translate(455 441) rotate(-24.5)" filter="url(#tex-photo)">
  <g id="focuser-knobs">
    <path d="M-244 -24L-240 -66" stroke="${tone(0.2)}" stroke-width="9"/><circle cx="-239" cy="-80" r="19" fill="url(#knob)" stroke="${tone(0.7)}" stroke-width="2"/>
    <path d="M-266 22L-286 62" stroke="${tone(0.2)}" stroke-width="9"/><circle cx="-290" cy="74" r="17" fill="url(#knob)" stroke="${tone(0.7)}" stroke-width="2"/>
  </g>
  ${tube(-352, -300, 24, 'tube-dark', `rx="5" stroke="${tone(0.5)}" stroke-width="1.5"`)}
  ${tube(-304, -208, 27, 'tube')}
  ${tube(-204, 66, 38, 'tube')}
  ${tube(72, 200, 41, 'tube')}
  ${tube(196, 282, 53, 'tube-dark', `stroke="${tone(0.5)}" stroke-width="1.2"`)}
  ${tube(-214, -194, 42, 'tube-dark', 'rx="3"')}
  ${tube(58, 80, 46, 'tube-dark', 'rx="3"')}
  <path id="tube-wear" d="M-96 -30C-84 -20 -92 -4 -78 4M-70 -34L-62 -22" stroke="${tone(0.25)}" stroke-width="3" fill="none" opacity="0.7"/>
  <ellipse id="objective-rim" cx="282" cy="0" rx="26" ry="55" fill="${ink}" stroke="${tone(0.95)}" stroke-width="5"/>
  <ellipse cx="285" cy="2" rx="17" ry="43" fill="${tone(0.05)}" stroke="${tone(0.3)}" stroke-width="1.5"/>
</g>
${yel.svg}`;
  return { title: 'DISCOVER', desc: 'Refracting telescope on a tripod under the Moon and a star field, torn signal-yellow sheet in the lower right.', defs, art };
}

// =====================================================================================
// 04 FILES — archive folders with a binder clip
// =====================================================================================
function files() {
  const yel = piece([{ x: 412, y: 878, torn: true, amp: 9, core: 15, seed: 81 }, { x: 520, y: 742, torn: true, amp: 9, core: 15, seed: 83 }, { x: 646, y: 668, torn: true, amp: 8, core: 14, seed: 87 }, { x: 762, y: 628, torn: true, amp: 7, core: 13, seed: 89 }, { x: 858, y: 586 }, { x: 940, y: 580 }, { x: 940, y: 940 }, { x: 412, y: 940 }], { id: 'yellow', kind: 'signal', seed: 17 });
  const sheet = (id, pts, t, tex = 'tex-ivory') => poly(pts, `id="${id}" fill="${tone(t)}" stroke="${tone(Math.max(0, t - 0.5))}" stroke-width="1.6" stroke-linejoin="round" filter="url(#${tex})"`);
  const defs = [
    linear('front-shade', 0, 0, 1, 1, [[0, WHITE, 0.1], [0.4, ink, 0], [1, ink, 0.32]]),
    linear('stack-shade', 0, 0, 0, 1, [[0, ink, 0], [0.5, ink, 0.12], [1, ink, 0.6]]),
    linear('clip-body', 0, 0, 0, 1, [[0, tone(0.34)], [0.14, tone(0.1)], [1, ink]]),
  ].join('\n');
  const art = `
<g id="folder-stack">
  ${sheet('sheet-back-1', [[262, 304], [440, 299], [452, 321], [620, 300], [766, 292], [770, 316], [812, 314], [808, 660], [262, 660]], 0.94)}
  ${sheet('sheet-back-2', [[236, 324], [470, 332], [472, 356], [812, 338], [808, 660], [236, 660]], 0.84)}
  ${sheet('folder-back', [[300, 374], [314, 362], [466, 358], [480, 386], [802, 362], [800, 660], [300, 660]], 0.5, 'tex-grey')}
  <g id="fanned-edges">
    ${sheet('edge-1', [[150, 446], [182, 432], [192, 748], [160, 722]], 0.66, 'tex-grey')}
    ${sheet('edge-2', [[176, 374], [238, 364], [242, 792], [186, 762]], 0.9)}
    ${sheet('edge-3', [[192, 412], [240, 402], [252, 802], [206, 778]], 0.72, 'tex-grey')}
    ${sheet('edge-4', [[236, 324], [262, 322], [276, 818], [250, 802]], 0.56, 'tex-grey')}
    ${sheet('edge-5', [[262, 402], [302, 396], [302, 834], [276, 818]], 0.82)}
    <path d="M186 440V756M206 420V774M250 340V800M276 410V816" stroke="${ink}" stroke-width="2.4" opacity="0.75" fill="none"/>
    <rect x="140" y="300" width="170" height="560" fill="url(#stack-shade)"/>
  </g>
</g>
<g id="binder-clip">
  <path id="clip-wire-shadow" d="M497 374L535 300C515 270 518 232 550 226C582 232 585 270 566 300L612 372" fill="none" stroke="${ink}" stroke-width="9" stroke-linejoin="round"/>
  <path id="clip-wire" d="M497 374L535 300C515 270 518 232 550 226C582 232 585 270 566 300L612 372" fill="none" stroke="${tone(0.8)}" stroke-width="4.6" stroke-linejoin="round"/>
  <path id="clip-body" d="M468 296H616L621 374H486Z" fill="url(#clip-body)" stroke="${tone(0.35)}" stroke-width="1.4" stroke-linejoin="round" filter="url(#tex-dark)"/>
  <path d="M497 374L535 300M566 300L612 372" fill="none" stroke="${tone(0.8)}" stroke-width="4.6" opacity="0.9"/>
</g>
<g id="front-folder">
  <path id="front-face" d="M318 446L330 426L478 402L490 380L628 376L640 396L822 372L806 910H298Z" fill="${tone(0.56)}" stroke="${tone(0.56)}" stroke-width="6" stroke-linejoin="round" filter="url(#tex-grey)"/>
  <path id="front-top-edge" d="M318 446L330 426L478 402L490 380L628 376L640 396L822 372" fill="none" stroke="${tone(0.92)}" stroke-width="2.4" stroke-linejoin="round" opacity="0.85"/>
  <path d="M316 440L297 910H830L825 368Z" fill="url(#front-shade)"/>
  <g id="stamp" transform="rotate(-4 560 560)" filter="url(#tex-grey)">
    <text x="560" y="590" text-anchor="middle" font-family="'Space Grotesk'" font-weight="700" font-size="88" letter-spacing="7" fill="${tone(0.2)}" fill-opacity="0.72">FILES</text>
    <path d="M410 498H712" stroke="${tone(0.2)}" stroke-width="3" opacity="0.5"/>
  </g>
</g>
${yel.svg}`;
  return { title: 'FILES', desc: 'Stack of archive folders held by a binder clip, the front folder stamped FILES (Space Grotesk Bold), torn signal-yellow sheet in the lower right.', defs, art, fonts: true };
}

// =====================================================================================
// 05 STANDARDS — fountain pen ticking a checkbox
// =====================================================================================
function standards() {
  const yUL = piece([{ x: 10, y: 336 }, { x: 74, y: 345, torn: true, amp: 5, core: 7, seed: 91 }, { x: 132, y: 352, torn: true, amp: 5, core: 7, seed: 93 }, { x: 166, y: 390, torn: true, amp: 5, core: 7, seed: 97 }, { x: 244, y: 402 }, { x: 244, y: 480 }, { x: 10, y: 480 }], { id: 'yellow-upper-left', kind: 'signal', seed: 19 });
  const yLR = piece([{ x: 560, y: 700 }, { x: 800, y: 690 }, { x: 792, y: 722, torn: true, amp: 5, core: 6, seed: 101 }, { x: 722, y: 790, torn: true, amp: 6, core: 6, seed: 103 }, { x: 578, y: 770 }], { id: 'yellow-lower-right', kind: 'signal', seed: 23 });
  const T = (x, y, seed, amp = 8) => ({ x, y, torn: true, amp, core: 8, seed });
  const sheet = piece([T(20, 478, 111, 6), T(150, 426, 113), T(236, 400, 117, 6), T(340, 412, 119), T(470, 376, 121, 6), T(566, 386, 123), T(690, 424, 127, 6), T(800, 432, 129), { x: 930, y: 476 }, T(930, 688, 131, 6), T(770, 700, 133), T(610, 762, 137), T(440, 792, 139, 7), T(305, 838, 141), T(170, 748, 143), { x: 20, y: 650 }], {
    id: 'sheet', kind: 'grey', seed: 29,
    inner: `<path id="pen-shadow" d="M405 642L520 566L700 452L930 500L930 600L640 640L470 668Z" fill="${ink}" opacity="0.5" filter="url(#soft)"/><rect x="20" y="370" width="910" height="480" fill="url(#sheet-shade)"/>`,
  });
  const metal = [[0, tone(0.3)], [0.14, tone(0.72)], [0.32, tone(1)], [0.5, tone(0.78)], [0.68, tone(0.36)], [0.86, tone(0.62)], [1, tone(0.14)]];
  const defs = [
    linear('sheet-shade', 0, 0, 1, 1, [[0, WHITE, 0.14], [0.5, ink, 0], [1, ink, 0.2]]),
    linear('metal', 0, 0, 1, 0, metal),
    linear('barrel', 0, 0, 1, 0, [[0, tone(0.04)], [0.16, tone(0.46)], [0.24, tone(0.12)], [0.62, ink], [0.82, tone(0.28)], [1, ink]]),
    linear('nib', 0, 0, 1, 0, [[0, tone(0.34)], [0.3, tone(0.96)], [0.495, tone(0.84)], [0.505, tone(0.5)], [0.75, tone(0.66)], [1, tone(0.16)]]),
  ].join('\n');
  const art = `
${yUL.svg}
${yLR.svg}
${sheet.svg}
<g id="checkbox" transform="rotate(-7.4 328 624)">
  <rect id="box-fill" x="238" y="555" width="180" height="138" fill="${signal}" filter="url(#tex-signal)"/>
  <rect id="box-border" x="219" y="536" width="218" height="176" fill="none" stroke="${ink}" stroke-width="12"/>
  <path id="tick" d="M258 612L320 668L404 540" fill="none" stroke="${ink}" stroke-width="21" stroke-linejoin="miter" stroke-miterlimit="6"/>
</g>
<g id="pen" transform="translate(405 640) rotate(29.1)">
  <g filter="url(#tex-dark)">
    <path id="barrel" d="M-76 -335L-86 -900H86L76 -335Z" fill="url(#barrel)" stroke="${ink}" stroke-width="2"/>
  </g>
  <g filter="url(#tex-photo)">
    <path id="collar" d="M-78 -336V-268Q0 -250 78 -268V-336Q0 -350 -78 -336Z" fill="url(#metal)" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-78 -322Q0 -336 78 -322M-78 -282Q0 -264 78 -282" fill="none" stroke="${ink}" stroke-width="3" opacity="0.75"/>
    <path id="section" d="M-58 -264Q0 -250 58 -264L40 -196H-40Z" fill="url(#metal)" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
    <path id="nib" d="M0 0C-9 -42 -47 -96 -51 -140C-53 -166 -45 -186 -38 -200H38C45 -186 53 -166 51 -140C47 -96 9 -42 0 0Z" fill="url(#nib)" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>
    <path id="nib-engraving" d="M-6 -30C-14 -66 -38 -104 -40 -140C-41 -158 -36 -174 -30 -186M6 -30C14 -66 38 -104 40 -140C41 -158 36 -174 30 -186" fill="none" stroke="${tone(0.22)}" stroke-width="1.6" opacity="0.8"/>
    <path id="slit" d="M0 -4V-142" stroke="${ink}" stroke-width="2.2"/>
    <circle id="breather" cx="0" cy="-150" r="9.5" fill="${ink}"/>
  </g>
</g>`;
  return { title: 'STANDARDS', desc: 'Fountain pen ticking a signal-yellow checkbox on a torn sheet, with torn signal-yellow paper behind.', defs, art };
}

export const COVERS = [
  { key: 'about', label: 'ABOUT', line: 'Our identity and mission.', make: about },
  { key: 'now', label: 'NOW', line: 'Global news and major updates.', make: now },
  { key: 'discover', label: 'DISCOVER', line: 'Science, knowledge and explainers.', make: discover },
  { key: 'files', label: 'FILES', line: 'Investigations and deep dives.', make: files },
  { key: 'standards', label: 'STANDARDS', line: 'Research, fact-checking and editorial principles.', make: standards },
];
