/*
 * Doodle pipeline: frame-by-frame capture (headless Chromium via Playwright).
 * Every frame is a pure function of its number, so workers render disjoint frames in parallel.
 *
 *   node paper/scripts/capture.mjs [--episode hidden-n01] [--from 0 --to N] [--frames 0,30,..] [--workers 4]
 *                                   [--out frames/<episode>] [--thumbs out/<episode>/thumbnails]
 *   -> frames/<episode>/f_00000.png ...   (--thumbs: a.png, b.png, c.png from episode.thumbs)
 */
import fs from 'node:fs';
import { join, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '../../tools/lib/common.mjs';
import { ROOT, ensureDir } from '../../tools/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const EP = arg('--episode', 'hidden-n01');
const timing = JSON.parse(fs.readFileSync(join(ROOT, 'paper', 'episodes', `${EP}.timing.json`), 'utf8'));
const abs = (p) => (isAbsolute(p) ? p : join(ROOT, p));
const OUT = ensureDir(abs(arg('--out', join('frames', EP))));
const THUMBS = arg('--thumbs');
let frames = arg('--frames') ? arg('--frames').split(',').map(Number)
  : Array.from({ length: +arg('--to', timing.frames - 1) - +arg('--from', 0) + 1 }, (_, i) => i + +arg('--from', 0));
const WORKERS = Math.min(+arg('--workers', 4), frames.length || 1);
const url = pathToFileURL(join(ROOT, 'paper', 'index.html')).href + `?ep=${EP}`;

const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
async function openPage() {
  const page = await (await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', (e) => { console.error('[page error]', e.message); process.exitCode = 1; });
  await page.goto(url);
  await page.evaluate(() => window.DOODLE_READY);
  return page;
}
const shot = async (page, file) => fs.writeFileSync(file, Buffer.from((await page.evaluate(() => document.getElementById('c').toDataURL('image/png'))).split(',')[1], 'base64'));

if (THUMBS) {
  const dir = ensureDir(abs(THUMBS)), page = await openPage();
  for (const id of await page.evaluate(() => Object.keys(DOODLE.episode.thumbs))) {
    await page.evaluate((k) => { DOODLE.episode.thumbs[k](); }, id);
    await shot(page, join(dir, `${id}.png`)); console.log(`[capture] thumbnail ${id}`);
  }
} else {
  const t0 = Date.now(); let done = 0, next = 0;
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const page = await openPage();
    for (;;) {
      const i = next++; if (i >= frames.length) break;
      const f = frames[i];
      await page.evaluate((n) => { DOODLE.renderFrame(n); }, f);
      await shot(page, join(OUT, `f_${String(f).padStart(5, '0')}.png`));
      if (++done % 150 === 0) console.log(`[capture] ${done}/${frames.length}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
  }));
  console.log(`[capture] ${frames.length} frames -> ${OUT}  (${((Date.now() - t0) / 1000).toFixed(0)} s, ${WORKERS} workers)`);
}
await browser.close();
