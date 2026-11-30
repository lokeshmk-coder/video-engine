/*
 * Revised style frames (v2), kept apart from the originals in styleframes/ (v1, unchanged).
 *
 *   node paper/scripts/styleframes-v2.mjs
 *   -> styleframes/v2/offpage-<pillar>-9x16-v2.png                       revised stills
 *      styleframes/v2/now-typography/now-A-space-grotesk-bold-v2.png     NOW headline, approved face
 *      styleframes/v2/now-typography/now-B-barlow-condensed-extrabold-v2.png   NOW headline, candidate face
 *      styleframes/v2/now-typography/now-headline-comparison-v2.png
 *      styleframes/v2/intro-outro/intro-1.png ... outro.png, intro-outro-storyboard.png
 *      styleframes/v2/comparison-v1-v2.png                                 originals above, revisions below
 *
 * v2 = v1 + the OFFPAGE. signature (all pillars) + a photographic satellite cut-out (FILES).
 * Static stills only. No video is rendered.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, chromium, ensureDir } from '../../tools/lib/common.mjs';
import { PALETTE } from '../../brand/brand.mjs';

const V1 = join(ROOT, 'styleframes'), V2 = ensureDir(join(V1, 'v2')), TYPO = ensureDir(join(V2, 'now-typography')), IO = ensureDir(join(V2, 'intro-outro'));
const CAND = { family: 'Barlow Condensed', weight: 800, file: join(ROOT, 'brand', 'fonts', 'BarlowCondensed', 'BarlowCondensed-ExtraBold.ttf') };
const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
const page = await (await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
page.on('pageerror', (e) => { console.error('[page error]', e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(join(ROOT, 'paper', 'styleframes', 'index.html')).href);
await page.evaluate(() => window.SF_READY);
if (!(await page.evaluate(([f, w, u]) => window.SF_loadCandidate(f, w, u), [CAND.family, CAND.weight, pathToFileURL(CAND.file).href]))) throw new Error('candidate font did not load');
const shot = async (name, opt, file) => { await page.evaluate(([n, o]) => window.SF_render(n, o), [name, opt]); fs.writeFileSync(file, Buffer.from((await page.evaluate(() => document.getElementById('c').toDataURL('image/png'))).split(',')[1], 'base64')); console.log('[v2] ' + file.replace(ROOT, 'offpage')); };

const v2opt = { signature: true, satellitePhoto: true };
await shot('now', v2opt, join(V2, 'offpage-now-9x16-v2.png'));
await shot('discover', v2opt, join(V2, 'offpage-discover-9x16-v2.png'));
await shot('files', v2opt, join(V2, 'offpage-files-9x16-v2.png'));
await shot('now', v2opt, join(TYPO, 'now-A-space-grotesk-bold-v2.png'));
await shot('now', { ...v2opt, headlineFace: { family: CAND.family, weight: CAND.weight } }, join(TYPO, 'now-B-barlow-condensed-extrabold-v2.png'));
const io = [['intro1', 'intro-1.png'], ['intro2', 'intro-2.png'], ['intro3', 'intro-3.png'], ['outro', 'outro.png']];
for (const [n, f] of io) await shot(n, {}, join(IO, f));

// ---------- captioned sheets ----------
const b64 = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
const css = `margin:0;background:#2A2A2A;color:${PALETTE.ivory};font:15px/1.45 Arial,sans-serif`;
const cell = (file, w, title, lines = [], warn = []) => `<div style="width:${w}px"><img src="${b64(file)}" style="width:${w}px;height:${Math.round(w * 16 / 9)}px;display:block"><div style="padding-top:8px;font-size:17px;font-weight:700">${title}</div>${lines.map((l) => `<div style="opacity:.78">${l}</div>`).join('')}${warn.map((l) => `<div style="color:${PALETTE.signal}">${l}</div>`).join('')}</div>`;
async function sheet(file, width, height, html) { const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })).newPage(); await p.setContent(`<body style="${css}">${html}</body>`); await p.screenshot({ path: file }); await p.close(); console.log('[v2] ' + file.replace(ROOT, 'offpage')); }
const head = (t, s) => `<div style="padding:24px 30px 0;font-size:22px;font-weight:700">${t}</div><div style="padding:6px 30px 14px;opacity:.78">${s}</div>`;
const row = (cells) => `<div style="display:flex;gap:26px;padding:0 30px 22px">${cells.join('')}</div>`;

await sheet(join(V2, 'comparison-v1-v2.png'), 1380, 1790, head('OFFPAGEMEDIA style frames — original (v1) and revised (v2)', 'Internal review, not for publication. Static stills, 1080×1920. v2 adds the OFFPAGE. signature to every pillar and a photographic satellite to FILES; everything else is unchanged.')
  + row([cell(join(V1, 'offpage-now-9x16.png'), 420, 'NOW — v1 (original)'), cell(join(V1, 'offpage-discover-9x16.png'), 420, 'DISCOVER — v1 (original)'), cell(join(V1, 'offpage-files-9x16.png'), 420, 'FILES — v1 (original)', [], ['PLACEHOLDER — satellite illustration drawn in code'])])
  + row([cell(join(V2, 'offpage-now-9x16-v2.png'), 420, 'NOW — v2', ['+ OFFPAGE. signature, top right'], ['PLACEHOLDER — office tower drawn in code; sample copy']), cell(join(V2, 'offpage-discover-9x16-v2.png'), 420, 'DISCOVER — v2', ['+ OFFPAGE. signature. Moon and Playfair treatment unchanged.'], ['Moon: Solar System Scope texture, CC BY 4.0, modified — attribution required']), cell(join(V2, 'offpage-files-9x16-v2.png'), 420, 'FILES — v2', ['+ OFFPAGE. signature · satellite is now a photo cut-out'], ['Satellite: GPS Block IIIA, U.S. Air Force, public domain', 'Earth: Solar System Scope texture, CC BY 4.0, modified — attribution required'])]));

await sheet(join(TYPO, 'now-headline-comparison-v2.png'), 1800, 1190, head('OFFPAGE NOW headline — Space Grotesk Bold and Barlow Condensed ExtraBold (v2 layout)', 'Internal review, not for publication. Same headline, 204 px, same origin (76, 470), tracking and composition. Only the headline face differs. The wordmark is artwork and is identical in both.')
  + row([cell(join(TYPO, 'now-A-space-grotesk-bold-v2.png'), 540, 'A — Space Grotesk Bold', ['Approved headline face (current)']), cell(join(TYPO, 'now-B-barlow-condensed-extrabold-v2.png'), 540, 'B — Barlow Condensed ExtraBold', ['Candidate for review. Not in the brand type system.']),
    `<div style="width:540px"><div style="width:540px;height:960px;background:#1b1b1b;display:flex;align-items:center;justify-content:center"><img src="${b64(join(ROOT, 'brand', 'reference', '07-cover-now-9x16.png'))}" style="height:960px"></div><div style="padding-top:8px;font-size:17px;font-weight:700">Reference — approved board, NOW cover</div><div style="opacity:.78">Low-resolution crop of the board</div></div>`]));

await sheet(join(IO, 'intro-outro-storyboard.png'), 1800, 960, head('OFFPAGE intro and outro — proposal storyboard', 'Internal review, not for publication. Static key frames, 1080×1920. Intro about 2.5 s, outro 2–3 s. Nothing here is animated or rendered as video yet.')
  + row([cell(join(IO, 'intro-1.png'), 410, 'Intro 1 — 0.0 s', ['Ivory sheet; one corner lifts, ink shows beneath']), cell(join(IO, 'intro-2.png'), 410, 'Intro 2 — about 0.8 s', ['Sheet tears back; wordmark revealed on ink']), cell(join(IO, 'intro-3.png'), 410, 'Intro 3 — 1.6 to 2.5 s', ['Stacked logo and tagline; torn ivory and yellow settle. Hold, then cut.']), cell(join(IO, 'outro.png'), 410, 'Outro — 2 to 3 s', ['Same lock-up plus the handle. No platform buttons.'])]));
await browser.close();
