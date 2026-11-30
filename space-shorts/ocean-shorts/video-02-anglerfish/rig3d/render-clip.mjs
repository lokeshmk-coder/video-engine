/*
 * Renders a [tStart,tEnd) window of scene.html to an MP4 by capturing one
 * PNG per frame with Playwright and muxing with ffmpeg — the same
 * "pure function of time, screenshot any instant" approach as rig.js's
 * SR_renderFrame, but scoped to this one small standalone scene rather
 * than routed through that whole engine (see ../rig3d/README.md).
 *
 * NOT part of the captions/cards pipeline (render-card.mjs stays scoped
 * to that). One-off asset builder for hook/payoff/button's 3D insert.
 *
 * Usage:
 *   node render-clip.mjs --start=0 --end=4.0 --approach=4.0 --merge=3.0 --out=../assets/footage/glow-hook.mp4
 *
 * --start/--end are GLOBAL seconds into the one continuous glow-merge
 * timeline (shared across hook/payoff so they cut together seamlessly);
 * --approach/--merge configure scene.html's phase boundaries the same
 * way for every clip rendered from this timeline, so t=4.6 means the
 * same visual state no matter which clip it falls in.
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';

const HERE = dirname(fileURLToPath(import.meta.url));
// Resolved the same way common.mjs resolves ffmpeg-static, without
// pulling in the whole shared module (this script lives outside scripts/
// on purpose — see the top-of-file comment on why).
const require = createRequire(import.meta.url);

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
}));

const START = parseFloat(args.start ?? '0');
const END = parseFloat(args.end ?? '4');
const APPROACH = parseFloat(args.approach ?? '4.0');
const MERGE = parseFloat(args.merge ?? '3.0');
const FPS = parseInt(args.fps ?? '30', 10);
const OUT = resolve(HERE, args.out ?? 'out.mp4');

const frameDir = join(HERE, '_frames_' + Date.now());
fs.mkdirSync(frameDir, { recursive: true });

const src = join(HERE, 'scene.html');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(`file:///${src.replace(/\\/g, '/')}`);
  await page.waitForFunction('window.SCENE_READY === true');
  await page.evaluate(([a, m]) => window.configureTiming(a, m), [APPROACH, MERGE]);

  const totalFrames = Math.round((END - START) * FPS);
  for (let i = 0; i < totalFrames; i++) {
    const t = START + i / FPS;
    await page.evaluate((tt) => window.setProgressSeconds(tt), t);
    await page.screenshot({ path: join(frameDir, `f_${String(i).padStart(5, '0')}.png`) });
  }
  console.log(`✓ captured ${totalFrames} frames (t=${START}..${END}, ${FPS}fps)`);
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
