/*
 * OFFPAGE environment check. Read-only: writes nothing inside the repository.
 *
 *   node tools/verify-env.mjs
 *   OFFPAGE_MODULES_FROM=../space-shorts node tools/verify-env.mjs   # test reuse of an existing install
 *
 * Checks: package resolution and pinned versions, Chromium launch + canvas draw,
 * ffmpeg / ffprobe, brand tokens, brand fonts on disk, API key presence (not its value).
 * Exit code 0 = everything required for rendering passed.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, MODULE_SOURCES, loadPackage, sh, elevenLabsKey } from './lib/base.mjs';

const pkg = JSON.parse(fs.readFileSync(join(ROOT, 'package.json'), 'utf8'));
const results = [];
const add = (name, ok, detail, required = true) => { results.push({ name, ok, detail, required }); };

// 1. packages + versions
for (const [name, want] of Object.entries(pkg.devDependencies)) {
  try {
    loadPackage(name);
    const s = MODULE_SOURCES[name];
    add(`package ${name}`, s.version === want, `${s.version} (pinned ${want}) from ${s.base}`);
  } catch (e) { add(`package ${name}`, false, e.message.split('\n')[0]); }
}

// 2. ffmpeg / ffprobe run
for (const [label, load] of [['ffmpeg', () => loadPackage('ffmpeg-static')], ['ffprobe', () => loadPackage('ffprobe-static').path]]) {
  try { const r = sh(load(), ['-version']); add(`${label} runs`, true, r.stdout.split('\n')[0].trim()); }
  catch (e) { add(`${label} runs`, false, e.message.split('\n')[0]); }
}

// 3. Chromium launches and draws on a canvas
try {
  const { chromium } = loadPackage('playwright');
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 320, height: 320 } })).newPage();
  await page.setContent('<canvas id="c" width="64" height="64"></canvas>');
  const px = await page.evaluate(() => { const x = document.getElementById('c').getContext('2d'); x.fillStyle = '#F1CC3D'; x.fillRect(0, 0, 64, 64); return [...x.getImageData(5, 5, 1, 1).data]; });
  const v = browser.version();
  await browser.close();
  add('chromium canvas', px.join(',') === '241,204,61,255', `Chromium ${v}, pixel ${px.join(',')}`);
} catch (e) { add('chromium canvas', false, e.message.split('\n')[0]); }

// 4. brand tokens
try {
  const b = await import('../brand/brand.mjs');
  const { CATEGORIES } = await import('../brand/categories.mjs');
  const { FORMATS } = await import('../brand/formats.mjs');
  const ok = b.PALETTE.ivory === '#F1EDE2' && b.PALETTE.ink === '#171717' && b.PALETTE.signal === '#F1CC3D'
    && Object.keys(CATEGORIES).join() === 'now,discover,files' && Object.keys(FORMATS).join() === '9x16,1x1,16x9';
  add('brand tokens', ok, `${Object.values(b.PALETTE).join(' ')}; ${Object.keys(CATEGORIES).length} categories; ${Object.keys(FORMATS).length} formats`);
} catch (e) { add('brand tokens', false, e.message.split('\n')[0]); }

// 5. brand fonts on disk (not required for the engine to run; required for on-brand output)
const fontDir = join(ROOT, 'brand', 'fonts');
for (const fam of ['SpaceGrotesk', 'PlayfairDisplay', 'Inter', 'IBMPlexMono']) {
  const d = join(fontDir, fam);
  const files = fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /\.(ttf|otf|woff2)$/i.test(f)) : [];
  add(`font ${fam}`, files.length > 0, files.length ? files.join(', ') : 'not downloaded yet', false);
}

// 6. API key present (value never printed)
add('ELEVENLABS_API_KEY', !!elevenLabsKey(), elevenLabsKey() ? 'found' : 'not set (offpage/.env or environment)', false);

for (const r of results) console.log(`${r.ok ? 'PASS' : r.required ? 'FAIL' : 'TODO'}  ${r.name.padEnd(26)} ${r.detail}`);
const failed = results.filter((r) => !r.ok && r.required);
console.log(failed.length ? `\n${failed.length} required check(s) failed.` : '\nAll required checks passed.');
process.exitCode = failed.length ? 1 : 0;
