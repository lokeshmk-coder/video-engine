/*
 * Framing-check driver for the PRODUCTION scene.html (fixed camera
 * distance/scale, dropped background field, seconds-based timing).
 * One-off, not part of the beat pipeline — see render-test-stills.mjs
 * for the original direction-check version this supersedes.
 *
 *   node render-check-stills.mjs
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const src = join(HERE, 'scene.html');

const APPROACH_SEC = 4.0;
const MERGE_SEC = 3.0;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(`file:///${src.replace(/\\/g, '/')}`);
  await page.waitForFunction('window.SCENE_READY === true');
  await page.evaluate(([a, m]) => window.configureTiming(a, m), [APPROACH_SEC, MERGE_SEC]);

  const points = [
    ['0-separate-max', 0],
    ['1-approaching', 2.0],
    ['2-just-touching', APPROACH_SEC],
    ['3-merging', APPROACH_SEC + MERGE_SEC * 0.5],
    ['4-fused-hold', APPROACH_SEC + MERGE_SEC],
  ];
  for (const [name, t] of points) {
    await page.evaluate((tt) => window.setProgressSeconds(tt), t);
    await page.waitForTimeout(50);
    await page.screenshot({ path: join(HERE, `check-${name}.png`) });
    console.log(`✓ t=${t}s -> check-${name}.png`);
  }
} finally {
  await browser.close();
}
