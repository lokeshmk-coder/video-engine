/*
 * Social, editorial, web and video templates, paper elements, overlay previews and safe-area guides.
 * Live text stays editable (<text>, brand fonts); highlight blocks are sized from the font metrics
 * of the sample copy and are the <rect class="highlight"> directly before the headline text.
 * Image areas are placeholders (pattern "img-*"): replace with a monochrome / duotone photograph.
 * Layout follows the FINAL safe areas in safe-areas.mjs; build-tests.mjs verifies every template against them.
 */
import { C, IDENT, wordmark, headline, fitFont, text, paragraph, measure, capOf, paper, defs, photoPattern, svgDoc, write, wmWidth, outlineText } from './lib.mjs';
import { stacked, WAYS, badge, odot, horizontalTagline } from './build-logos.mjs';
import { SAFE } from './safe-areas.mjs';

const manifest = [];
// meta.safe = key in SAFE used by the layout check; meta.cover = carousel cover (grid crop applies)
const add = (svg, renders, meta = {}) => manifest.push({ svg, renders, ...meta });
const FB = (depth) => '../'.repeat(depth) + 'fonts/';
const SVG = (W, H, body, title, depth = 3) => svgDoc(W, H, body, { title, fontBase: FB(depth), comment: `${title}. Template: edit the live text, swap the image pattern for a duotone photograph.` });
const bgIvory = (W, H) => `<rect id="ground" width="${W}" height="${H}" fill="${C.ivory}"/><rect width="${W}" height="${H}" fill="${C.ivory}" filter="url(#grain)"/>`;
const bgInk = (W, H) => `<rect id="ground" width="${W}" height="${H}" fill="${C.ink}"/><rect width="${W}" height="${H}" fill="${C.ink}" filter="url(#grainInk)"/>`;
const mono = (s, x, y, size, o = {}) => text(o.weight === 600 ? 'plexmono-600' : o.weight === 400 ? 'plexmono-400' : 'plexmono-500', s.toUpperCase(), x, y, size, { ls: size * 0.12, ...o });
const SAMPLE_DATE = '24 NOV 2026';

/** torn footer strips: yellow behind, `front` colour in front, rising to the right (decoration: may bleed). */
function footer(W, H, o = {}) {
  const k = W / 1080, front = o.front || C.ivory, h = o.h || 1;
  return `<g class="decor">` + paper([{ x: W * 0.28, y: H + 40 }, { x: W * 0.36, y: H - 150 * k * h, torn: true, amp: 16 * k, seed: (o.seed || 1) + 1 }, { x: W + 40, y: H - 290 * k * h }, { x: W + 40, y: H + 40 }], { fill: C.signal, core: 10 * k, seed: 5 }) +
    paper([{ x: -40, y: H - 70 * k * h, torn: true, amp: 18 * k, seed: (o.seed || 1) + 2 }, { x: W + 40, y: H - 190 * k * h }, { x: W + 40, y: H + 40 }, { x: -40, y: H + 40 }], { fill: front, core: 13 * k, grain: front === C.ink ? 'grainInk' : 'grain' }) + '</g>';
}

// ================================================================ SOCIAL: Reel covers (key content in y 300–1498, see SAFE.reel)
function reelCover(key) {
  const W = 1080, H = 1920, T = SAFE.reel.text, top = T.y0 + 20;
  const kick = { now: `As of ${SAMPLE_DATE}, 09:40 UTC`, discover: 'Discover · Science', files: 'Files · Nº 01' }[key];
  const dark = key === 'files';
  const b = badge(key, T.x0, top, 42, dark ? { letters: C.ivory, onDark: true } : {});
  let head, deck;
  if (key === 'now') {
    const L = ['WHAT CHANGED', [{ t: 'OVERNIGHT.', hl: C.signal }]], fz = fitFont('barlowcondensed-800', L, 930, 200);
    head = headline('barlowcondensed-800', L, T.x0, top + 190, fz, { lineHeight: fz * 0.94 });
    deck = paragraph('inter-600', 'One-line summary of the development, in plain words and confirmed by a named source.', T.x0, head.bottom + 70, 40, 860, { lineHeight: 54 });
  } else {
    const L = key === 'discover' ? ['The Ordinary', 'Thing With a', [{ t: 'Hidden Side.', hl: C.signal }]] : ['The Story', 'Behind the', [{ t: 'Story.', hl: C.signal, color: C.ink }]];
    const fz = fitFont('playfair-italic-700', L, 900, 136);
    head = headline('playfair-italic-700', L, T.x0 + 12, top + 190, fz, { lineHeight: fz * 1.06, fill: dark ? C.ivory : C.ink });
    deck = paragraph('inter-400', key === 'discover' ? 'A short deck that sets up the question the video answers.' : 'A one-line deck that frames the investigation.', T.x0, head.bottom + 64, 38, 860, { lineHeight: 52, fill: dark ? C.ivory : C.ink });
  }
  const imgTop = Math.max(1160, deck.bottom + 70);
  return defs() + `<defs>${photoPattern(`img-${key}`, 0, imgTop - 60, W, H - imgTop + 60)}</defs>
${dark ? bgInk(W, H) : bgIvory(W, H)}
<g class="decor">${paper([{ x: -40, y: imgTop + 40, torn: true, amp: 20, seed: 71 + key.length }, { x: W + 40, y: imgTop - 40 }, { x: W + 40, y: H + 40 }, { x: -40, y: H + 40 }], { fill: C.ink, image: `img-${key}`, core: 14 })}</g>
${b.svg}
${mono(kick, T.x0, top + 120, 26, { fill: dark ? C.ivory : C.ink, opacity: 0.8 })}
${head.svg}
${deck.svg}
${key === 'discover' ? `<g class="decor">${paper([{ x: 560, y: H + 40 }, { x: 640, y: H - 120, torn: true, amp: 14, seed: 82 }, { x: W + 40, y: H - 230 }, { x: W + 40, y: H + 40 }], { fill: C.signal, core: 9 })}</g>` : footer(W, H, { front: dark ? C.ivory : C.ink, seed: 70 + key.length, h: 0.8 })}`;
}

// ================================================================ SOCIAL: carousel (cover follows the grid crop, see SAFE.feed*)
const feedSafe = (H) => (H === 1080 ? SAFE.feed11 : H === 1440 ? SAFE.feed34 : SAFE.feed45);
function carouselCover(H) {
  const W = 1080, S = feedSafe(H), crop = S.crops.find((c) => c.coverOnly), m = crop ? crop.x0 + 15 : S.text.x0;
  const imgTop = 150, imgBot = H - 540;
  const L = ['The Detail', 'Most People', [{ t: 'Never Notice', hl: C.signal }]], fz = fitFont('playfair-700', L, (crop ? crop.x1 - 15 : S.text.x1) - m - 20, H === 1440 ? 106 : 96);
  return defs() + `<defs>${photoPattern('img-carousel', 380, imgTop - 30, 760, imgBot - imgTop + 60)}</defs>
${bgIvory(W, H)}
<g class="decor">${paper([{ x: m + 330, y: imgTop, torn: true, amp: 16, seed: 31 }, { x: W + 40, y: imgTop - 30 }, { x: W + 40, y: imgBot }, { x: m + 300, y: imgBot + 20, torn: true, amp: 18, seed: 32 }], { fill: C.ink, image: 'img-carousel', core: 12 })}</g>
${wordmark(m, 72, 46, { id: 'wordmark' })}
${mono('Discover · 1 / 8', m, 72 + 46 + 56, 22, { opacity: 0.8 })}
${headline('playfair-700', L, m, imgBot + 60, fz, { lineHeight: fz * 1.08 }).svg}
${footer(W, H, { front: C.ink, seed: 30, h: 0.7 })}`;
}

function carouselSlide(H) {
  const W = 1080, k = H / 1350, m = 64;
  const body = paragraph('inter-400', 'Body copy sits here in Inter at 34 px: two to five short sentences, one idea per slide. Keep the strongest fact in the first line and cite where it came from below.', m, 520 * k, 34, 920, { lineHeight: 50 });
  const srcW = measure('plexmono-600', 'SOURCE:', 22, 2.6) + measure('plexmono-400', ' Publication, 24 Nov 2026', 22, 2.6) + 40;
  const sy = H - 150;
  return defs() + `
${bgIvory(W, H)}
${wordmark(m, 72, 30, { id: 'wordmark' })}
${mono('02 / 08', W - m, 72 + 28, 22, { anchor: 'end', opacity: 0.8 })}
<rect class="decor" x="${m}" y="${150 * k}" width="${W - 2 * m}" height="3" fill="${C.ink}"/>
${mono('What we know', m, 220 * k, 24, { weight: 600 })}
${headline('spacegrotesk-700', ['One clear point per', 'slide, in two lines.'], m, 270 * k, 64, { lineHeight: 74 }).svg}
${body.svg}
${headline('playfair-italic-700', [[{ t: 'A pull line in Playfair italic.', hl: C.signal }]], m + 8, body.bottom + 90 * k, 46, { lineHeight: 56 }).svg}
<g id="source-label"><rect x="${m}" y="${sy}" width="${srcW.toFixed(1)}" height="52" fill="${C.ivory}" stroke="${C.ink}" stroke-width="2.5"/>
<text x="${m + 20}" y="${sy + 34}" font-family="IBM Plex Mono" font-size="22" letter-spacing="2.6" fill="${C.ink}"><tspan font-weight="600">SOURCE:</tspan><tspan font-weight="400"> Publication, 24 Nov 2026</tspan></text></g>
${mono(IDENT.handle, W - m, sy + 34, 22, { anchor: 'end', weight: 400, ls: 1 })}
<g class="decor">${paper([{ x: W - 150, y: H + 30 }, { x: W - 110, y: H - 50, torn: true, amp: 10, seed: 41 }, { x: W + 30, y: H - 110 }, { x: W + 30, y: H + 30 }], { fill: C.signal, core: 8 })}</g>`;
}

// ================================================================ SOCIAL: story (key content in y 250–1670)
function story() {
  const W = 1080, H = 1920, T = SAFE.story.text;
  return defs() + `<defs>${photoPattern('img-story', 100, 400, 880, 800)}</defs>
${bgIvory(W, H)}
${wordmark(T.x0, T.y0 + 20, 52, { id: 'wordmark' })}
${mono('New story', T.x1, T.y0 + 62, 24, { anchor: 'end', weight: 600 })}
<g class="decor" transform="rotate(-2 540 800)">${paper([{ x: 110, y: 420, torn: true, amp: 12, seed: 61 }, { x: 970, y: 410 }, { x: 970, y: 1170, torn: true, amp: 14, seed: 62 }, { x: 110, y: 1180 }], { fill: C.ink, image: 'img-story', core: 12 })}</g>
${badge('discover', 120, 1236, 38).svg}
${headline('spacegrotesk-700', ['The headline of the', 'story, in two lines.'], T.x0, 1340, 70, { lineHeight: 82 }).svg}
${mono(`Read at ${IDENT.domain}`, T.x0, 1570, 26, { opacity: 0.8 })}
${footer(W, H, { front: C.ink, seed: 60, h: 0.7 })}`;
}

// ================================================================ YouTube thumbnail
function thumbnail() {
  const W = 1280, H = 720;
  return defs() + `<defs>${photoPattern('img-thumb', 600, 0, 680, 720)}</defs>
${bgInk(W, H)}
<g class="decor">${paper([{ x: 690, y: -30, torn: true, amp: 18, seed: 21 }, { x: 610, y: H + 30 }, { x: W + 30, y: H + 30 }, { x: W + 30, y: -30 }], { fill: C.ink, image: 'img-thumb', core: 12 })}</g>
${wordmark(64, 50, 44, { letters: C.ivory, id: 'wordmark' })}
${headline('playfair-italic-700', ['The', 'Hidden', [{ t: 'Layer' }, { t: '?', tight: true, color: C.signal }]], 70, 150, 150, { lineHeight: 150, fill: C.ivory }).svg}
<g class="decor">${paper([{ x: 880, y: H + 30 }, { x: 960, y: H - 70, torn: true, amp: 12, seed: 23 }, { x: W + 30, y: H - 150 }, { x: W + 30, y: H + 30 }], { fill: C.signal, core: 8 })}</g>`;
}

// ================================================================ WEB: Open Graph share images (1200x630)
function ogSite() {
  const W = 1200, H = 630, cap = 600 / 4.6, t = horizontalTagline(W / 2 - wmWidth(cap) / 2, 150, cap, WAYS.primary);
  return defs() + `${bgIvory(W, H)}
<g id="primary-logo">${t.svg}</g>
${mono(IDENT.domain, W / 2, 150 + t.h + 84, 34, { anchor: 'middle', weight: 600 })}
${footer(W, H, { front: C.ink, seed: 300, h: 0.42 })}`;
}
function ogArticle() {
  const W = 1200, H = 630;
  const L = ['The Ordinary Thing', 'With a', [{ t: 'Hidden Side.', hl: C.signal }]], fz = fitFont('playfair-700', L, 600, 72);
  return defs() + `<defs>${photoPattern('img-og', 700, 0, 500, 630)}</defs>
${bgIvory(W, H)}
<g class="decor">${paper([{ x: 760, y: -30, torn: true, amp: 16, seed: 311 }, { x: 700, y: H + 30 }, { x: W + 30, y: H + 30 }, { x: W + 30, y: -30 }], { fill: C.ink, image: 'img-og', core: 12 })}</g>
${badge('discover', 64, 70, 30).svg}
${headline('playfair-700', L, 64, 170, fz, { lineHeight: fz * 1.1 }).svg}
${wordmark(64, 500, 34, { id: 'wordmark' })}
${mono(IDENT.domain, 64 + wmWidth(34) + 28, 530, 22, { weight: 600 })}`;
}

// ================================================================ EDITORIAL: WEEKLY
function weeklyCover() {
  const W = 1080, H = 1350;
  const rows = [['now', 'What changed this week, in one line.', 'p. 02'], ['discover', 'The ordinary thing with a hidden side.', 'p. 04'], ['files', 'The story behind the story.', 'p. 07']];
  let y = 720, list = '';
  for (const [key, line, pg] of rows) {
    list += badge(key, 110, y, 26).svg + '\n' + text('playfair-700', line, 110, y + 92, 44, { fill: C.ink }) + '\n' + mono(pg, 970, y + 24, 20, { anchor: 'end', opacity: 0.8 }) +
      (key !== 'files' ? `\n<rect class="decor" x="110" y="${y + 124}" width="860" height="2" fill="${C.ink}" opacity="0.25"/>\n` : '\n');
    y += 160;
  }
  const cap = 250 * Math.min(1, 940 / outlineText('barlowcondensed-800', 'WEEKLY', 0, 0, 250, { tracking: 2 }).width);
  return defs() + `
${bgInk(W, H)}
${wordmark(70, 80, 60, { letters: C.ivory, id: 'wordmark' })}
${mono('Issue 01', W - 70, 80 + 42, 26, { anchor: 'end', fill: C.signal, weight: 600 })}
<g id="series-masthead">${outlineText('barlowcondensed-800', 'WEEKLY', 66, 200 + (250 - cap) / 2, cap, { fill: C.signal, tracking: 2 }).svg}</g>
${mono(`The OFFPAGE weekly series · Week of ${SAMPLE_DATE}`, 72, 520, 22, { fill: C.ivory, opacity: 0.85 })}
<g class="decor">${paper([{ x: 60, y: 600, torn: true, amp: 12, seed: 101 }, { x: 1020, y: 590 }, { x: 1020, y: 1200, torn: true, amp: 14, seed: 102 }, { x: 60, y: 1210 }], { fill: C.ivory, core: 10 })}</g>
${mono('In this issue', 110, 670, 22, { weight: 600 })}
${list}
<g class="decor">${paper([{ x: 500, y: H + 30 }, { x: 560, y: H - 90, torn: true, amp: 12, seed: 103 }, { x: W + 30, y: H - 160 }, { x: W + 30, y: H + 30 }], { fill: C.signal, core: 8 })}</g>
${mono(IDENT.domain, W - 70, H - 72, 24, { anchor: 'end', weight: 600 })}`;
}

// ================================================================ VIDEO (1920x1080 unless noted)
function introFrame(n) {
  const W = 1920, H = 1080;
  const lock = (full) => { const s = stacked(W / 2, 0, 150, WAYS.reverse, { compact: !full }); return `<g transform="translate(0 ${(H / 2 - s.h / 2 - 70).toFixed(1)})">${s.svg}</g>`; };
  if (n === 1) return defs() + `${bgInk(W, H)}
<g class="decor">${paper([{ x: -40, y: -40 }, { x: W + 40, y: -40 }, { x: W + 40, y: 260, torn: true, amp: 26, seed: 111 }, { x: 980, y: H + 40 }, { x: -40, y: H + 40 }], { fill: C.ivory, core: 22 })}</g>`;
  return defs() + `${bgInk(W, H)}\n${lock(n === 3)}\n${footer(W, H, { front: C.ivory, seed: 130 + n, h: 0.5 })}`;
}
function outro(W, H) {
  const s = stacked(W / 2, 0, 150, WAYS.reverse, {});
  const top = H / 2 - s.h / 2 - (W > H ? 90 : 200);
  return defs() + `${bgInk(W, H)}
<g transform="translate(0 ${top.toFixed(1)})">${s.svg}</g>
${text('plexmono-500', IDENT.handle, W / 2, top + s.h + 120, 40, { anchor: 'middle', fill: C.signal, ls: 2 })}
${footer(W, H, { front: C.ivory, seed: 140, h: W > H ? 0.5 : 0.85 })}`;
}
function watermarkOverlay() {
  const cap = 40, w = wmWidth(cap), T = SAFE.video.text;
  return `<g id="watermark" opacity="0.85">${wordmark(T.x1 - w, T.y0 + 6, cap, { letters: C.ivory, id: 'wm' })}</g>`;
}
// lower third sits above the caption zone (y < 880, SAFE.video)
function lowerThird() {
  const y = 718, nameW = measure('spacegrotesk-700', 'Presenter Name', 56) + 140, roleW = measure('plexmono-500', 'ROLE OR CONTEXT LINE', 28, 3.4) + 70;
  return `<g id="lower-third">
${paper([{ x: 96, y }, { x: 96 + nameW, y, torn: true, amp: 8, seed: 151 }, { x: 96 + nameW + 10, y: y + 102 }, { x: 96, y: y + 102 }], { fill: C.ink, core: 8, grain: 'grainInk' })}
${text('spacegrotesk-700', 'Presenter Name', 132, y + 70, 56, { fill: C.ivory })}
<rect x="96" y="${y + 102}" width="${roleW.toFixed(1)}" height="52" fill="${C.signal}"/>
${text('plexmono-500', 'ROLE OR CONTEXT LINE', 131, y + 139, 28, { fill: C.ink, ls: 3.4 })}
</g>`;
}
const LABEL = {
  'breaking-news': { t: 'BREAKING NEWS', fill: C.signal, color: C.ink },
  explainer: { t: 'EXPLAINER', fill: C.ivory, color: C.ink },
  'deep-dive': { t: 'DEEP DIVE', fill: C.ink, color: C.ivory },
  source: { t: 'SOURCE:', v: ' Publication name', fill: C.ivory, color: C.ink, outline: C.ink },
};
export function label(key, x = 0, y = 0, size = 40) {
  const L = LABEL[key], ls = size * 0.12, padX = size * 0.7, h = size * 1.7;
  const w = measure('plexmono-600', L.t, size, ls) + (L.v ? measure('plexmono-400', L.v, size, ls) + ls : 0) + padX * 2;
  const sw = L.outline ? size * 0.07 : 0;
  return { w: w + sw, h: h + sw, svg: `<g id="label-${key}"><rect x="${x + sw / 2}" y="${y + sw / 2}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${L.fill}"${L.outline ? ` stroke="${L.outline}" stroke-width="${sw.toFixed(1)}"` : ''}/>
<text x="${x + padX + sw / 2}" y="${(y + h / 2 + capOf('plexmono-600', size) / 2 + sw / 2).toFixed(1)}" font-family="IBM Plex Mono" font-size="${size}" letter-spacing="${ls.toFixed(2)}" fill="${L.color}"><tspan font-weight="600">${L.t}</tspan>${L.v ? `<tspan font-weight="400">${L.v}</tspan>` : ''}</text></g>` };
}
function titleCard() {
  const W = 1920, H = 1080, L = ['The Story', [{ t: 'Behind the Story.', hl: C.signal, color: C.ink }]], fz = fitFont('playfair-italic-700', L, 980, 160);
  return defs() + `<defs>${photoPattern('img-doc', 1150, 0, 770, H)}</defs>
${bgInk(W, H)}
<g class="decor">${paper([{ x: 1250, y: -30, torn: true, amp: 22, seed: 161 }, { x: 1160, y: H + 30 }, { x: W + 30, y: H + 30 }, { x: W + 30, y: -30 }], { fill: C.ink, image: 'img-doc', core: 16 })}</g>
${badge('files', 96, 96, 40, { letters: C.ivory, onDark: true }).svg}
${mono('Files · Nº 01 · Part 1', 96, 236, 28, { fill: C.ivory, opacity: 0.8 })}
${headline('playfair-italic-700', L, 110, 340, fz, { lineHeight: fz * 1.12, fill: C.ivory }).svg}
${paragraph('inter-400', 'A one-line documentary subtitle that frames the question.', 96, 760, 38, 1000, { fill: C.ivory, opacity: 0.85 }).svg}
<g class="decor">${paper([{ x: 1300, y: H + 30 }, { x: 1380, y: H - 90, torn: true, amp: 16, seed: 163 }, { x: W + 30, y: H - 200 }, { x: W + 30, y: H + 30 }], { fill: C.signal, core: 10 })}</g>`;
}

// ================================================================ build
export function build() {
  for (const key of ['now', 'discover', 'files'])
    add(write(`social/svg/offpage-reel-cover-${key}-9x16.svg`, SVG(1080, 1920, reelCover(key), `OFFPAGE ${key.toUpperCase()} Reel cover 9:16`)), [{ out: `social/png/offpage-reel-cover-${key}-9x16.png`, w: 1080, opaque: true }], { group: 'social', safe: 'reel' });
  for (const [r, H] of [['4x5', 1350], ['3x4', 1440], ['1x1', 1080]]) {
    const sk = H === 1080 ? 'feed11' : H === 1440 ? 'feed34' : 'feed45';
    add(write(`social/svg/offpage-ig-carousel-cover-${r}.svg`, SVG(1080, H, carouselCover(H), `OFFPAGE Instagram carousel cover ${r}`)), [{ out: `social/png/offpage-ig-carousel-cover-${r}.png`, w: 1080, opaque: true }], { group: 'social', safe: sk, cover: true });
    add(write(`social/svg/offpage-ig-carousel-slide-${r}.svg`, SVG(1080, H, carouselSlide(H), `OFFPAGE Instagram carousel content slide ${r}`)), [{ out: `social/png/offpage-ig-carousel-slide-${r}.png`, w: 1080, opaque: true }], { group: 'social', safe: sk });
  }
  add(write('social/svg/offpage-ig-story-9x16.svg', SVG(1080, 1920, story(), 'OFFPAGE Instagram story 9:16')), [{ out: 'social/png/offpage-ig-story-9x16.png', w: 1080, opaque: true }], { group: 'social', safe: 'story' });
  add(write('social/svg/offpage-yt-thumbnail-16x9.svg', SVG(1280, 720, thumbnail(), 'OFFPAGE YouTube thumbnail 16:9')), [{ out: 'social/png/offpage-yt-thumbnail-16x9.png', w: 1280, opaque: true }], { group: 'social', safe: 'thumb' });
  // web
  add(write('web/svg/offpage-og-default-1200x630.svg', SVG(1200, 630, ogSite(), 'OFFPAGE website share image (default)')), [{ out: 'web/png/offpage-og-default-1200x630.png', w: 1200, opaque: true }], { group: 'web', safe: 'og', ogSite: true });
  add(write('web/svg/offpage-og-article-1200x630.svg', SVG(1200, 630, ogArticle(), 'OFFPAGE website share image (article template)')), [{ out: 'web/png/offpage-og-article-1200x630.png', w: 1200, opaque: true }], { group: 'web', safe: 'og' });
  // editorial
  add(write('editorial/svg/offpage-weekly-cover-4x5.svg', SVG(1080, 1350, weeklyCover(), 'OFFPAGE WEEKLY issue cover 4:5')), [{ out: 'editorial/png/offpage-weekly-cover-4x5.png', w: 1080, opaque: true }], { group: 'editorial', safe: 'feed45' });
  // video
  for (const n of [1, 2, 3]) add(write(`video/svg/offpage-intro-frame-${n}-16x9.svg`, SVG(1920, 1080, introFrame(n), `OFFPAGE intro reference, frame ${n} of 3`)), [{ out: `video/png/offpage-intro-frame-${n}-16x9.png`, w: 1920, opaque: true }], { group: 'video', safe: 'video' });
  add(write('video/svg/offpage-outro-16x9.svg', SVG(1920, 1080, outro(1920, 1080), 'OFFPAGE outro reference 16:9')), [{ out: 'video/png/offpage-outro-16x9.png', w: 1920, opaque: true }], { group: 'video', safe: 'video' });
  add(write('video/svg/offpage-outro-9x16.svg', SVG(1080, 1920, outro(1080, 1920), 'OFFPAGE outro reference 9:16')), [{ out: 'video/png/offpage-outro-9x16.png', w: 1080, opaque: true }], { group: 'video', safe: 'reel' });
  add(write('video/svg/offpage-watermark-overlay-16x9.svg', SVG(1920, 1080, watermarkOverlay(), 'OFFPAGE watermark overlay 1920x1080 (transparent)')), [{ out: 'video/png/offpage-watermark-overlay-16x9.png', w: 1920 }], { group: 'video', transparent: true, safe: 'video' });
  const wmw = Math.ceil(wmWidth(100));
  add(write('video/svg/offpage-watermark-wordmark.svg', SVG(wmw, 101, `<g opacity="0.85">${wordmark(0, 0, 100, { letters: C.ivory })}</g>`, 'OFFPAGE watermark, ivory wordmark at 85 % (transparent)')), [{ out: 'video/png/offpage-watermark-wordmark-600.png', w: 600 }, { out: 'video/png/offpage-watermark-wordmark-300.png', w: 300 }], { group: 'video', transparent: true });
  add(write('video/svg/offpage-watermark-odot.svg', SVG(1000, 1000, `<g opacity="0.85">${odot(0, 0, 1000, {})}</g>`, 'OFFPAGE watermark, O-dot at 85 % (transparent)')), [{ out: 'video/png/offpage-watermark-odot-160.png', w: 160 }], { group: 'video', transparent: true });
  add(write('video/svg/offpage-lower-third-title-16x9.svg', SVG(1920, 1080, defs() + lowerThird(), 'OFFPAGE lower-third title overlay 1920x1080 (transparent)')), [{ out: 'video/png/offpage-lower-third-title-16x9.png', w: 1920 }], { group: 'video', transparent: true, safe: 'video' });
  for (const key of Object.keys(LABEL)) {
    const L = label(key, 0, 0, 40);
    add(write(`video/svg/offpage-label-${key}.svg`, SVG(Math.ceil(L.w), Math.ceil(L.h), L.svg, `OFFPAGE ${key.replace('-', ' ')} label (transparent)`)), [{ out: `video/png/offpage-label-${key}.png`, w: Math.ceil(L.w) * 2 }], { group: 'video', transparent: true });
  }
  add(write('video/svg/offpage-documentary-title-card-16x9.svg', SVG(1920, 1080, titleCard(), 'OFFPAGE FILES documentary title card 16:9')), [{ out: 'video/png/offpage-documentary-title-card-16x9.png', w: 1920, opaque: true }], { group: 'video', safe: 'video' });

  // elements
  for (const [k, fill] of [['ivory', C.ivory], ['signal', C.signal], ['ink', C.ink]]) {
    const body = defs() + paper([{ x: 40, y: 70, torn: true, amp: 18, seed: 201 }, { x: 1960, y: 60 }, { x: 1960, y: 230, torn: true, amp: 18, seed: 202 }, { x: 40, y: 240 }], { fill, core: 12, grain: fill === C.ink ? 'grainInk' : 'grain' });
    add(write(`elements/svg/offpage-torn-strip-${k}.svg`, SVG(2000, 320, body, `OFFPAGE torn paper strip, ${k} (transparent)`)), [{ out: `elements/png/offpage-torn-strip-${k}-2000.png`, w: 2000 }], { group: 'element', transparent: true });
  }
  add(write('elements/svg/offpage-paper-crumpled-ivory.svg', SVG(1080, 1080, defs() + `<rect width="1080" height="1080" fill="${C.ivory}" filter="url(#crumple)"/>`, 'OFFPAGE crumpled paper texture, ivory')), [{ out: 'elements/png/offpage-paper-crumpled-ivory-1080.png', w: 1080, opaque: true }], { group: 'element' });
  add(write('elements/svg/offpage-paper-ground-ivory.svg', SVG(1080, 1080, defs() + bgIvory(1080, 1080), 'OFFPAGE paper ground, ivory')), [{ out: 'elements/png/offpage-paper-ground-ivory-1080.png', w: 1080, opaque: true }], { group: 'element' });
  add(write('elements/svg/offpage-paper-ground-ink.svg', SVG(1080, 1080, defs() + bgInk(1080, 1080), 'OFFPAGE paper ground, ink')), [{ out: 'elements/png/offpage-paper-ground-ink-1080.png', w: 1080, opaque: true }], { group: 'element' });

  // previews and safe-area guides (exports/x/svg/ → depth 4)
  const frame = (inner) => defs() + `<defs>${photoPattern('img-pv', 0, 0, 1920, 1080, 'SAMPLE FOOTAGE')}</defs><rect width="1920" height="1080" fill="url(#img-pv)"/>` + inner;
  const labels = ['breaking-news', 'explainer', 'deep-dive'].map((k, i) => label(k, 96, 96 + i * 100, 40).svg).join('\n') + '\n' + label('source', 96, 400, 36).svg;
  add(write('exports/previews/svg/offpage-video-overlays-preview.svg', SVG(1920, 1080, frame(lowerThird() + watermarkOverlay() + labels), 'Preview: lower third, labels and watermark over sample footage', 4)), [{ out: 'exports/previews/offpage-video-overlays-preview.png', w: 1920, opaque: true }], { group: 'preview', safe: 'video' });
  const MAG = '#FF00AA';
  const guide = (key, inner) => {
    const S = SAFE[key], [W, H] = S.size, t = S.text;
    const crops = S.crops.map((c, i) => `<rect x="${c.x0}" y="${c.y0}" width="${c.x1 - c.x0}" height="${c.y1 - c.y0}" fill="none" stroke="${['#00A3FF', '#00C853'][i]}" stroke-width="4" stroke-dasharray="4 8"/>` +
      text('plexmono-600', `${c.name.toUpperCase()} CROP`, c.x0 + 10, (c.y0 > 0 ? c.y0 : c.y1) - 12, 20, { fill: ['#00A3FF', '#00C853'][i] })).join('');
    const ex = S.exclude.map((e) => `<rect x="${e.x0}" y="${e.y0}" width="${e.x1 - e.x0}" height="${e.y1 - e.y0}" fill="${MAG}" opacity="0.22"/>`).join('');
    return inner + `<g id="guides"><path d="M0 0H${W}V${H}H0Z M${t.x0} ${t.y0}V${t.y1}H${t.x1}V${t.y0}Z" fill="${MAG}" fill-rule="evenodd" opacity="0.16"/>${ex}
<rect x="${t.x0}" y="${t.y0}" width="${t.x1 - t.x0}" height="${t.y1 - t.y0}" fill="none" stroke="${MAG}" stroke-width="3" stroke-dasharray="14 10"/>${crops}
${text('plexmono-600', `TEXT SAFE ${t.x0}–${t.x1} × ${t.y0}–${t.y1}`, t.x0 + 8, t.y0 + 30, 20, { fill: MAG })}</g>`;
  };
  const G = [['reel', 'offpage-guide-reel-9x16', reelCover('now')], ['story', 'offpage-guide-story-9x16', story()], ['feed45', 'offpage-guide-feed-4x5', carouselCover(1350)], ['feed34', 'offpage-guide-feed-3x4', carouselCover(1440)], ['feed11', 'offpage-guide-feed-1x1', carouselCover(1080)], ['video', 'offpage-guide-video-16x9', titleCard()], ['thumb', 'offpage-guide-thumbnail-16x9', thumbnail()], ['og', 'offpage-guide-og-1200x630', ogSite()]];
  for (const [k, name, inner] of G) {
    const [W, H] = SAFE[k].size;
    add(write(`exports/guides/svg/${name}.svg`, SVG(W, H, guide(k, inner), `Safe-area guide: ${SAFE[k].use}`, 4)), [{ out: `exports/guides/${name}.png`, w: W, opaque: true }], { group: 'guide' });
  }
  return manifest;
}
