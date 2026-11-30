/*
 * Renders every branding asset from config.mjs:
 *   ../profile-800.png  ../banner-2048x1152.png  ../watermark-150.png
 *   ../thumbnail-first-light.jpg  and  ../previews/*.png
 * The thumbnail uses the brightest frame (mean luma) of the First Light stock
 * render inside config.thumbnail.search (re-rendered clean, overlays off, by
 * ../002-first-light/scripts/capture.mjs --clean). Chromium (Playwright) draws with
 * canvas; ffmpeg finds the frame. Usage: node scripts/render.mjs
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import cfg from '../config.mjs';

const require = createRequire(import.meta.url);
const FFMPEG = require('ffmpeg-static');
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const FONT = join(ROOT, '..', '002-first-light', 'assets', 'fonts', 'Inter-Var.ttf');
const OUT = {
  profile: join(ROOT, 'profile-800.png'),
  banner: join(ROOT, 'banner-2048x1152.png'),
  watermark: join(ROOT, 'watermark-150.png'),
  thumbnail: join(ROOT, 'thumbnail-first-light.jpg'),
  shortThumbnail: join(ROOT, 'thumbnail-first-light-short.jpg'),
};
fs.mkdirSync(join(ROOT, 'previews'), { recursive: true });
fs.mkdirSync(join(ROOT, 'source'), { recursive: true });

function ffmpeg(args) {
  const r = spawnSync(FFMPEG, ['-v', 'error', ...args], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${r.stderr}`);
  return r.stdout;
}

// ---- frames: the brightest climax frame (watermark preview; the thumbnail when
// thumbnail.at is null) + the thumbnail's own frame ---------------------------
const video = resolve(ROOT, cfg.thumbnail.video);
const { from, to } = cfg.thumbnail.search;
const stats = ffmpeg(['-ss', String(from), '-t', String(to - from), '-i', video,
  '-vf', 'scale=64:36,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-']);
const frames = [...stats.matchAll(/pts_time:([\d.]+)\s+lavfi\.signalstats\.YAVG=([\d.]+)/g)]
  .map((m) => ({ t: from + Number(m[1]), y: Number(m[2]) }));
if (!frames.length) throw new Error('no luma stats parsed');
const best = frames.reduce((a, b) => (b.y > a.y ? b : a));
const bestT = Math.round(best.t * 30) / 30;                  // snap to the 30 fps grid
const climaxPng = join(ROOT, 'source', 'climax-frame.png');
const introPng = join(ROOT, 'source', 'intro-frame.png');
// frames are re-rendered by the video's own renderer with every overlay off
// (no label, end card or line), not cropped out of the mp4
function cleanFrame(t, dest, layout = 'land') {
  const VID = join(ROOT, '..', '002-first-light');
  const tag = '_thumb-clean';
  const r = spawnSync(process.execPath, [join(VID, 'scripts', 'capture.mjs'), '--clean', '--layout', layout, '--times', t.toFixed(6), '--tag', tag, '--workers', '1'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`clean frame render failed:\n${r.stdout}\n${r.stderr}`);
  fs.copyFileSync(join(VID, 'review', tag, `t${t.toFixed(2).padStart(6, '0')}.png`), dest);
}
cleanFrame(bestT, climaxPng);                                // the watermark preview's bright background
const thumbPng = join(ROOT, 'source', 'thumbnail-frame.png');
const thumbT = cfg.thumbnail.at == null ? bestT : Math.round(cfg.thumbnail.at * 30) / 30;
cleanFrame(thumbT, thumbPng);
const shortPng = join(ROOT, 'source', 'short-thumbnail-frame.png');
cleanFrame(cfg.shortThumbnail.at, shortPng, 'vert');                       // the Short's cover: a clean 9:16 frame
ffmpeg(['-y', '-ss', '10', '-i', video, '-frames:v', '1', introPng]);          // dark frame for the watermark preview
console.log(`brightest climax frame: ${bestT.toFixed(2)} s (mean luma ${best.y.toFixed(1)} of ${frames.length} frames in ${from}–${to} s)`);
console.log(`thumbnail frame: ${thumbT.toFixed(2)} s (${cfg.thumbnail.at == null ? 'the brightest climax frame' : 'thumbnail.at'})`);

// ---- draw ----------------------------------------------------------------------
const dataUrl = (p, mime) => `data:${mime};base64,${fs.readFileSync(p).toString('base64')}`;
const writeDataUrl = (p, url) => fs.writeFileSync(p, Buffer.from(url.split(',')[1], 'base64'));

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<!doctype html><body style="margin:0;background:#000"></body>');
await page.addScriptTag({ path: join(HERE, 'draw.js') });
await page.addScriptTag({ path: join(HERE, 'preview.js') });
await page.evaluate(async (font) => {
  const face = new FontFace('Inter', `url(${font})`, { weight: '100 900' });
  document.fonts.add(await face.load());
}, dataUrl(FONT, 'font/ttf'));

/** Draws one asset in the page; returns { url, info }. */
async function draw(kind, w, h, mime, quality, images = {}) {
  return page.evaluate(async ({ kind, w, h, mime, quality, cfg, images }) => {
    const load = (src) => new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = src; });
    const imgs = {};
    for (const [k, v] of Object.entries(images)) if (k !== 'info') imgs[k] = await load(v);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    let info = {};
    if (kind === 'thumbnail') info = BR.thumbnail(ctx, cfg, imgs.frame);
    else if (kind === 'shortThumbnail') info = BR.thumbnail(ctx, { ...cfg, thumbnail: cfg.shortThumbnail }, imgs.frame);
    else if (kind.startsWith('pv-')) {
      const k = kind.slice(3);
      if (k === 'profile') PV.profile(ctx, w, h, imgs.a);
      if (k === 'banner') PV.banner(ctx, w, h, imgs.a, images.info && JSON.parse(images.info));
      if (k === 'watermark') PV.watermark(ctx, w, h, imgs.a, imgs.bright, imgs.dark);
      if (k === 'thumbnail') PV.thumbnail(ctx, w, h, imgs.a);
      if (k === 'shortThumbnail') PV.shortThumbnail(ctx, w, h, imgs.a);
    } else info = BR[kind](ctx, cfg);
    return { url: c.toDataURL(mime, quality), info };
  }, { kind, w, h, mime, quality, cfg, images });
}

const P = cfg.profile, M = cfg.watermark, B = cfg.banner, T = cfg.thumbnail;
const prof = await draw('profile', P.size, P.size, 'image/png');
writeDataUrl(OUT.profile, prof.url);
const wm = await draw('watermark', M.size, M.size, 'image/png');
writeDataUrl(OUT.watermark, wm.url);
const ban = await draw('banner', B.width, B.height, 'image/png');
writeDataUrl(OUT.banner, ban.url);
const th = await draw('thumbnail', T.width, T.height, 'image/jpeg', T.jpegQuality, { frame: dataUrl(thumbPng, 'image/png') });
writeDataUrl(OUT.thumbnail, th.url);
const ST = cfg.shortThumbnail;
const sth = await draw('shortThumbnail', ST.width, ST.height, 'image/jpeg', ST.jpegQuality, { frame: dataUrl(shortPng, 'image/png') });
writeDataUrl(OUT.shortThumbnail, sth.url);

// ---- checks --------------------------------------------------------------------
const inside = (b, s) => b.left >= s.x && b.right <= s.x + s.w && b.top >= s.y && b.bottom <= s.y + s.h;
const fmt = (b) => `x ${b.left.toFixed(0)}–${b.right.toFixed(0)}, y ${b.top.toFixed(0)}–${b.bottom.toFixed(0)}`;
const { safe, nameBox, tagBox } = ban.info;
console.log(`banner safe area: x ${safe.x}–${safe.x + safe.w}, y ${safe.y}–${safe.y + safe.h}`);
console.log(`  name    ${ban.info.nameSize}px  ${fmt(nameBox)}  ${inside(nameBox, safe) ? 'inside' : 'OUTSIDE'}`);
console.log(`  tagline ${ban.info.tagSize}px  ${fmt(tagBox)}  ${inside(tagBox, safe) ? 'inside' : 'OUTSIDE'}`);
console.log(`short thumbnail (${cfg.shortThumbnail.at.toFixed(2)} s, ${(cfg.shortThumbnail.at - 56.667).toFixed(1)} s into the Short): title ${sth.info.titleSize}px  ${fmt(sth.info.titleBox)};  subtitle ${fmt(sth.info.subBox)}`);
console.log(`thumbnail title ${th.info.titleSize}px  ${fmt(th.info.titleBox)};  subtitle ${fmt(th.info.subBox)}`);
const gr = ban.info.ground;
const darkOk = gr.p99 <= B.mist.maxLuma;
console.log(`  below horizon (y ≥ ${gr.from}): mean luma ${gr.mean.toFixed(1)}, p99 ${gr.p99.toFixed(1)} (max ${B.mist.maxLuma})  ${darkOk ? 'dark enough' : 'TOO BRIGHT'}`);
let ok = inside(nameBox, safe) && inside(tagBox, safe) && darkOk;

// ---- previews ------------------------------------------------------------------
const pv = [
  ['profile', 760, 520, { a: prof.url }],
  ['banner', 1104, 50 + 1024 * 1152 / 2048 + 60 + 1024 * 338 / 1235 + 60 + 1024 * 338 / 2048 + 30, { a: ban.url, info: JSON.stringify(ban.info) }],
  ['watermark', 1290, 50 + 338 + 60 + 150 + 30, { a: wm.url, bright: dataUrl(climaxPng, 'image/png'), dark: dataUrl(introPng, 'image/png') }],
  ['thumbnail', 30 + 360 + 40 + 246 + 40 + 168 + 30, 60 + 203 + 60, { a: th.url }],
  ['shortThumbnail', 30 + 180 + 40 + 135 + 40 + 1080 * 0.3 + 30, 60 + 1920 * 0.3 + 30, { a: sth.url }],
];
for (const [k, w, h, imgs] of pv) {
  const r = await draw(`pv-${k}`, w, Math.ceil(h), 'image/png', undefined, imgs);
  writeDataUrl(join(ROOT, 'previews', `${k}.png`), r.url);
}
await browser.close();

for (const p of Object.values(OUT)) console.log(`${p.replace(ROOT, 'branding')}  ${(fs.statSync(p).size / 1024).toFixed(0)} KB`);
if (!ok) { console.error('FAIL: banner text outside the safe area, or the below-horizon fill too bright'); process.exit(1); }
