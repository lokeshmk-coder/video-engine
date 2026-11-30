/*
 * One-off driver for test-scene.html — NOT part of the beat pipeline
 * (render-card.mjs is for captions/cards/*.html; this is a separate
 * rig3d concept check). Screenshots the scene at a few progress values
 * to show the visual approach before committing to building this as a
 * real beat asset.
 *
 *   node render-test-stills.mjs
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const src = join(HERE, 'test-scene.html');

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto(`file:///${src.replace(/\\/g, '/')}`);
  await page.waitForFunction('window.SCENE_READY === true');

  const points = [
    ['0-separate', 0],
    ['1-approaching', 0.45],
    ['2-merging', 0.75],
    ['3-fused', 1],
  ];
  for (const [name, t] of points) {
    await page.evaluate((tt) => window.setProgress(tt), t);
    await page.waitForTimeout(50);
    await page.screenshot({ path: join(HERE, `test-${name}.png`) });
    console.log(`✓ t=${t} -> test-${name}.png`);
  }
} finally {
  await browser.close();
}
