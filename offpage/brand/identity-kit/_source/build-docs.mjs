/*
 * Master brand board, brand guidelines (HTML + PDF) and the small-size evidence renders.
 * Run after render.mjs and build-tests.mjs (it reads exports/qc/*.json).
 *   node identity-kit/_source/build-docs.mjs
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '../../../tools/lib/common.mjs';
import { KIT, C, IDENT, wordmark, fontFaces, WM_W, WM_H } from './lib.mjs';
import { IDENTITY, STYLE, STANDARDS } from '../../brand.mjs';
import { CATEGORIES } from '../../categories.mjs';
import { BUMPERS } from '../../bumpers.mjs';
import { LOCKUP } from './build-logos.mjs';
import { SAFE } from './safe-areas.mjs';

const VERSION = '1.2';
const W = (rel, s) => { const p = join(KIT, rel); fs.mkdirSync(join(p, '..'), { recursive: true }); fs.writeFileSync(p, s); return p; };
const J = (rel) => JSON.parse(fs.readFileSync(join(KIT, rel), 'utf8'));
const SWEEP = J('exports/qc/size-sweep.json'), AVATARS = J('exports/qc/avatar-display-test.json'), LAYOUT = J('exports/qc/layout-check.json');
const DISPLAY = J('exports/qc/display-test.json'), CONTRAST = J('exports/qc/contrast-check.json');

// ---------------------------------------------------------------- colour data
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const cmyk = (h) => { const [r, g, b] = rgb(h).map((v) => v / 255), k = 1 - Math.max(r, g, b); return [r, g, b].map((v) => Math.round((1 - v - k) / (1 - k) * 100)).concat(Math.round(k * 100)); };
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const lum = (h) => { const [r, g, b] = rgb(h); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const COLOURS = [
  { name: 'Charcoal (Ink)', token: 'ink', hex: C.ink, role: 'Type, grounds, the wordmark on light grounds' },
  { name: 'Ivory (Paper)', token: 'ivory', hex: C.ivory, role: 'Paper grounds, reversed type and wordmark' },
  { name: 'Signal Yellow', token: 'signal', hex: C.signal, role: 'The full stop, highlights, pillar blocks, torn accents, text on ink only' },
];
const PAIRS = [];
for (const fg of COLOURS) for (const bg of COLOURS) if (fg !== bg) {
  const r = contrast(fg.hex, bg.hex);
  PAIRS.push({ fg, bg, r, verdict: r >= 7 ? 'AAA · any size' : r >= 4.5 ? 'AA · any size' : r >= 3 ? 'AA large only' : 'Never use for text' });
}

// ---------------------------------------------------------------- evidence summaries
const MIN = SWEEP.minimum;
const probeNames = Object.keys(SWEEP.primary[0]).filter((k) => typeof SWEEP.primary[0][k] === 'object');
const avatarSummary = (name) => AVATARS.filter((a) => a.avatar === name);
// wordmark clearance in the kit's own templates (distance from the wordmark to the canvas edge and to the nearest readable element, in X)
const clearance = [];
for (const l of LAYOUT) {
  // master wordmarks (id wordmark / wm, rule ½ X) and badge letters (aria OFFPAGE., no id, rule ½ badge cap)
  const marks = l.boxes.filter((b) => b.tag === 'g' && b.aria === 'OFFPAGE.').map((b) => ({ ...b, kind: ['wordmark', 'wm'].includes(b.id) ? 'wordmark' : 'badge' }));
  const svg = fs.readFileSync(join(KIT, l.file), 'utf8'), [, VW, VH] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
  for (const m of marks) {
    const X = (m.y1 - m.y0) * 962 / 964, others = l.boxes.filter((b) => b !== m && !(b.x0 >= m.x0 - 1 && b.x1 <= m.x1 + 1 && b.y0 >= m.y0 - 1 && b.y1 <= m.y1 + 1) && !(m.x0 >= b.x0 - 1 && m.x1 <= b.x1 + 1 && m.y0 >= b.y0 - 1 && m.y1 <= b.y1 + 1));
    const edge = Math.min(m.x0, m.y0, VW - m.x1, VH - m.y1);
    const gap = (b) => Math.max(b.x0 - m.x1, m.x0 - b.x1, b.y0 - m.y1, m.y0 - b.y1);
    const near = others.length ? Math.min(...others.map(gap)) : Infinity;
    clearance.push({ file: l.file.split('/').pop(), kind: m.kind, X: +X.toFixed(1), edge: +(edge / X).toFixed(2), near: near === Infinity ? null : +(near / X).toFixed(2), pass: Math.min(edge, near) / X >= 0.5 });
  }
}
fs.writeFileSync(join(KIT, 'exports/qc/clearance-check.json'), JSON.stringify(clearance, null, 1));

// ---------------------------------------------------------------- inline misuse examples (wordmark geometry is never edited; transforms illustrate misuse)
const wmSvg = (o = {}) => `<svg viewBox="-300 -300 ${WM_W + 600} ${WM_H + 600}" xmlns="http://www.w3.org/2000/svg"><rect x="-300" y="-300" width="${WM_W + 600}" height="${WM_H + 600}" fill="${o.bg || C.ivory}"/><g ${o.t ? `transform="${o.t}"` : ''}>${wordmark(0, 0, 962, { letters: o.letters || C.ink, dot: o.dot || C.signal })}</g></svg>`;
const DONTS = [
  ['Do not stretch or squash', wmSvg({ t: 'translate(0 -200) scale(1 1.4)' })],
  ['Do not recolour the full stop or letters', wmSvg({ dot: '#D2463C', letters: '#3E5C8A' })],
  ['Do not retype the logo in a font', `<svg viewBox="0 0 1000 300" xmlns="http://www.w3.org/2000/svg"><rect width="1000" height="300" fill="${C.ivory}"/><text x="500" y="196" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="170" fill="${C.ink}">OFFPAGE<tspan fill="${C.signal}">.</tspan></text></svg>`],
  ['Do not rotate or set on a curve', wmSvg({ t: `rotate(-12 ${WM_W / 2} ${WM_H / 2})` })],
  ['Do not outline or add effects', wmSvg({ letters: 'none' }).replace('fill="none"', `fill="none" stroke="${C.ink}" stroke-width="22"`)],
  ['Do not put the signal full stop on a yellow ground', wmSvg({ bg: C.signal })],
  ['Do not place on low-contrast or busy grounds', wmSvg({ bg: '#8C8A84', letters: '#6E6C66' })],
  ['Do not move, enlarge or detach the full stop', wmSvg().replace(/cx="4258" cy="797" r="165"/, 'cx="4258" cy="300" r="300"')],
];
const DOS = [
  ['Primary on ivory', 'logos/svg/offpage-logo-horizontal-tagline-primary.svg', C.ivory],
  ['Reverse on ink', 'logos/svg/offpage-logo-horizontal-tagline-reverse.svg', C.ink],
  ['Mono black on signal yellow', 'logos/svg/offpage-logo-horizontal-mono-black.svg', C.signal],
  ['Mono ivory on dark photography', 'logos/svg/offpage-logo-horizontal-mono-ivory.svg', '#4A4946'],
];

// ---------------------------------------------------------------- shared CSS
const css = (fontBase) => `${fontFaces(fontBase)}
:root{--ink:${C.ink};--ivory:${C.ivory};--signal:${C.signal}}
*{box-sizing:border-box} body{margin:0;background:var(--ivory);color:var(--ink);font-family:Inter,sans-serif;-webkit-font-smoothing:antialiased}
.label{font-family:"IBM Plex Mono";font-weight:600;font-size:11px;letter-spacing:.14em;text-transform:uppercase}
.mono{font-family:"IBM Plex Mono"} .grot{font-family:"Space Grotesk";font-weight:700} .serif{font-family:"Playfair Display"} .cond{font-family:"Barlow Condensed";font-weight:800}
img{display:block;max-width:100%}
.hl{background:var(--signal);padding:0 .12em}`;

// ================================================================ BOARD
function board() {
  const fb = '../../../fonts/', A = (p) => '../../' + p;
  return `<!doctype html><html><head><meta charset="utf-8"><title>OFFPAGE: master brand board v${VERSION}</title><style>${css(fb)}
body{width:1500px;height:1000px;overflow:hidden;background:var(--ivory)}
.top{display:flex;align-items:center;justify-content:space-between;padding:14px 28px;border-bottom:1.5px solid var(--ink)}
.top .l{display:flex;gap:18px;align-items:center}
.grid{padding:0 28px}
.cell{padding:14px 16px 10px;border-right:1px solid rgba(23,23,23,.25)} .cell:last-child{border-right:0}
.row{display:grid;border-bottom:1px solid rgba(23,23,23,.25)}
.cap{font-family:"IBM Plex Mono";font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;margin-top:6px;text-align:center}
.sw{height:48px;border:1px solid rgba(23,23,23,.15)}
.r1{grid-template-columns:1.45fr 1fr 1fr .95fr;height:250px} .r2{grid-template-columns:.95fr 1.25fr 1fr;height:150px} .r3{grid-template-columns:.82fr 1.4fr .62fr 1.16fr;height:300px} .r3 .cell,.r2 .cell{overflow:hidden} .r4{grid-template-columns:1.4fr 1fr .55fr .75fr;height:240px}
.aa{font-size:44px;line-height:1} .sub{font-family:"IBM Plex Mono";font-size:9px;letter-spacing:.12em;text-transform:uppercase;opacity:.75;margin-top:10px}
</style></head><body>
<div class="top"><div class="l"><img src="${A('logos/svg/offpage-logo-horizontal-primary.svg')}" style="height:20px"><span class="label">Brand identity kit · v${VERSION}</span></div><span class="label">${IDENTITY.descriptor} · ${IDENT.domain}</span></div>
<div class="grid">
<div class="row r1">
  <div class="cell"><div class="label">Primary logo (with tagline)</div><img src="${A('logos/svg/offpage-logo-horizontal-tagline-primary.svg')}" style="width:88%;margin:38px auto 0"></div>
  <div class="cell"><div class="label">Secondary lock-up (stacked)</div><img src="${A('logos/svg/offpage-logo-stacked-primary.svg')}" style="width:74%;margin:30px auto 0"></div>
  <div class="cell"><div class="label">Supporting marks</div><div style="display:flex;justify-content:space-around;margin-top:30px">
    <div><img src="${A('logos/svg/offpage-mark-odot-primary.svg')}" style="height:120px"><div class="cap">O-dot (short mark)</div></div>
    <div><img src="${A('logos/svg/offpage-mark-folded-paper-primary-dimensional.svg')}" style="height:120px"><div class="cap">Folded paper</div></div></div></div>
  <div class="cell"><div class="label">Profile avatars</div><div style="display:flex;gap:12px;align-items:flex-end;justify-content:center;margin-top:22px">
    <div><img src="${A('avatars/png/offpage-avatar-instagram-wordmark-320.png')}" style="height:118px;border-radius:50%"><div class="cap">Instagram</div></div>
    <div><img src="${A('avatars/png/offpage-avatar-youtube-320.png')}" style="height:78px;border-radius:50%"><div class="cap">YouTube</div></div>
    <div><img src="${A('avatars/png/offpage-avatar-youtube-320.png')}" style="height:32px;border-radius:50%;margin:0 auto"><div class="cap">32 px</div></div></div></div>
</div>
<div class="row r2">
  <div class="cell"><div class="label">Colour</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px">${COLOURS.map((c) => `<div><div class="sw" style="background:${c.hex}"></div><div class="label" style="margin-top:6px;font-size:9.5px">${c.name}</div><div class="mono" style="font-size:10px">${c.hex} · ${rgb(c.hex).join(' ')}</div></div>`).join('')}</div>
  <div class="mono" style="font-size:8.5px;margin-top:5px;white-space:nowrap">Text: ink/ivory 15.3 · ink/yellow 11.5 · never yellow on ivory</div></div>
  <div class="cell"><div class="label">Typography</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:10px">
    <div><div class="aa grot">Aa</div><b style="font-size:11px">Space Grotesk</b><div style="font-size:10px">Brand, headlines, UI</div></div>
    <div><div class="aa serif" style="font-style:italic;font-weight:700">Aa</div><b style="font-size:11px">Playfair Display</b><div style="font-size:10px">DISCOVER, FILES, editorial</div></div>
    <div><div class="aa cond">AA</div><b style="font-size:11px">Barlow Cond.</b><div style="font-size:10px">NOW headlines only</div></div>
    <div><div class="aa" style="font-weight:400">Aa</div><b style="font-size:11px">Inter</b><div style="font-size:10px">Body, captions</div></div>
    <div><div class="aa mono" style="font-weight:500">Aa</div><b style="font-size:11px">IBM Plex Mono</b><div style="font-size:10px">Labels, data, timestamps</div></div></div></div>
  <div class="cell"><div class="label">Tagline &amp; positioning</div><div class="serif" style="font-style:italic;font-weight:700;font-size:30px;margin-top:14px"><span class="hl">${IDENT.tagline}</span></div><p style="font-size:12.5px;line-height:1.45;margin:10px 0 0;border-left:2px solid var(--signal);padding-left:10px">${IDENTITY.positioning}</p></div>
</div>
<div class="row r3">
  <div class="cell"><div class="label">Brand architecture</div>
    <div class="sub">Master brand</div><img src="${A('logos/svg/offpage-logo-horizontal-primary.svg')}" style="height:22px;margin-top:6px">
    <div class="sub">Editorial pillars (yellow block)</div>${['now', 'discover', 'files'].map((k) => `<img src="${A(`logos/svg/offpage-badge-${k}-on-light.svg`)}" style="height:21px;margin-top:7px">`).join('')}
    <div class="sub">Series (neutral block)</div><img src="${A('logos/svg/offpage-badge-weekly-on-light.svg')}" style="height:21px;margin-top:7px">
    <div style="font-size:9.5px;margin-top:8px;opacity:.85;line-height:1.35">Every story belongs to one pillar. WEEKLY is a recurring issue that collects across pillars.</div></div>
  <div class="cell"><div class="label">Reel / Short covers (9:16) · Story</div><div style="display:flex;gap:9px;margin-top:10px">${['reel-cover-now-9x16', 'reel-cover-discover-9x16', 'reel-cover-files-9x16', 'ig-story-9x16'].map((n) => `<img src="${A(`social/png/offpage-${n}.png`)}" style="height:188px;box-shadow:0 3px 8px rgba(23,23,23,.25)">`).join('')}</div><div class="mono" style="font-size:9px;margin-top:8px">Key content inside the 3:4 profile-grid crop</div></div>
  <div class="cell"><div class="label">Carousel (4:5)</div><img src="${A('social/png/offpage-ig-carousel-cover-4x5.png')}" style="height:200px;margin-top:10px;box-shadow:0 3px 8px rgba(23,23,23,.25)"></div>
  <div class="cell"><div class="label">YouTube · Share image · WEEKLY</div><div style="display:flex;gap:10px;margin-top:10px;align-items:flex-start"><div style="width:54%"><img src="${A('social/png/offpage-yt-thumbnail-16x9.png')}" style="width:100%;box-shadow:0 3px 8px rgba(23,23,23,.25)"><img src="${A('web/png/offpage-og-default-1200x630.png')}" style="width:100%;margin-top:9px;box-shadow:0 3px 8px rgba(23,23,23,.25)"></div><img src="${A('editorial/png/offpage-weekly-cover-4x5.png')}" style="width:42%;box-shadow:0 3px 8px rgba(23,23,23,.25)"></div></div>
</div>
<div class="row r4" style="border-bottom:0">
  <div class="cell"><div class="label">Video intro (FILES only, optional, ${BUMPERS.intro.seconds} s)</div><div style="display:flex;gap:8px;align-items:center;margin-top:16px">${[1, 2, 3].map((n) => `<img src="${A(`video/png/offpage-intro-frame-${n}-16x9.png`)}" style="width:30%">`).join('<span class="mono">→</span>')}</div></div>
  <div class="cell"><div class="label">Outro (${BUMPERS.outro.range.join('–')} s, platform-neutral)</div><img src="${A('video/png/offpage-outro-16x9.png')}" style="width:88%;margin-top:16px"></div>
  <div class="cell"><div class="label">Labels</div>${['breaking-news', 'explainer', 'deep-dive', 'source'].map((k) => `<img src="${A(`video/png/offpage-label-${k}.png`)}" style="height:24px;margin-top:12px">`).join('')}</div>
  <div class="cell"><div class="label">Textures &amp; elements</div><div style="display:flex;gap:10px;margin-top:12px"><div style="width:50%">${['ivory', 'signal', 'ink'].map((k) => `<img src="${A(`elements/png/offpage-torn-strip-${k}-2000.png`)}" style="width:100%;margin-top:6px">`).join('')}</div><img src="${A('elements/png/offpage-paper-crumpled-ivory-1080.png')}" style="width:46%"></div></div>
</div></div></body></html>`;
}

// ================================================================ GUIDELINES
function guidelines(qc) {
  const fb = '../../fonts/', A = (p) => '../' + p;
  let n = 0;
  const page = (title, body, o = {}) => `<section class="page${o.dark ? ' dark' : ''}"><header><span class="label">OFFPAGE brand guidelines v${VERSION}</span><span class="label">${String(++n).padStart(2, '0')} · ${title}</span></header><div class="body">${body}</div></section>`;
  const spec = (rows) => `<table class="spec">${rows.map((r) => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>`;
  const S = LOCKUP.stacked, T = LOCKUP.tagline;
  const yes = (b) => (b ? '<b>✓</b>' : '<b style="text-decoration:underline">✕</b>');
  const pct = (a, b) => `${Math.round(100 * a / b)} %`;
  const evidence = (s) => `<span class="ev">EVIDENCE</span> ${s}`;
  const safeRow = (k) => { const s = SAFE[k], t = s.text; return [`${s.use}<br><span class="note">${s.size.join(' × ')}</span>`, `Text: x ${t.x0}–${t.x1}, y ${t.y0}–${t.y1}${s.exclude.length ? `<br>Avoid: ${s.exclude.map((e) => `${e.why} (x ${e.x0}–${e.x1}, y ${e.y0}–${e.y1})`).join('; ')}` : ''}${s.crops.length ? `<br>Crops: ${s.crops.map((c) => `${c.name} x ${c.x0}–${c.x1}, y ${c.y0}–${c.y1}${c.coverOnly ? ' (covers)' : ''}${c.logoOnly ? ' (logo)' : ''}`).join('; ')}` : ''}<br><span class="note">${s.notes}</span>`]; };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>OFFPAGE: Brand Guidelines v${VERSION}</title><style>${css(fb)}
@page{size:297mm 210mm;margin:0}
.page{width:297mm;height:210mm;padding:13mm 16mm 11mm;position:relative;page-break-after:always;overflow:hidden;background:var(--ivory)}
.page.dark{background:var(--ink);color:var(--ivory)}
.page header{display:flex;justify-content:space-between;border-bottom:1.2px solid currentColor;padding-bottom:3mm;margin-bottom:6mm}
h1{font-family:"Space Grotesk";font-weight:700;font-size:28pt;line-height:1.02;margin:0 0 4mm;letter-spacing:-.01em}
h2{font-family:"Space Grotesk";font-weight:700;font-size:12.5pt;margin:0 0 2.2mm}
p,li{font-size:9.2pt;line-height:1.45;margin:0 0 2.3mm} ul{padding-left:4.5mm;margin:0}
.cols{display:grid;gap:7mm} .c2{grid-template-columns:1fr 1fr} .c3{grid-template-columns:repeat(3,1fr)} .c4{grid-template-columns:repeat(4,1fr)} .c5{grid-template-columns:repeat(5,1fr)} .c64{grid-template-columns:1.5fr 1fr}
.tile{padding:6mm;display:flex;align-items:center;justify-content:center;border:1px solid rgba(23,23,23,.15)}
.cap{font-family:"IBM Plex Mono";font-size:7.2pt;letter-spacing:.03em;margin-top:1.6mm;line-height:1.35}
.spec{border-collapse:collapse;width:100%;font-size:8.3pt} .spec th{text-align:left;font-family:"IBM Plex Mono";font-weight:500;font-size:7.3pt;letter-spacing:.05em;text-transform:uppercase;padding:1.4mm 4mm 1.4mm 0;vertical-align:top;width:32%;border-top:1px solid rgba(23,23,23,.2)} .spec td{padding:1.4mm 0;border-top:1px solid rgba(23,23,23,.2);vertical-align:top}
.grid{border-collapse:collapse;width:100%;font-size:7.6pt;font-family:"IBM Plex Mono"} .grid th,.grid td{border-top:1px solid rgba(23,23,23,.2);padding:1.1mm 1.6mm;text-align:left;vertical-align:middle} .grid th{font-weight:600;font-size:6.8pt;text-transform:uppercase;letter-spacing:.04em}
.dont svg{display:block;width:100%;height:auto;border:1px solid rgba(23,23,23,.15)} .x{font-family:"IBM Plex Mono";font-weight:600;font-size:7.4pt;margin-top:1.4mm} .x:before{content:"✕  "} .ok:before{content:"✓  "}
.shadow{box-shadow:0 1.2mm 3mm rgba(23,23,23,.25)} .pix{image-rendering:pixelated}
.note{font-family:"IBM Plex Mono";font-size:7.3pt;opacity:.78} .ev{font-family:"IBM Plex Mono";font-weight:600;font-size:6.6pt;letter-spacing:.08em;background:var(--ink);color:var(--ivory);padding:.3mm 1.2mm}
.tier{border:1.2px solid var(--ink);padding:4mm} .arrow{font-family:"IBM Plex Mono";text-align:center;font-size:12pt;margin:1.5mm 0}
.chip{display:inline-block;padding:1.2mm 2.4mm;font-family:"IBM Plex Mono";font-weight:600;font-size:8pt;letter-spacing:.06em}
</style></head><body>

<section class="page dark" style="display:flex;flex-direction:column;justify-content:space-between;padding:18mm">
  <img src="${A('logos/svg/offpage-logo-horizontal-tagline-reverse.svg')}" style="width:150mm;margin-top:26mm">
  <div><h1 style="font-size:38pt">Brand Guidelines</h1><p class="mono" style="font-size:9pt;letter-spacing:.12em">VERSION ${VERSION} · ${new Date().toISOString().slice(0, 10)} · ${IDENT.domain.toUpperCase()}</p>
  <p class="note" style="max-width:170mm">Built on the approved identity board (brand/reference) and the traced wordmark (brand/logo), with the visual-direction approval and corrections of v1.1 applied. Every numeric rule here comes from the supplied assets or from the test renders in exports/qc/.</p></div>
</section>

${page('Brand overview', `<div class="cols c2"><div><h1>Beyond<br>the <span class="hl">Obvious.</span></h1>
<p><b>OFFPAGE</b> is the official public brand: ${IDENTITY.descriptor.toLowerCase()}, ${IDENTITY.positioning.replace(/^An /, 'an ').replace(/\.$/, '')}.</p>
<p>Always write <b>OFFPAGE</b> in capitals. <b>OFFPAGE MEDIA</b> appears only inside the stacked secondary lock-up. There is no one-line "OFFPAGEMEDIA." logo. Website: <b>${IDENT.domain}</b>. Social handle: <b>${IDENT.handle}</b>.</p>
<p>The look is <b>editorial paper collage</b>: ${STYLE.description.replace(/^Editorial paper collage: /, '').replace(/\.$/, '')}. It should feel made by hand, edited with care and calm under pressure.</p></div>
<div>${spec([['Brand name', 'OFFPAGE'], ['Tagline', IDENT.tagline], ['Positioning', IDENTITY.positioning], ['Descriptor', IDENTITY.descriptor], ['Website', IDENT.domain], ['Handle', IDENT.handle], ['Editorial pillars', 'OFFPAGE NOW · OFFPAGE DISCOVER · OFFPAGE FILES'], ['Series', 'OFFPAGE WEEKLY'], ['Palette', 'Charcoal #171717 · Ivory #F1EDE2 · Signal Yellow #F1CC3D'], ['Typefaces', 'Space Grotesk · Playfair Display · Barlow Condensed · Inter · IBM Plex Mono'], ['Sources of truth', 'brand/logo/offpage-wordmark.json · brand/brand.mjs · brand/reference/']])}</div></div>`)}

${page('Brand architecture', `<div class="cols c64"><div>
<div class="tier"><div class="label">1 · Master brand</div><div style="display:flex;align-items:center;gap:8mm;margin-top:3mm"><img src="${A('logos/svg/offpage-logo-horizontal-tagline-primary.svg')}" style="width:85mm"><img src="${A('logos/svg/offpage-mark-odot-primary.svg')}" style="width:16mm"></div>
<p style="margin-top:3mm">OFFPAGE: the publication itself. Its signs are the wordmark <b>with the full stop</b> and the O-dot. They sign every channel, profile, website, outro and share card.</p></div>
<div class="arrow">↓ classifies every story</div>
<div class="tier"><div class="label">2 · Editorial pillars (content categories)</div><div style="display:flex;gap:6mm;margin-top:3mm">${['now', 'discover', 'files'].map((k) => `<img src="${A(`logos/svg/offpage-badge-${k}-on-light.svg`)}" style="height:8mm">`).join('')}</div>
<p style="margin-top:3mm">Each story belongs to exactly one pillar. Pillar badges use a <b>Signal Yellow block</b>. They mark posts, covers, videos and website sections.</p></div>
<div class="arrow">↓ collected weekly</div>
<div class="tier"><div class="label">3 · Series</div><div style="display:flex;gap:6mm;margin-top:3mm;align-items:center"><img src="${A('logos/svg/offpage-badge-weekly-on-light.svg')}" style="height:8mm"><span class="note">on dark grounds:</span><span style="background:var(--ink);padding:1.5mm;display:inline-block"><img src="${A('logos/svg/offpage-badge-weekly-on-dark.svg')}" style="height:6mm"></span></div>
<p style="margin-top:3mm">OFFPAGE WEEKLY is a recurring issue, not a pillar. Its badge uses a <b>neutral block</b>: ink with a signal word on light grounds, ivory on dark grounds. It never uses the yellow pillar block.</p></div></div>
<div>${spec([['Wordmark with full stop', 'Master brand only. Never "OFFPAGE. NOW".'], ['Badge letters', 'The traced OFFPAGE letters without the full stop, then the section word. The full stop belongs to the master brand.'], ['One badge per item', 'A post, cover or video carries one pillar badge or the WEEKLY badge, never two.'], ['Inside WEEKLY', 'The issue may list pillar badges to label its contents (see the cover template). That is the only place pillar badges appear together.'], ['Pillar words', 'NOW · DISCOVER · FILES only. A new pillar or series needs a new approval.'], ['Video labels', 'BREAKING NEWS, EXPLAINER and DEEP DIVE describe the format of a segment. They are not brand names and never replace a badge.']])}</div></div>`)}

${page('Primary logo', `<div class="cols c2"><div><div class="tile" style="height:80mm;background:var(--ivory)"><img src="${A('logos/svg/offpage-logo-horizontal-tagline-primary.svg')}" style="width:100%"></div>
<div class="tile" style="height:40mm;margin-top:5mm;background:var(--ivory)"><img src="${A('logos/svg/offpage-logo-horizontal-primary.svg')}" style="width:70%"></div><div class="cap">Above: primary logo (offpage-logo-horizontal-tagline-*). Below: the wordmark alone, for spaces below 200 px wide where the tagline cannot be read.</div></div>
<div><h2>OFFPAGE. with "Beyond the Obvious."</h2><p>The primary logo is the traced OFFPAGE wordmark with its Signal Yellow full stop, set above the tagline. Inside the lock-up the tagline is set in capitals and tracked, exactly as on the approved board. In running text, write it "Beyond the Obvious." with the full stop.</p>
${spec([['Artwork', 'logos/svg/offpage-logo-horizontal-tagline-{primary, reverse, mono-black, mono-ivory}.svg'], ['Wordmark', `${WM_W} × ${WM_H} units, width = 4.60 × cap height. Byte-identical to brand/logo/offpage-wordmark.svg (QC).`], ['Full stop', 'True circle, diameter 0.343 × cap height, on the baseline, 54 units clear of the E'], ['Tagline', `Space Grotesk Medium, outlined. Cap ${T.cap} × X, ${T.gap} × X below the baseline, ${Math.round(T.width * 100)} % of the logo width, centred (measured from reference/16-logo-horizontal.png).`], ['Scaling', 'Uniform only. Never stretch, re-space, recolour or redraw.']])}</div></div>`)}

${page('Logo variants', `<div class="cols c4">${[['horizontal-tagline-primary', C.ivory, 'Primary'], ['horizontal-tagline-reverse', C.ink, 'Primary, reverse'], ['horizontal-primary', C.ivory, 'Wordmark (short form)'], ['horizontal-reverse', C.ink, 'Wordmark, reverse'], ['stacked-primary', C.ivory, 'Secondary: stacked'], ['stacked-reverse', C.ink, 'Secondary: stacked, reverse'], ['stacked-compact-primary', C.ivory, 'Secondary: stacked compact'], ['horizontal-mono-black', C.signal, 'Mono black (one colour)']].map(([f, bg, t]) => `<div><div class="tile" style="height:${f.startsWith('stacked') ? 40 : 28}mm;background:${bg}"><img src="${A(`logos/svg/offpage-logo-${f}.svg`)}" style="max-height:100%;width:${f.startsWith('stacked') ? 66 : 90}%"></div><div class="cap"><b>${t}</b><br>offpage-logo-${f}</div></div>`).join('')}</div>
<div class="cols c5" style="margin-top:5mm">${[['mark-odot-primary', C.ivory, 'O-dot'], ['mark-odot-reverse', C.ink, 'O-dot, reverse'], ['mark-odot-mono-black', C.signal, 'O-dot, mono'], ['mark-folded-paper-primary', C.ivory, 'Folded paper'], ['mark-folded-paper-reverse', C.ink, 'Folded paper, reverse']].map(([f, bg, t]) => `<div><div class="tile" style="height:26mm;background:${bg}"><img src="${A(`logos/svg/offpage-${f}.svg`)}" style="height:100%"></div><div class="cap"><b>${t}</b><br>offpage-${f}</div></div>`).join('')}</div>
<p class="note" style="margin-top:3mm">Hierarchy: the primary logo, then the wordmark alone, then the secondary stacked lock-up (OFFPAGE. / MEDIA; used in avatars, video bumpers and square spaces), then the supporting marks. The O-dot is the small-size and app mark. The folded paper is a decorative brand mark and never replaces the wordmark. Mono variants are for one-colour reproduction only.</p>`)}

${page('Clear space', `<div class="cols c2"><div><div class="tile" style="height:86mm;background:var(--ivory)">
<svg viewBox="-900 -900 ${WM_W + 1800} ${WM_H + 1800}" style="width:100%"><rect x="-722" y="-722" width="${WM_W + 1444}" height="${WM_H + 1444}" fill="${C.signal}" opacity=".18"/><rect x="-481" y="-481" width="${WM_W + 962}" height="${WM_H + 962}" fill="${C.signal}" opacity=".3"/><rect x="0" y="0" width="${WM_W}" height="${WM_H}" fill="${C.ivory}"/>${wordmark(0, 0, 962)}
<text x="${WM_W / 2}" y="-150" text-anchor="middle" font-family="IBM Plex Mono" font-size="150" fill="${C.ink}">½X</text><text x="${WM_W / 2}" y="-545" text-anchor="middle" font-family="IBM Plex Mono" font-size="130" fill="${C.ink}">¾X</text>
<line x1="-120" y1="0" x2="-120" y2="962" stroke="${C.ink}" stroke-width="14"/><text x="-300" y="540" text-anchor="middle" font-family="IBM Plex Mono" font-size="150" fill="${C.ink}">X</text></svg></div>
<p class="note" style="margin-top:2mm">X = the wordmark's cap height (the height of the O). Inner band: minimum ½ X. Outer band: standard ¾ X.</p></div>
<div><h2>Rule</h2><p>Keep at least <b>½ X</b> clear on every side of every logo: no type, frame edges, photographs or torn-paper edges inside it. Use <b>¾ X</b> as the standard in layouts. For the O-dot, keep ¼ of the disc diameter clear. For badges, keep ½ of their cap height clear.</p>
<h2 style="margin-top:3mm">Where the numbers come from</h2>
<table class="grid"><tr><th>Source</th><th>Measured</th><th>In X</th></tr>
<tr><td>Board thumbnail (reference/11), top edge</td><td>11 px at cap 15 px</td><td>0.73</td></tr>
<tr><td>Board thumbnail, left edge</td><td>17 px</td><td>1.13</td></tr>
<tr><td>Board thumbnail, wordmark → headline</td><td>18 px</td><td>1.20</td></tr>
<tr><td>Inside the lock-up: tagline (reference/16)</td><td>below baseline</td><td>0.198</td></tr>
<tr><td>Inside the stacked lock-up: MEDIA (reference/17)</td><td>below baseline</td><td>0.26</td></tr></table>
<p style="margin-top:2.5mm">${evidence(`The tightest external spacing on the approved board is 0.73 X, so ¾ X is the standard. ½ X is the floor: it is roughly twice the closest gap used inside the lock-ups, and every kit template clears it. Measured in the rendered templates: master wordmark lowest ${Math.min(...clearance.filter((c) => c.kind === 'wordmark').map((c) => Math.min(c.edge, c.near ?? 99))).toFixed(2)} X across ${clearance.filter((c) => c.kind === 'wordmark').length} placements; badges lowest ${Math.min(...clearance.filter((c) => c.kind === 'badge').map((c) => Math.min(c.edge, c.near ?? 99))).toFixed(2)} × cap across ${clearance.filter((c) => c.kind === 'badge').length} (exports/qc/clearance-check.json).`)}</p></div></div>`)}

${page('Minimum sizes', `<div class="cols c2"><div>
${spec([['Wordmark', `<b>80 px</b> wide on screen (tested floor ${MIN.wordmarkPrimary} px) · 20 mm in print`], ['Primary logo (with tagline)', '<b>200 px</b> · 40 mm. Below that, use the wordmark alone.'], ['Stacked compact', '<b>100 px</b> · 25 mm'], ['Stacked with tagline', '<b>180 px</b> · 40 mm'], ['O-dot, full disc', '<b>24 px</b> · 6 mm'], ['O-dot, small cut', '<b>16–23 px</b> (favicons, avatars at comment size)'], ['Pillar and series badges', 'cap height 14 px · 3 mm'], ['Text in video', `at least ${STANDARDS.text.minPx} px at 1080 p (brand.mjs STANDARDS)`]])}
<p style="margin-top:2.5mm">${evidence(`Each logo file was rasterised at 40–160 px and probed pixel by pixel: open O, P and A counters, visible F|F|P and O|F gaps, open E arms, and a distinct yellow full stop. Both colourways pass every probe from <b>${MIN.wordmarkPrimary} px</b> up. 80 px adds a 25 % margin. Lock-up text is held to ≥ 7 px cap height: tagline 0.166 X → 200 px; stacked tagline 0.18 X → 180 px; MEDIA 0.32 X → 100 px. Print sizes are proposals and have not been press-tested.`)}</p></div>
<div><table class="grid"><tr><th>Width</th>${probeNames.map((p) => `<th>${p}</th>`).join('')}<th>All</th></tr>
${SWEEP.primary.map((r) => `<tr><td>${r.width}px</td>${probeNames.map((p) => `<td>${yes(r[p].pass)}</td>`).join('')}<td>${yes(r.all)}</td></tr>`).join('')}</table>
<div class="cols c3" style="margin-top:3mm;gap:3mm">${qc.map((q) => { const z = q.w <= 48 ? 4 : q.w <= 120 ? 2 : 1; return `<div><div style="background:${q.bg};padding:1.5mm;line-height:0;display:inline-block"><img class="pix" src="${A(q.file)}" style="width:${(q.w * z * 0.2646).toFixed(2)}mm"></div><div class="cap">${q.label} · ${q.w}px${z > 1 ? ` (×${z})` : ''}</div></div>`; }).join('')}</div></div></div>`)}

${page('Incorrect logo usage', `<div class="cols c4">${DONTS.map(([t, s]) => `<div class="dont">${s}<div class="x">${t}</div></div>`).join('')}</div>
<p class="note" style="margin-top:5mm">Also: no drop shadows on the wordmark, no gradients, no tracking changes, no "OFFPAGE." lock-ups built from other words (including a one-line OFFPAGEMEDIA.), no full stop on badges, and never rebuild the logo from a screenshot. Always use the files in logos/.</p>`)}

${page('Colour', `<div class="cols c3">${COLOURS.map((c) => `<div><div style="height:44mm;background:${c.hex};border:1px solid rgba(23,23,23,.15)"></div><h2 style="margin-top:3mm">${c.name}</h2>${spec([['HEX', c.hex], ['RGB', rgb(c.hex).join(' · ')], ['CMYK (indicative)', cmyk(c.hex).join(' · ')], ['Token', `PALETTE.${c.token}`], ['Use', c.role]])}</div>`).join('')}</div>
<p class="note" style="margin-top:4mm">Only these three colours, and the paper tones derived from them in brand.mjs, appear in brand artwork. The CMYK values are a straight, uncalibrated conversion from sRGB, not a press specification: proof on the actual stock and agree a Pantone match with the printer. Photographs are mapped onto ink → ivory (duotone).</p>`)}

${page('Accessible colour combinations', `<div class="cols c2"><div>
<table class="grid"><tr><th>Text</th><th>Ground</th><th>Sample</th><th>Contrast</th><th>WCAG 2.x</th></tr>
${PAIRS.map((p) => `<tr><td>${p.fg.name}</td><td>${p.bg.name}</td><td><span class="chip" style="background:${p.bg.hex};color:${p.fg.hex};border:1px solid rgba(23,23,23,.15)">Aa Text</span></td><td>${p.r.toFixed(2)} : 1</td><td>${p.verdict}</td></tr>`).join('')}</table>
<p class="note" style="margin-top:2mm">Thresholds: AA 4.5 : 1 for normal text and 3 : 1 for large text (≥ 24 px, or ≥ 18.7 px bold); AAA 7 : 1.</p></div>
<div><h2>Rules</h2><ul>
<li><b>Ink on ivory</b> is the default for all reading text.</li>
<li><b>Ivory on ink</b> for reversed text (FILES, video, WEEKLY).</li>
<li><b>Ink on Signal Yellow</b> for highlight blocks, pillar badges and BREAKING NEWS.</li>
<li><b>Signal Yellow text on ink only</b>: the outro handle, WEEKLY masthead, a single "?" or issue number.</li>
<li><b>Never</b> put yellow text on ivory, or ivory text on yellow, at any size (1.34 : 1).</li>
<li>Do not lower text opacity below 75 % on ivory or 80 % on ink.</li>
<li>The yellow full stop on ivory is a graphic element, not text. Its legibility is guaranteed by the minimum-size tests, not by text contrast.</li></ul>
<p style="margin-top:3mm">${evidence(`Every live text run in every template was measured against its real rendered background, including opacity and highlight blocks: <b>${CONTRAST.filter((r) => r.pass).length} / ${CONTRAST.length} pass</b>, the lowest is ${Math.min(...CONTRAST.map((r) => r.ratio)).toFixed(2)} : 1, and no yellow text sits on ivory (exports/qc/contrast-check.json).`)}</p></div></div>`)}

${page('Typography', `<div class="cols c5">${[['Space Grotesk', 'grot', 'Bold 700 / Medium 500', 'Primary brand typeface: headlines, UI, presenter names, logo lock-up text (MEDIA, tagline).', 'Aa'], ['Playfair Display', 'serif', 'Bold 700, roman and italic', 'DISCOVER and FILES headlines, pull lines, editorial features.', '<i>Aa</i>'], ['Barlow Condensed', 'cond', 'ExtraBold 800', 'Major OFFPAGE NOW headlines only, in capitals. Also the badge words.', 'AA'], ['Inter', '', 'Regular 400 / SemiBold 600', 'Body copy, decks, captions, summaries.', 'Aa'], ['IBM Plex Mono', 'mono', 'Regular / Medium / SemiBold', 'Labels, sources, timestamps, issue numbers, handles. Capitals, +12 % tracking.', 'Aa']].map(([nm, cls, w, use, aa]) => `<div><div class="${cls}" style="font-size:42pt;line-height:1;${cls === 'serif' ? 'font-weight:700' : ''}">${aa}</div><h2 style="margin-top:3mm">${nm}</h2><div class="note">${w}</div><p style="margin-top:2mm">${use}</p></div>`).join('')}</div>
<div style="margin-top:5mm;border-top:1px solid rgba(23,23,23,.2);padding-top:4mm">
<div class="cond" style="font-size:32pt;line-height:1">WHAT CHANGED <span class="hl">OVERNIGHT.</span></div><div class="note">NOW headline · Barlow Condensed 800 · caps · leading 0.94</div>
<div class="serif" style="font-size:28pt;font-style:italic;font-weight:700;margin-top:3mm">The Ordinary Thing With a <span class="hl">Hidden Side.</span></div><div class="note">DISCOVER / FILES headline · Playfair Display Bold Italic · leading 1.06</div>
<div class="grot" style="font-size:17pt;margin-top:3mm">One clear point per slide, in two lines.</div><div class="note">Sub-head / UI · Space Grotesk 700</div>
<p style="margin-top:2mm;font-size:10.5pt">Body copy in Inter Regular: short sentences, one idea at a time, the strongest fact first.</p>
<div class="label">Source: Publication, 24 Nov 2026</div></div>
<p class="note" style="margin-top:3mm">Font files and licences (SIL OFL 1.1) are in brand/fonts/. No other typefaces.</p>`)}

${page('Content pillars and series', `<div class="cols c4">${['now', 'discover', 'files'].map((k) => { const c = CATEGORIES[k]; return `<div><img src="${A(`logos/svg/offpage-badge-${k}-on-light.svg`)}" style="height:7mm"><p style="margin-top:3mm;min-height:12mm"><b>${c.covers}</b></p>
<img class="shadow" src="${A(`social/png/offpage-reel-cover-${k}-9x16.png`)}" style="height:66mm;margin:2mm 0">
${spec([['Ground', k === 'files' ? 'Ink paper' : 'Ivory paper'], ['Headline', k === 'now' ? 'Barlow Condensed 800, CAPS' : 'Playfair Display Bold Italic'], ['Label', { breaking: 'BREAKING NEWS', explainer: 'EXPLAINER', deepDive: 'DEEP DIVE' }[c.label]], ['Formats', c.formats.join(' · ')], ['Length', `${c.lengthSeconds.min}–${c.lengthSeconds.max} s`]])}</div>`; }).join('')}
<div><img src="${A('logos/svg/offpage-badge-weekly-on-light.svg')}" style="height:7mm"><p style="margin-top:3mm;min-height:12mm"><b>The weekly series: one issue that collects the week across all pillars.</b></p>
<img class="shadow" src="${A('editorial/png/offpage-weekly-cover-4x5.png')}" style="height:66mm;margin:2mm 0">
${spec([['Ground', 'Ink paper'], ['Masthead', 'WEEKLY, Barlow Condensed 800, signal on ink'], ['Badge', 'Neutral block (never yellow)'], ['Formats', '4:5 cover; contents list with pillar badges']])}</div></div>
<p class="note" style="margin-top:3mm">The three pillars share the badge, palette, paper and signal highlight. They are told apart by ground (FILES is ink), headline face (NOW is condensed capitals) and label. WEEKLY is told apart from all three by its neutral badge and its masthead.</p>`)}

${page('Photography & illustration', `<div class="cols c2"><div><h2>Imagery</h2><ul>
<li><b>Monochrome only.</b> Photographs are converted to a duotone mapped from ink (#171717) to ivory (#F1EDE2). Colour enters only as Signal Yellow paper.</li>
<li><b>Cut out, not boxed.</b> Images are torn or scissor-cut pieces laid on the paper ground, with a light torn fibre edge and a soft shadow.</li>
<li><b>One light.</b> Every shadow falls the same way (${STYLE.light.angleDeg}°, down-right): a contact shadow plus a soft far shadow.</li>
<li><b>Real subjects.</b> Documentary photographs of the actual subject, place or object. Credit every image. No stock clichés, and no AI-generated "photographs" presented as real.</li>
<li><b>Illustration</b> is cut paper: flat brand-colour shapes with torn edges, never vector icons or 3D renders.</li>
<li><b>Motion</b> is stop-motion: ${STYLE.cadence.fps} fps, poses held ${STYLE.cadence.stepOn} frames, paper boil every ${STYLE.cadence.boilFrames} frames.</li></ul>
<p class="note" style="margin-top:3mm">Templates ship with a grey placeholder pattern (img-*) where the photograph goes.</p></div>
<div><img class="shadow" src="${A('social/png/offpage-ig-carousel-cover-4x5.png')}" style="height:112mm"></div></div>`)}

${page('Paper textures & graphic elements', `<div class="cols c2"><div>${['ivory', 'signal', 'ink'].map((k) => `<img src="${A(`elements/png/offpage-torn-strip-${k}-2000.png`)}" style="width:100%;margin-bottom:3mm">`).join('')}
<div class="cols c2" style="gap:4mm"><img src="${A('elements/png/offpage-paper-crumpled-ivory-1080.png')}"><img src="${A('elements/png/offpage-paper-ground-ink-1080.png')}"></div></div>
<div><h2>The paper kit</h2><ul><li><b>Torn strips</b> in ivory, signal and ink (elements/), each with the lighter fibre core on the torn edge.</li><li><b>Footer tear:</b> a signal strip behind an ivory or ink strip, rising to the right. It closes covers, outros, title cards and share images.</li><li><b>Highlight block:</b> a flat Signal Yellow rectangle behind one phrase of a headline, with ink text. One per headline.</li><li><b>Grounds:</b> ivory or ink paper with fine grain. Crumpled ivory goes behind cut-outs.</li><li>Grain, shadows and torn edges are generated (SVG filters or the paper engine) so they stay consistent. Do not add stock textures.</li><li>Never: gradients, glows, neon, glossy 3D, emoji or platform UI buttons.</li></ul></div></div>`)}

${page('Social media', `<div style="display:flex;gap:4mm;align-items:flex-end">${[['social/png/offpage-ig-carousel-cover-4x5.png', 56, 'Carousel cover 4:5'], ['social/png/offpage-ig-carousel-slide-4x5.png', 56, 'Carousel slide 4:5'], ['social/png/offpage-ig-carousel-cover-3x4.png', 60, 'Carousel cover 3:4'], ['social/png/offpage-ig-story-9x16.png', 80, 'Story 9:16'], ['editorial/png/offpage-weekly-cover-4x5.png', 56, 'WEEKLY cover 4:5'], ['social/png/offpage-yt-thumbnail-16x9.png', 36, 'YouTube thumbnail 1280×720']].map(([f, h, c]) => `<div><img class="shadow" src="${A(f)}" style="height:${h}mm"><div class="cap">${c}</div></div>`).join('')}</div>
<div class="cols c3" style="margin-top:5mm"><p><b>Feed format.</b> Use 4:5 (1080 × 1350) or 3:4 (1080 × 1440) for feed posts and carousels. 1:1 files are supplied, but the profile grid crops their sides (see safe areas).</p>
<p><b>Rules.</b> One pillar or series badge per post. One highlight per headline. A source on every factual slide. No platform logos or like / subscribe graphics.</p>
<p><b>Live text.</b> Templates keep their text editable (install brand/fonts). Resize each highlight block with its copy, and replace the grey img-* pattern with a duotone photograph.</p></div>`)}

${page('Safe areas (final)', `<div class="cols c2"><div>${spec(['reel', 'story', 'feed45', 'feed34', 'feed11'].map(safeRow))}</div><div>${spec(['video', 'thumb', 'og'].map(safeRow))}
<p style="margin-top:2.5mm">${evidence(`Every readable element of every template (text, logos, badges, labels) was located in the rendered page and checked against these rectangles, exclusions and crops: <b>${LAYOUT.reduce((s, l) => s + l.issues.length, 0)} issues</b> across ${LAYOUT.length} files (exports/qc/layout-check.json). Guides: exports/guides/.`)}</p>
<p class="note">These values finalise the provisional 1:1 and 16:9 margins in brand/formats.mjs. That source file is unchanged; copy the values in at the apply stage.</p></div></div>`)}

${page('Instagram profile-grid crop', `<div class="cols c2"><div><img src="${A('exports/display-tests/offpage-reel-cover-grid-crop.png')}" style="width:100%"><p class="note" style="margin-top:2mm">Reel covers: the blue frame is the 3:4 grid crop (y 240–1680). Badges, headlines and decks all sit inside it, in y 300–1498, which also clears the Reels UI.</p></div>
<div><img src="${A('exports/display-tests/offpage-instagram-grid-mobile.png')}" style="width:100%"><p class="note" style="margin-top:2mm">Simulated profile grid at phone size (129 pt tiles at 3×), using the same Lanczos downsampling as devices. Headlines render at ${Math.min(...DISPLAY.filter((d) => d.context.includes('grid (mobile')).map((d) => d.headline_css_px))}–${Math.max(...DISPLAY.filter((d) => d.context.includes('grid (mobile')).map((d) => d.headline_css_px))} pt. A desktop version is in exports/display-tests/.</p>
${spec([['Reel cover', 'Key content in y 300–1498. Image and footer tear may run outside it.'], ['4:5 post', 'The grid trims 34 px each side. The 64 px margin clears it.'], ['1:1 post', 'The grid trims 135 px each side. Cover logo, badge and headline sit in x 135–945.'], ['3:4 post', 'Shown uncropped.']])}</div></div>`)}

${page('Profile avatars at display size', `<div class="cols c64"><div><table class="grid"><tr><th>Platform · place</th><th>Size</th><th>Board avatar</th><th>Wordmark avatar</th><th>O-dot avatar</th></tr>
${[...new Set(AVATARS.map((a) => a.platform + ' · ' + a.place))].map((k) => { const rs = AVATARS.filter((a) => a.platform + ' · ' + a.place === k), g = (n) => rs.find((r) => r.avatar === n); return `<tr><td>${k}</td><td>${rs[0].css} ${rs[0].dpr > 1 ? 'pt @' + rs[0].dpr + 'x' : 'px'}</td>${['instagram', 'instagram-wordmark', 'youtube'].map((n) => `<td><img src="${A(g(n).file)}" style="width:${Math.min(rs[0].css * 0.2646, 11).toFixed(2)}mm;display:inline-block;vertical-align:middle;margin-right:1.5mm">${yes(g(n).legible)}</td>`).join('')}</tr>`; }).join('')}</table>
<p class="note" style="margin-top:2mm">Images are shown at their CSS size (sizes above 42 px are reduced to fit). Display sizes are typical for current layouts (Nov 2026), are approximate, and change when platforms redesign.</p></div>
<div><h2>Verdict</h2><p>${evidence(`Legible means the wordmark is at least ${MIN.wordmarkReverse} device px wide (the tested floor), or that the O-dot's O is at least as large as the small cut at its tested floor.`)}</p>
<ul><li><b>Board avatar</b> (stacked OFFPAGE. / MEDIA): legible in ${avatarSummary('instagram').filter((a) => a.legible).length} of ${AVATARS.length / 3} places. It <b>fails at 32 pt</b> in the Instagram feed and comments, where MEDIA and the wordmark merge.</li>
<li><b>Wordmark avatar</b> (OFFPAGE. alone, 24 % larger): legible in ${avatarSummary('instagram-wordmark').filter((a) => a.legible).length} of ${AVATARS.length / 3}, including the Instagram app feed. It fails only on desktop-web lists (24–40 px).</li>
<li><b>O-dot avatar</b>: legible in ${avatarSummary('youtube').filter((a) => a.legible).length} of ${AVATARS.length / 3}, every size tested.</li></ul>
<h2 style="margin-top:3mm">Recommendation</h2><p><b>YouTube:</b> the O-dot avatar (offpage-avatar-youtube). Most YouTube surfaces show the avatar at 24–40 px, where only the O-dot reads (approved decision 10).</p><p><b>Instagram:</b> the wordmark avatar (offpage-avatar-instagram-wordmark). It keeps the board's ring and torn-paper frame and passes every Instagram app size. The board avatar stays available for profile-header-only uses.</p></div></div>`)}

${page('Website share image', `<div class="cols c2"><div><img class="shadow" src="${A('web/png/offpage-og-default-1200x630.png')}"><div class="cap">web/png/offpage-og-default-1200x630.png: site default (og:image, twitter:image)</div>
<img class="shadow" src="${A('web/png/offpage-og-article-1200x630.png')}" style="margin-top:4mm"><div class="cap">web/png/offpage-og-article-1200x630.png: article template (badge, headline, image, wordmark, domain)</div></div>
<div><img src="${A('exports/display-tests/offpage-og-share-sizes.png')}" style="width:100%">
${spec([['Size', '1200 × 630 px (1.91 : 1), opaque PNG, under 1 MB for every platform'], ['Default', `Primary logo (with tagline) centred and ${IDENT.domain.toUpperCase()} in Plex Mono, on ivory with the footer tear. The logo sits inside the centred square that messaging apps show.`], ['Article', 'Pillar badge, headline (Playfair Display), duotone image, wordmark and domain.'], ['Crops', 'X / Twitter 2 : 1 (y 15–615), messaging square (x 285–915)'], ['Not applied', 'The website is unchanged. Wiring this into src/app/opengraph-image.tsx is an apply-stage task.']])}</div></div>`)}

${page('Video', `<div class="cols c3">${[[1, 'Intro 1: the ivory sheet tears away'], [2, 'Intro 2: OFFPAGE. MEDIA'], [3, 'Intro 3: with the tagline']].map(([k, c]) => `<div><img src="${A(`video/png/offpage-intro-frame-${k}-16x9.png`)}"><div class="cap">${c}</div></div>`).join('')}</div>
<div class="cols c3" style="margin-top:4mm"><div><img src="${A('video/png/offpage-outro-16x9.png')}"><div class="cap">Outro 16:9 (9:16 also supplied)</div></div><div><img src="${A('exports/previews/offpage-video-overlays-preview.png')}"><div class="cap">Labels, lower third and watermark</div></div><div><img src="${A('video/png/offpage-documentary-title-card-16x9.png')}"><div class="cap">FILES documentary title card</div></div></div>
<div class="cols c2" style="margin-top:4mm"><div>${spec([['Intro', `${BUMPERS.intro.seconds} s, OFFPAGE FILES only, optional per episode (off by default). NOW and DISCOVER open on the story hook.`], ['Outro', `${BUMPERS.outro.range[0]}–${BUMPERS.outro.range[1]} s, platform-neutral: lock-up, tagline, then ${BUMPERS.outro.handle} last. No like, subscribe or notify graphics.`], ['Labels', 'BREAKING NEWS (signal) for NOW · EXPLAINER (ivory) for DISCOVER · DEEP DIVE (ink) for FILES · SOURCE: (outlined) on every sourced beat.']])}</div>
<div>${spec([['Watermark', 'Ivory wordmark at 85 %, top right inside the graphics-safe area, 184 px wide at 1080 p'], ['Lower third', 'Above the caption zone (y 718–872): ink torn block with the name in Space Grotesk 700, signal bar with the role in Plex Mono'], ['Cadence', `${STYLE.cadence.fps} fps, stop-motion on twos`], ['Audio', `${STANDARDS.loudness.integratedLufs} LUFS integrated, ${STANDARDS.loudness.truePeakDb} dBTP`]])}</div></div>`)}

${page('Correct and incorrect usage', `<div class="cols c4">${DOS.map(([t, f, bg]) => `<div><div class="tile" style="height:30mm;background:${bg}"><img src="${A(f)}" style="width:88%"></div><div class="x ok" style="margin-top:1.4mm">${t}</div></div>`).join('')}</div>
<div class="cols c4" style="margin-top:6mm">${DONTS.slice(0, 4).map(([t, s]) => `<div class="dont">${s}<div class="x">${t}</div></div>`).join('')}</div>
<div class="cols c3" style="margin-top:6mm"><p><b>Do</b> keep one highlight per headline, one badge per item, and the footer tear at the bottom edge.</p><p><b>Do</b> cite sources in Plex Mono on the frame and in the description.</p><p><b>Don't</b> invent new marks, slogans, colours or lock-ups. Ask for a new variant instead.</p></div>`)}

${page('Asset usage: quick reference', `<table class="grid" style="font-size:7.4pt"><tr><th>Job</th><th>Use this file</th><th>Notes</th></tr>
${USAGE.map((u) => `<tr><td>${u[0]}</td><td>${u[1]}</td><td>${u[2]}</td></tr>`).join('')}</table>
<p class="note" style="margin-top:2.5mm">The full list with sizes is in INVENTORY.md, and the long-form version of this table is in USAGE-GUIDE.md.</p>`)}

</body></html>`;
}

// ---------------------------------------------------------------- usage quick reference (shared with USAGE-GUIDE.md)
export const USAGE = [
  ['Website header (light)', 'logos/svg/offpage-logo-horizontal-primary.svg', 'Wordmark short form; ≥ 80 px wide; ½ X clear space'],
  ['Website header (dark) / footer', 'logos/svg/offpage-logo-horizontal-reverse.svg', 'On ink only'],
  ['Hero, about page, print cover', 'logos/svg/offpage-logo-horizontal-tagline-primary.svg', 'Primary logo; ≥ 200 px wide'],
  ['Favicon', 'favicon/favicon.svg + favicon.ico', 'The .ico uses the small cut at 16/32 px'],
  ['Apple / Android home screen', 'favicon/apple-touch-icon.png, android-chrome-192/512.png, maskable-512.png', 'Sample manifest: favicon/site.webmanifest'],
  ['Share image (og:image)', 'web/png/offpage-og-default-1200x630.png', 'Article template: web/svg/offpage-og-article-1200x630.svg'],
  ['Instagram profile picture', 'avatars/png/offpage-avatar-instagram-wordmark-1080.png', 'Recommended (passes feed size); board avatar: offpage-avatar-instagram-1080.png'],
  ['YouTube profile picture', 'avatars/png/offpage-avatar-youtube-800.png', 'Simplified O-dot'],
  ['Reel / Short cover', 'social/svg/offpage-reel-cover-{now,discover,files}-9x16.svg', 'Key content in y 300–1498'],
  ['Feed post / carousel', 'social/svg/offpage-ig-carousel-{cover,slide}-{4x5,3x4,1x1}.svg', '4:5 or 3:4 recommended'],
  ['Instagram story', 'social/svg/offpage-ig-story-9x16.svg', 'Key content in y 250–1670'],
  ['YouTube thumbnail', 'social/svg/offpage-yt-thumbnail-16x9.svg', 'Keep the bottom-right 180 × 80 px clear'],
  ['WEEKLY issue cover', 'editorial/svg/offpage-weekly-cover-4x5.svg', 'Series badge: logos/svg/offpage-badge-weekly-on-*.svg'],
  ['Section / pillar marker', 'logos/svg/offpage-badge-{now,discover,files}-on-{light,dark}.svg', 'One per item'],
  ['Video intro (FILES, optional)', 'video/svg/offpage-intro-frame-{1,2,3}-16x9.svg', 'Reference frames; animation lives in paper/js/bumpers.js'],
  ['Video outro', 'video/svg/offpage-outro-{16x9,9x16}.svg', '1–1.5 s, no engagement buttons'],
  ['On-screen watermark', 'video/png/offpage-watermark-overlay-16x9.png', 'Or offpage-watermark-wordmark-600.png / -odot-160.png'],
  ['Lower third / labels', 'video/svg/offpage-lower-third-title-16x9.svg, offpage-label-*.svg', 'Above y 880 (caption zone)'],
  ['Documentary title card', 'video/svg/offpage-documentary-title-card-16x9.svg', 'OFFPAGE FILES'],
  ['One-colour print / emboss', 'logos/svg/offpage-logo-*-mono-black.svg', 'Or mono-ivory on dark'],
  ['Square / avatar-like spaces', 'logos/svg/offpage-logo-stacked-compact-*.svg', 'Secondary lock-up; ≥ 100 px'],
  ['Decorative paper', 'elements/svg/offpage-torn-strip-*.svg, offpage-paper-*.svg', 'Never behind the logo inside its clear space'],
];

// ================================================================ run
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const page = await ctx.newPage();
const shot = async (svgRel, w, outRel) => {
  const svg = fs.readFileSync(join(KIT, svgRel), 'utf8').replace(/<\?xml[^>]*\?>/, '');
  const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/), h = Math.max(1, Math.round(w * vb[2] / vb[1]));
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace(/(<svg[^>]*?) width="[\d.]+" height="[\d.]+"/, `$1 width="${w}" height="${h}"`)}</body></html>`);
  const p = join(KIT, outRel); fs.mkdirSync(join(p, '..'), { recursive: true });
  await page.screenshot({ path: p, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
};
const qc = [
  ['logos/svg/offpage-logo-horizontal-primary.svg', 64, C.ivory, 'Wordmark (tested floor)'], ['logos/svg/offpage-logo-horizontal-primary.svg', 80, C.ivory, 'Wordmark (minimum)'], ['logos/svg/offpage-logo-horizontal-reverse.svg', 80, C.ink, 'Wordmark reverse'],
  ['logos/svg/offpage-logo-horizontal-tagline-primary.svg', 200, C.ivory, 'Primary logo'], ['logos/svg/offpage-logo-stacked-compact-primary.svg', 100, C.ivory, 'Stacked compact'], ['logos/svg/offpage-logo-stacked-reverse.svg', 180, C.ink, 'Stacked + tagline'],
  ['logos/svg/offpage-mark-odot-primary.svg', 24, C.ivory, 'O-dot'], ['favicon/offpage-icon-small.svg', 16, C.ivory, 'O-dot small cut'], ['logos/svg/offpage-badge-now-on-light.svg', 90, C.ivory, 'Badge (cap 14 px)'],
].map(([svg, w, bg, label]) => ({ svg, w, bg, label, file: `exports/qc/small-${svg.split('/').pop().replace('.svg', '')}-${w}.png` }));
for (const q of qc) await shot(q.svg, q.w, q.file);

const boardFile = W('exports/board/offpage-master-brand-board.html', board());
const gFile = W('guidelines/offpage-brand-guidelines.html', guidelines(qc));
const bctx = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1500, height: 1000 } });
const bp = await bctx.newPage();
await bp.goto(pathToFileURL(boardFile).href, { waitUntil: 'networkidle' });
await bp.evaluate(async () => { await document.fonts.ready; });
const bFont = await bp.evaluate(() => [...document.fonts].filter((f) => f.status === 'error').length);
const bImg = await bp.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')));
await bp.screenshot({ path: join(KIT, 'exports/board/offpage-master-brand-board.png') });
await bp.close();
const gp = await ctx.newPage();
await gp.goto(pathToFileURL(gFile).href, { waitUntil: 'networkidle' });
await gp.evaluate(async () => { await document.fonts.ready; });
const gFont = await gp.evaluate(() => [...document.fonts].filter((f) => f.status === 'error').map((f) => f.family));
const gImg = await gp.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')));
// overflow check: content running past the bottom of a page
const overflow = await gp.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => { const b = p.getBoundingClientRect().bottom; const worst = Math.max(...[...p.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom)); return worst > b + 1 ? i + 1 : null; }).filter(Boolean));
await gp.pdf({ path: join(KIT, 'guidelines/offpage-brand-guidelines.pdf'), width: '297mm', height: '210mm', printBackground: true, preferCSSPageSize: true });
fs.rmSync(join(KIT, 'exports/guidelines-pages'), { recursive: true, force: true }); fs.mkdirSync(join(KIT, 'exports/guidelines-pages'), { recursive: true });
await gp.setViewportSize({ width: 1123, height: 794 });
const els = await gp.$$('.page');
for (let i = 0; i < els.length; i++) await els[i].screenshot({ path: join(KIT, `exports/guidelines-pages/offpage-guidelines-p${String(i + 1).padStart(2, '0')}.png`) });
await browser.close();

// ---- consolidated asset usage guide (same table as the guidelines' quick reference)
const md = `# OFFPAGE asset usage guide (v${VERSION})

**Who this is for:** anyone placing OFFPAGE brand assets on the website, social accounts, video or print. It answers which file to use, where, at what size, and what never to do. The rules themselves, with their evidence, are in \`guidelines/offpage-brand-guidelines.pdf\`.

**Status:** approved visual direction, final refinement pending approval. Nothing here has been applied yet.

## The brand in one minute

- **Name:** OFFPAGE, always in capitals.
- **Website:** ${IDENT.domain}.
- **Handle:** ${IDENT.handle}.
- **Tagline:** ${IDENT.tagline}
- **Primary logo:** OFFPAGE. with the tagline (\`logos/svg/offpage-logo-horizontal-tagline-*\`). Use the wordmark alone below 200 px wide.
- **Secondary lock-up:** the stacked OFFPAGE. / MEDIA. There is no one-line OFFPAGEMEDIA. logo.
- **Supporting marks:** the O-dot (small sizes, apps, favicon) and the folded paper (decorative only).
- **Architecture:** master brand OFFPAGE. → editorial pillars NOW, DISCOVER and FILES (yellow-block badges, one per story) → the series OFFPAGE WEEKLY (neutral-block badge, never yellow).
- **Colours:** Charcoal #171717, Ivory #F1EDE2 and Signal Yellow #F1CC3D. Nothing else.
- **Type:** Space Grotesk (brand and UI), Playfair Display (DISCOVER, FILES, editorial), Barlow Condensed (NOW headlines only), Inter (body), IBM Plex Mono (labels and data).

## Which file for which job

| Job | File | Notes |
|---|---|---|
${USAGE.map((u) => `| ${u[0]} | \`${u[1]}\` | ${u[2]} |`).join('\n')}

## Sizes and spacing

| Item | Minimum | Clear space |
|---|---|---|
| Wordmark | 80 px wide (tested floor ${MIN.wordmarkPrimary} px), 20 mm in print | ½ X minimum, ¾ X standard (X = cap height) |
| Primary logo (with tagline) | 200 px, 40 mm | ½ X / ¾ X |
| Stacked compact | 100 px, 25 mm | ½ X |
| Stacked with tagline | 180 px, 40 mm | ½ X |
| O-dot | 24 px full disc; small cut at 16–23 px | ¼ of the disc diameter |
| Badges | cap height 14 px, 3 mm | ½ cap height |

## Safe areas (final)

${Object.values(SAFE).map((s) => `- **${s.use}** (${s.size.join(' × ')}): text in x ${s.text.x0}–${s.text.x1}, y ${s.text.y0}–${s.text.y1}.${s.exclude.length ? ' Avoid: ' + s.exclude.map((e) => e.why).join('; ') + '.' : ''}${s.crops.length ? ' Crops: ' + s.crops.map((c) => `${c.name} (x ${c.x0}–${c.x1}, y ${c.y0}–${c.y1})`).join('; ') + '.' : ''}`).join('\n')}

Overlay guides are in \`exports/guides/\`.

## Colour pairs for text

- **Always fine:** ink on ivory (15.3 : 1), ivory on ink (15.3 : 1), ink on yellow (11.5 : 1).
- **Yellow text on ink (11.5 : 1):** only for short accents, such as the handle, the WEEKLY masthead, an issue number or a single "?".
- **Never:** yellow text on ivory, or ivory text on yellow (1.34 : 1), at any size.

## Profile pictures

- **Instagram:** \`avatars/png/offpage-avatar-instagram-wordmark-1080.png\`. It is legible at every Instagram app size, including the 32 pt feed. The board avatar \`offpage-avatar-instagram-1080.png\` fails at 32 pt.
- **YouTube:** \`avatars/png/offpage-avatar-youtube-800.png\`, the simplified O-dot. It is legible at every size tested, down to 24 px.

## Working with templates

1. Install the fonts from \`brand/fonts/\`. The SVG templates keep their text live and editable.
2. Replace each grey \`img-*\` pattern with a monochrome photograph mapped to a duotone from ink to ivory.
3. Each yellow highlight is the \`<rect class="highlight">\` just before its text. Resize it when you change the copy.
4. Keep readable content inside the safe areas above. Photographs and torn paper may bleed off the edge.
5. Export at the template's own size: 9:16 at 1080 × 1920, 4:5 at 1080 × 1350, 3:4 at 1080 × 1440, 16:9 at 1920 × 1080, thumbnails at 1280 × 720, share images at 1200 × 630.

## Never

- Redraw, retype, stretch, recolour or outline the wordmark.
- Move the full stop, or add it to a badge ("OFFPAGE. NOW").
- Invent an OFFPAGEMEDIA. one-line logo, or any new mark or lock-up.
- Put two badges on one item. Use the yellow block for WEEKLY.
- Add like, subscribe or notify graphics, or platform logos.
- Use any website address other than ${IDENT.domain}.

## Rebuilding the kit

Run \`node brand/identity-kit/_source/build-all.mjs\` from \`offpage/\`. It renders every asset, runs the tests, builds the board and guidelines, and writes QC-REPORT.md.
`;
fs.writeFileSync(join(KIT, 'USAGE-GUIDE.md'), md);

const status = { boardFontErrors: bFont, boardBrokenImages: bImg, guidelinesFontErrors: gFont, guidelinesBrokenImages: gImg, overflowPages: overflow, pages: els.length };
fs.writeFileSync(join(KIT, 'exports/qc/docs-check.json'), JSON.stringify(status, null, 1));
console.log(JSON.stringify(status));
