/*
 * READABILITY + LAYOUT QA for a 16:9 long-form rig-v2 episode (1920x1080, final layout).
 *
 *   node rig-v2/scripts/qa-long.mjs --video phone-02-long [--step 0.25]
 *
 * Steps the page (render mode, 1x, no motion blur) through the whole timeline and, at each
 * step, measures every visible DOM text run (effective opacity >= 0.5):
 *   - size     key callouts must be >= 36 px (honesty / source labels and the clock's
 *              "Timings illustrative" are secondary labels: reported separately, >= 28 px)
 *   - safe     nothing key right of x = 1824 (right 5 %) or below y = 950 (bottom 12 %)
 *   - calm     no overlay text at all in the final 20 s (end screen)
 * Writes out/<id>/qa-long.json and prints a summary (violations grouped by text).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { ROOT, ensureDir, loadConfig } from '../../scripts/lib/common.mjs';
import { startServer } from '../../scripts/lib/server.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const VIDEO = arg('--video', 'phone-02-long');
const STEP = parseFloat(arg('--step', '0.25'));
const CONFIG = loadConfig(join(ROOT, 'config', `${VIDEO}.js`));
const W = CONFIG.render.width, H = CONFIG.render.height;
const SAFE_X = Math.round(W * 0.95), SAFE_Y = Math.round(H * (1 - 0.12));

const srv = await startServer();
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new', '--force-color-profile=srgb'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.setDefaultTimeout(300000);
await page.goto(`${srv.url}/rig-v2/index-v2.html?mode=render&video=${VIDEO}&ss=1&mb=0`, { waitUntil: 'load' });
await page.waitForFunction(() => !!window.SR2_ready);
const meta = await page.evaluate(() => window.SR2_ready);

const issues = new Map(), sizes = { key: Infinity, secondary: Infinity };
let lastText = -1;
const add = (kind, text, t, info) => {
  const k = kind + ' | ' + text;
  const e = issues.get(k) || { kind, text, from: t, to: t, info };
  e.to = t; issues.set(k, e);
};
for (let t = 0; t <= meta.duration; t += STEP) {
  const runs = await page.evaluate((tt) => {
    window.SR2_seek(tt);
    const out = [];
    const ui = document.getElementById('ui');
    const walker = document.createTreeWalker(ui, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const s = n.textContent.trim(); if (!s) continue;
      const el = n.parentElement;
      let op = 1; for (let e = el; e && e !== ui; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
      if (op < 0.5) continue;
      const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
      if (b.width < 1) continue;
      // secondary labels: honesty / source slots and the clock caption (font <= 28 px by series style)
      const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
      // scale applied by transforms (pop-ins): measure rendered glyph height instead of the CSS size
      const scale = b.height / (parseFloat(cs.lineHeight) || fs * 1.15);
      out.push({ s, fs, eff: fs * Math.min(1, scale || 1), x0: b.left, x1: b.right, y0: b.top, y1: b.bottom });
    }
    return out;
  }, t);
  if (runs.length) lastText = t;
  for (const r of runs) {
    const secondary = r.fs <= 28;
    sizes[secondary ? 'secondary' : 'key'] = Math.min(sizes[secondary ? 'secondary' : 'key'], r.fs);
    if (!secondary && r.fs < 36) add('size<36', r.s, t, `${r.fs}px`);
    if (secondary && r.fs < 28) add('label<28', r.s, t, `${r.fs}px`);
    if (r.x1 > SAFE_X + 0.5) add(secondary ? 'right5%(label)' : 'right5%', r.s, t, `x1=${Math.round(r.x1)}`);
    if (r.y1 > SAFE_Y + 0.5) add(secondary ? 'bottom12%(label)' : 'bottom12%', r.s, t, `y1=${Math.round(r.y1)}`);
    if (t > meta.duration - 20) add('final20s', r.s, t, '');
  }
}
await browser.close(); await srv.close();
const list = [...issues.values()].map((e) => ({ ...e, from: +e.from.toFixed(2), to: +e.to.toFixed(2) }));
const res = { video: VIDEO, step: STEP, safe: { x: SAFE_X, y: SAFE_Y }, minKeyPx: sizes.key, minSecondaryPx: sizes.secondary, lastTextAt: +lastText.toFixed(2), duration: meta.duration, calmFrom: +(meta.duration - 20).toFixed(2), issues: list };
fs.writeFileSync(join(ensureDir(join(ROOT, 'out', VIDEO)), 'qa-long.json'), JSON.stringify(res, null, 2));
console.log(`[qa-long] min key text ${sizes.key}px, min secondary label ${sizes.secondary}px; last overlay text at ${res.lastTextAt}s (calm window from ${res.calmFrom}s)`);
for (const e of list) console.log(`  ${e.kind.padEnd(18)} ${e.from}-${e.to}s  ${e.info}  "${e.text.slice(0, 60)}"`);
console.log(`[qa-long] ${list.length} issue groups`);
