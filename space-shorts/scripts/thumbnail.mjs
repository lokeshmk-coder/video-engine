/*
 * Thumbnail compositor — shared tooling, generic across configs.
 *
 *   node scripts/thumbnail.mjs <still-image-path>
 *   node scripts/thumbnail.mjs path/to/still.jpg --out out/custom.png --title "Override"
 *   SR_VIDEO=<config id> node scripts/thumbnail.mjs <still-image-path>
 *
 * Takes a real still image (a LOCAL FILE PATH — this script never fetches a
 * URL) and composites the house-style thumbnail over it:
 *   - the still, full-bleed, object-fit: cover
 *   - a bottom scrim for text legibility
 *   - the video title (CONFIG.meta.title, verbatim), balanced onto 2 lines,
 *     DejaVu Bold, uppercase, heavy outline + shadow (same legibility
 *     treatment as rig/captions.js)
 *   - an orange/cyan accent underline beneath the headline
 *
 * Output: out/<id>.png at CONFIG.render resolution, id = CONFIG.meta.id
 * (same convention as scripts/srt.mjs).
 *
 * ---- --text-position top (vertical `full` layout only) ----
 *   SR_VIDEO=<id> node scripts/thumbnail.mjs <still> --text-position top --title "DON'T YAWN"
 *
 * Moves the headline block into the TOP third and mirrors the scrim (dark
 * at the top edge instead of the bottom), for a still whose subject fills
 * the lower frame. Default `bottom` is the original layout, unchanged.
 *
 * --text-position center [--text-y <px>] (vertical `full` layout only):
 * the headline block is centred on y (default mid-frame) over a soft scrim
 * band behind the text only, e.g. for an Instagram cover that must survive
 * the profile grid's 3:4 crop. Output type follows --out (.jpg -> JPEG).
 *
 * --scrim tight (vertical `full` layout only): the scrim covers only the
 * headline's third (0.82 at the edge, clear by 33%) instead of the default
 * full-height gradient — for a still whose subject sits just under the
 * text. Default scrim unchanged.
 *
 * ---- LANDSCAPE / HOOK layout (--layout hook) ----
 *   node scripts/thumbnail.mjs <still-image-path> --layout hook \
 *     --out out/custom-thumb.png --title "MAIN HOOK LINE" \
 *     --kicker "SMALL KICKER LINE" [--position "62% 48%"]
 *
 * For 1920x1080 YouTube thumbnails: the still FULL-BLEED (object-fit:cover,
 * no split panel), a diagonal light/shadow gradient (fakes a hard
 * upper-left key light — this composites a real photo, it does not
 * relight it) plus a bottom-third scrim fading to near-black, and stacked
 * bottom-third text — a small letter-spaced KICKER, a single-colour accent
 * rule, then a bold MAIN HOOK line auto-sized to land at roughly 65% of
 * the frame width (not "as large as fits" the way the `full` layout's
 * two-line headline is — a dedicated target width, shrunk/grown to hit
 * it). Centered (not split into left-image/right-text). --position sets
 * the photo's CSS object-position (default "62% 48%"), for aiming a
 * source photo's richest detail away from any plain background/edges cover
 * would otherwise crop into. Skips loadConfig() same as --layout split.
 *
 * ---- LANDSCAPE / SPLIT layout (--layout split) ----
 *   node scripts/thumbnail.mjs <still-image-path> --layout split \
 *     --out out/custom-thumb.png --title "MAIN TITLE" --subtitle "Smaller line"
 *
 * For 1920x1080 YouTube thumbnails (not a config's own 1080x1920 vertical
 * render): a classic split composition — the still full-bleed on the left
 * ~58%, bold title + smaller subtitle on a dark panel on the right ~42%,
 * same accent underline. Does NOT call loadConfig() (a compilation output
 * like the-great-oxidation-event-full has no matching config/<id>.js), so
 * --title is required and --out defaults to out/thumbnail-split.png. No
 * channel branding mark: none of the existing per-segment thumbnails have
 * one, so there is no precedent to match.
 *
 * Renders the page in the same headless Chromium scripts/capture.mjs uses.
 * The font is embedded as a base64 @font-face so the result is
 * reproducible regardless of host-installed fonts. Does not touch
 * mux.mjs / tts.mjs / capture.mjs or any rig file.
 */
import fs from 'node:fs';
import { join, isAbsolute, resolve } from 'node:path';
import { chromium } from 'playwright';
import { ROOT, loadConfig, ensureDir } from './lib/common.mjs';

const argv = process.argv.slice(2);
const flag = (k, d) => {
  const i = argv.indexOf(k);
  return i >= 0 ? argv[i + 1] : d;
};
const abs = (p) => (isAbsolute(p) ? p : resolve(ROOT, p));

// first non-flag arg (and not the value of a flag) is the still path
const flagVals = new Set();
for (const k of ['--out', '--title', '--font', '--layout', '--subtitle', '--kicker', '--position', '--text-position', '--text-y', '--scrim', '--w', '--h']) {
  const i = argv.indexOf(k);
  if (i >= 0) flagVals.add(argv[i + 1]);
}
const stillArg = argv.find((a) => !a.startsWith('--') && !flagVals.has(a));

if (!stillArg) {
  console.error(
    'Usage: node scripts/thumbnail.mjs <still-image-path> [--out <png>] [--title "<text>"] [--font <ttf>]\n' +
    '       node scripts/thumbnail.mjs <still-image-path> --layout split --out <png> --title "<text>" [--subtitle "<text>"]\n' +
    '  <still-image-path> is a LOCAL FILE. Download the source still yourself and pass its path.'
  );
  process.exit(1);
}
const stillPath = abs(stillArg);
if (!fs.existsSync(stillPath)) {
  console.error(`still image not found: ${stillPath}`);
  process.exit(1);
}

const LAYOUT = flag('--layout', 'full');
const FONT_PATH = abs(flag('--font', join('assets', 'fonts', 'DejaVuSans-Bold.ttf')));

// split/hook are both one-off compilation/landscape thumbnails that have
// no matching config/<id>.js — skip loadConfig() entirely for them.
const NO_CONFIG_LAYOUTS = new Set(['split', 'hook']);
let CONFIG = null;
if (!NO_CONFIG_LAYOUTS.has(LAYOUT)) CONFIG = loadConfig();

const ID = CONFIG ? CONFIG.meta.id : null;
const TITLE = (flag('--title', CONFIG ? CONFIG.meta.title : '') || '').trim();
const W = CONFIG ? CONFIG.render.width : parseInt(flag('--w', '1920'), 10);
const H = CONFIG ? CONFIG.render.height : parseInt(flag('--h', '1080'), 10);
const OUT = abs(flag('--out', NO_CONFIG_LAYOUTS.has(LAYOUT) ? join('out', `thumbnail-${LAYOUT}.png`) : join('out', `${ID}.png`)));

if (!TITLE) {
  console.error('no title — set CONFIG.meta.title or pass --title');
  process.exit(1);
}

// ---- balance the title onto two lines (split at the word gap that makes
// the two halves most even by length). Single word -> one line. ----
function twoLines(text) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 2) return [text, ''];
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l = words.slice(0, i).join(' ').length;
    const r = words.slice(i).join(' ').length;
    const diff = Math.abs(l - r);
    if (diff < bestDiff) { bestDiff = diff; best = i; }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}
// ---- assets as data URIs (reproducible regardless of host fonts) ----
const extMime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const stillExt = (stillPath.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0].toLowerCase();
const stillMime = extMime[stillExt] || 'image/jpeg';
const stillB64 = fs.readFileSync(stillPath).toString('base64');

let fontFace = '';
let headlineFamily = '"DejaVu Sans", "Arial Black", Arial, sans-serif';
if (fs.existsSync(FONT_PATH)) {
  const fB64 = fs.readFileSync(FONT_PATH).toString('base64');
  fontFace = `@font-face{font-family:'ThumbHead';src:url(data:font/ttf;base64,${fB64}) format('truetype');font-weight:700;font-style:normal;}`;
  headlineFamily = `'ThumbHead', ${headlineFamily}`;
} else {
  console.warn(`[thumbnail] font not found (${FONT_PATH.replace(ROOT, '.')}) — falling back to ${headlineFamily}`);
}

// house accent colours (match the rig: disk orange, orbit-ring cyan)
const ORANGE = '#ff8a1e';
const CYAN = '#5ec6ff';

const esc = (s) => s.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-color-profile=srgb'],
});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });

if (LAYOUT === 'hook') {
  // ---- HOOK (landscape, full-bleed) layout: kicker + accent rule + big
  // hook line, stacked bottom-third, centered, no split panel ----
  const KICKER = (flag('--kicker', '') || '').trim();
  const POSITION = (flag('--position', '62% 48%') || '').trim();
  // object-fit:cover alone only crops the ONE axis needed to fill the
  // frame — for a source photo whose aspect ratio is far from the
  // target's (e.g. a portrait specimen shot behind a landscape thumbnail),
  // the OTHER axis keeps the source's full extent, which can leave a
  // plain studio background visible at both edges (confirmed on a real
  // render: thin light-gray strips left AND right, since object-fit:cover
  // here was cropping vertically only, at 100% of the source's width).
  // `--zoom` (>1) scales past cover, cropping in on all sides around the
  // frame centre, for an "extreme close-up, no background" look.
  const ZOOM = parseFloat(flag('--zoom', '1'));
  const RUST = '#e8632a'; // the same accent orange used everywhere else in
  // this file (ORANGE, above) — the brief asked for "the accent color you
  // already used", a single line (not the two-colour orange/cyan split
  // underline the other two layouts use, which reads as a diagram legend,
  // not a headline rule).

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    ${fontFace}
    *{margin:0;padding:0;box-sizing:border-box;}
    html,body{width:${W}px;height:${H}px;overflow:hidden;background:#000;}
    #photo{position:absolute;inset:0;width:100%;height:100%;
      object-fit:cover;object-position:${esc(POSITION)};
      transform:scale(${ZOOM});}
    /* fakes a hard upper-left key light on a real photo (does not relight
       it) — brighter/untouched toward the top-left, darkening diagonally
       toward the bottom-right. CONFINED to the top 58% of the frame —
       it used to span the full frame (inset:0) and its diagonal reach
       INTO the bottom-third text band, combined with this particular
       photo's own left (dark charcoal) vs right (pale mineral) brightness,
       left "ALMOST DIED" (right side) sitting on a visibly lighter/lower-
       contrast patch than "THE DAY EARTH" (left side) — confirmed on a
       real render. Below this point, only the uniform (horizontally
       constant) #scrim and #textscrim below do the darkening, so text
       contrast no longer depends on where a word happens to fall
       left-to-right. */
    #keylight{position:absolute;left:0;top:0;right:0;height:58%;
      background:linear-gradient(125deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.42) 100%);}
    /* high-contrast, slightly desaturated, warm grade — CSS filter on the
       composited photo; sepia+saturate pushes the whole image toward the
       rock's own rust tones rather than a neutral gray desaturation. */
    #photo{filter:contrast(1.22) saturate(0.72) sepia(0.16) brightness(0.96);}
    /* vertical-only (horizontally UNIFORM at every x) — darkens earlier
       and further than before so it alone is enough to read as "near-
       black" well before the text baseline, not reliant on #textscrim to
       make up the difference. */
    #scrim{position:absolute;inset:0;
      background:linear-gradient(to bottom,
        rgba(0,0,0,0) 0%, rgba(0,0,0,0) 46%,
        rgba(0,0,0,0.62) 66%, rgba(0,0,0,0.92) 88%, rgba(0,0,0,0.97) 100%);}
    /* dedicated full-width band directly behind the text block — belt-
       and-braces on top of #scrim: even if the photo/keylight ever leave
       one side of the frame brighter than the other, this guarantees the
       SAME flat darkness behind every word regardless of x-position. */
    #textscrim{position:absolute;left:0;right:0;bottom:0;height:30%;
      background:linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 100%);}
    #wrap{position:absolute;left:0;right:0;bottom:7%;
      display:flex;flex-direction:column;align-items:center;text-align:center;
      padding:0 6%;}
    #kicker{font-family:"DejaVu Sans", Arial, sans-serif;font-weight:500;
      font-size:${Math.round(H * 0.052)}px;letter-spacing:${Math.round(H*0.006)}px;
      text-transform:uppercase;color:rgba(235,235,238,0.88);
      text-shadow:0 2px 10px rgba(0,0,0,0.85);}
    #rule{margin:${Math.round(H*0.02)}px 0;height:${Math.round(H*0.0055)}px;
      width:${Math.round(W*0.11)}px;background:${RUST};border-radius:${Math.round(H*0.003)}px;
      box-shadow:0 2px 10px rgba(0,0,0,0.55);}
    #hook{font-family:${headlineFamily};font-weight:700;
      font-size:${Math.round(H*0.15)}px;line-height:1.04;letter-spacing:1px;
      white-space:nowrap;text-transform:uppercase;color:#fdfdfb;
      -webkit-text-stroke:${Math.round(W * 0.0032)}px rgba(0,0,0,0.9);
      text-shadow:0 0 14px rgba(0,0,0,0.9), 0 6px 24px rgba(0,0,0,0.85), 0 0 44px rgba(0,0,0,0.5);}
  </style></head><body>
    <img id="photo" src="data:${stillMime};base64,${stillB64}">
    <div id="keylight"></div>
    <div id="scrim"></div>
    <div id="textscrim"></div>
    <div id="wrap">
      ${KICKER ? `<div id="kicker">${esc(KICKER)}</div>` : ''}
      <div id="rule"></div>
      <div id="hook">${esc(TITLE)}</div>
    </div>
  </body></html>`;

  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts && document.fonts.ready);

  // target ~65% of frame width for the hook line (not "shrink until it
  // merely fits" — the brief calls for a specific proportion) — grow/shrink
  // between the two until scrollWidth lands closest to the target.
  const fittedPx = await page.evaluate((targetW) => {
    const el = document.getElementById('hook');
    let fs = parseFloat(getComputedStyle(el).fontSize);
    for (let i = 0; i < 60; i++) {
      const w = el.scrollWidth;
      if (Math.abs(w - targetW) <= 3) break;
      fs *= targetW / w;
      el.style.fontSize = fs + 'px';
    }
    return fs;
  }, Math.round(W * 0.65));
  await page.waitForTimeout(120);

  ensureDir(join(ROOT, 'out'));
  await page.screenshot({ path: OUT, clip: { x: 0, y: 0, width: W, height: H } });
  await browser.close();

  console.log(`[thumbnail] ${W}x${H}  layout=hook  hook: "${TITLE}"  ${Math.round(fittedPx)}px`);
  console.log(`[thumbnail]   kicker  : ${KICKER || '(none)'}`);
  console.log(`[thumbnail]   photo   : ${stillPath.replace(ROOT, '.')}  position=${POSITION} zoom=${ZOOM}`);
  console.log(`[thumbnail] wrote ${OUT.replace(ROOT, '.')}`);
} else if (LAYOUT === 'split') {
  // ---- SPLIT (landscape) layout: photo left ~58%, dark title panel right ~42% ----
  const SUBTITLE = (flag('--subtitle', '') || '').trim();
  const LEFT_FRAC = 0.58;
  const leftW = Math.round(W * LEFT_FRAC);
  const panelW = W - leftW;

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    ${fontFace}
    *{margin:0;padding:0;box-sizing:border-box;}
    html,body{width:${W}px;height:${H}px;overflow:hidden;background:#0b0806;}
    #photo{position:absolute;left:0;top:0;width:${leftW}px;height:${H}px;
      object-fit:cover;object-position:center;}
    /* soft blend at the seam so the cut reads as a deliberate design
       choice, not an abrupt pillarbox edge */
    #seam{position:absolute;left:${leftW - Math.round(W * 0.09)}px;top:0;
      width:${Math.round(W * 0.09)}px;height:${H}px;
      background:linear-gradient(to right, rgba(11,8,6,0) 0%, #0b0806 100%);}
    #panel{position:absolute;left:${leftW}px;top:0;width:${panelW}px;height:${H}px;
      background:linear-gradient(160deg, #16100a 0%, #0b0806 70%);
      display:flex;flex-direction:column;align-items:center;justify-content:center;
      padding:0 ${Math.round(panelW * 0.09)}px;text-align:center;}
    #headline{width:100%;font-family:${headlineFamily};font-weight:700;
      font-size:${Math.round(panelW * 0.205)}px;line-height:1.06;letter-spacing:1px;
      white-space:normal;word-break:normal;text-transform:uppercase;color:#fff;
      -webkit-text-stroke:${Math.round(W * 0.0034)}px rgba(0,0,0,0.92);
      text-shadow:0 0 14px rgba(0,0,0,0.9), 0 6px 22px rgba(0,0,0,0.85), 0 0 40px rgba(0,0,0,0.55);}
    #subtitle{width:100%;margin-top:${Math.round(H * 0.028)}px;
      font-family:"DejaVu Sans", Arial, sans-serif;font-weight:700;
      font-size:${Math.round(panelW * 0.062)}px;line-height:1.2;
      color:${CYAN};text-shadow:0 2px 10px rgba(0,0,0,0.8);
      letter-spacing:0.3px;}
    #underline{margin-top:${Math.round(H * 0.038)}px;height:${Math.round(H * 0.013)}px;
      width:${Math.round(panelW * 0.5)}px;border-radius:${Math.round(H * 0.007)}px;overflow:hidden;
      display:flex;box-shadow:0 3px 16px rgba(0,0,0,0.6);}
    #underline .o{flex:62;background:${ORANGE};}
    #underline .c{flex:38;background:${CYAN};}
  </style></head><body>
    <img id="photo" src="data:${stillMime};base64,${stillB64}">
    <div id="seam"></div>
    <div id="panel">
      <div id="headline">${esc(TITLE)}</div>
      ${SUBTITLE ? `<div id="subtitle">${esc(SUBTITLE)}</div>` : ''}
      <div id="underline"><div class="o"></div><div class="c"></div></div>
    </div>
  </body></html>`;

  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts && document.fonts.ready);

  // shrink the headline until it fits within the panel's available height
  // (it's allowed to wrap across lines — unlike the full layout's
  // single-line-per-row headline — since the panel is narrow and tall).
  const fittedPx = await page.evaluate((panelWpx) => {
    const el = document.getElementById('headline');
    const panel = document.getElementById('panel');
    const maxH = panel.clientHeight * 0.52; // leave room for subtitle + underline
    let fs = parseFloat(getComputedStyle(el).fontSize);
    const floor = Math.round(panelWpx * 0.09);
    const fits = () => el.scrollHeight <= maxH && el.scrollWidth <= el.clientWidth + 1;
    while (fs > floor && !fits()) {
      fs -= 2;
      el.style.fontSize = fs + 'px';
    }
    return fs;
  }, panelW);
  await page.waitForTimeout(120);

  ensureDir(join(ROOT, 'out'));
  await page.screenshot({ path: OUT, clip: { x: 0, y: 0, width: W, height: H } });
  await browser.close();

  console.log(`[thumbnail] ${W}x${H}  layout=split  title: "${TITLE}"  headline ${fittedPx}px`);
  console.log(`[thumbnail]   subtitle: ${SUBTITLE || '(none)'}`);
  console.log(`[thumbnail]   photo   : ${stillPath.replace(ROOT, '.')}`);
  console.log(`[thumbnail] wrote ${OUT.replace(ROOT, '.')}`);
} else {
  // ---- FULL (vertical, full-bleed) layout — original behaviour unless
  // --text-position top (headline in the top third, scrim mirrored) ----
  const TEXT_POS = flag('--text-position', 'bottom');
  const TEXT_TOP = TEXT_POS === 'top';
  // --text-position center [--text-y <px>]: headline block CENTRED on y
  // (default H/2), with a soft scrim band behind the text only — e.g. an
  // Instagram cover whose text must survive the profile grid's 3:4 crop.
  const TEXT_CENTER = TEXT_POS === 'center';
  const TEXT_Y = parseFloat(flag('--text-y', String(H / 2)));
  // --scrim tight: darken only the text's own third (gone by 33%), for a
  // still with subject matter close under the headline. Default unchanged.
  const SCRIM_TIGHT = flag('--scrim', 'default') === 'tight';
  const [line1, line2] = twoLines(TITLE);
  const SIDE_PAD = 0.04;          // wrap horizontal padding, fraction of W
  const MAX_LINE_W = Math.round(W * (1 - 2 * SIDE_PAD));

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    ${fontFace}
    *{margin:0;padding:0;box-sizing:border-box;}
    html,body{width:${W}px;height:${H}px;overflow:hidden;background:#000;}
    #bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
    #scrim{position:absolute;inset:0;
      background:${TEXT_CENTER
        ? `linear-gradient(to bottom, rgba(0,0,0,0) ${TEXT_Y - 360}px, rgba(0,0,0,0.5) ${TEXT_Y - 150}px,
        rgba(0,0,0,0.5) ${TEXT_Y + 150}px, rgba(0,0,0,0) ${TEXT_Y + 360}px)`
        : SCRIM_TIGHT
        ? `linear-gradient(${TEXT_TOP ? 'to bottom' : 'to top'},
        rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.55) 18%, rgba(0,0,0,0.15) 28%, rgba(0,0,0,0) 33%)`
        : `linear-gradient(${TEXT_TOP ? 'to top' : 'to bottom'},
        rgba(0,0,0,0.18) 0%, rgba(0,0,0,0) 30%,
        rgba(0,0,0,0.10) 52%, rgba(0,0,0,0.74) 86%, rgba(0,0,0,0.88) 100%)`};}
    #wrap{position:absolute;left:0;right:0;${TEXT_CENTER ? `top:${TEXT_Y}px;transform:translateY(-50%)` : TEXT_TOP ? 'top:9%' : 'bottom:10%'};
      display:flex;flex-direction:column;align-items:center;gap:${Math.round(H * 0.012)}px;
      padding:0 ${SIDE_PAD * 100}%;}
    .line{font-family:${headlineFamily};font-weight:700;
      font-size:${Math.round(W * 0.128)}px;line-height:1.03;letter-spacing:1px;
      white-space:nowrap;text-transform:uppercase;text-align:center;color:#fff;
      -webkit-text-stroke:${Math.round(W * 0.0038)}px rgba(0,0,0,0.92);
      text-shadow:0 0 14px rgba(0,0,0,0.9), 0 6px 22px rgba(0,0,0,0.85), 0 0 40px rgba(0,0,0,0.55);}
    #underline{margin-top:${Math.round(H * 0.008)}px;height:${Math.round(H * 0.0105)}px;
      width:48%;border-radius:${Math.round(H * 0.006)}px;overflow:hidden;
      display:flex;box-shadow:0 3px 16px rgba(0,0,0,0.6);}
    #underline .o{flex:62;background:${ORANGE};}
    #underline .c{flex:38;background:${CYAN};}
  </style></head><body>
    <img id="bg" src="data:${stillMime};base64,${stillB64}">
    <div id="scrim"></div>
    <div id="wrap">
      <div class="line">${esc(line1)}</div>
      ${line2 ? `<div class="line">${esc(line2)}</div>` : ''}
      <div id="underline"><div class="o"></div><div class="c"></div></div>
    </div>
  </body></html>`;

  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts && document.fonts.ready);

  // shrink the headline until BOTH lines fit on one line each (nowrap) — so
  // the title always renders as exactly two lines whatever its length.
  const fittedPx = await page.evaluate((maxW) => {
    const lines = [...document.querySelectorAll('.line')];
    const floor = Math.round(window.innerWidth * 0.058);
    let fs = parseFloat(getComputedStyle(lines[0]).fontSize);
    const fits = () => lines.every((l) => l.scrollWidth <= maxW);
    while (fs > floor && !fits()) {
      fs -= 2;
      lines.forEach((l) => (l.style.fontSize = fs + 'px'));
    }
    return fs;
  }, MAX_LINE_W);
  await page.waitForTimeout(120); // let the embedded font + reflow paint

  const box = await page.evaluate(() => { const r = document.getElementById('wrap').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; });
  console.log(`[thumbnail] headline block y ${box[0]}–${box[1]}`);
  ensureDir(join(ROOT, 'out'));
  await page.screenshot({ path: OUT, clip: { x: 0, y: 0, width: W, height: H } });
  await browser.close();

  console.log(`[thumbnail] ${W}x${H}  title: "${TITLE}"  headline ${fittedPx}px${TEXT_TOP ? '  (text top)' : TEXT_CENTER ? `  (text centred on y ${TEXT_Y})` : ''}`);
  console.log(`[thumbnail]   line 1: ${line1}`);
  console.log(`[thumbnail]   line 2: ${line2 || '(none)'}`);
  console.log(`[thumbnail]   still : ${stillPath.replace(ROOT, '.')}`);
  console.log(`[thumbnail] wrote ${OUT.replace(ROOT, '.')}`);
}
