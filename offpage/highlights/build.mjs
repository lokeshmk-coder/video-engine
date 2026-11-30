/*
 * OFFPAGE Instagram highlight covers: build, verify, contact sheet. Nothing is published or uploaded.
 *
 *   node highlights/build.mjs            (from offpage/)
 *   -> highlights/masters/offpage-highlight-<nn>-<name>.svg   editable vector master
 *      highlights/masters/offpage-highlight-<nn>-<name>.png   1080x1080, opaque
 *      highlights/contact-sheet.png                           review sheet
 *      highlights/verify.json                                 dimension / opacity / crop-safety report
 *
 * The PNG is a straight render of the SVG at native size (no enlargement of the reference).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, chromium, ensureDir, FFMPEG, sh } from '../tools/lib/common.mjs';
import { PALETTE, IDENTITY } from '../brand/brand.mjs';
import { cover, S, C0, R_IN, R_OUT, CROP_R } from './lib/svgkit.mjs';
import { COVERS } from './covers.mjs';

const DIR = join(ROOT, 'highlights'), OUT = ensureDir(join(DIR, 'masters'));
const REF_IMG = join(DIR, 'reference', 'highlight-covers-reference.png');
const rel = (f) => f.replace(ROOT, 'offpage').replaceAll('\\', '/');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;

const browser = await chromium.launch({ args: ['--allow-file-access-from-files', '--font-render-hinting=none'] });
const ctx = await browser.newContext({ viewport: { width: S, height: S }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('pageerror', (e) => { console.error('[page error]', e.message); process.exitCode = 1; });

// ---------- 1. masters ----------
const items = COVERS.map((c, i) => ({ ...c, base: join(OUT, `offpage-highlight-${String(i + 1).padStart(2, '0')}-${c.key}`) }));
for (const it of items) {
  if (only && !only.includes(it.key)) continue;
  fs.writeFileSync(it.base + '.svg', cover(it.make()));
  await page.goto(pathToFileURL(it.base + '.svg').href);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: it.base + '.raw.png', clip: { x: 0, y: 0, width: S, height: S } });
  // re-encode as 8-bit RGB: no alpha channel at all, so no app can composite the cover onto its own background
  sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', it.base + '.raw.png', '-pix_fmt', 'rgb24', '-frames:v', '1', '-update', '1', it.base + '.png']);
  fs.unlinkSync(it.base + '.raw.png');
  console.log('[highlights] ' + rel(it.base) + '.svg + .png');
}

// ---------- 2. verification ----------
const b64 = (f, mime = 'image/png') => `data:${mime};base64,${fs.readFileSync(f).toString('base64')}`;
const report = { generated: new Date().toISOString(), spec: { size: S, ringInner: R_IN, ringOuter: R_OUT, cropRadius: CROP_R }, covers: [] };
await page.goto('about:blank');
for (const it of items) {
  const buf = fs.readFileSync(it.base + '.png');
  const width = buf.readUInt32BE(16), height = buf.readUInt32BE(20), bitDepth = buf[24], colorType = buf[25];   // PNG IHDR
  const px = await page.evaluate(async ([src, C0, R_IN, R_OUT, ivoryHex]) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, W = c.width, iv = [1, 3, 5].map((i) => parseInt(ivoryHex.slice(i, i + 2), 16));
    let minAlpha = 255, maxContentR = 0, sx = 0, sy = 0, sn = 0, outsideMax = 0;
    for (let y = 0; y < c.height; y++) for (let xx = 0; xx < W; xx++) {
      const i = (y * W + xx) * 4, r = Math.hypot(xx + 0.5 - C0, y + 0.5 - C0), lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (d[i + 3] < minAlpha) minAlpha = d[i + 3];
      if (lum > 110 && r > maxContentR) maxContentR = r;                       // anything clearly brighter than the black paper
      if (r > R_OUT + 3 && lum > outsideMax) outsideMax = lum;
      if (r < R_IN - 4 && lum > 70) { sx += xx; sy += y; sn++; }                 // artwork inside the ring
    }
    // ring: for every degree, is there cream between the inner and outer radius, and where is its outer edge?
    let gaps = 0, rMin = 1e9, rMax = 0, ex = 0, ey = 0, en = 0;
    for (let a = 0; a < 360; a++) {
      const ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180); let hit = 0, outer = 0;
      for (let r = R_IN - 6; r <= R_OUT + 6; r += 0.5) { const X = Math.round(C0 + ca * r), Y = Math.round(C0 + sa * r), i = (Y * W + X) * 4; if (Math.abs(d[i] - iv[0]) + Math.abs(d[i + 1] - iv[1]) + Math.abs(d[i + 2] - iv[2]) < 90) { hit++; outer = r; } }
      if (hit < 20) gaps++; else { rMin = Math.min(rMin, outer); rMax = Math.max(rMax, outer); ex += C0 + ca * outer; ey += C0 + sa * outer; en++; }
    }
    return { minAlpha, maxContentR: +maxContentR.toFixed(1), outsideMaxLum: +outsideMax.toFixed(1), ringGapsDeg: gaps, ringOuterMin: rMin, ringOuterMax: rMax, ringCentre: en ? [+(ex / en).toFixed(2), +(ey / en).toFixed(2)] : null, artCentroid: sn ? [+(sx / sn).toFixed(1), +(sy / sn).toFixed(1)] : null, artCoverage: +(sn / (Math.PI * (R_IN - 4) ** 2)).toFixed(3) };
  }, [b64(it.base + '.png'), C0, R_IN, R_OUT, PALETTE.ivory]);
  const svg = fs.readFileSync(it.base + '.svg', 'utf8');
  const checks = {
    dimensions: width === S && height === S,
    opaque: colorType === 2 && px.minAlpha === 255,                              // colour type 2 = RGB, no alpha channel
    ringComplete: px.ringGapsDeg === 0,
    ringCentred: !!px.ringCentre && Math.hypot(px.ringCentre[0] - C0, px.ringCentre[1] - C0) <= 1 && px.ringOuterMax - px.ringOuterMin <= 4,   // edge grain moves the measured edge by a pixel or two
    ringInsideCrop: px.maxContentR <= CROP_R - 40,                               // at least 40 px of black between ring and crop edge
    cornersAreBackground: px.outsideMaxLum < 110,
    artworkFillsRing: px.artCoverage > 0.25,                                     // the artwork is clipped to a disc concentric with the ring; centroid is reported for information
    svgIsVector: !/<image\b/.test(svg),                                          // no embedded raster in the master
  };
  report.covers.push({ key: it.key, png: rel(it.base + '.png'), svg: rel(it.base + '.svg'), width, height, bitDepth, colorType, pngBytes: buf.length, svgBytes: svg.length, ...px, cropMarginPx: +(CROP_R - px.maxContentR).toFixed(1), checks, pass: Object.values(checks).every(Boolean) });
}
report.pass = report.covers.every((c) => c.pass);
fs.writeFileSync(join(DIR, 'verify.json'), JSON.stringify(report, null, 2) + '\n');
for (const c of report.covers) console.log(`[verify] ${c.key.padEnd(9)} ${c.width}x${c.height} colourType ${c.colorType} minAlpha ${c.minAlpha}  content radius ${c.maxContentR} (crop ${CROP_R}, margin ${c.cropMarginPx})  ${c.pass ? 'PASS' : 'FAIL ' + Object.entries(c.checks).filter(([, v]) => !v).map(([k]) => k).join(',')}`);
if (!report.pass) process.exitCode = 1;

// ---------- 3. contact sheet ----------
const font = (fam, file, w) => `@font-face{font-family:"${fam}";src:url("${pathToFileURL(join(ROOT, 'brand', 'fonts', file)).href}") format("truetype");font-weight:${w}}`;
const Y = PALETTE.signal, IV = PALETTE.ivory, INK = PALETTE.ink;
const hasRef = fs.existsSync(REF_IMG), refX = [173, 470, 765, 1060, 1357], refY = 418, refCrop = 310;   // circle centres on the 1536x1024 reference
const cw = 300;
const row = (title, note, cells, bg = 'transparent') => `<div class="row" style="background:${bg}"><div class="rt">${title}<span>${note}</span></div><div class="cells">${cells.join('')}</div></div>`;
const html = `<!doctype html><meta charset="utf-8"><style>
${font('Space Grotesk', 'SpaceGrotesk/SpaceGrotesk[wght].ttf', '300 700')}${font('Inter', 'Inter/Inter[opsz,wght].ttf', '100 900')}${font('IBM Plex Mono', 'IBMPlexMono/IBMPlexMono-Medium.ttf', '500')}
body{margin:0;background:${INK};color:${IV};font:400 17px/1.4 "Inter";width:1800px}
header{padding:44px 60px 8px;display:flex;align-items:flex-end;gap:28px}
header img{height:64px}
header .t{font:500 20px "IBM Plex Mono";letter-spacing:.34em;text-transform:uppercase;padding-bottom:6px}
.sub{padding:6px 60px 22px;opacity:.7;font-size:16px}
.row{padding:22px 60px 26px}
.rt{font:500 15px "IBM Plex Mono";letter-spacing:.12em;text-transform:uppercase;color:${Y};margin-bottom:16px}
.rt span{color:${IV};opacity:.62;letter-spacing:0;text-transform:none;font:400 15px "Inter";margin-left:16px}
.cells{display:flex;justify-content:space-between}
.cell{width:${cw}px;text-align:center}
.cell img.sq{width:${cw}px;height:${cw}px;display:block;outline:1px solid rgba(241,237,226,.22)}
.crop{width:${cw}px;height:${cw}px;border-radius:50%;overflow:hidden;position:relative}
.crop img{width:100%;height:100%;display:block}
.ref{width:${cw}px;height:${cw}px;background-repeat:no-repeat}
.lab{font:700 30px "Space Grotesk";margin-top:18px;letter-spacing:.01em}
.rule{width:44px;height:4px;background:${Y};margin:10px auto 12px}
.line{opacity:.82;font-size:16px;padding:0 20px}
.meta{font:500 12px "IBM Plex Mono";opacity:.6;margin-top:10px;letter-spacing:.04em}
.ok{color:${Y};opacity:1}
.ig{display:flex;gap:26px;justify-content:center;padding:22px 0;border-radius:6px}
.ig div{width:86px;text-align:center;font:400 12px "Inter"}
.ig i{display:block;width:76px;height:76px;margin:0 auto 7px;border-radius:50%;padding:3px;box-sizing:border-box}
.ig i img{width:100%;height:100%;border-radius:50%;display:block}
footer{padding:10px 60px 40px;opacity:.6;font-size:14px}
</style>
<header><img src="${b64(join(ROOT, 'brand', 'logo', 'offpage-wordmark-reverse.svg'), 'image/svg+xml')}"><div class="t">Highlight covers — review sheet</div></header>
<div class="sub">Internal review, not for publication. Five independent 1080 × 1080 masters rebuilt as vector artwork (SVG) and rendered at native size. Nothing has been uploaded.</div>
${row('1 · Square masters', '1080 × 1080 PNG, opaque, as exported', items.map((it) => { const c = report.covers.find((x) => x.key === it.key); return `<div class="cell"><img class="sq" src="${b64(it.base + '.png')}"><div class="lab">${it.label}</div><div class="rule"></div><div class="line">${it.line}</div><div class="meta">${c.width}×${c.height} · RGB · margin to crop ${c.cropMarginPx}px · <span class="${c.pass ? 'ok' : ''}">${c.pass ? 'PASS' : 'FAIL'}</span></div></div>`; }))}
${row('2 · Instagram circular crop', 'what the app keeps: the circle inscribed in the square', items.map((it) => `<div class="cell"><div class="crop"><img src="${b64(it.base + '.png')}"></div></div>`), 'rgba(241,237,226,.05)')}
<div class="row"><div class="rt">3 · At profile size<span>76 px circles, dark and light app themes</span></div>
<div class="ig" style="background:#000;color:#F5F5F5;margin-bottom:14px">${items.map((it) => `<div><i style="border:1px solid #363636"><img src="${b64(it.base + '.png')}"></i>${it.label[0] + it.label.slice(1).toLowerCase()}</div>`).join('')}</div>
<div class="ig" style="background:#fff;color:#111">${items.map((it) => `<div><i style="border:1px solid #DBDBDB"><img src="${b64(it.base + '.png')}"></i>${it.label[0] + it.label.slice(1).toLowerCase()}</div>`).join('')}</div></div>
${hasRef ? row('4 · Reference', 'crops of the supplied reference sheet, enlarged — for comparison only, not used in the artwork', refX.map((x) => { const k = cw / refCrop; return `<div class="cell"><div class="ref" style="background-image:url(${b64(REF_IMG)});background-size:${1536 * k}px ${1024 * k}px;background-position:${-(x - refCrop / 2) * k}px ${-(refY - refCrop / 2) * k}px"></div></div>`; })) : ''}
<footer>${IDENTITY.name} · palette ${IV} / ${INK} / ${Y} · labels Space Grotesk Bold, text Inter, metadata IBM Plex Mono · wordmark: traced artwork from brand/logo</footer>`;
const tmp = join(DIR, '.contact-sheet.html');
fs.writeFileSync(tmp, html);
const sp = await (await browser.newContext({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 1 })).newPage();
await sp.goto(pathToFileURL(tmp).href); await sp.evaluate(() => document.fonts.ready);
await sp.screenshot({ path: join(DIR, 'contact-sheet.png'), fullPage: true });
fs.unlinkSync(tmp);
console.log('[highlights] ' + rel(join(DIR, 'contact-sheet.png')));
await browser.close();
