/*
 * Renders map-transition.html's animated traveling-dot sequence to a
 * real MP4 — one PNG per frame via Playwright, muxed with ffmpeg. Same
 * "pure function of time, screenshot any instant" approach as
 * rig3d/render-clip.mjs from the Shorts videos.
 *
 * Unlike the glow-merge asset in the Shorts videos (built BEFORE TTS,
 * padded for an estimated duration since real VO wasn't measured yet),
 * these two map-transition beats already have their FINAL measured
 * durations (6.13s / 3.25s, from config/timeline.timing.json) — no
 * padding/buffer needed, t=0..1 is rendered across exactly that span.
 *
 *   node render-map-clip.mjs --segment=arctic-gulf --duration=6.13 --out=../../assets/footage/map-arctic-gulf.mp4
 *   node render-map-clip.mjs --segment=gulf-atlantic --duration=3.25 --out=../../assets/footage/map-gulf-atlantic.mp4
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';

const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
}));

const SEGMENT = args.segment;
const DURATION = parseFloat(args.duration);
const FPS = parseInt(args.fps ?? '30', 10);
const OUT = resolve(HERE, args.out ?? `map-${SEGMENT}.mp4`);
if (!SEGMENT || !DURATION) {
  console.error('usage: --segment=arctic-gulf|gulf-atlantic --duration=<seconds> [--fps=30] --out=<path>');
  process.exit(1);
}

const frameDir = join(HERE, '_frames_' + Date.now());
fs.mkdirSync(frameDir, { recursive: true });

const src = join(HERE, 'map-transition.html');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`file:///${src.replace(/\\/g, '/')}`);
  await page.waitForFunction('window.SCENE_READY === true');
  await page.waitForTimeout(150); // let @import font settle

  const totalFrames = Math.round(DURATION * FPS);
  for (let i = 0; i < totalFrames; i++) {
    const t = i / (totalFrames - 1); // 0..1 across the WHOLE clip, ending exactly on t=1
    await page.evaluate(([s, tt]) => window.setProgress(s, tt), [SEGMENT, t]);
    await page.screenshot({ path: join(frameDir, `f_${String(i).padStart(5, '0')}.png`) });
  }
  console.log(`✓ captured ${totalFrames} frames (segment=${SEGMENT}, ${DURATION}s, ${FPS}fps)`);
} finally {
  await browser.close();
}

const ffmpeg = require('ffmpeg-static');
execFileSync(ffmpeg, [
  '-hide_banner', '-y', '-loglevel', 'error',
  '-framerate', String(FPS), '-i', join(frameDir, 'f_%05d.png'),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(FPS),
  OUT,
]);
fs.rmSync(frameDir, { recursive: true, force: true });
console.log(`✓ -> ${OUT}`);
