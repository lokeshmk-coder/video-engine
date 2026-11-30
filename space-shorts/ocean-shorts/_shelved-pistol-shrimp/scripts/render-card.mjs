/*
 * Render a caption/graphic card (HTML/CSS in ../captions/cards/*.html) to
 * a transparent 1080x1920 PNG via Playwright, for compositing over
 * footage in caption-still.mjs / assemble.mjs.
 *
 * Cards are plain static HTML — no rig/DOM-update-per-frame machinery
 * needed like the Space pipeline's captions.js, since these are single
 * static overlays, not per-frame kinetic captions.
 *
 *   node scripts/render-card.mjs decibel-card.html
 *   node scripts/render-card.mjs --all
 */
import fs from 'node:fs';
import { chromium } from 'playwright';
import { CARDS_DIR, CARDS_OUT_DIR, ensureDir } from './lib/common.mjs';

const argv = process.argv.slice(2);
ensureDir(CARDS_OUT_DIR);

const all = fs.readdirSync(CARDS_DIR).filter((f) => f.endsWith('.html'));
const targets = argv.includes('--all') ? all : argv.filter((a) => a.endsWith('.html'));

if (!targets.length) {
  console.error(`usage: node scripts/render-card.mjs <card.html> [...] | --all\navailable: ${all.join(', ')}`);
  process.exit(1);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  for (const name of targets) {
    const src = `${CARDS_DIR}/${name}`;
    if (!fs.existsSync(src)) { console.error(`⚠ not found: ${src}`); continue; }
    await page.goto(`file:///${src.replace(/\\/g, '/')}`);
    await page.waitForTimeout(150); // let @import fonts settle
    const out = `${CARDS_OUT_DIR}/${name.replace(/\.html$/, '.png')}`;
    await page.screenshot({ path: out, omitBackground: true });
    console.log(`✓ ${name} -> ${out}`);
  }
} finally {
  await browser.close();
}
