/*
 * Direction-check driver: two candidate static establishing frames for
 * title-intro's map background (no traveling-dot animation — nothing
 * is transitioning yet). Compare before picking one.
 *   (a) all-three-pins: all three sites shown with equal weight, no
 *       lines drawn — matches "not one animal... scattered across the
 *       deep sea" (the whole family, not a single starting point).
 *   (b) arctic-only: just the Arctic pin lit (the map's natural
 *       default markup state) — reads as "we're about to start
 *       somewhere" instead.
 *
 *   node render-title-map-check.mjs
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
  await page.waitForTimeout(150);

  // (a) all three pins equally lit, no lines
  await page.evaluate(() => {
    document.getElementById('pin-gulf-label').setAttribute('class', 'label');
    document.getElementById('pin-atlantic-label').setAttribute('class', 'label');
    document.getElementById('traveler').style.opacity = '0';
  });
  await page.screenshot({ path: join(HERE, 'check-title-a-all-three.png') });
  console.log('✓ -> check-title-a-all-three.png');

  // (b) arctic-only (natural default state — reload fresh, don't reuse the mutated page)
  await page.goto(`file:///${src.replace(/\\/g, '/')}`);
  await page.waitForFunction('window.SCENE_READY === true');
  await page.waitForTimeout(150);
  await page.screenshot({ path: join(HERE, 'check-title-b-arctic-only.png') });
  console.log('✓ -> check-title-b-arctic-only.png');
} finally {
  await browser.close();
}
