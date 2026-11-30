/*
 * Logo system: horizontal, horizontal + tagline, stacked, stacked compact, mono variants,
 * O-dot mark, folded-paper mark, pillar badges, avatars, favicons.
 * Every lock-up places the traced wordmark with uniform scale only.
 *
 * Stacked and tagline proportions were measured from reference/17-logo-stacked.png and
 * reference/16-logo-horizontal.png (pixel accuracy about ±2 %; see AUDIT.md).
 */
import { C, IDENT, wordmark, outlineText, trackingToFit, WM_W, WM_CAP, WM_LETTERS_W, svgDoc, write, paper, defs, wmWidth } from './lib.mjs';

export const manifest = [];
const add = (svg, renders, meta = {}) => manifest.push({ svg, renders, ...meta });

// colourways: letters, dot, secondary (MEDIA / tagline), rule
export const WAYS = {
  primary: { letters: C.ink, dot: C.signal, sub: C.ink, rule: C.signal, note: 'ink + signal full stop, for ivory / light grounds' },
  reverse: { letters: C.ivory, dot: C.signal, sub: C.ivory, rule: C.signal, note: 'ivory + signal full stop, for ink / dark grounds' },
  'mono-black': { letters: C.ink, dot: C.ink, sub: C.ink, rule: C.ink, note: 'single colour ink, for one-colour print, embossing, fax-grade reproduction' },
  'mono-ivory': { letters: C.ivory, dot: C.ivory, sub: C.ivory, rule: C.ivory, note: 'single colour ivory, for dark photography and one-colour reversed use' },
};

// ---------------------------------------------------------------- measured lock-up ratios (in cap heights)
export const LOCKUP = {
  tagline: { gap: 0.198, cap: 0.166, width: 0.854 },                                       // horizontal + tagline (16-logo-horizontal)
  stacked: { mediaGap: 0.26, mediaCap: 0.32, mediaWidth: 2.92, ruleGap: 0.32, ruleH: 0.10, ruleW: 2.52, tagGap: 0.40, tagCap: 0.18, tagWidth: 4.30 }, // 17-logo-stacked
};

/** Horizontal wordmark + tagline group. Returns {svg, w, h}. */
export function horizontalTagline(x, y, capH, way) {
  const L = LOCKUP.tagline, W = wmWidth(capH), tCap = L.cap * capH, tW = L.width * W;
  const tr = trackingToFit('spacegrotesk-500', IDENT.taglineCaps, tCap, tW);
  const top = y + capH + L.gap * capH;
  const t = outlineText('spacegrotesk-500', IDENT.taglineCaps, x + W / 2, top, tCap, { tracking: tr, align: 'center', fill: way.sub, id: 'tagline' });
  return { svg: wordmark(x, y, capH, { letters: way.letters, dot: way.dot, id: 'wordmark' }) + '\n' + t.svg, w: W, h: top + tCap - y };
}

/** Stacked lock-up: OFFPAGE. / MEDIA / signal rule / BEYOND THE OBVIOUS. cx = centre x, y = top. */
export function stacked(cx, y, capH, way, o = {}) {
  const S = LOCKUP.stacked, W = wmWidth(capH), x = cx - W / 2, base = y + capH;
  const mCap = S.mediaCap * capH, mTop = base + S.mediaGap * capH;
  const mTr = trackingToFit('spacegrotesk-500', 'MEDIA', mCap, S.mediaWidth * capH);
  const media = outlineText('spacegrotesk-500', 'MEDIA', cx, mTop, mCap, { tracking: mTr, align: 'center', fill: way.sub, id: 'media' });
  const rTop = mTop + mCap + S.ruleGap * capH, rW = S.ruleW * capH, rH = S.ruleH * capH;
  let svg = wordmark(x, y, capH, { letters: way.letters, dot: way.dot, id: 'wordmark' }) + '\n' + media.svg +
    `\n<rect id="rule" x="${(cx - rW / 2).toFixed(2)}" y="${rTop.toFixed(2)}" width="${rW.toFixed(2)}" height="${rH.toFixed(2)}" fill="${way.rule}"/>`;
  let bottom = rTop + rH;
  if (!o.compact) {
    const tCap = S.tagCap * capH, tTop = bottom + S.tagGap * capH;
    const tr = trackingToFit('spacegrotesk-500', IDENT.taglineCaps, tCap, S.tagWidth * capH);
    svg += '\n' + outlineText('spacegrotesk-500', IDENT.taglineCaps, cx, tTop, tCap, { tracking: tr, align: 'center', fill: way.sub, id: 'tagline' }).svg;
    bottom = tTop + tCap;
  }
  return { svg, w: W, h: bottom - y };
}

// ---------------------------------------------------------------- O-dot mark (measured from reference/01-mark-o-dot.png, 117 px disc → 1000 units)
export const ODOT = { r: 500, o: { cx: 444.4, cy: 504.3, rx: 205, ry: 209.4, irx: 94, iry: 106.8 }, dot: { cx: 739.3, cy: 641, r: 72.6 } };
/** O-dot mark group in a 1000-unit box; disc, ring (the O) and dot colours. knock = transparent O/dot through the disc. */
export function odot(x, y, size, o = {}) {
  const s = size / 1000, O = ODOT.o, D = ODOT.dot;
  const ring = `M ${O.cx - O.rx} ${O.cy} A ${O.rx} ${O.ry} 0 1 0 ${O.cx + O.rx} ${O.cy} A ${O.rx} ${O.ry} 0 1 0 ${O.cx - O.rx} ${O.cy} Z M ${O.cx - O.irx} ${O.cy} A ${O.irx} ${O.iry} 0 1 1 ${O.cx + O.irx} ${O.cy} A ${O.irx} ${O.iry} 0 1 1 ${O.cx - O.irx} ${O.cy} Z`;
  const dotP = `M ${D.cx - D.r} ${D.cy} A ${D.r} ${D.r} 0 1 0 ${D.cx + D.r} ${D.cy} A ${D.r} ${D.r} 0 1 0 ${D.cx - D.r} ${D.cy} Z`;
  if (o.knock) {   // single colour: disc with O and dot cut out (true transparency)
    const disc = `M 0 500 A 500 500 0 1 0 1000 500 A 500 500 0 1 0 0 500 Z`;
    return `<g id="o-dot" transform="translate(${x} ${y}) scale(${s})"><path fill="${o.disc}" fill-rule="evenodd" d="${disc} ${ring.replace(/Z M/, 'Z M')} ${dotP}"/></g>`;
  }
  return `<g id="o-dot" transform="translate(${x} ${y}) scale(${s})">
  ${o.noDisc ? '' : `<circle id="disc" cx="500" cy="500" r="500" fill="${o.disc || C.ink}"/>`}
  <path id="o" fill="${o.ring || C.ivory}" fill-rule="evenodd" d="${ring}"/>
  <circle id="dot" cx="${D.cx}" cy="${D.cy}" r="${D.r}" fill="${o.dot || C.signal}"/>
</g>`;
}

// ---------------------------------------------------------------- folded-paper mark (measured from reference/18-mark-folded-paper.png)
export function folded(x, y, size, o = {}) {
  const s = size / 1000, sheet = o.sheet || C.ink, flap = o.flap || C.signal;
  const dim = o.dimensional;
  return `<g id="folded-paper" transform="translate(${x} ${y}) scale(${s})">
  ${dim ? `<defs><linearGradient id="flapShade" x1="450" y1="0" x2="1000" y2="550" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.signalShade}"/><stop offset="0.45" stop-color="${C.signal}"/><stop offset="1" stop-color="${C.signalLight}"/></linearGradient>
  <filter id="flapShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="-6" dy="14" stdDeviation="16" flood-color="${C.ink}" flood-opacity="0.45"/></filter></defs>` : ''}
  <path id="sheet" fill="${sheet}" d="M 0 0 L 450 0 L 1000 550 L 1000 1000 L 0 1000 Z"/>
  <path id="flap" fill="${dim ? 'url(#flapShade)' : flap}"${dim ? ' filter="url(#flapShadow)"' : ''} d="M 450 0 L 1000 550 L 560 550 Q 450 550 450 440 Z"/>
</g>`;
}

// ---------------------------------------------------------------- pillar badge: OFFPAGE (wordmark letters, no full stop, as on the board) + word block
export const PILLARS = {
  now: { word: 'NOW', block: C.signal, wordFill: C.ink },
  discover: { word: 'DISCOVER', block: C.signal, wordFill: C.ink },
  files: { word: 'FILES', block: C.signal, wordFill: C.ink },
  weekly: { word: 'WEEKLY', block: C.ink, wordFill: C.signal },     // series badge (not a pillar): ink block, signal word
};
/** returns {svg, w, h}; (x, y) top-left of the badge, capH = cap height of both words. */
export function badge(key, x, y, capH, o = {}) {
  const P = PILLARS[key], letters = o.letters || C.ink;
  const padX = 0.2 * capH, padY = 0.2 * capH, gap = 0.3 * capH;
  const lw = WM_LETTERS_W * capH / WM_CAP;
  const word = outlineText('barlowcondensed-800', P.word, 0, 0, capH, {});
  const bx = x + lw + gap, bw = word.width + padX * 2, bh = capH + padY * 2;
  let block = P.block, wordFill = P.wordFill;
  if (key === 'weekly' && o.onDark) { block = C.ivory; wordFill = C.ink; }  // series badges never use the yellow pillar block; on ink the ink block would vanish, so it turns ivory
  const svg = `<g id="badge-${key}">
${wordmark(x, y, capH, { letters, noDot: true, idPrefix: 'badge-' })}
<rect x="${bx.toFixed(2)}" y="${(y - padY).toFixed(2)}" width="${bw.toFixed(2)}" height="${bh.toFixed(2)}" fill="${block}"/>
${outlineText('barlowcondensed-800', P.word, bx + padX, y, capH, { fill: wordFill }).svg}
</g>`;
  return { svg, w: bx + bw - x, h: bh, padY };
}

// ================================================================ build
export function build() {
  const cap = WM_CAP, W = WM_W;
  // ---- horizontal
  for (const [k, way] of Object.entries(WAYS)) {
    const f = write(`logos/svg/offpage-logo-horizontal-${k}.svg`, svgDoc(W, 964, wordmark(0, 0, cap, { letters: way.letters, dot: way.dot, id: 'wordmark' }), { title: `OFFPAGE. logo, horizontal, ${k}`, comment: `Horizontal logo, ${k}: ${way.note}` }));
    add(f, [4000, 2000, 800].map((w) => ({ out: `logos/png/offpage-logo-horizontal-${k}-${w}.png`, w })), { group: 'logo', dark: k !== 'primary' && k !== 'mono-black' });
  }
  // ---- horizontal + tagline
  for (const [k, way] of Object.entries(WAYS)) {
    const t = horizontalTagline(0, 0, cap, way);
    const f = write(`logos/svg/offpage-logo-horizontal-tagline-${k}.svg`, svgDoc(W, Math.ceil(t.h), t.svg, { title: `OFFPAGE. logo with tagline, ${k}`, comment: `Horizontal logo + tagline, ${k}: ${way.note}` }));
    add(f, [3000, 1200].map((w) => ({ out: `logos/png/offpage-logo-horizontal-tagline-${k}-${w}.png`, w })), { group: 'logo', dark: k === 'reverse' || k === 'mono-ivory' });
  }
  // ---- stacked + stacked compact
  for (const compact of [false, true]) for (const [k, way] of Object.entries(WAYS)) {
    const st = stacked(W / 2, 0, cap, way, { compact }), name = compact ? 'stacked-compact' : 'stacked';
    const f = write(`logos/svg/offpage-logo-${name}-${k}.svg`, svgDoc(W, Math.ceil(st.h), st.svg, { title: `OFFPAGE. MEDIA logo, ${name}, ${k}`, comment: `${compact ? 'Stacked compact (no tagline)' : 'Stacked'} logo, ${k}: ${way.note}` }));
    add(f, [2400, 1000].map((w) => ({ out: `logos/png/offpage-logo-${name}-${k}-${w}.png`, w })), { group: 'logo', dark: k === 'reverse' || k === 'mono-ivory' });
  }
  // ---- O-dot mark
  const odWays = {
    primary: { disc: C.ink, ring: C.ivory, dot: C.signal, note: 'ink disc, ivory O, signal dot — use on ivory, yellow and mid-tone grounds' },
    reverse: { disc: C.ivory, ring: C.ink, dot: C.signal, note: 'ivory disc, ink O, signal dot — use on ink and dark photographic grounds' },
    'mono-black': { disc: C.ink, knock: true, note: 'ink disc, O and dot knocked out (transparent)' },
    'mono-ivory': { disc: C.ivory, knock: true, note: 'ivory disc, O and dot knocked out (transparent)' },
  };
  for (const [k, o] of Object.entries(odWays)) {
    const f = write(`logos/svg/offpage-mark-odot-${k}.svg`, svgDoc(1000, 1000, odot(0, 0, 1000, o), { title: `OFFPAGE O-dot mark, ${k}`, comment: `O-dot short mark, ${k}: ${o.note}. Measured from reference/01-mark-o-dot.png.` }));
    add(f, [1024, 512, 256, 128].map((w) => ({ out: `logos/png/offpage-mark-odot-${k}-${w}.png`, w })), { group: 'mark', dark: k === 'reverse' || k === 'mono-ivory' });
  }
  // ---- folded-paper mark
  for (const [k, o] of Object.entries({ primary: { sheet: C.ink }, reverse: { sheet: C.ivory }, 'primary-dimensional': { sheet: C.ink, dimensional: true } })) {
    const f = write(`logos/svg/offpage-mark-folded-paper-${k}.svg`, svgDoc(1000, 1000, folded(0, 0, 1000, o), { title: `OFFPAGE folded-paper mark, ${k}`, comment: `Folded-paper mark, ${k}. Measured from reference/18-mark-folded-paper.png.` }));
    add(f, [1024, 256].map((w) => ({ out: `logos/png/offpage-mark-folded-paper-${k}-${w}.png`, w })), { group: 'mark', dark: k === 'reverse' });
  }
  // ---- pillar badges (ink letters for light grounds, ivory letters for dark grounds)
  for (const key of Object.keys(PILLARS)) for (const tone of ['light', 'dark']) {
    const b = badge(key, 0, 40, 200, { letters: tone === 'light' ? C.ink : C.ivory, onDark: tone === 'dark' });
    const f = write(`logos/svg/offpage-badge-${key}-on-${tone}.svg`, svgDoc(Math.ceil(b.w), 280, b.svg, { title: `OFFPAGE ${key.toUpperCase()} badge (${tone} grounds)` }));
    add(f, [1200, 600].map((w) => ({ out: `logos/png/offpage-badge-${key}-on-${tone}-${w}.png`, w })), { group: 'badge', dark: tone === 'dark' });
  }
  // ---- avatars
  // avatar frame: signal ring, ink disc, torn ivory/signal corner (as on the board, reference/02-instagram-avatar.png)
  const frame = (S, inner, corner = true) => { const r = S / 2, ring = r - inner; return `${defs({ scale: S / 1080 })}
<clipPath id="disc"><circle cx="${r}" cy="${r}" r="${inner}"/></clipPath>
<rect width="${S}" height="${S}" fill="${C.ivory}"/>
<circle cx="${r}" cy="${r}" r="${r}" fill="${C.signal}"/>
<circle cx="${r}" cy="${r}" r="${inner}" fill="${C.ink}"/>
<g clip-path="url(#disc)">
  <rect width="${S}" height="${S}" fill="${C.ink}" filter="url(#grainInk)"/>
  ${corner ? paper([{ x: S * 0.3, y: S * 1.05 }, { x: S * 0.3, y: S * 0.86, torn: true, amp: S * 0.014, seed: 51 }, { x: S * 1.05, y: S * 0.66 }, { x: S * 1.05, y: S * 1.05 }], { fill: C.signal, core: S * 0.008, grain: 'grain' }) +
    paper([{ x: S * 0.34, y: S * 1.05 }, { x: S * 0.34, y: S * 0.9, torn: true, amp: S * 0.016, seed: 52 }, { x: S * 1.05, y: S * 0.71 }, { x: S * 1.05, y: S * 1.05 }], { fill: C.ivory, core: S * 0.012 }) : ''}
</g>`; };
  const AV = {
    // board avatar: stacked compact (OFFPAGE. / MEDIA / rule)
    instagram: (S) => { const st = stacked(S / 2, 0, S * 0.135, WAYS.reverse, { compact: true }); return frame(S, S / 2 - S * 0.028) + `<g transform="translate(0 ${(S / 2 - st.h / 2 - S * 0.02).toFixed(2)})">${st.svg}</g>`; },
    // variant: OFFPAGE. alone, as large as the disc allows (better at feed / comment sizes)
    'instagram-wordmark': (S) => { const cap = S * 0.168, w = wmWidth(cap); return frame(S, S / 2 - S * 0.028) + wordmark(S / 2 - w / 2, S / 2 - cap / 2 - S * 0.035, cap, { letters: C.ivory, dot: C.signal }); },
    // simplified O-dot avatar (approved decision 10): O and dot enlarged 1.3x and centred, signal ring
    youtube: (S) => frame(S, S / 2 - S * 0.028, false) + odot(S / 2 - 525.7 * 1.3 * S / 1000, S / 2 - 504 * 1.3 * S / 1000, 1.3 * S, { noDisc: true }),
  };
  for (const [name, fn, S] of [['instagram', AV.instagram, 1080], ['instagram-wordmark', AV['instagram-wordmark'], 1080], ['youtube', AV.youtube, 800]]) {
    const f = write(`avatars/svg/offpage-avatar-${name}.svg`, svgDoc(S, S, fn(S), { title: `OFFPAGE ${name} profile avatar`, comment: `${name} profile avatar, ${S}x${S}. Platforms crop to a circle; all content sits inside the inner disc.` }));
    add(f, [{ out: `avatars/png/offpage-avatar-${name}-${S}.png`, w: S, opaque: true }, { out: `avatars/png/offpage-avatar-${name}-320.png`, w: 320, opaque: true }], { group: 'avatar' });
  }

  // ---- favicons
  write('favicon/favicon.svg', svgDoc(1000, 1000, odot(0, 0, 1000, {}), { title: 'OFFPAGE' }).replace(/<!--[\s\S]*?-->\n/, ''));
  add('favicon/favicon.svg', [16, 32, 48, 64, 96].map((w) => ({ out: `favicon/favicon-${w}.png`, w })), { group: 'favicon' });
  // full-bleed tile (opaque, platform applies its own mask): disc colour = tile colour
  const tile = (pad) => svgDoc(1000, 1000, `<rect width="1000" height="1000" fill="${C.ink}"/>${odot(pad, pad, 1000 - pad * 2, { disc: C.ink })}`, { title: 'OFFPAGE' });
  write('favicon/offpage-icon-tile.svg', tile(0));
  add('favicon/offpage-icon-tile.svg', [{ out: 'favicon/apple-touch-icon.png', w: 180, opaque: true }, { out: 'favicon/android-chrome-192.png', w: 192, opaque: true }, { out: 'favicon/android-chrome-512.png', w: 512, opaque: true }], { group: 'favicon' });
  write('favicon/offpage-icon-maskable.svg', tile(60));
  add('favicon/offpage-icon-maskable.svg', [{ out: 'favicon/maskable-512.png', w: 512, opaque: true }], { group: 'favicon' });
  // small-size cut: the O and dot only, enlarged to fill a 16/32 px ink tile (no disc edge to resolve at that size)
  const small = svgDoc(1000, 1000, `<rect width="1000" height="1000" rx="120" fill="${C.ink}"/>${odot(-289, -256, 1500, { noDisc: true })}`, { title: 'OFFPAGE' });
  write('favicon/offpage-icon-small.svg', small);
  add('favicon/offpage-icon-small.svg', [16, 32].map((w) => ({ out: `favicon/favicon-small-${w}.png`, w })), { group: 'favicon' });
  return manifest;
}
