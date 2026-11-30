/*
 * OFFPAGE DISCOVER 002 v2 — half-resolution animatic (storyboard v2 revision 5, LOCKED; style frames approved).
 * Nothing is published or uploaded; no narration or music is generated.
 *
 *   node scripts/animatic.mjs --preview 0.6,6.95,18.7        -> out/discover-002/animatic/preview/ (JPEGs + sheet)
 *   node scripts/animatic.mjs [--qa-every 6] [--stt]          -> out/discover-002/animatic/
 *        picture.mp4            540x960 30 fps, frames rendered by src/dreamscape/film.ts (no audio)
 *        master.wav             the frozen narration x (+3 dB static) + one uncut 4.5 s piece of the existing music render
 *        offpage-discover-002-animatic.mp4   picture + master (AAC 320k)
 *        offpage-discover-002-animatic.srt   the subtitle chunks as burned in
 *        animatic-qa.json       per-frame QA samples, file checks, audio checks
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { build } from 'esbuild';
import { ROOT as OFFPAGE, FFMPEG, FFPROBE, sh, ensureDir, sha256File, chromium, elevenLabsKey } from '../../tools/lib/common.mjs';
import { compareText } from '../../tools/lib/stt-compare.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const OUT = ensureDir(join(REEL, 'out', 'discover-002', 'animatic')), TMP = ensureDir(join(OUT, '_harness'));
const SCALE = 0.5, ID = 'discover-002-why-do-we-dream';

await build({ entryPoints: [join(REEL, 'src', 'dreamscape', 'filmHarness.ts')], bundle: true, format: 'iife', outfile: join(TMP, 'bundle.js'), logLevel: 'error', target: 'chrome120', loader: { '.json': 'json' } });
const font = (fam, file, w) => `@font-face{font-family:"${fam}";src:url("${pathToFileURL(join(OFFPAGE, 'brand', 'fonts', file)).href}");font-weight:${w};}`;
fs.writeFileSync(join(TMP, 'index.html'), `<!doctype html><meta charset="utf-8"><style>${font('Space Grotesk', 'SpaceGrotesk/SpaceGrotesk[wght].ttf', '300 700')}${font('Barlow Condensed', 'BarlowCondensed/BarlowCondensed-ExtraBold.ttf', '800')}${font('Inter', 'Inter/Inter[opsz,wght].ttf', '100 900')}${font('IBM Plex Mono', 'IBMPlexMono/IBMPlexMono-Medium.ttf', '500')}</style><script src="bundle.js"></script>`);
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('[animatic] page error:', e.message));
await page.goto(pathToFileURL(join(TMP, 'index.html')).href);
// wordmarks as data URLs: file:// images would taint the canvas
const svgData = (f) => 'data:image/svg+xml;base64,' + fs.readFileSync(join(OFFPAGE, 'brand', 'logo', f)).toString('base64');
const info = await page.evaluate((o) => window.filmInit(o), { wordmark: svgData('offpage-wordmark.svg'), wordmarkReverse: svgData('offpage-wordmark-reverse.svg'), scale: SCALE });
const jpeg = (d) => Buffer.from(d.split(',')[1], 'base64');

if (argv.includes('--preview')) {
  const P = ensureDir(join(OUT, 'preview')); for (const f of fs.readdirSync(P)) fs.unlinkSync(join(P, f));
  const times = arg('--preview').split(',').map(Number);
  for (const [k, t] of times.entries()) { const i = Math.min(info.frames - 1, Math.round(t * info.fps)); fs.writeFileSync(join(P, `p${String(k).padStart(2, '0')}.jpg`), jpeg(await page.evaluate((n) => window.filmFrame(n), i))); }
  const cols = Math.min(8, times.length), rows = Math.ceil(times.length / cols);
  sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', join(P, 'p%02d.jpg'), '-vf', `scale=270:-1,tile=${cols}x${rows}:padding=4:color=0x333333`, '-frames:v', '1', join(P, 'sheet.png')]);
  console.log(`[animatic] preview: ${times.length} frames -> ${join(P, 'sheet.png')}`);
  await browser.close(); process.exit(0);
}

// ---------------------------------------------------------------- 1. picture
const picture = join(OUT, 'picture.mp4'), qaEvery = Number(arg('--qa-every', '6'));
const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(info.fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(info.fps), picture], { stdio: ['pipe', 'inherit', 'inherit'] });
const write = (b) => new Promise((ok) => (ff.stdin.write(b) ? ok() : ff.stdin.once('drain', ok)));
const qa = [], t0 = Date.now();
for (let i = 0; i < info.frames; i++) {
  await write(jpeg(await page.evaluate((n) => window.filmFrame(n), i)));
  if (i % qaEvery === 0) qa.push(await page.evaluate((n) => window.filmQA(n), i));
  if (i % 150 === 0) console.log(`[animatic] frame ${i}/${info.frames} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
ff.stdin.end(); await new Promise((ok) => ff.on('close', ok));
await browser.close();
console.log(`[animatic] picture rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s`);

// ---------------------------------------------------------------- 2. audio master: existing assets only
const NAR = join(REEL, 'narration', 'final', ID), nt = JSON.parse(fs.readFileSync(join(NAR, 'timing.json'), 'utf8'));
const narWav = join(NAR, 'narration.wav');
if (sha256File(narWav) !== nt.sha256) throw new Error('narration.wav does not match its frozen sha256');
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${ID}-alistair.json`), 'utf8')), music = join(REEL, plan.renders.pulse.wav.replace(/^reel\//, ''));
if (sha256File(music) !== plan.renders.pulse.sha256) throw new Error('music render does not match the plan sha256');
const END = info.frames / info.fps, HIT_NEW = 61.5, LEAD = 3.0, MATCH = -7.3, GAIN = 3, SRC0 = plan.hit - LEAD, START = HIT_NEW - LEAD;
const master = join(OUT, 'master.wav');
sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', narWav, '-i', music, '-filter_complex',
  `[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=${GAIN}dB,apad=whole_dur=${END}[n];` +
  `[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,atrim=start=${SRC0}:end=${plan.end},asetpts=PTS-STARTPTS,volume=${MATCH + GAIN}dB,afade=t=in:st=0:d=0.75,afade=t=out:st=${(plan.end - SRC0 - 0.8).toFixed(3)}:d=0.8,adelay=${Math.round(START * 1000)}|${Math.round(START * 1000)},apad=whole_dur=${END}[m];` +
  `[n][m]amix=inputs=2:normalize=0:duration=longest,atrim=0:${END}[o]`, '-map', '[o]', '-c:a', 'pcm_s24le', '-ar', '48000', master]);
const ref = join(OUT, '_narration-plus3.wav');
sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', narWav, '-af', `aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=${GAIN}dB,apad=whole_dur=${END},atrim=0:${END}`, '-c:a', 'pcm_s24le', '-ar', '48000', ref]);
const pcm = (f, extra = []) => spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...extra, '-i', f, '-f', 's32le', '-ac', '2', '-ar', '48000', '-'], { maxBuffer: 1 << 30 }).stdout;
const A1 = pcm(master, ['-t', String(START)]), A2 = pcm(ref, ['-t', String(START)]);
const narrationIdentical = A1.length === A2.length && A1.equals(A2);
const measure = (f, extra = []) => { const s = sh(FFMPEG, ['-hide_banner', '-nostats', ...extra, '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true }).stderr.split('Summary:').pop().replace(/\r/g, ''); const num = (re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; }; return { lufs: num(/I:\s+(-?[\d.]+) LUFS/), truePeak: num(/True peak:\s*\n\s*Peak:\s+(-?[\d.]+) dBFS/) }; };
const lastWord = nt.lines.at(-1).end;
// music energy before START must be zero: master minus narration over 0..START
let maxRes = 0; { const a = new Int32Array(A1.buffer, A1.byteOffset, A1.length / 4), b = new Int32Array(A2.buffer, A2.byteOffset, A2.length / 4); for (let i = 0; i < Math.min(a.length, b.length); i++) maxRes = Math.max(maxRes, Math.abs(a[i] - b[i])); }

// ---------------------------------------------------------------- 3. mux, subtitles
const NAME = 'offpage-discover-002-animatic', final = join(OUT, `${NAME}.mp4`);
sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', picture, '-i', master, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-t', String(END), '-movflags', '+faststart', final]);
const tc = (s) => { const ms = Math.round(s * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
fs.writeFileSync(join(OUT, `${NAME}.srt`), info.subs.map((s, i) => `${i + 1}\n${tc(s.start)} --> ${tc(s.end)}\n${s.text}\n`).join('\n'));

// ---------------------------------------------------------------- 4. file checks
const probe = JSON.parse(sh(FFPROBE, ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', final]).stdout);
const vs = probe.streams.find((s) => s.codec_type === 'video'), as = probe.streams.find((s) => s.codec_type === 'audio');
const scan = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', final, '-vf', 'blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.0005:d=1.5,scdet=threshold=18', '-an', '-f', 'null', '-'], { allowFail: true }).stderr;
const black = [...scan.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
const freezes = [...scan.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
const cuts = [...scan.matchAll(/lavfi\.scd\.score: ([\d.]+), lavfi\.scd\.time: ([\d.]+)/g)].map((m) => [+m[2], +m[1]]);
const loud = measure(final), outroL = measure(final, ['-ss', String(START)]);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), scriptText = nt.lines.map((l) => l.text).join(' ');
const subsMatch = norm(info.subs.map((s) => s.text).join(' ')) === norm(scriptText);
const subOverlaps = info.subs.filter((s, i) => i && s.start < info.subs[i - 1].end - 1e-6).length;
let stt = null;
if (argv.includes('--stt')) {
  const KEY = elevenLabsKey();
  if (KEY) { const w16 = join(OUT, '_stt.wav'); sh(FFMPEG, ['-y', '-loglevel', 'error', '-i', final, '-vn', '-ac', '1', '-ar', '16000', w16]); const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('file', new Blob([fs.readFileSync(w16)]), 'a.wav'); const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd }); fs.unlinkSync(w16); if (r.ok) { const heard = (await r.json()).text; const c = compareText(scriptText, heard.replace(/\[[^\]]*\]/g, ' ')); stt = { wordsOk: c.wordsOk, diff: c.diff, soundTags: heard.match(/\[[^\]]*\]/g) || [] }; } else stt = { error: r.status }; }
  else stt = { skipped: 'no key' };
}
const report = {
  createdUtc: new Date().toISOString(), storyboard: 'storyboard.v2.md revision 5 (LOCKED)',
  file: { path: final.replace(OFFPAGE, 'offpage').replaceAll('\\', '/'), sha256: sha256File(final), bytes: fs.statSync(final).size, width: vs.width, height: vs.height, fps: vs.r_frame_rate, frames: Number(vs.nb_read_frames ?? vs.nb_frames), seconds: Number(probe.format.duration), video: `${vs.codec_name} ${vs.pix_fmt}`, audio: `${as.codec_name} ${as.sample_rate} Hz ${as.channels} ch` },
  timeline: info.timeline,
  audio: { master: { path: master.replace(OFFPAGE, 'offpage').replaceAll('\\', '/'), sha256: sha256File(master) }, narration: { sha256: nt.sha256, staticGainDb: GAIN, samplesIdenticalToNarrationTimesGainBeforeMusic: narrationIdentical, maxResidualBeforeMusic: maxRes }, music: { source: plan.renders.pulse.wav, sha256: plan.renders.pulse.sha256, sourceWindow: [SRC0, plan.end], programWindow: [START, END], logoHitProgram: HIT_NEW, logoHitSource: plan.hit, levelDb: MATCH + GAIN, fadeIn: 0.75, fadeOut: 0.8 }, lastSpokenWord: lastWord, gapAfterLastWord: +(START - lastWord).toFixed(3), loudness: loud, segmentFromMusicStart: outroL },
  subtitles: { chunks: info.subs.length, textMatchesScript: subsMatch, overlaps: subOverlaps, shortestSeconds: +Math.min(...info.subs.map((s) => s.end - s.start)).toFixed(2), longestChars: Math.max(...info.subs.map((s) => s.text.length)) },
  scan: { black, freezes, sceneCuts: cuts }, stt,
  frameQA: { sampledEvery: qaEvery, samples: qa },
};
fs.writeFileSync(join(OUT, 'animatic-qa.json'), JSON.stringify(report, null, 1) + '\n');
for (const f of ['_narration-plus3.wav']) fs.unlinkSync(join(OUT, f));
console.log(`[animatic] ${report.file.path}: ${vs.width}x${vs.height} ${report.file.frames} frames ${report.file.seconds.toFixed(2)} s; ${loud.lufs} LUFS TP ${loud.truePeak}; narration identical: ${narrationIdentical}; black ${black.length}; freezes ${freezes.length}; cuts ${cuts.length}`);
