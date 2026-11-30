/*
 * Render a caption/graphic card (HTML/CSS in ../captions/cards/*.html) to
 * a transparent 1920x1080 PNG via Playwright, for compositing over
 * footage in caption-still.mjs / assemble.mjs. (Reformatted from
 * 1080x1920 vertical to 1920x1080 landscape — see script.md.)
 *
 * Cards are plain static HTML — no rig/DOM-update-per-frame machinery
 * needed like the Space pipeline's captions.js, since these are single
 * static overlays, not per-frame kinetic captions.
 *
 *   node scripts/render-card.mjs decibel-card.html
 *   node scripts/render-card.mjs --all
 *
 * PARAMETERIZED per-beat text (line-caption.html, currently the only
 * such template): each beat needing line captions carries a
 * `caption.captionLine` string in config/timeline.mjs. This mode injects
 * that text into #caption-text via page.evaluate (not a URL query param —
 * simpler, and file:// + query strings are an unnecessary complication
 * for a value this is only ever set once per render) and saves one PNG
 * per beat, named line-caption-<beatId>.png — NOT the plain
 * line-caption.png that `--all`/a bare filename would produce (that one
 * keeps the template's placeholder text, useful only for eyeballing the
 * template itself).
 *
 *   node scripts/render-card.mjs --captions   # render all beats' line captions
 */
import fs from 'node:fs';
import { chromium } from 'playwright';
import { CARDS_DIR, CARDS_OUT_DIR, ensureDir, loadTimeline } from './lib/common.mjs';

const argv = process.argv.slice(2);
ensureDir(CARDS_OUT_DIR);

const all = fs.readdirSync(CARDS_DIR).filter((f) => f.endsWith('.html'));
const RENDER_CAPTIONS = argv.includes('--captions');
const targets = argv.includes('--all') ? all : argv.filter((a) => a.endsWith('.html'));

if (!targets.length && !RENDER_CAPTIONS) {
  console.error(`usage: node scripts/render-card.mjs <card.html> [...] | --all | --captions\navailable: ${all.join(', ')}`);
  process.exit(1);
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  for (const name of targets) {
    const src = `${CARDS_DIR}/${name}`;
    if (!fs.existsSync(src)) { console.error(`⚠ not found: ${src}`); continue; }
    await page.goto(`file:///${src.replace(/\\/g, '/')}`);
    await page.waitForTimeout(150); // let @import fonts settle
    const out = `${CARDS_OUT_DIR}/${name.replace(/\.html$/, '.png')}`;
    await page.screenshot({ path: out, omitBackground: true });
    console.log(`✓ ${name} -> ${out}`);
  }

  if (RENDER_CAPTIONS) {
    const { BEATS } = await loadTimeline();
    const template = `${CARDS_DIR}/line-caption.html`;
    const beatsWithCaptions = BEATS.filter((b) => b.caption?.captionLine);
    if (!beatsWithCaptions.length) {
      console.error('no beat in config/timeline.mjs has caption.captionLine set');
    }
    for (const beat of beatsWithCaptions) {
      await page.goto(`file:///${template.replace(/\\/g, '/')}`);
      await page.waitForTimeout(150);
      await page.evaluate((text) => {
        document.getElementById('caption-text').textContent = text;
      }, beat.caption.captionLine);
      const out = `${CARDS_OUT_DIR}/line-caption-${beat.id}.png`;
      await page.screenshot({ path: out, omitBackground: true });
      console.log(`✓ line-caption[${beat.id}] -> ${out}`);
    }
  }
} finally {
  await browser.close();
}
