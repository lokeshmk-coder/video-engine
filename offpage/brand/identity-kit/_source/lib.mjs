/*
 * OFFPAGE identity kit — shared geometry and SVG helpers.
 *
 * Authority: ../../logo/offpage-wordmark.json (the traced wordmark) and ../../brand.mjs (tokens).
 * The wordmark is only ever placed with a uniform scale + translate. Its path data is
 * copied verbatim from the JSON and is never edited here.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE, DERIVED, LABELS } from '../../brand.mjs';

export const SRC = dirname(fileURLToPath(import.meta.url));
export const KIT = join(SRC, '..');
export const BRAND = join(KIT, '..');
export { PALETTE, DERIVED, LABELS };

export const C = {
  ink: PALETTE.ink, ivory: PALETTE.ivory, signal: PALETTE.signal,
  paperLight: DERIVED.paper.light, shade1: DERIVED.paper.shade1, shade2: DERIVED.paper.shade2, shade3: DERIVED.paper.shade3,
  inkLift1: DERIVED.inkPaper.lift1, inkLift2: DERIVED.inkPaper.lift2,
  signalShade: DERIVED.signal.shade, signalLight: DERIVED.signal.light,
};

export const IDENT = {
  brand: 'OFFPAGE', tagline: 'Beyond the Obvious.', taglineCaps: 'BEYOND THE OBVIOUS',
  domain: 'offpagemedia.net', handle: '@offpagemedia',   // registered and approved domain (confirmed 2026-11-25)
};

// ---------------------------------------------------------------- wordmark
export const WM = JSON.parse(fs.readFileSync(join(BRAND, 'logo', 'offpage-wordmark.json'), 'utf8'));
export const WM_W = WM.viewBox[2], WM_H = WM.viewBox[3], WM_CAP = WM.capHeight;   // 4425 x 964, cap 962
/** Width of the wordmark (to the right edge of the full stop) for a given cap height. */
export const wmWidth = (capH) => WM_W * capH / WM_CAP;
/** Width of the letters only (O..E, no full stop) for a given cap height. */
export const WM_LETTERS_W = WM.letters.at(-1).x + WM.letters.at(-1).width;          // 4039
const f = (n) => +n.toFixed(3);

/**
 * The OFFPAGE. wordmark as an SVG group: top-left at (x, y), uniform scale from cap height.
 * opts: letters (colour), dot (colour), noDot (badge usage only), id
 */
export function wordmark(x, y, capH, o = {}) {
  const s = capH / WM_CAP, letters = o.letters || C.ink, dot = o.dot || C.signal;
  const paths = WM.paths.map((p) => `<path id="${o.idPrefix || ''}${p.name}" transform="translate(${p.x} 0)" d="${p.d}"/>`).join('\n    ');
  const fs_ = WM.fullStop;
  return `<g ${o.id ? `id="${o.id}" ` : ''}transform="translate(${f(x)} ${f(y)}) scale(${f(s * 1e6) / 1e6})" aria-label="OFFPAGE.">
  <g fill="${letters}" fill-rule="evenodd">
    ${paths}
  </g>${o.noDot ? '' : `\n  <circle id="${o.idPrefix || ''}full-stop" cx="${fs_.cx}" cy="${fs_.cy}" r="${fs_.r}" fill="${dot}"/>`}
</g>`;
}

// ---------------------------------------------------------------- outlined type (from brand fonts)
export const GLYPHS = JSON.parse(fs.readFileSync(join(SRC, 'glyphs.json'), 'utf8'));
export const FONT = {
  'spacegrotesk-500': { family: 'Space Grotesk', weight: 500 },
  'spacegrotesk-700': { family: 'Space Grotesk', weight: 700 },
  'barlowcondensed-800': { family: 'Barlow Condensed', weight: 800 },
  'playfair-italic-700': { family: 'Playfair Display', weight: 700, style: 'italic' },
  'playfair-700': { family: 'Playfair Display', weight: 700 },
  'inter-400': { family: 'Inter', weight: 400 },
  'inter-600': { family: 'Inter', weight: 600 },
  'plexmono-400': { family: 'IBM Plex Mono', weight: 400 },
  'plexmono-500': { family: 'IBM Plex Mono', weight: 500 },
  'plexmono-600': { family: 'IBM Plex Mono', weight: 600 },
};
/** cap height in px for a font size */
export const capOf = (style, fontSize) => fontSize * GLYPHS[style].sourceCapHeightUnits / GLYPHS[style].unitsPerEm;
export const sizeForCap = (style, capH) => capH * GLYPHS[style].unitsPerEm / GLYPHS[style].sourceCapHeightUnits;

/** Advance width of a string in px (kerning included), letterSpacing in px between glyphs. */
export function measure(style, text, fontSize, letterSpacing = 0) {
  const G = GLYPHS[style], k = capOf(style, fontSize) / 1000;
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    const g = G.glyphs[text[i]] || G.glyphs['n'];
    w += g.adv * k;
    if (i < text.length - 1) w += (G.kerning[text[i] + text[i + 1]] || 0) * k + letterSpacing;
  }
  return w;
}

/**
 * Text converted to outlines: returns { svg, width } with the cap top at (x, y).
 * tracking: px added between glyphs. Used for logo lock-ups so they need no font.
 */
export function outlineText(style, text, x, y, capH, o = {}) {
  const G = GLYPHS[style], k = capH / 1000, tr = o.tracking || 0;
  let cx = 0; const parts = [];
  for (let i = 0; i < text.length; i++) {
    const g = G.glyphs[text[i]];
    if (!g) throw new Error(`glyph "${text[i]}" missing for ${style}`);
    if (g.d) parts.push(`<path transform="translate(${f(cx / k)} 0)" d="${g.d}"/>`);
    cx += g.adv * k;
    if (i < text.length - 1) cx += (G.kerning[text[i] + text[i + 1]] || 0) * k + tr;
  }
  let ox = x;
  if (o.align === 'center') ox = x - cx / 2; else if (o.align === 'right') ox = x - cx;
  return {
    width: cx,
    svg: `<g ${o.id ? `id="${o.id}" ` : ''}fill="${o.fill || C.ink}" transform="translate(${f(ox)} ${f(y + capH)}) scale(${f(k * 1e6) / 1e6})" aria-label="${text}">${parts.join('')}</g>`,
  };
}
/** Tracking (px) that makes `text` exactly `targetW` wide at cap height capH. */
export function trackingToFit(style, text, capH, targetW) {
  const nat = outlineText(style, text, 0, 0, capH).width;
  return (targetW - nat) / (text.length - 1);
}

// ---------------------------------------------------------------- live (editable) text
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export { esc };
/** Live text element; (x, y) is the baseline. */
export function text(style, str, x, y, fontSize, o = {}) {
  const F = FONT[style];
  const attrs = [`x="${f(x)}"`, `y="${f(y)}"`, `font-family="${F.family}"`, `font-weight="${F.weight}"`, `font-size="${f(fontSize)}"`, `fill="${o.fill || C.ink}"`];
  if (F.style) attrs.push(`font-style="${F.style}"`);
  if (o.ls) attrs.push(`letter-spacing="${f(o.ls)}"`);
  if (o.anchor) attrs.push(`text-anchor="${o.anchor}"`);
  if (o.id) attrs.push(`id="${o.id}"`);
  if (o.opacity != null) attrs.push(`opacity="${o.opacity}"`);
  return `<text ${attrs.join(' ')}>${esc(str)}</text>`;
}

/**
 * Headline block. lines: [[{t, hl}], ...] or ['plain line', ...]. hl = highlight colour behind span.
 * Returns svg plus the computed bottom. Highlight blocks are sized from font metrics for the sample
 * copy; when the copy is edited in a design tool, resize the block (it is the rect directly before the text).
 */
export function headline(style, lines, x, y, fontSize, o = {}) {
  const lh = o.lineHeight || fontSize * 1.0, cap = capOf(style, fontSize), ls = o.ls || 0;
  const padX = o.padX ?? fontSize * 0.1, padTop = o.padTop ?? fontSize * 0.14, padBot = o.padBot ?? fontSize * 0.16;
  let out = [], baseline = y + cap;
  for (const line of lines) {
    const spans = typeof line === 'string' ? [{ t: line }] : line;
    let cx = x; const tsp = [];
    spans.forEach((sp, i) => {
      const w = measure(style, sp.t, fontSize, ls);
      if (sp.hl) out.push(`<rect class="highlight" x="${f(cx - padX)}" y="${f(baseline - cap - padTop)}" width="${f(w + padX * 2)}" height="${f(cap + padTop + padBot)}" fill="${sp.hl}"/>`);
      tsp.push({ ...sp, x: cx });
      cx += w + ls + (spans[i + 1]?.tight ? 0 : measure(style, ' ', fontSize, ls));
    });
    const F = FONT[style];
    out.push(`<text font-family="${F.family}" font-weight="${F.weight}" font-size="${f(fontSize)}"${F.style ? ` font-style="${F.style}"` : ''}${ls ? ` letter-spacing="${f(ls)}"` : ''} y="${f(baseline)}">` +
      tsp.map((s) => `<tspan x="${f(s.x)}" fill="${s.color || o.fill || C.ink}">${esc(s.t)}</tspan>`).join('') + '</text>');
    baseline += lh;
  }
  return { svg: `<g class="headline">${out.join('\n')}</g>`, bottom: baseline - lh + fontSize * 0.25 };
}

/** Wrap a paragraph to a max width using font metrics; returns lines. */
export function wrap(style, str, fontSize, maxW) {
  const words = str.split(' '), lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (measure(style, t, fontSize) > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
export function paragraph(style, str, x, y, fontSize, maxW, o = {}) {
  const lines = wrap(style, str, fontSize, maxW), lh = o.lineHeight || fontSize * 1.4;
  return { svg: lines.map((l, i) => text(style, l, x, y + i * lh, fontSize, o)).join('\n'), bottom: y + (lines.length - 1) * lh, lines: lines.length };
}

// ---------------------------------------------------------------- torn paper
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Points from a to b along a ripped edge: broad wander plus fine fibre teeth. */
export function tornEdge(a, b, o = {}) {
  const R = rng(o.seed || 7), amp = o.amp ?? 14, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  const nx = -dy / L, ny = dx / L, pts = [];
  const p1 = R() * 6.28, p2 = R() * 6.28, f1 = 1 + R() * 2, f2 = 4 + R() * 5;
  let t = 0;
  while (t < L) {
    const u = t / L, env = Math.min(1, u * 12, (1 - u) * 12);
    const wander = (Math.sin(u * f1 * 6.28 + p1) * 0.6 + Math.sin(u * f2 * 6.28 + p2) * 0.4) * amp;
    const teeth = (R() - 0.5) * amp * 0.55;
    const off = (wander + teeth) * env + (o.bias || 0) * env;
    pts.push([a[0] + dx * u + nx * off, a[1] + dy * u + ny * off]);
    t += (o.step || 7) * (0.5 + R());
  }
  pts.push([b[0], b[1]]);
  return pts;
}
const pathOf = (pts) => 'M ' + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L ') + ' Z';

/**
 * A sheet of paper. verts: [{x, y, torn, amp, seed}] — `torn` describes the edge leaving that vertex.
 * o: fill, core (px of the lighter torn fibre showing past the face; 0 = none), shadow (filter id or false),
 *    grain (filter id or false), image (pattern/fill id painted on the face), id.
 */
export function paper(verts, o = {}) {
  const face = [], core = [];
  const cx = verts.reduce((s, v) => s + v.x, 0) / verts.length, cy = verts.reduce((s, v) => s + v.y, 0) / verts.length;
  verts.forEach((v, i) => {
    const w = verts[(i + 1) % verts.length];
    if (v.torn) {
      const seed = (v.seed || o.seed || 3) + i * 101;
      const e = tornEdge([v.x, v.y], [w.x, w.y], { amp: v.amp, seed });
      face.push(...e.slice(0, -1));
      // core: the same rip pushed outward (away from the centroid) by `core` px with its own fibres
      const mx = (v.x + w.x) / 2 - cx, my = (v.y + w.y) / 2 - cy, dx = w.x - v.x, dy = w.y - v.y, L = Math.hypot(dx, dy);
      let nx = -dy / L, ny = dx / L; if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
      const c = o.core ?? 12, e2 = tornEdge([v.x, v.y], [w.x, w.y], { amp: (v.amp ?? 14) * 0.8, seed: seed + 7, step: 4 });
      core.push(...e2.slice(0, -1).map((p, j) => [p[0] + nx * c * (0.55 + 0.45 * Math.abs(Math.sin(j * 0.7 + seed))), p[1] + ny * c * (0.55 + 0.45 * Math.abs(Math.sin(j * 0.7 + seed)))]));
    } else { face.push([v.x, v.y]); core.push([v.x, v.y]); }
  });
  const sh = o.shadow === false ? '' : ` filter="url(#${o.shadow || 'shadow'})"`;
  const hasCore = verts.some((v) => v.torn) && (o.core ?? 12) > 0;
  const grain = o.grain === false ? '' : `<path d="${pathOf(face)}" fill="${o.fill || C.ivory}" filter="url(#${o.grain || 'grain'})" opacity="1"/>`;
  return `<g${o.id ? ` id="${o.id}"` : ''} class="paper"${sh}>
  ${hasCore ? `<path class="torn-core" d="${pathOf(core)}" fill="${o.coreFill || C.paperLight}"/>` : ''}
  <path class="face" d="${pathOf(face)}" fill="${o.fill || C.ivory}"/>
  ${o.image ? `<path class="image" d="${pathOf(face)}" fill="url(#${o.image})"/>` : grain}
</g>`;
}

// ---------------------------------------------------------------- defs: shadow, grain, crumple, photo placeholder
export function defs(o = {}) {
  const s = o.scale || 1;
  return `<defs>
  <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%" color-interpolation-filters="sRGB">
    <feDropShadow dx="${2 * s}" dy="${5 * s}" stdDeviation="${3 * s}" flood-color="${C.ink}" flood-opacity="0.28"/>
    <feDropShadow dx="${5 * s}" dy="${14 * s}" stdDeviation="${12 * s}" flood-color="${C.ink}" flood-opacity="0.16"/>
  </filter>
  <filter id="shadowSoft" x="-10%" y="-10%" width="120%" height="130%" color-interpolation-filters="sRGB">
    <feDropShadow dx="${1 * s}" dy="${3 * s}" stdDeviation="${3 * s}" flood-color="${C.ink}" flood-opacity="0.16"/>
  </filter>
  <!-- paper grain: fibre speckle + low-frequency mottling, multiplied onto the fill -->
  <filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${0.85 / s}" numOctaves="3" seed="11" result="fine"/>
    <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0.09  0 0 0 0 0.09  0 0 0 0 0.09  0 0 0 2.4 -1.62" result="speck"/>
    <feTurbulence type="fractalNoise" baseFrequency="${0.006 / s}" numOctaves="2" seed="4" result="low"/>
    <feColorMatrix in="low" type="matrix" values="0 0 0 0 0.09  0 0 0 0 0.09  0 0 0 0 0.09  0 0 0 0.22 -0.08" result="mottle"/>
    <feMerge result="tex"><feMergeNode in="SourceGraphic"/><feMergeNode in="mottle"/><feMergeNode in="speck"/></feMerge>
    <feComposite in="tex" in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="grainInk" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${0.9 / s}" numOctaves="3" seed="17" result="fine"/>
    <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0.945  0 0 0 0 0.93  0 0 0 0 0.886  0 0 0 2.0 -1.38" result="speck"/>
    <feTurbulence type="fractalNoise" baseFrequency="${0.005 / s}" numOctaves="2" seed="9" result="low"/>
    <feColorMatrix in="low" type="matrix" values="0 0 0 0 0.945  0 0 0 0 0.93  0 0 0 0 0.886  0 0 0 0.16 -0.06" result="mottle"/>
    <feMerge result="tex"><feMergeNode in="SourceGraphic"/><feMergeNode in="mottle"/><feMergeNode in="speck"/></feMerge>
    <feComposite in="tex" in2="SourceGraphic" operator="in"/>
  </filter>
  <!-- crumpled paper relief -->
  <filter id="crumple" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="turbulence" baseFrequency="${0.0045 / s}" numOctaves="6" seed="23" result="t"/>
    <feDiffuseLighting in="t" surfaceScale="${6 * s}" diffuseConstant="1.05" lighting-color="${C.ivory}" result="lit"><feDistantLight azimuth="225" elevation="52"/></feDiffuseLighting>
    <feComposite in="lit" in2="SourceGraphic" operator="in"/>
  </filter>
  <!-- monochrome image placeholder: replace the pattern's content with a duotone (ink to ivory) photograph -->
  <filter id="photoNoise" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${0.004 / s} ${0.009 / s}" numOctaves="5" seed="31" result="t"/>
    <feColorMatrix in="t" type="matrix" values="0.9 0.9 0.9 0 -0.75  0.9 0.9 0.9 0 -0.75  0.9 0.9 0.9 0 -0.75  0 0 0 0 1" result="g"/>
    <feComponentTransfer in="g"><feFuncR type="table" tableValues="0.09 0.35 0.62 0.945"/><feFuncG type="table" tableValues="0.09 0.34 0.6 0.93"/><feFuncB type="table" tableValues="0.09 0.32 0.56 0.886"/></feComponentTransfer>
  </filter>
${o.extra || ''}
</defs>`;
}

/** Monochrome image slot. Draw as a paper piece face via `photo(id, ...)` then `image: id` on paper(). */
export function photoPattern(id, x, y, w, h, label = 'IMAGE — monochrome / duotone ink→ivory') {
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}">
  <rect width="${w}" height="${h}" fill="${C.shade3}" filter="url(#photoNoise)"/>
  <rect width="${w}" height="${h}" fill="${C.ink}" opacity="0.18"/>
  <text x="${w / 2}" y="${h / 2}" text-anchor="middle" font-family="IBM Plex Mono" font-weight="500" font-size="${Math.max(14, Math.round(w / 40))}" letter-spacing="2" fill="${C.ivory}" opacity="0.8">${esc(label)}</text>
</pattern>`;
}

// ---------------------------------------------------------------- documents
const FONT_FACES = [
  ['Space Grotesk', 'SpaceGrotesk/SpaceGrotesk[wght].ttf', '300 700', 'normal'],
  ['Playfair Display', 'PlayfairDisplay/PlayfairDisplay[wght].ttf', '400 900', 'normal'],
  ['Playfair Display', 'PlayfairDisplay/PlayfairDisplay-Italic[wght].ttf', '400 900', 'italic'],
  ['Inter', 'Inter/Inter[opsz,wght].ttf', '100 900', 'normal'],
  ['IBM Plex Mono', 'IBMPlexMono/IBMPlexMono-Regular.ttf', '400', 'normal'],
  ['IBM Plex Mono', 'IBMPlexMono/IBMPlexMono-Medium.ttf', '500', 'normal'],
  ['IBM Plex Mono', 'IBMPlexMono/IBMPlexMono-SemiBold.ttf', '600', 'normal'],
  ['Barlow Condensed', 'BarlowCondensed/BarlowCondensed-ExtraBold.ttf', '800', 'normal'],
];
/** @font-face rules; base = URL prefix of brand/fonts relative to the document. */
export const fontFaces = (base) => FONT_FACES.map(([fam, file, w, st]) =>
  `@font-face{font-family:"${fam}";src:url("${base}${file.replace(/\[/g, '%5B').replace(/\]/g, '%5D')}") format("truetype");font-weight:${w};font-style:${st}}`).join('\n');

/** Full SVG document. fontBase: relative path from the file to brand/fonts/ (only for files with live text). */
export function svgDoc(w, h, body, o = {}) {
  const style = o.fontBase ? `\n<style>\n${fontFaces(o.fontBase)}\n</style>` : '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- ${o.comment || 'OFFPAGE identity kit'}
     Generated by offpage/brand/identity-kit/_source. Brand colours: ink ${C.ink}, ivory ${C.ivory}, signal ${C.signal}.
     The OFFPAGE. wordmark is traced artwork from brand/logo/offpage-wordmark.json, placed with uniform scale only. -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${o.title ? ` role="img" aria-label="${esc(o.title)}"` : ''}>${o.title ? `\n<title>${esc(o.title)}</title>` : ''}${style}
${body}
</svg>
`;
}

export function write(rel, content) {
  const p = join(KIT, rel);
  fs.mkdirSync(dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
  return rel;
}

/** Largest font size (<= max) at which every headline line fits maxW. */
export function fitFont(style, lines, maxW, max, ls = 0) {
  const widest = Math.max(...lines.map((l) => measure(style, typeof l === 'string' ? l : l.map((s) => s.t).join(' '), 100, ls)));
  return Math.min(max, Math.floor(100 * maxW / widest));
}
