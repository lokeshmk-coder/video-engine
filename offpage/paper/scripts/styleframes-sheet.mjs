/*
 * Captioned comparison sheet of the three style frames, with placeholder content labelled.
 *   node paper/scripts/styleframes-sheet.mjs   -> styleframes/styleframes-sheet-annotated.png
 * Reads the stills written by styleframes.mjs; renders nothing new.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, chromium } from '../../tools/lib/common.mjs';
import { PALETTE } from '../../brand/brand.mjs';
const DIR = join(ROOT, 'styleframes'), b64 = (f) => `data:image/png;base64,${fs.readFileSync(join(DIR, f)).toString('base64')}`;
const frames = [
  { f: 'offpage-now-9x16.png', t: 'OFFPAGE NOW', type: 'Headline: Space Grotesk Bold · sub-line: Inter · source label: IBM Plex Mono', ph: ['Office tower: placeholder illustration drawn in code (no signage or logos)', 'Headline and sub-line: illustrative sample copy'] },
  { f: 'offpage-discover-9x16.png', t: 'OFFPAGE DISCOVER', type: 'Headline: Playfair Display Bold Italic · label: IBM Plex Mono', ph: ['Moon: placeholder, rendered from a Solar System Scope texture (CC BY 4.0, modified)', 'Headline: illustrative sample copy'] },
  { f: 'offpage-files-9x16.png', t: 'OFFPAGE FILES', type: 'Headline: Playfair Display Bold Italic · label: IBM Plex Mono', ph: ['Satellite: placeholder illustration drawn in code', 'Earth: placeholder, rendered from a Solar System Scope texture (CC BY 4.0, modified)', 'Headline: illustrative sample copy'] },
];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1800, height: 1250 }, deviceScaleFactor: 2 })).newPage();
await page.setContent(`<body style="margin:0;background:#2A2A2A;color:${PALETTE.ivory};font:15px/1.45 Arial,sans-serif">
 <div style="padding:26px 30px 0;font-size:22px;font-weight:700">OFFPAGEMEDIA style frames — static stills, 1080×1920 (internal review, not for publication)</div>
 <div style="padding:6px 30px 16px;opacity:.75">Palette: Ivory ${PALETTE.ivory} · Ink ${PALETTE.ink} · Signal Yellow ${PALETTE.signal}. All imagery is placeholder. Published use of the Moon or Earth images requires: “Planet &amp; Sun textures © Solar System Scope (solarsystemscope.com/textures), CC BY 4.0. Modified.”</div>
 <div style="display:flex;gap:30px;padding:0 30px">${frames.map((x) => `<div style="width:540px"><img src="${b64(x.f)}" style="width:540px;height:960px;display:block"><div style="padding-top:10px;font-size:18px;font-weight:700">${x.t}</div><div style="opacity:.75">${x.type}</div>${x.ph.map((p) => `<div style="color:${PALETTE.signal}">PLACEHOLDER — ${p}</div>`).join('')}</div>`).join('')}</div></body>`);
await page.screenshot({ path: join(DIR, 'styleframes-sheet-annotated.png') });
await browser.close();
console.log('[styleframes] offpage/styleframes/styleframes-sheet-annotated.png');
