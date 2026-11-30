/*
 * Direction-check driver for the reformatted (landscape) line-caption.html
 * — renders it against a few real lines from the actual locked script
 * (shortest, longest single-card line, and a long multi-caption cue),
 * not lorem ipsum, so wrapping/sizing is checked against real content.
 *
 *   node render-caption-check.mjs
 */
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const src = join(HERE, 'line-caption.html');

const samples = [
  ['short', "Its legs, coiled up like pastry."],
  ['medium', "This one's been nicknamed the 'croissant octopus' — because of this."],
  ['long-cue', "The fingerlike cirri lining their arms help them feel for prey in total darkness — this animal has never once seen daylight, and never needs to."],
  ['longest-single-card', "Three sightings. Three different species. All finned, all fragile, all built the same strange way — proof that 'dumbo octopus' isn't one animal. It's an entire deep-sea family we're only starting to map."],
];

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [name, text] of samples) {
    await page.goto(`file:///${src.replace(/\\/g, '/')}`);
    await page.waitForTimeout(150);
    await page.evaluate((t) => { document.getElementById('caption-text').textContent = t; }, text);
    await page.screenshot({ path: join(HERE, `check-caption-${name}.png`), omitBackground: true });
    console.log(`✓ ${name} -> check-caption-${name}.png`);
  }
} finally {
  await browser.close();
}
