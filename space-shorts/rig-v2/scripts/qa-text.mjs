/*
 * READABILITY QA for a rig-v2 episode (1080x1920, final layout, 1x, no MB).
 *
 *   node rig-v2/scripts/qa-text.mjs [--video phone-02-upi] [--step 0.25] [--entry index-v2.html]
 *
 * Checks every --step seconds:
 *   1  every visible DOM text element has font-size >= 28 px
 *   2  no visible text in the bottom 22 % (y > 1498) or under the right-side
 *      Shorts rail (x > 930 while 700 < y < 1700)
 *   3  captions: <= 2 lines; every chunk on screen >= 0.8 s; no caption box
 *      overlaps any other visible text box
 *   4  bloom bleed: luminance of what each caption's letters sit on (frame with glyphs
 *      hidden, halo + bed kept) at its midpoint — flags mean > 0.35 or p90 > 0.6
 * Writes out/<id>/qa-text.json and prints a summary. Exit code 1 if anything fails.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import { ROOT, FFMPEG, ensureDir, loadConfig } from '../../scripts/lib/common.mjs';
import { startServer } from '../../scripts/lib/server.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const VIDEO = arg('--video', 'phone-02-upi');
const STEP = parseFloat(arg('--step', '0.25'));
const ENTRY = arg('--entry', 'index-v2.html');
const CONFIG = loadConfig(join(ROOT, 'config', `${VIDEO}.js`));
const tf = join(ROOT, 'config', `${VIDEO}.timing.json`);
const timing = fs.existsSync(tf) ? JSON.parse(fs.readFileSync(tf, 'utf8')) : CONFIG.estimatedTiming;

const srv = await startServer();
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--headless=new', '--force-color-profile=srgb'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.setDefaultTimeout(300000);
await page.goto(`${srv.url}/rig-v2/${ENTRY}?mode=render&video=${VIDEO}&ss=1&mb=0`);
await page.waitForFunction(() => !!window.__rig2);

const res = await page.evaluate(async ({ dur, step }) => {
  const ui = document.getElementById('ui');
  const fails = [];
  const capLines = window.SR2_captionLines();
  const capEls = [...ui.querySelectorAll('div')].filter((d) => d.style.transformOrigin === 'center bottom');
  const textNodes = () => {
    const out = [];
    const walk = (el) => {
      for (const c of el.children) walk(c);
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own) return;
      let o = 1, p = el;
      while (p && p !== ui) { o *= parseFloat(getComputedStyle(p).opacity || '1'); p = p.parentElement; }
      if (o < 0.05) return;
      // the TEXT's own extent (Range rects), not the block element's box
      const rg = document.createRange(); rg.selectNodeContents(el);
      const rs = [...rg.getClientRects()].filter((q) => q.width > 0);
      if (!rs.length) return;
      const r = { left: Math.min(...rs.map((q) => q.left)), top: Math.min(...rs.map((q) => q.top)), right: Math.max(...rs.map((q) => q.right)), bottom: Math.max(...rs.map((q) => q.bottom)) };
      out.push({ el, text: el.textContent.trim().slice(0, 40), size: parseFloat(getComputedStyle(el).fontSize), r: { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }, cap: capEls.some((c) => c.contains(el)) });
    };
    walk(ui);
    return out;
  };
  const over = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const sizes = new Map(), zone = new Map(), overlap = new Map();
  for (let t = 0; t <= dur; t += step) {
    window.SR2_seek(t);
    const nodes = textNodes();
    for (const n of nodes) {
      if (n.size < 28) sizes.set(n.text, Math.min(sizes.get(n.text) || 99, n.size));
      if (n.r.y1 > 1498.5 || (n.r.x1 > 930 && n.r.y1 > 700 && n.r.y0 < 1700)) zone.set(n.text, { t: +t.toFixed(2), r: n.r });
    }
    const caps = nodes.filter((n) => n.cap), rest = nodes.filter((n) => !n.cap);
    for (const c of caps) for (const o of rest) if (over(c.r, o.r)) overlap.set(c.text + ' x ' + o.text, +t.toFixed(2));
  }
  return { sizes: [...sizes], zone: [...zone], overlap: [...overlap], capLines };
}, { dur: timing.duration, step: STEP });

// caption durations + bloom bleed under each caption (UI hidden, canvas pixels)
const cues = await page.evaluate(() => window.__rig2 && null);
const capCues = CONFIG.captions.cues(Object.defineProperty({ ...timing.beats }, '_lines', { value: timing.lines || [] }));
const short = capCues.filter((c) => Math.max(0, c.start) < timing.duration && c.end - Math.max(0, c.start) < 0.8).map((c) => ({ text: c.text, dur: +(c.end - Math.max(0, c.start)).toFixed(2) }));
// bloom bleed: what the white letters actually sit on — glyph fill + stroke made
// transparent (halo + feathered bed kept), screenshot of the text area, luminance
// via ffmpeg. Fails if mean > 0.35 or p90 > 0.6 (white text needs a dark bed).
const bleed = [];
for (const c of capCues) {
  const t = (Math.max(0, c.start) + c.end) / 2;
  if (t >= timing.duration) continue;
  await page.evaluate((tt) => window.SR2_renderFrame(Math.round(tt * 30)), t);   // waits for the compositor
  const box = await page.evaluate((tt) => {
    const el = [...document.querySelectorAll('#ui div')].find((d) => d.style.transformOrigin === 'center bottom' && parseFloat(d.style.opacity) > 0.5);
    if (!el) return null;
    for (const sp of el.querySelectorAll('span')) { sp.dataset.c = sp.style.color; sp.style.color = 'transparent'; }
    el.dataset.st = el.style.webkitTextStroke; el.style.webkitTextStroke = '0px transparent';
    const rg = document.createRange(); rg.selectNodeContents(el);
    const rs = [...rg.getClientRects()].filter((q) => q.width > 0);
    return { x: Math.min(...rs.map((q) => q.left)), y: Math.min(...rs.map((q) => q.top)), w: Math.max(...rs.map((q) => q.right)) - Math.min(...rs.map((q) => q.left)), h: Math.max(...rs.map((q) => q.bottom)) - Math.min(...rs.map((q) => q.top)) };
  }, t);
  if (!box) continue;
  if (process.env.QA_DUMP && Math.abs(t - +process.env.QA_DUMP) < 0.6) fs.writeFileSync(join(ROOT, 'out', 'phone-02', '_dev', 'qa_clip.png'), await page.screenshot({ clip: { x: Math.max(0, box.x - 80), y: Math.max(0, box.y - 60), width: Math.min(1080, box.w + 160), height: box.h + 120 } }));
  const png = await page.screenshot({ clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.min(1080, box.w), height: Math.min(1920 - box.y, box.h) } });
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('#ui div')].find((d) => d.dataset.st !== undefined);
    if (!el) return; for (const sp of el.querySelectorAll('span')) sp.style.color = sp.dataset.c; el.style.webkitTextStroke = el.dataset.st; delete el.dataset.st;
  });
  const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', '-', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { input: png, maxBuffer: 1 << 28 });
  const L = [...r.stdout].map((v) => v / 255).sort((p, q) => p - q);
  if (process.env.QA_DUMP && Math.abs(t - +process.env.QA_DUMP) < 0.6) { fs.writeFileSync(join(ROOT, 'out', 'phone-02', '_dev', 'qa_clip2.png'), png); console.error('DBG', JSON.stringify(box), L.length, png.length); }
  bleed.push({ text: c.text, t: +t.toFixed(2), mean: +(L.reduce((p, q) => p + q, 0) / L.length).toFixed(3), p90: +L[Math.floor(L.length * 0.9)].toFixed(3) });
}
await browser.close(); await srv.close();

const capFail = res.capLines.map((n, i) => ({ n, i })).filter((x) => x.n > 2);
const bleedFail = bleed.filter((b) => b.mean > 0.35 || b.p90 > 0.6);
const report = {
  video: VIDEO, timing: fs.existsSync(tf) ? 'frozen' : 'estimated', step: STEP,
  textUnder28px: res.sizes, inSafeZones: res.zone, captionOverlaps: res.overlap,
  captionsOver2Lines: capFail, captionsUnder0_8s: short,
  bloomBleed: { worst: bleed.slice().sort((a, b) => b.mean - a.mean).slice(0, 6), failing: bleedFail },
};
report.pass = !res.sizes.length && !res.zone.length && !res.overlap.length && !capFail.length && !short.length && !bleedFail.length;
const out = ensureDir(join(ROOT, 'out', VIDEO.replace('phone-02-upi', 'phone-02').replace('phone-03-otp', 'phone-03').replace('phone-04-fastag', 'phone-04').replace('hidden-01-atm', 'hidden-01')));
fs.writeFileSync(join(out, 'qa-text.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1).slice(0, 6000));
process.exitCode = report.pass ? 0 : 1;
