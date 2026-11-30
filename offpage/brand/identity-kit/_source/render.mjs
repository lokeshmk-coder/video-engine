/*
 * Render the kit's SVG sources to PNG with headless Chromium (playwright, resolved the same way as
 * offpage/tools: offpage/node_modules or tools/modules.config.json → modulesFrom).
 * Transparent unless a render is marked opaque. Fonts are loaded from brand/fonts/.
 *
 *   node identity-kit/_source/render.mjs [--only <substring>]
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '../../../tools/lib/common.mjs';
import { KIT, BRAND, fontFaces } from './lib.mjs';
import { build as buildLogos } from './build-logos.mjs';
import { build as buildTemplates } from './build-templates.mjs';

const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const manifest = [...buildLogos(), ...buildTemplates()];
fs.writeFileSync(join(KIT, '_source', 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log(`built ${manifest.length} SVG sources`);

// fonts are embedded as data: URLs (an about:blank page may not load file:// fonts)
const FACES = fontFaces('FONTDIR/').replace(/url\("FONTDIR\/([^"]+)"\)/g, (_, rel) =>
  `url("data:font/ttf;base64,${fs.readFileSync(join(BRAND, 'fonts', decodeURIComponent(rel))).toString('base64')}")`);
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const page = await ctx.newPage();
let n = 0;
for (const item of manifest) {
  if (only && !item.svg.includes(only)) continue;
  let svg = fs.readFileSync(join(KIT, item.svg), 'utf8').replace(/<\?xml[^>]*\?>/, '').replace(/<style>[\s\S]*?<\/style>/, '');
  const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/), VW = +vb[1], VH = +vb[2];
  for (const r of item.renders) {
    const w = r.w, h = Math.round(w * VH / VW);
    const s = svg.replace(/(<svg[^>]*?) width="[\d.]+" height="[\d.]+"/, `$1 width="${w}" height="${h}"`);
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<!doctype html><html><head><style>${FACES}
      html,body{margin:0;padding:0;background:transparent;overflow:hidden} svg{display:block}</style></head><body>${s}</body></html>`, { waitUntil: 'load' });
    await page.evaluate(async () => { await document.fonts.ready; });
    const bad = await page.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load().catch(() => null))); return [...document.fonts].filter((f) => f.status !== 'loaded').map((f) => f.family + ' ' + f.weight + ' ' + f.style); });
    if (bad.length && n === 0) console.warn('fonts not loaded:', bad);
    const out = join(KIT, r.out);
    fs.mkdirSync(join(out, '..'), { recursive: true });
    await page.screenshot({ path: out, omitBackground: !r.opaque, clip: { x: 0, y: 0, width: w, height: h } });
    n++;
  }
}
await browser.close();
console.log(`rendered ${n} PNGs`);

// ---- favicon.ico: PNG-compressed entries (16, 32, 48), supported by every current browser
const sizes = [16, 32, 48].map((s) => [s, fs.readFileSync(join(KIT, 'favicon', s <= 32 ? `favicon-small-${s}.png` : `favicon-${s}.png`))]);
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = head.length;
sizes.forEach(([s, png], i) => {
  const e = 6 + i * 16;
  head.writeUInt8(s === 256 ? 0 : s, e); head.writeUInt8(s === 256 ? 0 : s, e + 1); head.writeUInt8(0, e + 2); head.writeUInt8(0, e + 3);
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(png.length, e + 8); head.writeUInt32LE(off, e + 12);
  off += png.length;
});
fs.writeFileSync(join(KIT, 'favicon', 'favicon.ico'), Buffer.concat([head, ...sizes.map((x) => x[1])]));
console.log('wrote favicon/favicon.ico (16, 32, 48)');
