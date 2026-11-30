/*
 * Render the OFFPAGE style frames (static stills, one per pillar) and a contact sheet.
 *
 *   node paper/scripts/styleframes.mjs [--only now,discover,files] [--out styleframes]
 *   -> offpage/styleframes/offpage-<pillar>-9x16.png, styleframes-sheet.png, palette-report.json
 *
 * Also samples every frame's pixels and reports how far the furthest colour sits from the
 * brand gamut (ink <-> ivory, ink <-> signal, signal <-> white, ivory <-> white).
 */
import fs from 'node:fs';
import { join, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, FFMPEG, chromium, ensureDir, sh } from '../../tools/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const OUT = ensureDir(isAbsolute(arg('--out', '')) ? arg('--out') : join(ROOT, arg('--out', 'styleframes')));
const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
const page = await (await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
page.on('pageerror', (e) => { console.error('[page error]', e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(join(ROOT, 'paper', 'styleframes', 'index.html')).href);
const order = await page.evaluate(() => window.SF_READY);
const only = (arg('--only', '') || '').split(',').filter(Boolean);
const files = [], report = {};
for (const name of order.filter((n) => !only.length || only.includes(n))) {
  await page.evaluate((n) => window.SF_render(n), name);
  const f = join(OUT, `offpage-${name}-9x16.png`);
  fs.writeFileSync(f, Buffer.from((await page.evaluate(() => document.getElementById('c').toDataURL('image/png'))).split(',')[1], 'base64'));
  // palette check: distance of each sampled pixel from the brand gamut (segments between brand colours and white)
  report[name] = await page.evaluate(() => {
    const B = PAPER.brand.PALETTE, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), ink = hex(B.ink), ivory = hex(B.ivory), sig = hex(B.signal), white = [255, 255, 255];
    const segs = [[ink, ivory], [ink, sig], [sig, white], [ivory, white], [sig, ivory]];
    const dseg = (p, a, b) => { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2))); return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t); };
    const c = document.getElementById('c'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let max = 0, sum = 0, n = 0, far = 0;
    for (let i = 0; i < d.length; i += 4 * 7) { const p = [d[i], d[i + 1], d[i + 2]], m = Math.min(...segs.map(([a, b]) => dseg(p, a, b))); max = Math.max(max, m); sum += m; n++; if (m > 24) far++; }
    return { samples: n, meanDistance: +(sum / n).toFixed(2), maxDistance: +max.toFixed(1), shareBeyond24: +(far / n * 100).toFixed(3) };
  });
  files.push(f); console.log(`[styleframes] ${name}: ${f.replace(ROOT, 'offpage')}  palette mean ${report[name].meanDistance}, max ${report[name].maxDistance}`);
}
await browser.close();
fs.writeFileSync(join(OUT, 'palette-report.json'), JSON.stringify(report, null, 1));
if (files.length > 1) {
  const ins = files.flatMap((f) => ['-i', f]), n = files.length;
  const fc = files.map((_, i) => `[${i}:v]scale=540:960:flags=lanczos,pad=580:1000:20:20:color=0x2A2A2A[s${i}]`).join(';') + `;${files.map((_, i) => `[s${i}]`).join('')}hstack=inputs=${n}[o]`;
  sh(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...ins, '-filter_complex', fc, '-map', '[o]', '-frames:v', '1', join(OUT, 'styleframes-sheet.png')]);
  console.log('[styleframes] sheet: offpage/styleframes/styleframes-sheet.png');
}
