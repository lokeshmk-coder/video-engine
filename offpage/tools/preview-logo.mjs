/*
 * Render brand/logo SVGs to transparent PNGs and a comparison sheet against the reference crop.
 *   node tools/preview-logo.mjs [--png]      --png also writes the production PNG exports
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, chromium, ensureDir } from './lib/common.mjs';
import { PALETTE } from '../brand/brand.mjs';
const LOGO = join(ROOT, 'brand', 'logo'), OUT = ensureDir(join(ROOT, 'out', 'logo-preview'));
const b64 = (f) => fs.readFileSync(f).toString('base64');
const svgInk = fs.readFileSync(join(LOGO, 'offpage-wordmark.svg'), 'utf8'), svgRev = fs.readFileSync(join(LOGO, 'offpage-wordmark-reverse.svg'), 'utf8');
const m = JSON.parse(fs.readFileSync(join(LOGO, 'offpage-wordmark.json'), 'utf8'));
const [, , VW, VH] = m.viewBox;
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1500, height: 1300 }, deviceScaleFactor: 2 })).newPage();
const ref = `data:image/png;base64,${b64(join(ROOT, 'brand', 'reference', '16-logo-horizontal.png'))}`;
const strip = (s) => s.replace(/<\?xml[^>]*\?>/, '').replace(/width="\d+" height="\d+"/, 'width="100%"');
await page.setContent(`<body style="margin:0;background:#fff;font:14px sans-serif">
 <div style="padding:20px;background:${PALETTE.ivory}"><div>reference crop (3x)</div><img src="${ref}" style="width:1476px;image-rendering:auto"></div>
 <div style="padding:20px;background:${PALETTE.ivory}"><div>rebuilt SVG</div><div style="width:1320px;margin-left:96px">${strip(svgInk)}</div></div>
 <div style="padding:20px;background:${PALETTE.ink};color:#fff"><div>reverse</div><div style="width:1320px;margin-left:96px">${strip(svgRev)}</div></div>
 <div style="padding:20px;background:${PALETTE.ivory}"><div>overlay: reference with the rebuilt wordmark on top (red, 55%)</div><div style="position:relative;width:1476px"><img src="${ref}" style="width:1476px;display:block"><div style="position:absolute;left:${m.referenceOriginPx[0]*3}px;top:${m.referenceOriginPx[1]*3}px;width:${VW*0.3}px;opacity:.55">${strip(svgInk).replace(/#171717/g,"#ff2020").replace(/#F1CC3D/g,"#2040ff")}</div></div></div></body>`);
await page.screenshot({ path: join(OUT, 'compare.png'), fullPage: true });
if (process.argv.includes('--png')) {
  for (const [name, svg] of [['offpage-wordmark', svgInk], ['offpage-wordmark-reverse', svgRev]]) for (const w of [2000, 800]) {
    const h = Math.round(w * VH / VW), f = join(LOGO, `${name}-${w}.png`);
    if (fs.existsSync(f) && !process.argv.includes('--force')) { console.log(`exists, kept: ${name}-${w}.png`); continue; }
    const p = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
    await p.setContent(`<body style="margin:0;background:transparent"><div style="width:${w}px;height:${h}px">${strip(svg)}</div></body>`);
    await p.screenshot({ path: f, omitBackground: true }); console.log(`wrote brand/logo/${name}-${w}.png (${w}x${h}, transparent)`);
  }
}
await browser.close();
console.log('preview: out/logo-preview/compare.png');
