/*
 * Final revised style-frame previews and the updated intro / outro storyboard.
 * Static stills only: no video is rendered. v1 (styleframes/) and v2 (styleframes/v2/) are not touched.
 *
 *   node paper/scripts/styleframes-final.mjs
 *   -> styleframes/final/offpage-<pillar>-9x16-final.png
 *      styleframes/final/final-previews.png                    the three final frames, captioned
 *      styleframes/final/versions-v1-v2-final.png              every version of every pillar
 *      styleframes/final/intro-outro/intro-t*.png, outro-t*.png
 *      styleframes/final/intro-outro/intro-outro-storyboard-final.png
 *
 * final = v2 (signature, photographic satellite) + NOW headline in Barlow Condensed ExtraBold.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, chromium, ensureDir } from '../../tools/lib/common.mjs';
import { PALETTE } from '../../brand/brand.mjs';
import { BUMPERS, bumpersFor } from '../../brand/bumpers.mjs';

const V1 = join(ROOT, 'styleframes'), V2 = join(V1, 'v2'), FIN = ensureDir(join(V1, 'final')), IO = ensureDir(join(FIN, 'intro-outro'));
const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
const page = await (await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })).newPage();
page.on('pageerror', (e) => { console.error('[page error]', e.message); process.exitCode = 1; });
await page.goto(pathToFileURL(join(ROOT, 'paper', 'styleframes', 'index.html')).href);
await page.evaluate(() => window.SF_READY);
const save = async (file) => { fs.writeFileSync(file, Buffer.from((await page.evaluate(() => document.getElementById('c').toDataURL('image/png'))).split(',')[1], 'base64')); console.log('[final] ' + file.replace(ROOT, 'offpage')); };
const opt = { signature: true, satellitePhoto: true, final: true };
for (const n of ['now', 'discover', 'files']) { await page.evaluate(([name, o]) => window.SF_render(name, o), [n, opt]); await save(join(FIN, `offpage-${n}-9x16-final.png`)); }

// bumper key frames: sampled from the time-based modules
const bump = async (which, t, file, o) => { await page.evaluate(([w, tt, oo]) => { const c = document.getElementById('c'), x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); window.OFFPAGE_BUMPERS[w].draw(x, window.SF_assets, tt, oo || {}); }, [which, t, o]); await save(join(IO, file)); };
const introT = [0.0, 0.6, 1.1, 2.3], outroT = [0.0, 0.45, 0.85, 1.4];
for (const t of introT) await bump('intro', t, `intro-t${t.toFixed(2)}.png`);
for (const t of outroT) await bump('outro', t, `outro-t${t.toFixed(2)}.png`);
await bump('outro', 0.85, 'outro-t0.85-fade-variant.png', { handleEffect: 'fade' });

// ---------- captioned sheets ----------
const b64 = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
const css = `margin:0;background:#2A2A2A;color:${PALETTE.ivory};font:15px/1.45 Arial,sans-serif`, Y = PALETTE.signal;
const cell = (file, w, title, lines = [], warn = []) => `<div style="width:${w}px"><img src="${b64(file)}" style="width:${w}px;height:${Math.round(w * 16 / 9)}px;display:block"><div style="padding-top:8px;font-size:16px;font-weight:700">${title}</div>${lines.map((l) => `<div style="opacity:.78">${l}</div>`).join('')}${warn.map((l) => `<div style="color:${Y}">${l}</div>`).join('')}</div>`;
const head = (t, s) => `<div style="padding:24px 30px 0;font-size:22px;font-weight:700">${t}</div><div style="padding:6px 30px 14px;opacity:.78">${s}</div>`;
const sub = (t, s = '') => `<div style="padding:4px 30px 10px"><span style="font-size:18px;font-weight:700">${t}</span> <span style="opacity:.78">${s}</span></div>`;
const row = (cells, gap = 26) => `<div style="display:flex;gap:${gap}px;padding:0 30px 22px">${cells.join('')}</div>`;
async function sheet(file, width, height, html) { const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })).newPage(); await p.setContent(`<body style="${css}">${html}</body>`); await p.screenshot({ path: file }); await p.close(); console.log('[final] ' + file.replace(ROOT, 'offpage')); }
const f = (n) => join(FIN, `offpage-${n}-9x16-final.png`);

await sheet(join(FIN, 'final-previews.png'), 1800, 1230, head('OFFPAGEMEDIA — final revised style frames', 'Internal review, not for publication. Static stills, 1080×1920. No video has been rendered.')
  + row([
    cell(f('now'), 540, 'OFFPAGE NOW', ['Headline: Barlow Condensed ExtraBold · sub-line: Inter · source label: IBM Plex Mono · badge: Space Grotesk', 'Opens on the story hook: no intro'], ['PLACEHOLDER — office tower drawn in code; sample copy']),
    cell(f('discover'), 540, 'OFFPAGE DISCOVER', ['Headline: Playfair Display Bold Italic · label: IBM Plex Mono · badge: Space Grotesk', 'Opens on the story hook: no intro'], ['Moon: Solar System Scope texture, CC BY 4.0, modified — attribution required']),
    cell(f('files'), 540, 'OFFPAGE FILES', ['Headline: Playfair Display Bold Italic · label: IBM Plex Mono · badge: Space Grotesk', 'Full intro available, per video'], ['Satellite: GPS Block IIIA, U.S. Air Force, public domain', 'Earth: Solar System Scope texture, CC BY 4.0, modified — attribution required']),
  ], 30));

const vcell = (file, t, warn) => cell(file, 300, t, [], warn ? [warn] : []);
await sheet(join(FIN, 'versions-v1-v2-final.png'), 1080, 2110, head('OFFPAGEMEDIA style frames — every version', 'Internal review, not for publication. All versions are kept.')
  + sub('v1 — original') + row([vcell(join(V1, 'offpage-now-9x16.png'), 'NOW'), vcell(join(V1, 'offpage-discover-9x16.png'), 'DISCOVER'), vcell(join(V1, 'offpage-files-9x16.png'), 'FILES')], 40)
  + sub('v2 — revised', '+ OFFPAGE. signature; FILES satellite as a photo cut-out') + row([vcell(join(V2, 'offpage-now-9x16-v2.png'), 'NOW'), vcell(join(V2, 'offpage-discover-9x16-v2.png'), 'DISCOVER'), vcell(join(V2, 'offpage-files-9x16-v2.png'), 'FILES')], 40)
  + sub('final', '+ NOW headline in Barlow Condensed ExtraBold; DISCOVER and FILES as v2') + row([vcell(f('now'), 'NOW'), vcell(f('discover'), 'DISCOVER'), vcell(f('files'), 'FILES')], 40));

const use = ['now', 'discover', 'files'].map((k) => { const b = bumpersFor(k), bi = k === 'files' ? bumpersFor(k, { bumpers: { intro: true } }) : null; return `<tr><td style="padding:3px 18px 3px 0;font-weight:700">OFFPAGE ${k.toUpperCase()}</td><td style="padding:3px 18px 3px 0">${k === 'files' ? `Intro: off by default; a video may switch it on (${bi.introSeconds} s)` : 'Intro: never. Opens on the story hook.'}</td><td>Outro: ${b.outro ? `on, ${b.outroSeconds} s` : 'off'}</td></tr>`; }).join('');
const B = BUMPERS;
await sheet(join(IO, 'intro-outro-storyboard-final.png'), 1800, 1900, head('OFFPAGE intro and outro — updated storyboard', 'Internal review, not for publication. Key frames sampled from the reusable, time-based modules. Nothing is rendered as video.')
  + `<table style="margin:0 30px 18px;border-collapse:collapse">${use}</table>`
  + sub(`Intro — ${B.intro.seconds} s, OFFPAGE FILES only, optional per video`, 'Paper tears back off ink; the lock-up and tagline arrive; torn ivory and yellow settle.')
  + row(introT.map((t, i) => cell(join(IO, `intro-t${t.toFixed(2)}.png`), 410, `${t.toFixed(1)} s`, [['Ivory sheet; a corner has lifted', 'The sheet tears back across the frame', 'Wordmark revealed on ink', 'MEDIA, rule and tagline in; torn edges settled. Hold, then cut.'][i]])))
  + sub(`Outro — ${B.outro.seconds} s (range ${B.outro.range[0]}–${B.outro.range[1]} s), all pillars`, 'OFFPAGE. MEDIA lock-up, tagline, then the handle last. No like / subscribe buttons or platform elements.')
  + row(outroT.map((t, i) => cell(join(IO, `outro-t${t.toFixed(2)}.png`), 410, `${t.toFixed(2)} s`, [['Cut in on the lock-up; torn edges rising', 'Tagline in; edges settled', 'Handle typing on, left to right', 'Handle complete. Hold to the end.'][i]]))));
await browser.close();
