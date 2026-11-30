/*
 * Typography comparison for review: the OFFPAGE NOW style frame with its headline in
 * Space Grotesk Bold (the approved headline face) and in Barlow Condensed ExtraBold
 * (a candidate, NOT part of the brand type system). Same headline, size, position,
 * tracking and composition; only the headline face differs.
 *
 *   node paper/scripts/typography-compare.mjs
 *   -> styleframes/typography-comparison/now-A-space-grotesk-bold.png
 *      styleframes/typography-comparison/now-B-barlow-condensed-extrabold.png
 *      styleframes/typography-comparison/now-headline-comparison.png   (side by side, captioned)
 *      styleframes/typography-comparison/metrics.json
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, chromium, ensureDir } from '../../tools/lib/common.mjs';
import { PALETTE } from '../../brand/brand.mjs';

const OUT = ensureDir(join(ROOT, 'styleframes', 'typography-comparison'));
const CAND = { family: 'Barlow Condensed', weight: 800, file: join(ROOT, 'brand', 'fonts', 'BarlowCondensed', 'BarlowCondensed-ExtraBold.ttf') };
const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
const page = await (await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
page.on('pageerror', (e) => { console.error('[page error]', e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(join(ROOT, 'paper', 'styleframes', 'index.html')).href);
await page.evaluate(() => window.SF_READY);
const ok = await page.evaluate(([f, w, u]) => window.SF_loadCandidate(f, w, u), [CAND.family, CAND.weight, pathToFileURL(CAND.file).href]);
if (!ok) throw new Error('candidate font did not load');
const grab = async () => Buffer.from((await page.evaluate(() => document.getElementById('c').toDataURL('image/png'))).split(',')[1], 'base64');
const widths = (face) => page.evaluate((fc) => { const x = document.getElementById('c').getContext('2d'); x.save(); x.font = `${fc.weight} 204px "${fc.family}"`; x.letterSpacing = '-4px'; const r = ['OUTLOOK', 'IS DOWN.'].map((t) => Math.round(x.measureText(t).width)); x.restore(); return r; }, face);

const variants = [
  { key: 'A', file: 'now-A-space-grotesk-bold.png', title: 'A — Space Grotesk Bold', note: 'Approved headline face (current)', face: null, measure: { family: 'Space Grotesk', weight: 700 } },
  { key: 'B', file: 'now-B-barlow-condensed-extrabold.png', title: 'B — Barlow Condensed ExtraBold', note: 'Candidate for review. Not in the brand type system.', face: { family: CAND.family, weight: CAND.weight }, measure: { family: CAND.family, weight: CAND.weight } },
];
const metrics = { headline: ['OUTLOOK', 'IS DOWN.'], sizePx: 204, lineHeightPx: 216, trackingPx: -4, originPx: [76, 470], frame: [1080, 1920], variants: {} };
for (const v of variants) {
  await page.evaluate((face) => window.SF_render('now', face ? { headlineFace: face } : {}), v.face);
  fs.writeFileSync(join(OUT, v.file), await grab());
  const w = await widths(v.measure);
  metrics.variants[v.key] = { face: `${v.measure.family} ${v.measure.weight}`, lineWidthsPx: w, widestShareOfFrame: +(Math.max(...w) / 1080).toFixed(3) };
  console.log(`[typography] ${v.title}: line widths ${w.join(' / ')} px`);
}
fs.writeFileSync(join(OUT, 'metrics.json'), JSON.stringify(metrics, null, 1));

// captioned side-by-side sheet (plus the reference cover for context)
const b64 = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
const sheet = await (await browser.newContext({ viewport: { width: 1800, height: 1180 }, deviceScaleFactor: 2 })).newPage();
await sheet.setContent(`<body style="margin:0;background:#2A2A2A;color:${PALETTE.ivory};font:15px/1.4 Arial,sans-serif">
 <div style="padding:26px 30px 0;font-size:22px;font-weight:700">OFFPAGE NOW headline — typography comparison (internal review, not for publication)</div>
 <div style="padding:6px 30px 16px;opacity:.75">Same headline, 204 px, same origin (76, 470), same tracking and composition. Only the headline face differs. Imagery is a placeholder illustration.</div>
 <div style="display:flex;gap:30px;padding:0 30px">
  ${variants.map((v) => `<div><img src="${b64(join(OUT, v.file))}" style="width:540px;height:960px;display:block"><div style="padding-top:10px;font-size:18px;font-weight:700">${v.title}</div><div style="opacity:.75">${v.note}</div><div style="opacity:.75">Line widths: ${metrics.variants[v.key].lineWidthsPx.join(' / ')} px of 1080</div></div>`).join('')}
  <div><div style="width:540px;height:960px;background:#1b1b1b;display:flex;align-items:center;justify-content:center"><img src="${b64(join(ROOT, 'brand', 'reference', '07-cover-now-9x16.png'))}" style="height:960px;image-rendering:auto"></div><div style="padding-top:10px;font-size:18px;font-weight:700">Reference — approved board, NOW cover</div><div style="opacity:.75">Low-resolution crop of the board (160 px wide), shown for the headline's weight and width</div></div>
 </div></body>`);
await sheet.screenshot({ path: join(OUT, 'now-headline-comparison.png') });
await browser.close();
console.log('[typography] sheet: offpage/styleframes/typography-comparison/now-headline-comparison.png');
