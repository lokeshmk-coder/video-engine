/*
 * DISCOVER 002 v2 style frames (storyboard v2 revision 5, LOCKED): render the six frames at 1080x1920 for
 * editorial review. Nothing is published, and no narration, music or video is made.
 *
 *   node scripts/styleframes.mjs [--only <frame id>]
 *   -> out/discover-002/styleframes/
 *        01-...png .. 06-...png       the six frames (full resolution)
 *        cover-crop-4x5.png / -3x4.png  the cover's grid crops
 *        contact-sheet.png             all six side by side, captioned
 *        checks.json                   safe zone, sizes, contrast (WCAG, worst 5 % of background) per label; raised regions
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { ROOT as OFFPAGE, FFMPEG, sh, ensureDir, sha256File, chromium } from '../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : null;
const OUT = ensureDir(join(REEL, 'out', 'discover-002', 'styleframes')), TMP = ensureDir(join(OUT, '_harness'));

await build({ entryPoints: [join(REEL, 'src', 'dreamscape', 'harness.ts')], bundle: true, format: 'iife', outfile: join(TMP, 'bundle.js'), logLevel: 'error', target: 'chrome120' });
const font = (fam, file, w) => `@font-face{font-family:"${fam}";src:url("${pathToFileURL(join(OFFPAGE, 'brand', 'fonts', file)).href}");font-weight:${w};}`;
fs.writeFileSync(join(TMP, 'index.html'), `<!doctype html><meta charset="utf-8"><style>${[
  font('Space Grotesk', 'SpaceGrotesk/SpaceGrotesk[wght].ttf', '300 700'), font('Barlow Condensed', 'BarlowCondensed/BarlowCondensed-ExtraBold.ttf', '800'), font('Inter', 'Inter/Inter[opsz,wght].ttf', '100 900'),
].join('')}</style><script src="bundle.js"></script>`);

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('[frames] page error:', e.message));
await page.goto(pathToFileURL(join(TMP, 'index.html')).href);
const ids = await page.evaluate(() => window.frameIds());
const report = { storyboard: 'offpage/episodes/discover/002-why-do-we-dream/storyboard.v2.md (revision 5, LOCKED)', createdUtc: new Date().toISOString(), frames: [] };
for (const f of ids) {
  if (only && f.id !== only) continue;
  const t0 = Date.now();
  const r = await page.evaluate((id) => window.renderFrame(id), f.id);
  const file = join(OUT, `${f.id}.png`);
  fs.writeFileSync(file, Buffer.from(r.png.split(',')[1], 'base64'));
  const bad = r.checks.filter((c) => !c.safe || !c.minSize || (c.contrast != null && c.contrast < 4.5));
  report.frames.push({ ...f, file: `${f.id}.png`, sha256: sha256File(file), labels: r.checks, raisedRegions: r.raised, raisedVisible: r.raised.filter((x) => x.visible).map((x) => x.region), failures: bad });
  console.log(`[frames] ${f.id}: ${((Date.now() - t0) / 1000).toFixed(1)} s; ${r.checks.length} text boxes; raised ${JSON.stringify(r.raised.map((x) => `${x.region}${x.visible ? '' : ' (drawn, not visible)'}`))}; ${bad.length ? 'FAILURES ' + JSON.stringify(bad) : 'all safe, >= 28 px, >= 4.5:1'}`);
}
fs.writeFileSync(join(OUT, 'checks.json'), JSON.stringify(report, null, 1) + '\n');

if (!only) {
  // cover grid crops (4:5 and 3:4, centred)
  const cover = join(OUT, '05-cover-lake.png');
  for (const [tag, h] of [['4x5', 1350], ['3x4', 1440]]) sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', cover, '-vf', `crop=1080:${h}:0:${(1920 - h) / 2}`, '-frames:v', '1', '-update', '1', join(OUT, `cover-crop-${tag}.png`)]);
  // contact sheet
  const cards = report.frames.map((f) => `<figure><img src="${pathToFileURL(join(OUT, f.file)).href}"><figcaption><b>${f.id.slice(0, 2)} · ${f.shot}</b><br>${f.time}</figcaption></figure>`).join('');
  fs.writeFileSync(join(TMP, 'sheet.html'), `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#101010;color:#F1EDE2;font:500 22px/1.3 "Space Grotesk",sans-serif;padding:36px}h1{font:800 44px "Barlow Condensed";margin:0 0 6px}p{margin:0 0 26px;opacity:.75}.g{display:grid;grid-template-columns:repeat(6,1fr);gap:22px}figure{margin:0}img{width:100%;display:block;border:1px solid #333}figcaption{margin-top:10px;font-size:19px;opacity:.9}${font('Space Grotesk', 'SpaceGrotesk/SpaceGrotesk[wght].ttf', '300 700')}${font('Barlow Condensed', 'BarlowCondensed/BarlowCondensed-ExtraBold.ttf', '800')}</style><h1>OFFPAGE DISCOVER 002 · WHY DO WE DREAM? · STYLE FRAMES</h1><p>Storyboard v2 revision 5 (locked). 1080×1920 each. For editorial review; not published.</p><div class="g">${cards}</div>`);
  const sp = await browser.newPage({ viewport: { width: 2400, height: 900 } });
  await sp.goto(pathToFileURL(join(TMP, 'sheet.html')).href); await sp.waitForTimeout(300);
  await sp.screenshot({ path: join(OUT, 'contact-sheet.png'), fullPage: true });
}
await browser.close();
console.log(`[frames] wrote ${OUT.replace(OFFPAGE, 'offpage')}`);
