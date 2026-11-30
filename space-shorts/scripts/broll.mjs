/*
 * B-roll cutaway compositor — GENERIC, reusable across every segment.
 *
 * Splices a real-footage clip (e.g. a NASA/SVS visualization) into an
 * already-rendered segment's PNG frame sequence for a given timerange, then
 * re-burns that segment's OWN captions on top of the inserted frames so the
 * caption track stays continuous and beat-synced across the cut.
 *
 *   SR_VIDEO=<id> node scripts/broll.mjs --clip <file> --at <sec> --dur <sec>
 *                                        [--clip-start <sec>] [--dry-run]
 *
 *   --clip        real-footage video file (LOCAL path; downloaded yourself)
 *   --at          start of the cutaway on the SEGMENT timeline, seconds
 *   --dur         cutaway length, seconds
 *   --clip-start  offset into the source clip to start from (default 0)
 *   --dry-run     print what would happen, touch nothing
 *
 * What it does, in order:
 *   1. Reads config/<id>.js + config/<id>.timing.json (fps, W/H, duration,
 *      and the EXACT caption cues via CONFIG.captions.cues(timing.beats) —
 *      the same call the rig made, so styling/among/filtering all match).
 *   2. ffmpeg-extracts the clip's frames for the range:
 *        -an  (audio stripped — the VO track is the only audio, ever)
 *        fps=<segment fps>                 (29.97 -> 30 etc.)
 *        scale=W:H:force_original_aspect_ratio=increase,crop=W:H
 *                                          (center-crop COVER, no pillarbox)
 *   3. For each frame i in [round(at*fps) .. round((at+dur)*fps)-1]:
 *        composites b-roll frame k under a re-render of rig/captions.js at
 *        t = i/fps, and OVERWRITES frames/<id>/f<i>.png.
 *   Frames outside the range are untouched (they already carry their burned
 *   captions from capture.mjs). The seams are plain hard cuts — no frame is
 *   duplicated or skipped.
 *
 * Pipeline order:  npm run capture  ->  node scripts/broll.mjs ...  ->  npm run mux
 * Re-running capture.mjs regenerates the frames and REVERTS this splice —
 * re-run broll.mjs afterwards. This script imports nothing from capture.mjs
 * or mux.mjs and modifies no rig file (it only *reads* rig/captions.js).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import {
  ROOT, FFMPEG, FFPROBE, FRAMES_DIR, TIMING_FILE, CONFIG_ID,
  loadConfig, ensureDir, sh,
} from './lib/common.mjs';
import { startServer } from './lib/server.mjs';

// ---- args ----------------------------------------------------------------
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);

const CLIP = arg('--clip');
const AT = parseFloat(arg('--at', 'NaN'));
const DUR = parseFloat(arg('--dur', 'NaN'));
const CLIP_START = parseFloat(arg('--clip-start', '0'));
const DRY = has('--dry-run');

if (!CLIP || Number.isNaN(AT) || Number.isNaN(DUR)) {
  console.error('Usage: SR_VIDEO=<id> node scripts/broll.mjs --clip <file> --at <sec> --dur <sec> [--clip-start <sec>] [--dry-run]');
  process.exit(1);
}
if (!fs.existsSync(CLIP)) { console.error(`clip not found: ${CLIP}`); process.exit(1); }

// ---- config + timing ---------------------------------------------------
const CONFIG = loadConfig();
let timing;
try { timing = JSON.parse(fs.readFileSync(TIMING_FILE, 'utf8')); }
catch { console.error(`No timing.json for "${CONFIG_ID}" — run \`npm run tts\` first.`); process.exit(1); }

const FPS = timing.fps || CONFIG.render.fps;
const W = CONFIG.render.width;
const H = CONFIG.render.height;
const DURATION = timing.duration;

if (AT < 0 || AT + DUR > DURATION + 1e-6) {
  console.error(`cutaway [${AT.toFixed(2)}..${(AT + DUR).toFixed(2)}]s is outside the segment [0..${DURATION.toFixed(2)}]s`);
  process.exit(1);
}

const startFrame = Math.round(AT * FPS);
const endFrame = Math.round((AT + DUR) * FPS); // exclusive
const count = endFrame - startFrame;
if (count < 1) { console.error('cutaway rounds to zero frames'); process.exit(1); }

// exact caption cues the rig used
const cues = (typeof CONFIG.captions.cues === 'function'
  ? CONFIG.captions.cues(timing.beats)
  : CONFIG.captions.cues) || [];
const capOpts = CONFIG.captions.opts || {};
const cuesInRange = cues.filter((c) => c.end > AT && c.start < AT + DUR);

// ---- probe the clip ---------------------------------------------------
function probe(streamSpec, entries) {
  const r = sh(FFPROBE, ['-v', 'error', '-select_streams', streamSpec,
    '-show_entries', entries, '-of', 'default=nw=1', CLIP]);
  return r.stdout.trim();
}
const vInfo = probe('v:0', 'stream=width,height,r_frame_rate,duration');
const aInfo = probe('a', 'stream=codec_name');
const clipDur = parseFloat((sh(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration',
  '-of', 'default=nw=1:nk=1', CLIP]).stdout || '0').trim()) || 0;

console.log(`[broll] segment ${CONFIG_ID}  ${W}x${H} @ ${FPS}fps  duration ${DURATION.toFixed(2)}s`);
console.log(`[broll] clip ${CLIP}`);
console.log(`        ${vInfo.replace(/\n/g, '  ')}  | audio: ${aInfo ? aInfo.replace(/\n/g, ',') : '(none)'}  | dur ${clipDur.toFixed(2)}s`);
console.log(`[broll] cutaway: t ${AT.toFixed(2)}..${(AT + DUR).toFixed(2)}s  ->  frames ${startFrame}..${endFrame - 1}  (${count} frames)`);
console.log(`[broll] clip source window: ${CLIP_START.toFixed(2)}..${(CLIP_START + DUR).toFixed(2)}s`);
if (CLIP_START + DUR > clipDur + 1e-3) {
  console.error(`        ✖ clip is only ${clipDur.toFixed(2)}s — not enough footage from --clip-start ${CLIP_START}`);
  process.exit(1);
}
console.log(`[broll] captions burned onto the cutaway (rig/captions.js, verbatim):`);
if (!cuesInRange.length) console.log(`          (none overlap this range)`);
for (const c of cuesInRange) {
  console.log(`          "${c.text.slice(0, 60)}${c.text.length > 60 ? '…' : ''}"  ${c.start.toFixed(2)}..${c.end.toFixed(2)}s`);
}
console.log(`[broll] seam frames to inspect: ${startFrame - 1} | ${startFrame}  …  ${endFrame - 1} | ${endFrame}`);

if (DRY) { console.log('[broll] --dry-run: nothing written.'); process.exit(0); }

if (!fs.existsSync(join(FRAMES_DIR, `f${String(startFrame).padStart(6, '0')}.png`))) {
  console.error(`[broll] frames/${CONFIG_ID}/ is missing f${String(startFrame).padStart(6, '0')}.png — run \`npm run capture\` first.`);
  process.exit(1);
}

// ---- 1. extract cover-cropped, audio-stripped, fps-matched b-roll frames ----
// Kept UNDER the project root (not os.tmpdir) so lib/server.mjs can serve
// them to the caption page over http — much lighter than data: URIs, which
// stalled Playwright screenshots on longer ranges.
const tmp = ensureDir(join(FRAMES_DIR, '.broll_src'));
for (const f of fs.readdirSync(tmp)) if (f.endsWith('.png')) fs.unlinkSync(join(tmp, f));

sh(FFMPEG, [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-ss', String(CLIP_START), '-i', CLIP,
  '-an',
  '-vf', `fps=${FPS},scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1`,
  '-frames:v', String(count),
  '-start_number', '0',
  join(tmp, 'b_%06d.png'),
]);
const got = fs.readdirSync(tmp).filter((f) => /^b_\d+\.png$/.test(f)).length;
if (got < count) {
  console.error(`[broll] ffmpeg produced ${got}/${count} b-roll frames — clip too short for this range.`);
  process.exit(1);
}
console.log(`[broll] extracted ${got} b-roll frames -> ${tmp.replace(ROOT, '.')}`);

// ---- 2. caption re-render page (reuses rig/captions.js unchanged) ----
const captionsSrc = fs.readFileSync(join(ROOT, 'rig', 'captions.js'), 'utf8');
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;padding:0;width:${W}px;height:${H}px;overflow:hidden;background:#000;}
  #bg{position:absolute;inset:0;width:${W}px;height:${H}px;object-fit:cover;display:block;}
  #ui{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}
</style></head><body>
  <img id="bg" />
  <div id="ui"></div>
  <script>window.SR = {};</script>
  <script>${captionsSrc}</script>
  <script>
    window.__caps = new window.SR.Captions(
      document.getElementById('ui'),
      ${JSON.stringify(cues)},
      ${JSON.stringify(capOpts)}
    );
  </script>
</body></html>`;

const srv = await startServer();
const SRC_BASE = `${srv.url}/${join('frames', CONFIG_ID, '.broll_src').replace(/\\/g, '/')}`;
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--disable-lcd-text', '--force-color-profile=srgb'],
});

// Fresh page + mounted rig/captions.js. Recreated periodically so a long
// range doesn't accumulate renderer memory and stall a screenshot.
async function freshPage() {
  const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('  [pageerror]', e.message));
  p.setDefaultTimeout(120000);
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts && document.fonts.ready);
  return p;
}

// ---- 3. composite + overwrite the in-range frames ----
const PAGE_EVERY = 40;
let page = await freshPage();
let n = 0;
for (let k = 0; k < count; k++) {
  const i = startFrame + k;
  const t = i / FPS;
  const src = `${SRC_BASE}/b_${String(k).padStart(6, '0')}.png`;
  const outPath = join(FRAMES_DIR, `f${String(i).padStart(6, '0')}.png`);

  let done = false;
  for (let attempt = 1; attempt <= 3 && !done; attempt++) {
    try {
      await page.evaluate(async ({ s, tt }) => {
        const img = document.getElementById('bg');
        img.src = s;
        await img.decode().catch(() => {});
        window.__caps.update(tt);
      }, { s: src, tt: t });
      await page.screenshot({ path: outPath, clip: { x: 0, y: 0, width: W, height: H }, timeout: 120000 });
      done = true;
    } catch (e) {
      console.log(`\n  [broll] frame ${i} attempt ${attempt} failed: ${e.message.split('\n')[0]} — retrying with a fresh page`);
      try { await page.close(); } catch {}
      page = await freshPage();
    }
  }
  if (!done) { console.error(`\n[broll] frame ${i} failed after 3 attempts — aborting.`); await browser.close(); await srv.close(); process.exit(1); }

  n++;
  if (n === 1 || n % 20 === 0 || n === count) process.stdout.write(`\r  ${n}/${count} frames composited   `);
  if (n % PAGE_EVERY === 0 && n < count) { try { await page.close(); } catch {}; page = await freshPage(); }
}
process.stdout.write('\n');
await browser.close();
await srv.close();
for (const f of fs.readdirSync(tmp)) if (f.endsWith('.png')) fs.unlinkSync(join(tmp, f));
try { fs.rmdirSync(tmp); } catch {}

console.log(`[broll] done — replaced frames ${startFrame}..${endFrame - 1} in frames/${CONFIG_ID}/`);
console.log(`[broll] next: \`SR_VIDEO=${CONFIG_ID} npm run mux\`  (re-run capture to revert)`);
