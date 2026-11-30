/*
 * Direction-check driver for map-transition.html — NOT part of the
 * render-card.mjs pipeline (that one has no concept of a two-argument
 * setProgress(segment, t)). One-off, mirrors rig3d/render-check-stills.mjs
 * from video-02.
 *
 *   node render-map-check.mjs
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const src = join(HERE, 'map-transition.html');

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`file:///${src.replace(/\\/g, '/')}`);
  await page.waitForFunction('window.SCENE_READY === true');
  await page.waitForTimeout(150); // let @import font settle

  const points = [
    ['ag-0-start', 'arctic-gulf', 0],
    ['ag-1-mid', 'arctic-gulf', 0.5],
    ['ag-2-arrived', 'arctic-gulf', 1],
    ['ga-1-mid', 'gulf-atlantic', 0.5],
    ['ga-2-arrived', 'gulf-atlantic', 1],
  ];
  for (const [name, segment, t] of points) {
    await page.evaluate(([s, tt]) => window.setProgress(s, tt), [segment, t]);
    await page.waitForTimeout(80);
    await page.screenshot({ path: join(HERE, `check-map-${name}.png`) });
    console.log(`✓ ${segment} t=${t} -> check-map-${name}.png`);
  }
} finally {
  await browser.close();
}
