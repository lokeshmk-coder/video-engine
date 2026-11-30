/*
 * Doodle pipeline: readability QA over every frame (no screenshots; the engine records each text it draws).
 *   - every text >= 28 px (effective size after transforms)
 *   - nothing key outside the Shorts safe zones (top UI, bottom 22 %, right rail); slide transitions excluded
 *   - captions <= 2 lines, each chunk on screen >= 0.8 s
 *   - every label on screen >= 0.8 s (decorative marks like "!" / "?" / "z" are exempt from zone + duration)
 *
 *   node paper/scripts/qa.mjs [--episode hidden-n01]  -> out/<episode>/qa-text.json
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '../../tools/lib/common.mjs';
import { ROOT, ensureDir } from '../../tools/lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const EP = arg('--episode', 'hidden-n01');
const MIN_PX = 28, MIN_S = 0.8;
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await (await browser.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
await page.goto(pathToFileURL(join(ROOT, 'paper', 'index.html')).href + `?ep=${EP}`);
await page.evaluate(() => window.DOODLE_READY);
const data = await page.evaluate(() => {
  const out = [], n = DOODLE.frames();
  for (let f = 0; f < n; f++) { const r = DOODLE.renderFrame(f); out.push({ f, scene: r.scene, tr: r.transition, cap: r.cap, labels: r.labels.filter((l) => l.alpha > 0.5) }); }
  return { frames: out, safe: DOODLE.SAFE, fps: DOODLE.FPS, caps: DOODLE.episode.captions.map((c) => ({ text: c.text, t0: c.t0, t1: c.t1 })) };
});
await browser.close();

const { frames, safe, fps } = data, issues = [];
let minSize = Infinity, minText = '', maxCapLines = 0;
const capZone = (l, fr) => { const [x0, y0, x1, y1] = l.bbox; if (y0 < safe.top || x0 < safe.left || x1 > safe.right || y1 > safe.railY) flag('zone', 'cap' + l.text + fr.cap?.index, `caption word "${l.text}" outside the caption zone: bbox ${l.bbox} (f${fr.f})`); };
const runs = new Map();           // label id -> { first, last, frames }
const seenIssue = new Set();
const flag = (kind, key, msg) => { if (!seenIssue.has(kind + key)) { seenIssue.add(kind + key); issues.push({ kind, msg }); } };
// settled size of each label = its median size (pop-ins and stamp slams pass through other sizes)
const sizes = new Map();
for (const fr of frames) for (const l of fr.labels) { const k = fr.scene + '|' + (l.cap ? 'cap|' : '') + l.id; if (!sizes.has(k)) sizes.set(k, []); sizes.get(k).push(l.size); }
const settled = new Map([...sizes].map(([k, v]) => [k, v.sort((a, b) => a - b)[Math.floor(v.length / 2)]]));
for (const fr of frames) {
  if (fr.cap) { maxCapLines = Math.max(maxCapLines, fr.cap.lines); if (fr.cap.lines > 2) flag('caption-lines', fr.cap.text, `caption > 2 lines: "${fr.cap.text}"`); }
  for (const l of fr.labels) {
    const key = fr.scene + '|' + (l.cap ? 'cap|' : '') + l.id, st = settled.get(key);
    if (st < minSize) { minSize = st; minText = l.text; }
    if (st < MIN_PX) flag('size', key, `"${l.text}" ${st}px < ${MIN_PX}px (${fr.scene})`);
    if (l.deco) continue;
    if (Math.abs(l.size - st) > st * 0.06) continue;      // still animating in
    if (l.cap) { capZone(l, fr); continue; }
    const r = runs.get(key) || { text: l.text, scene: fr.scene, n: 0, first: fr.f };
    r.n++; r.last = fr.f; runs.set(key, r);
    if (fr.tr) continue;
    const [x0, y0, x1, y1] = l.bbox;
    if (y0 < safe.top || y1 > safe.bottom || x0 < safe.left || x1 > safe.right || (x1 > safe.railX && y1 > safe.railY))
      flag('zone', key, `"${l.text}" outside safe zone: bbox ${l.bbox} (f${fr.f}, ${fr.scene})`);
  }
}
for (const [key, r] of runs) if (r.n / fps < MIN_S) flag('duration', key, `"${r.text}" on screen ${(r.n / fps).toFixed(2)} s < ${MIN_S} s (${r.scene}, f${r.first})`);
const capDur = data.caps.map((c) => ({ text: c.text, s: +(c.t1 - c.t0).toFixed(2) }));
for (const c of capDur) if (c.s < MIN_S) flag('caption-duration', c.text, `caption "${c.text}" ${c.s} s < ${MIN_S} s`);
const report = { episode: EP, frames: frames.length, minTextPx: minSize, minText, maxCaptionLines: maxCapLines, shortestCaption: capDur.slice().sort((a, b) => a.s - b.s)[0], labels: runs.size, captions: capDur.length, safe, issues, ok: issues.length === 0 };
const out = join(ensureDir(join(ROOT, 'out', EP)), 'qa-text.json');
fs.writeFileSync(out, JSON.stringify(report, null, 1));
console.log(`[qa] ${frames.length} frames, ${runs.size} labels, ${capDur.length} captions; min text ${minSize}px ("${minText}"); max caption lines ${maxCapLines}; shortest caption ${report.shortestCaption.s} s`);
for (const i of issues) console.log(`  ✖ ${i.kind}: ${i.msg}`);
console.log(issues.length ? `[qa] ${issues.length} issue(s)` : '[qa] PASS');
process.exitCode = issues.length ? 2 : 0;
