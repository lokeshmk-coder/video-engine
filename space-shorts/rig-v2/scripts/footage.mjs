/*
 * HYBRID FOOTAGE for rig v2: search, review, download, conform, credit.
 * Search / download / credits adapted (copied) from music-videos/002-first-light/
 * scripts/fetch-footage.mjs, conform from its scripts/plates.mjs; nothing is
 * imported across the two projects. Pexels + Pixabay VIDEO / PHOTO only (never
 * Pixabay music, never AI-generated imagery). Keys: PEXELS_API_KEY /
 * PIXABAY_API_KEY in space-shorts/.env (git-ignored; never printed).
 *
 *   node rig-v2/scripts/footage.mjs search --ep phone-03 --shot A "phone notification" [--source both|pexels|pixabay]
 *        [--n 15] [--orient portrait|landscape|any] [--photos] [--page 1]
 *       -> assets/footage/<ep>/_candidates/<shot>/<slug>.jpg  (raw sheet: every hit, one mid frame, keyed)
 *          + _candidates/index.json (every candidate seen, with the query that found it)
 *   node rig-v2/scripts/footage.mjs sheet --ep phone-03 --shot A --title "..." key1 key2 ...  [--out dir]
 *       -> out/<ep>/footage_review/<shot>.png  ranked review sheet (3 frames per pick; rank, ID,
 *          resolution, duration, fps, author)
 *   node rig-v2/scripts/footage.mjs get --ep phone-03 --shot A pexels:123 [...]
 *       -> assets/footage/<ep>/<source>-<id>.<mp4|jpg> + <source>-<id>.json sidecar (source URL,
 *          author, licence, resolution, fps, duration, search query, sha256)
 *   node rig-v2/scripts/footage.mjs conform --video <config id> [--only A1,B2] [--preview 0.5]
 *       -> assets/footage/<ep>/conformed/<name>/f%05d.jpg (+ meta.json): every clip in
 *          CONFIG.footage.clips trimmed, cover-scaled + cropped to the target frame (9:16 or 16:9)
 *          x oversample, conformed to the render fps, graded (rig-v2/ui/footage-grade.js), JPEG q2
 *          4:4:4. Photos -> one graded still (Ken Burns runs in the rig). Cached by input hash.
 *   node rig-v2/scripts/footage.mjs credits --ep phone-03 --video <config id> [...]
 *       -> rewrites the "Footage" section of assets/<ep>/CREDITS.md from the sidecars of every
 *          clip those configs conform
 *
 * API responses + thumbnails are cached under assets/footage/<ep>/_candidates/ (git-ignored), so
 * re-running a search costs nothing. Raw downloads and conformed frames are git-ignored too; the
 * sidecar JSONs are committed so every clip can be re-downloaded.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { ROOT, FFMPEG, loadConfig, ensureDir } from '../../scripts/lib/common.mjs';
import { FOOTAGE_GRADES } from '../ui/footage-grade.js';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const cmd = argv[0];
const VALUED = new Set(['--ep', '--shot', '--source', '--n', '--orient', '--page', '--title', '--out', '--video', '--only', '--preview', '--query']);
const positional = () => argv.slice(1).filter((a, i, all) => !a.startsWith('--') && !VALUED.has(all[i - 1]));

const env = Object.fromEntries(fs.readFileSync(join(ROOT, '.env'), 'utf8').split(/\r?\n/)
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const epDir = (ep) => join(ROOT, 'assets', 'footage', ep);
const candDir = (ep) => join(epDir(ep), '_candidates');
const FONT = "C\\:/Windows/Fonts/arialbd.ttf";
const dtx = (s) => String(s).replace(/[\\':,%;\[\]=]/g, ' ').replace(/\s+/g, ' ').trim();   // drawtext-safe

function readJson(f, d) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } }

async function cachedJson(ep, url, headers) {
  const f = join(ensureDir(join(candDir(ep), 'search')), sha(url).slice(0, 16) + '.json');
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${r.status} ${r.statusText} for ${url.replace(/key=[^&]+/, 'key=…')}`);
  const j = await r.json();
  fs.writeFileSync(f, JSON.stringify(j));
  return j;
}
async function download(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return file;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} downloading ${url}`);
  const tmp = file + '.part';
  fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer()));
  fs.renameSync(tmp, file);
  return file;
}
function ff(args, opts = {}) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...args], { encoding: 'utf8', maxBuffer: 1 << 26, ...opts });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${(r.stderr || '').slice(-1200)}`);
  return r;
}

// ---- normalised candidate records ------------------------------------------
function fromPexelsVideo(v) {
  const files = v.video_files.filter((f) => f.file_type === 'video/mp4' && f.width && Math.max(f.width, f.height) <= 4096)
    .sort((a, b) => b.width * b.height - a.width * a.height);
  const pics = (v.video_pictures || []).map((p) => p.picture);
  const pick = pics.length ? [pics[Math.floor(pics.length * 0.1)], pics[Math.floor(pics.length / 2)], pics[Math.floor(pics.length * 0.9)]] : [v.image];
  return {
    key: `pexels:${v.id}`, source: 'pexels', kind: 'video', id: v.id, page: v.url, duration: v.duration,
    width: v.width, height: v.height, fps: files[0] && files[0].fps ? +(+files[0].fps).toFixed(3) : null,
    author: v.user?.name, authorUrl: v.user?.url, thumbs: pick,
    best: files[0] && { url: files[0].link, width: files[0].width, height: files[0].height, fps: files[0].fps },
    licence: 'Pexels License', licenceUrl: 'https://www.pexels.com/license/',
  };
}
function fromPixabayVideo(h) {
  const order = ['large', 'medium', 'small', 'tiny'];
  const f = order.map((k) => h.videos[k]).find((x) => x && x.url && x.width);
  const th = order.map((k) => h.videos[k] && h.videos[k].thumbnail).find(Boolean);
  return {
    key: `pixabay:${h.id}`, source: 'pixabay', kind: 'video', id: h.id, page: h.pageURL, duration: h.duration,
    width: f?.width, height: f?.height, fps: null, author: h.user, authorUrl: `https://pixabay.com/users/${h.user}-${h.user_id}/`,
    thumbs: [th].filter(Boolean), tags: h.tags,
    best: f && { url: f.url, width: f.width, height: f.height },
    licence: 'Pixabay Content License', licenceUrl: 'https://pixabay.com/service/license-summary/',
  };
}
function fromPexelsPhoto(p) {
  return {
    key: `pexels-photo:${p.id}`, source: 'pexels', kind: 'photo', id: p.id, page: p.url, duration: 0,
    width: p.width, height: p.height, author: p.photographer, authorUrl: p.photographer_url,
    thumbs: [p.src.large || p.src.medium], alt: p.alt, best: { url: p.src.original, width: p.width, height: p.height },
    licence: 'Pexels License', licenceUrl: 'https://www.pexels.com/license/',
  };
}
function fromPixabayPhoto(h) {
  return {
    key: `pixabay-photo:${h.id}`, source: 'pixabay', kind: 'photo', id: h.id, page: h.pageURL, duration: 0,
    width: h.imageWidth, height: h.imageHeight, author: h.user, authorUrl: `https://pixabay.com/users/${h.user}-${h.user_id}/`,
    thumbs: [h.webformatURL], tags: h.tags, best: { url: h.largeImageURL, width: h.imageWidth, height: h.imageHeight },
    licence: 'Pixabay Content License', licenceUrl: 'https://pixabay.com/service/license-summary/',
  };
}

async function thumbFiles(ep, c, max) {
  const out = [];
  for (const [k, u] of c.thumbs.slice(0, max).entries()) {
    try { out.push(await download(u, join(ensureDir(join(candDir(ep), 'thumbs')), `${c.key.replace(':', '-')}-${k}.jpg`))); }
    catch (e) { console.warn(`  thumb ${c.key}: ${e.message}`); }
  }
  return out;
}

// ---- search: raw keyed sheet for review ---------------------------------------
async function search(ep, shot, q) {
  const src = arg('--source', 'both'), n = parseInt(arg('--n', '15'), 10), page = arg('--page', '1');
  const orient = arg('--orient', 'portrait'), photos = has('--photos');
  const out = [];
  if (src !== 'pixabay') {
    const o = orient === 'any' ? '' : `&orientation=${orient}`;
    const url = photos ? `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}${o}&per_page=${n}&page=${page}`
      : `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}${o}&per_page=${n}&page=${page}`;
    const j = await cachedJson(ep, url, { Authorization: env.PEXELS_API_KEY });
    out.push(...(photos ? j.photos.map(fromPexelsPhoto) : j.videos.map(fromPexelsVideo)));
  }
  if (src !== 'pexels') {
    const o = orient === 'portrait' ? '&orientation=vertical' : orient === 'landscape' ? '&orientation=horizontal' : '';
    const url = photos ? `https://pixabay.com/api/?key=${env.PIXABAY_API_KEY}&q=${encodeURIComponent(q)}&image_type=photo${o}&per_page=${Math.max(3, n)}&page=${page}&safesearch=true`
      : `https://pixabay.com/api/videos/?key=${env.PIXABAY_API_KEY}&q=${encodeURIComponent(q)}&video_type=film&per_page=${Math.max(3, n)}&page=${page}&safesearch=true`;
    const j = await cachedJson(ep, url);
    out.push(...j.hits.map(photos ? fromPixabayPhoto : fromPixabayVideo));
  }
  // no AI-generated imagery (PRODUCTION_STANDARDS): Pixabay tags such uploads; drop them outright
  const AI = /\bai[- ]generated\b|\bai[- ]art\b|\bgenerative ai\b|\bmidjourney\b|\bstable diffusion\b|\bdall-?e\b/i;
  for (let i = out.length - 1; i >= 0; i--) {
    if (AI.test(`${out[i].tags || ''} ${out[i].alt || ''}`)) { console.log(`  [skip] ${out[i].key}: tagged AI-generated`); out.splice(i, 1); }
  }
  const idxFile = join(ensureDir(candDir(ep)), 'index.json');
  const idx = readJson(idxFile, {});
  for (const c of out) {
    const prev = idx[c.key];
    idx[c.key] = { ...c, queries: [...new Set([...(prev?.queries || []), `${shot}: ${q}`])] };
  }
  fs.writeFileSync(idxFile, JSON.stringify(idx, null, 1));

  // raw sheet: 6 columns of 9:16 cells, one mid frame each, keyed "n source:id WxH Ns"
  const CW = 200, CH = 356, LH = 34, COLS = 6;
  const cells = [];
  for (const c of out) {
    const files = await thumbFiles(ep, c, c.kind === 'video' && c.source === 'pexels' ? 3 : 1);
    if (files.length) cells.push({ c, f: files[Math.floor(files.length / 2)] });
  }
  if (!cells.length) { console.log('no results'); return; }
  const slug = `${shot}-` + q.toLowerCase().replace(/[^a-z0-9]+/g, '-') + (src === 'both' ? '' : `-${src}`) + (photos ? '-photos' : '') + (orient !== 'portrait' ? `-${orient}` : '') + (page !== '1' ? `-p${page}` : '');
  const sheet = join(ensureDir(join(candDir(ep), shot)), `${slug}.jpg`);
  tileSheet(sheet, cells.map(({ c, f }, i) => ({ files: [f], label: `${i + 1} ${c.key} ${c.width}x${c.height}${c.duration ? ' ' + c.duration + 's' : ''}` })), { CW, CH, LH, COLS, perRow: 1, quality: ['-q:v', '4'] });
  cells.forEach(({ c }, i) => console.log(`  ${String(i + 1).padStart(2)} ${c.key.padEnd(22)} ${String(c.duration).padStart(3)}s ${c.width}x${c.height}${c.fps ? ' ' + c.fps + 'fps' : ''}  ${c.author}  ${c.page}${c.tags ? '  [' + c.tags + ']' : ''}${c.alt ? '  [' + c.alt + ']' : ''}`));
  console.log(`[search] ${cells.length} candidates -> ${sheet.replace(ROOT, '.')}`);
}

/**
 * Tile labelled cells. items: [{ files:[...], label }]. Each file is fitted
 * (letterboxed) into a CWxCH cell; a label bar of height LH sits above each
 * item. Rows via hstack, then vstack (ffmpeg 6.0's xstack crashes with many
 * inputs on Windows — see contact-sheet.mjs).
 */
function tileSheet(out, items, { CW, CH, LH, COLS, perRow, quality = [], header = null }) {
  const args = [], parts = [];
  let k = 0;
  const units = [];   // one unit = one item (perRow files side by side + label bar)
  for (const it of items) {
    const ids = [];
    for (let j = 0; j < perRow; j++) {
      const f = it.files[j];
      if (f) { args.push('-i', f); parts.push(`[${k}:v]scale=${CW}:${CH}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${CW}:${CH}:(ow-iw)/2:(oh-ih)/2:color=0x0b1020,setsar=1[c${k}]`); }
      else { args.push('-f', 'lavfi', '-i', `color=c=0x0b1020:s=${CW}x${CH}:d=1`); parts.push(`[${k}:v]setsar=1[c${k}]`); }
      ids.push(`c${k}`); k++;
    }
    units.push({ ids, label: it.label });
  }
  const UW = CW * perRow + 8 * (perRow - 1);
  units.forEach((u, i) => {
    if (u.ids.length > 1) {   // 8 px gutter between an item's frames
      const ins = u.ids.map((id, j) => {
        if (j === u.ids.length - 1) return `[${id}]`;
        parts.push(`[${id}]pad=${CW + 8}:${CH}:0:0:color=0x050914[${id}p]`);
        return `[${id}p]`;
      });
      parts.push(`${ins.join('')}hstack=inputs=${u.ids.length}[h${i}]`);
    } else parts.push(`[${u.ids[0]}]null[h${i}]`);
    const lines = String(u.label).split('\n');
    const dt = lines.map((l, j) => `drawtext=fontfile='${FONT}':text='${dtx(l)}':x=8:y=${6 + j * 20}:fontsize=${j ? 15 : 17}:fontcolor=${j ? '0xd6e0f0' : 'white'}`).join(',');
    parts.push(`[h${i}]pad=${UW}:${CH + LH}:0:${LH}:color=0x050914,${dt},pad=${UW + 12}:${CH + LH + 12}:6:6:color=0x050914[u${i}]`);
  });
  const rows = Math.ceil(units.length / COLS);
  for (let r = 0; r < rows; r++) {
    const ids = [];
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      if (i < units.length) ids.push(`[u${i}]`);
      else { args.push('-f', 'lavfi', '-i', `color=c=0x050914:s=${UW + 12}x${CH + LH + 12}:d=1`); parts.push(`[${k}:v]setsar=1[e${k}]`); ids.push(`[e${k}]`); k++; }
    }
    parts.push(ids.length > 1 ? `${ids.join('')}hstack=inputs=${ids.length}[r${r}]` : `${ids[0]}null[r${r}]`);
  }
  let last = rows > 1 ? Array.from({ length: rows }, (_, r) => `[r${r}]`).join('') + `vstack=inputs=${rows}[g]` : '[r0]null[g]';
  parts.push(last);
  if (header) {
    const hl = header.split('\n');
    parts.push(`[g]pad=iw:ih+${24 + 28 * hl.length}:0:${24 + 28 * hl.length}:color=0x050914,` + hl.map((l, j) => `drawtext=fontfile='${FONT}':text='${dtx(l)}':x=14:y=${12 + 28 * j}:fontsize=${j ? 18 : 24}:fontcolor=${j ? '0xd6e0f0' : '0xFFB627'}`).join(',') + '[o]');
  } else parts.push('[g]null[o]');
  ff([...args, '-filter_complex', parts.join(';'), '-map', '[o]', '-frames:v', '1', ...quality, out]);
}

// ---- ranked review sheet ----------------------------------------------------------
async function sheet(ep, shot, keys) {
  const idx = readJson(join(candDir(ep), 'index.json'), {});
  const items = [];
  for (const [i, key] of keys.entries()) {
    const c = idx[key];
    if (!c) throw new Error(`${key} not in _candidates/index.json — search first`);
    const files = await thumbFiles(ep, c, 3);
    const res = `${c.width}x${c.height}${c.width > c.height ? ' (landscape, crop 9:16)' : ''}`;
    items.push({ files, label: `#${i + 1}  ${c.key}  ${res}\n${c.kind === 'photo' ? 'photo' : `${c.duration} s${c.fps ? ' @ ' + c.fps + ' fps' : ''}`}  ·  ${c.author}` });
  }
  const outDir = ensureDir(join(ROOT, arg('--out', join('out', ep, 'footage_review'))));
  const file = join(outDir, `${shot}.png`);
  tileSheet(file, items, { CW: 240, CH: 427, LH: 52, COLS: 1, perRow: 3, header: `${ep} · shot ${shot}${arg('--title') ? ' — ' + arg('--title') : ''}\nranked picks · frames at 10/50/90 % (Pixabay: 1)` });
  console.log(`[sheet] ${keys.length} picks -> ${file.replace(ROOT, '.')}`);
}

// ---- download + sidecar ---------------------------------------------------------
function probe(file) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-i', file], { encoding: 'utf8' });
  const m = r.stderr.match(/Video: .*?, (\d{2,5})x(\d{2,5})[^\n]*?, ([\d.]+) fps/);
  const d = r.stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return { width: m ? +m[1] : null, height: m ? +m[2] : null, fps: m ? +m[3] : null, duration: d ? +(+d[1] * 3600 + +d[2] * 60 + +d[3]).toFixed(3) : null };
}
async function get(ep, shot, keys) {
  const idx = readJson(join(candDir(ep), 'index.json'), {});
  for (const key of keys) {
    const c = idx[key];
    if (!c) throw new Error(`${key} not in _candidates/index.json — search first`);
    if (!c.best) throw new Error(`${key}: nothing downloadable`);
    const base = `${c.source}${c.kind === 'photo' ? '-photo' : ''}-${c.id}`;
    const file = join(ensureDir(epDir(ep)), `${base}.${c.kind === 'photo' ? 'jpg' : 'mp4'}`);
    console.log(`[get] ${key} ${c.best.width}x${c.best.height} …`);
    await download(c.best.url, file);
    const p = probe(file);
    const side = {
      key, source: c.source, kind: c.kind, id: c.id, sourceUrl: c.page, downloadUrl: c.best.url,
      author: c.author, authorUrl: c.authorUrl, licence: c.licence, licenceUrl: c.licenceUrl,
      width: p.width || c.best.width, height: p.height || c.best.height, fps: c.kind === 'photo' ? null : p.fps,
      duration: c.kind === 'photo' ? null : p.duration, searchQueries: c.queries || [], shot: shot || null,
      file: file.replace(ROOT + '\\', '').replace(ROOT + '/', '').replace(/\\/g, '/'),
      sha256: sha(fs.readFileSync(file)), downloaded: new Date().toISOString().slice(0, 10),
    };
    fs.writeFileSync(join(epDir(ep), `${base}.json`), JSON.stringify(side, null, 2) + '\n');
    console.log(`      -> ${side.file} (${side.width}x${side.height}${side.fps ? ' @ ' + side.fps + ' fps' : ''}${side.duration ? ', ' + side.duration + ' s' : ''})`);
  }
}

// ---- conform ------------------------------------------------------------------------
function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, ['-hide_banner', '-v', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = ''; p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}: ${err.slice(-1200)}`))));
  });
}
const even = (x) => 2 * Math.round(x / 2);
const VERSION = 1;   // bump when the conform chain changes

/**
 * CONFIG.footage = { episode, clips: { <name>: {
 *   src: '<source>-<id>.mp4' | '<source>-photo-<id>.jpg'  (file in assets/footage/<episode>/)
 *   in = 0, dur  (source seconds; video only)   speed = 1  (< 1 = slow motion, frame-blended)
 *   target = [W, H] (default CONFIG.render)     oversample = 1  (plate = target x oversample: zoom headroom)
 *   crop = [cx, cy] 0..1 (where the target window sits in the cover-scaled source; 0.5,0.5 = centre)
 *   zoom = 1 (extra crop into the source before scaling)   grade = 'navyGold'   q = 2 (JPEG qscale)
 *   pre = '' (ffmpeg filters run BEFORE the grade, e.g. 'eq=gamma=1.3' to lift a very dark night clip)
 *   flip = false (mirror horizontally first, e.g. right-hand-traffic footage used as Indian roads; mask any text it would mirror)
 * } } }
 */
async function conform(video) {
  const CONFIG = loadConfig(join(ROOT, 'config', `${video}.js`));
  const F = CONFIG.footage;
  if (!F || !F.clips) throw new Error(`${video}: no CONFIG.footage.clips`);
  const fps = CONFIG.render.fps || 30;
  const preview = parseFloat(arg('--preview', '1'));
  const only = arg('--only') ? arg('--only').split(',') : null;
  for (const [name, c] of Object.entries(F.clips)) {
    if (only && !only.includes(name)) continue;
    const srcFile = join(epDir(F.episode), c.src);
    if (!fs.existsSync(srcFile)) throw new Error(`${name}: ${c.src} not downloaded (footage.mjs get)`);
    const side = readJson(srcFile.replace(/\.(mp4|jpg)$/, '.json'), {});
    const photo = /\.jpe?g$/i.test(c.src) || side.kind === 'photo';
    const [TW, TH] = c.target || [CONFIG.render.width, CONFIG.render.height];
    const os = (c.oversample || 1) * preview;
    const w = even(TW * os), h = even(TH * os);
    const [cx, cy] = c.crop || [0.5, 0.5];
    const zoom = c.zoom || 1, speed = c.speed || 1;
    const grade = FOOTAGE_GRADES[c.grade || 'navyGold'];
    if (!grade) throw new Error(`${name}: unknown grade ${c.grade}`);
    const n = photo ? 1 : Math.round((c.dur * fps));
    const outDir = join(epDir(F.episode), 'conformed' + (preview !== 1 ? `-p${preview}` : ''), name);
    const pre0 = c.pre ? c.pre + ',' : '';
    const flip0 = c.flip ? 'hflip,' : '';
    const hash = sha(JSON.stringify({ VERSION, flip: !!c.flip, pre: c.pre || '', sha: side.sha256 || fs.statSync(srcFile).size, in: c.in || 0, dur: c.dur, speed, w, h, cx, cy, zoom, grade, q: c.q || 2, fps, n })).slice(0, 16);
    const meta = readJson(join(outDir, 'meta.json'), null);
    const have = fs.existsSync(outDir) ? fs.readdirSync(outDir).filter((f) => f.endsWith('.jpg')).length : 0;
    if (meta && meta.hash === hash && have === n) { console.log(`  ${name} cached (${n} x ${w}x${h})`); continue; }
    fs.rmSync(outDir, { recursive: true, force: true });
    ensureDir(outDir);
    // zoom: crop the central 1/zoom of the source first (around crop), then cover-scale + crop to w x h
    const pre = zoom !== 1 ? `crop=iw/${zoom}:ih/${zoom}:(iw-iw/${zoom})*${cx}:(ih-ih/${zoom})*${cy},` : '';
    const geom = `${flip0}${pre}scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos+accurate_rnd+full_chroma_int,crop=${w}:${h}:(iw-${w})*${cx}:(ih-${h})*${cy}`;
    const t0 = Date.now();
    if (photo) {
      await run(['-i', srcFile, '-vf', `${geom},${pre0}${grade},format=yuvj444p`, '-frames:v', '1', '-q:v', String(c.q || 2), join(outDir, 'f00000.jpg')]);
    } else {
      const srcFps = side.fps || 30;
      const srcLen = (c.dur * speed) + 0.6;
      const retime = speed !== 1 ? `setpts=(PTS-STARTPTS)/${speed},` : 'setpts=PTS-STARTPTS,';
      const rate = speed < 1 || Math.abs(srcFps - fps) > 0.01 ? `framerate=fps=${fps}:interp_start=0:interp_end=255` : `fps=${fps}`;
      if (side.duration && (c.in || 0) + c.dur * speed > side.duration - 0.05) throw new Error(`${name}: needs source to ${((c.in || 0) + c.dur * speed).toFixed(2)} s, clip is ${side.duration} s`);
      await run(['-ss', String(c.in || 0), '-t', srcLen.toFixed(3), '-i', srcFile, '-an', '-vf', `${retime}${rate},${geom},${pre0}${grade},format=yuvj444p`,
        '-frames:v', String(n), '-q:v', String(c.q || 2), '-start_number', '0', join(outDir, 'f%05d.jpg')]);
    }
    const got = fs.readdirSync(outDir).filter((f) => f.endsWith('.jpg')).length;
    if (got !== n) throw new Error(`${name}: expected ${n} frames, got ${got}`);
    fs.writeFileSync(join(outDir, 'meta.json'), JSON.stringify({ name, kind: photo ? 'photo' : 'seq', n, w, h, fps, target: [TW, TH], oversample: os, src: c.src, in: c.in || 0, dur: c.dur || null, speed, crop: [cx, cy], zoom, flip: !!c.flip, grade: c.grade || 'navyGold', hash }, null, 2));
    console.log(`  ${name}: ${n} frame${n > 1 ? 's' : ''} ${w}x${h} (${c.grade || 'navyGold'}) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
}

// ---- credits ----------------------------------------------------------------------------
function credits(ep, videos) {
  const used = new Map();
  for (const v of videos) {
    const C = loadConfig(join(ROOT, 'config', `${v}.js`));
    for (const [name, c] of Object.entries((C.footage && C.footage.clips) || {})) {
      if (!used.has(c.src)) used.set(c.src, []);
      used.get(c.src).push(`${v} · ${name}${c.dur ? ` (src ${c.in || 0}–${+((c.in || 0) + c.dur * (c.speed || 1)).toFixed(2)} s)` : ''}`);
    }
  }
  const rows = [];
  for (const [src, uses] of used) {
    const s = readJson(join(epDir(ep), src.replace(/\.(mp4|jpg)$/, '.json')), null);
    if (!s) throw new Error(`${src}: no sidecar json`);
    rows.push(`| ${s.key} (${s.kind}) | ${uses.join('<br>')} | ${s.sourceUrl} | ${s.author} (${s.authorUrl}) | ${s.licence} | ${s.width}x${s.height}${s.fps ? ' @ ' + s.fps + ' fps' : ''}${s.duration ? ', ' + s.duration + ' s' : ''} | ${s.searchQueries.join('; ')} | \`${s.sha256.slice(0, 16)}…\` |`);
  }
  const section = [
    '## Footage (real video / photos)', '',
    'Generated by `node rig-v2/scripts/footage.mjs credits` from the clip sidecars in',
    `\`assets/footage/${ep}/*.json\` — do not edit this section by hand. Raw files and conformed`,
    'frames are git-ignored; every clip can be re-downloaded from its source page.', '',
    '- **Pexels License** — free for commercial use, no attribution required, modification allowed;',
    '  not allowed: selling unaltered copies, implying endorsement by people shown. https://www.pexels.com/license/',
    '- **Pixabay Content License** — free for commercial use, no attribution required, modification',
    '  allowed; no standalone resale. https://pixabay.com/service/license-summary/', '',
    '| Clip | Used in | Source page | Author | Licence | File | Search query | sha256 |',
    '|---|---|---|---|---|---|---|---|',
    ...rows, '',
  ].join('\n');
  const file = join(ensureDir(join(ROOT, 'assets', ep)), 'CREDITS.md');
  let md = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : `# ${ep} — asset credits & licences\n\nEvery third-party asset used by this episode is listed here with its source and licence.\n\n`;
  const re = /## Footage \(real video \/ photos\)[\s\S]*?(?=\n## |$)/;
  md = re.test(md) ? md.replace(re, section.trimEnd() + '\n') : md.trimEnd() + '\n\n' + section;
  fs.writeFileSync(file, md);
  console.log(`[credits] ${used.size} clip(s) -> ${file.replace(ROOT, '.')}`);
}

const ep = arg('--ep');
if (cmd === 'search') await search(ep, arg('--shot', 'X'), positional()[0]);
else if (cmd === 'sheet') await sheet(ep, arg('--shot'), positional());
else if (cmd === 'get') await get(ep, arg('--shot'), positional());
else if (cmd === 'conform') await conform(arg('--video'));
else if (cmd === 'credits') credits(ep, arg('--video').split(','));
else { console.log('usage: footage.mjs search|sheet|get|conform|credits … (see header)'); process.exit(1); }
