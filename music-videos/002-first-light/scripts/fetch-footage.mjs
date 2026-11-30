/*
 * Stock footage for "First Light": search, review, download, credit.
 * Pexels + Pixabay only (both: free commercial use, no attribution
 * required — see footage/CREDITS.md). Keys come from music-videos/.env
 * (PEXELS_API_KEY, PIXABAY_API_KEY; git-ignored).
 *
 *   node scripts/fetch-footage.mjs search "sunrise timelapse" [--source both|pexels|pixabay] [--n 12] [--page 1]
 *       → footage/candidates/<slug>.jpg  contact sheet (3 frames per Pexels
 *         candidate, 1 for Pixabay), labelled "pexels:12345 18s 3840"
 *   node scripts/fetch-footage.mjs get pexels:12345 [pixabay:678 …]
 *       → footage/cache/<source>-<id>.mp4 (largest file ≤ 4K; skipped if
 *         already cached) + an entry in footage/footage.json
 *   node scripts/fetch-footage.mjs credits
 *       → footage/CREDITS.md for every clip config.mjs actually uses
 *
 * Every API response and thumbnail is cached under footage/candidates/, so
 * re-running a search costs nothing. footage/cache/ and candidates/ are
 * git-ignored; footage.json (ids, URLs, authors, sha256) is committed so
 * any clip can be re-downloaded.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, MV_ROOT, FFMPEG, loadConfig } from './lib/common.mjs';

const CAND = join(ROOT, 'footage', 'candidates');
const CACHE = join(ROOT, 'footage', 'cache');
const MANIFEST = join(ROOT, 'footage', 'footage.json');
for (const d of [CAND, join(CAND, 'search'), join(CAND, 'thumbs'), CACHE]) fs.mkdirSync(d, { recursive: true });

const env = Object.fromEntries(fs.readFileSync(join(MV_ROOT, '.env'), 'utf8').split(/\r?\n/)
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, '')]));

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const cmd = argv[0];

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const readManifest = () => (fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {});
const index = () => { const f = join(CAND, 'index.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; };

async function cachedJson(url, headers) {
  const f = join(CAND, 'search', sha(url).slice(0, 16) + '.json');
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

// ---- normalised candidate records ------------------------------------------
function fromPexels(v) {
  const files = v.video_files.filter((f) => f.file_type === 'video/mp4' && f.width && f.width <= 4096)
    .sort((a, b) => b.width - a.width);
  const pics = v.video_pictures || [];
  const pick = pics.length ? [pics[0], pics[Math.floor(pics.length / 2)], pics[pics.length - 1]].map((p) => p.picture) : [v.image];
  return {
    key: `pexels:${v.id}`, source: 'pexels', id: v.id, page: v.url, duration: v.duration,
    width: v.width, height: v.height, author: v.user?.name, authorUrl: v.user?.url,
    thumbs: pick, best: files[0] && { url: files[0].link, width: files[0].width, height: files[0].height, fps: files[0].fps },
    licence: 'Pexels License',
  };
}
function fromPixabay(h) {
  const order = ['large', 'medium', 'small', 'tiny'];
  const f = order.map((k) => h.videos[k]).find((x) => x && x.url && x.width);
  return {
    key: `pixabay:${h.id}`, source: 'pixabay', id: h.id, page: h.pageURL, duration: h.duration,
    width: f?.width, height: f?.height, author: h.user, authorUrl: `https://pixabay.com/users/${h.user}-${h.user_id}/`,
    thumbs: [f?.thumbnail || h.videos.medium?.thumbnail].filter(Boolean), tags: h.tags,
    best: f && { url: f.url, width: f.width, height: f.height },
    licence: 'Pixabay Content License',
  };
}

async function search(q) {
  const src = arg('--source', 'both'), n = parseInt(arg('--n', '12'), 10), page = arg('--page', '1');
  const out = [];
  if (src !== 'pixabay') {
    const j = await cachedJson(`https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&orientation=landscape&size=large&per_page=${n}&page=${page}`, { Authorization: env.PEXELS_API_KEY });
    out.push(...j.videos.map(fromPexels));
  }
  if (src !== 'pexels') {
    const j = await cachedJson(`https://pixabay.com/api/videos/?key=${env.PIXABAY_API_KEY}&q=${encodeURIComponent(q)}&per_page=${Math.max(3, n)}&page=${page}&safesearch=true`);
    out.push(...j.hits.map(fromPixabay));
  }
  const idx = index();
  for (const c of out) idx[c.key] = c;
  fs.writeFileSync(join(CAND, 'index.json'), JSON.stringify(idx, null, 1));

  // contact sheet: one row per candidate
  const TW = 320, TH = 180, COLS = 3;
  const rows = [];
  for (const c of out) {
    const files = [];
    for (const [k, u] of c.thumbs.slice(0, COLS).entries()) {
      try { files.push(await download(u, join(CAND, 'thumbs', `${c.source}-${c.id}-${k}.jpg`))); } catch (e) { console.warn(`  thumb ${c.key}: ${e.message}`); }
    }
    if (files.length) rows.push({ c, files });
  }
  const slug = q.toLowerCase().replace(/[^a-z0-9]+/g, '-') + (src === 'both' ? '' : `-${src}`) + (page !== '1' ? `-p${page}` : '');
  const sheet = join(CAND, `${slug}.jpg`);
  const inputs = [], parts = [], layout = [];
  let k = 0;
  rows.forEach(({ c, files }, r) => {
    files.forEach((f, col) => {
      inputs.push('-i', f);
      const label = col === 0 ? `drawtext=text='${c.key} ${c.duration}s ${c.width}x${c.height}':x=6:y=6:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.6:fontfile='C\\:/Windows/Fonts/arial.ttf',` : '';
      parts.push(`[${k}:v]scale=${TW}:${TH}:force_original_aspect_ratio=decrease,pad=${TW}:${TH}:(ow-iw)/2:(oh-ih)/2,${label}setsar=1[v${k}]`);
      layout.push(`${col * TW}_${r * TH}`);
      k++;
    });
  });
  if (!k) { console.log('no results'); return; }
  const filter = `${parts.join(';')};${Array.from({ length: k }, (_, i) => `[v${i}]`).join('')}xstack=inputs=${k}:layout=${layout.join('|')}:fill=0x202020[out]`;
  const r = spawnSync(FFMPEG, ['-y', '-v', 'error', ...inputs, '-filter_complex', filter, '-map', '[out]', '-q:v', '4', sheet], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('contact sheet failed');
  for (const { c } of rows) console.log(`  ${c.key.padEnd(16)} ${String(c.duration).padStart(3)}s ${c.width}x${c.height}  ${c.author}  ${c.page}${c.tags ? '  [' + c.tags + ']' : ''}`);
  console.log(`[search] ${rows.length} candidates → ${sheet}`);
}

async function get(keys) {
  const idx = index(), man = readManifest();
  for (const key of keys) {
    const c = idx[key];
    if (!c) throw new Error(`${key} not in candidates/index.json — find it with "search" first`);
    const file = join(CACHE, `${c.source}-${c.id}.mp4`);
    if (!c.best) throw new Error(`${key}: no downloadable mp4`);
    console.log(`[get] ${key} ${c.best.width}x${c.best.height} …`);
    await download(c.best.url, file);
    const r = spawnSync(FFMPEG, ['-hide_banner', '-i', file], { encoding: 'utf8' });
    const m = r.stderr.match(/Video: .*?, (\d{3,5})x(\d{3,5}).*?, ([\d.]+) fps/);
    man[key] = {
      source: c.source, id: c.id, page: c.page, author: c.author, authorUrl: c.authorUrl, licence: c.licence,
      file: `footage/cache/${c.source}-${c.id}.mp4`, width: m ? +m[1] : c.best.width, height: m ? +m[2] : c.best.height,
      fps: m ? +m[3] : c.best.fps, duration: c.duration, downloadUrl: c.best.url,
      sha256: sha(fs.readFileSync(file)), downloaded: new Date().toISOString().slice(0, 10),
    };
    fs.writeFileSync(MANIFEST, JSON.stringify(man, null, 2) + '\n');
    console.log(`      → ${man[key].file} (${man[key].width}x${man[key].height} @ ${man[key].fps} fps)`);
  }
}

async function credits() {
  const cfg = await loadConfig();
  const man = readManifest();
  const used = new Map();
  for (const s of cfg.shots) {
    if (!s.clip) continue;
    if (!man[s.clip]) throw new Error(`shot ${s.id}: ${s.clip} not downloaded`);
    if (!used.has(s.clip)) used.set(s.clip, []);
    used.get(s.clip).push(s);
  }
  const fmtT = (x) => x.toFixed(3).replace(/\.?0+$/, '');
  const lines = [
    '# Credits — "First Light" music video (release 002)', '',
    'Generated by `node scripts/fetch-footage.mjs credits` from `config.mjs` + `footage/footage.json` — do not edit by hand.', '',
    'Licences (checked per asset, not per site — PRODUCTION_STANDARDS.md):',
    '- **Pexels License** — free for commercial use, no attribution required,',
    '  modification allowed. Not allowed: selling unaltered copies, implying',
    '  endorsement by people shown. https://www.pexels.com/license/',
    '- **Pixabay Content License** — free for commercial use, no attribution',
    '  required, modification allowed; no standalone resale.',
    '  https://pixabay.com/service/license-summary/', '',
    'Neither licence requires credit; source lines are kept so every file can be',
    're-downloaded (raw footage in `footage/cache/` is git-ignored).', '',
    '## Footage used', '',
    '| Clip | Shots (film time) | Source page | Author | Licence | Downloaded file | sha256 |',
    '|---|---|---|---|---|---|---|',
  ];
  for (const [key, shots] of used) {
    const m = man[key];
    const where = shots.map((s) => `${s.id} ${fmtT(s.t0)}–${fmtT(s.t1)} s (src ${fmtT(s.in)} s${s.speed !== 1 ? `, ×${s.speed}` : ''})`).join('<br>');
    lines.push(`| ${key} | ${where} | ${m.page} | ${m.author} (${m.authorUrl}) | ${m.licence} | ${m.width}x${m.height} @ ${m.fps} fps | \`${m.sha256.slice(0, 16)}…\` |`);
  }
  lines.push('', '## Music', '',
    `"${cfg.vars.title}" — composed by ${cfg.vars.artist_name} (${cfg.vars.artist_handle}), made with musical v${cfg.track.engine} · preset ${cfg.track.preset} · seed ${cfg.track.seed}. Part of this work.`, '',
    '## Fonts', '', 'Inter (SIL Open Font License 1.1) — `assets/fonts/OFL-Inter.txt`.', '');
  fs.writeFileSync(join(ROOT, 'footage', 'CREDITS.md'), lines.join('\n'));
  console.log(`[credits] ${used.size} clips → footage/CREDITS.md`);
}

if (cmd === 'search') await search(argv[1]);
else if (cmd === 'get') await get(argv.slice(1).filter((a) => a.includes(':')));
else if (cmd === 'credits') await credits();
else { console.log('usage: fetch-footage.mjs search "<query>" | get <source:id>… | credits'); process.exit(1); }
