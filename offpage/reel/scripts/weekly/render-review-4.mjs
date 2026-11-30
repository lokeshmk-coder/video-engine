/*
 * OFFPAGE WEEKLY 001 — REVIEW RENDER 4, render-2 documentary cut + editorial chapter transitions (not final, not locked).
 *   Run first: node scripts/weekly/build-ch-data.mjs --rev 4 ; <musical venv python> scripts/weekly/chapter_sfx_mix.py --rev 4
 *
 *   ELEVENLABS_API_KEY in the environment (for the speech-to-text check);  node scripts/weekly/render-review-4.mjs
 *   --stills 1.0,14.5,...   render only these times as PNG stills (QA), to <STILLS_DIR or out/_stills4>/
 *
 * Same gates as render 1 (scripts/weekly/render-review.mjs), plus: every footage clip and still used is checked
 * against asset-manifest.json (sha256), and only those files go into the render's public folder.
 *
 * 1. Verifies the inputs: final mix (checksums from FINAL-MIX-REPORT.md), frozen narration (FROZEN.json), carousel.
 * 2. Stages byte copies into public/weekly-001-reel/ (frozen timing -> narration/final/timing.json; a plan with the
 *    music's hit and the 128 s end; the kit's WEEKLY badge). Sources are never written.
 * 3. Renders the picture (Explainer, scene set w1., 1080x1920, 30 fps, PNG frames as remotion.config.ts, H.264 CRF 16, yuv420p, muted) from a minimal
 *    public folder; the layout gate (safe zone, 28 px minimum, no text overlaps) runs inside the render.
 * 4. Muxes the approved final-mix WAV as AAC 320 kb/s 48 kHz (video stream copied), and a half-resolution copy.
 * 5. Validates: size, fps, frame count, durations, audio loudness/true peak, A/V offset against the master
 *    (cross-correlation), subtitles = script, black frames, and speech-to-text of the delivered audio.
 * Outputs: episodes/.../reel/review-render-4/ (renders 1, 2 and 3 are never written). Audio: the approved final mix +
 * the five chapter paper-slams (audio/weekly-001-review-4-mix.wav, bit-identical to the final mix outside the SFX
 * windows); a second mux with the untouched final mix is also delivered for comparison.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundle } from '@remotion/bundler';
import { selectComposition, renderMedia } from '@remotion/renderer';
import { FFMPEG, FFPROBE, sh, sha256File, ensureDir } from '../../../tools/lib/common.mjs';
import { compareText } from '../../../tools/lib/stt-compare.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), OFF = join(REEL, '..');
const EP = join(OFF, 'episodes', 'weekly', '001-week-of-28-nov-2026'), OUT = ensureDir(join(EP, 'reel', 'review-render-4'));
const ID = 'weekly-001-reel', DOC = 'weekly-001-ch', FINAL = join(REEL, 'narration', 'final', ID);
const ORIGINAL = join(EP, 'reel', 'final-mix', 'weekly-001-final-mix.wav');
const MIX = join(EP, 'reel', 'review-render-4', 'audio', 'weekly-001-review-4-mix.wav');
const fail = (m) => { console.error(`[render] STOP: ${m}`); process.exit(1); };

// ---------------------------------------------------------------- 1. input verification
const MIX_SHA = { 'weekly-001-final-mix.wav': 'e8d6b17f9f47780c82145aca5f8be18c0b9b75aa46372efb3bc4e60abf61fa3b', 'weekly-001-final-mix.mp3': 'd6d361598714e532d83c5545804b4df0419eb786f7ea8bc8b44e8536b199a208' };
for (const [f, h] of Object.entries(MIX_SHA)) if (sha256File(join(EP, 'reel', 'final-mix', f)) !== h) fail(`final mix ${f} does not match FINAL-MIX-REPORT.md`);
const FROZEN = JSON.parse(fs.readFileSync(join(FINAL, 'FROZEN.json'), 'utf8'));
for (const [f, h] of Object.entries(FROZEN.files)) if (sha256File(join(FINAL, f)) !== h) fail(`frozen file changed: ${f}`);
const carousel = fs.readFileSync(join(EP, 'reel', 'carousel.sha256'), 'utf8').trim().split('\n').map((l) => l.match(/^([0-9a-f]{64}) \*?(.+)$/));
for (const [, h, f] of carousel) if (sha256File(join(EP, f)) !== h) fail(`carousel file changed: ${f}`);
{ const sx = JSON.parse(fs.readFileSync(join(OUT, 'audio', 'chapter-sfx.json'), 'utf8'));
  if (sha256File(MIX) !== sx.output.sha256 || sx.source.sha256 !== MIX_SHA['weekly-001-final-mix.wav'] || !Object.values(sx.checks).every(Boolean)) fail('render-3 mix is not the verified final mix + chapter SFX (run chapter_sfx_mix.py --rev 4)'); }
console.log(`[render] inputs verified: final mix 2/2, frozen narration ${Object.keys(FROZEN.files).length}/${Object.keys(FROZEN.files).length}, carousel ${carousel.length}/${carousel.length}`);

// ---------------------------------------------------------------- 2. staging (byte copies)
const timing = JSON.parse(fs.readFileSync(join(FINAL, 'timing.json'), 'utf8'));
const mplan = JSON.parse(fs.readFileSync(join(EP, 'reel', 'music-audition', 'a-r2', 'plan.json'), 'utf8'));
if (mplan.narration.sha256 !== timing.sha256) fail('music plan fitted to a different narration');
const P = join(REEL, 'public', ID);
ensureDir(join(P, 'narration', 'final')); ensureDir(join(P, 'plans'));
// staged byte copy of the frozen timing: the source is read-only and so becomes the copy; replace only if it differs
{ const src = join(FINAL, 'timing.json'), dst = join(P, 'narration', 'final', 'timing.json');
  if (!fs.existsSync(dst) || sha256File(dst) !== sha256File(src)) { if (fs.existsSync(dst)) { fs.chmodSync(dst, 0o644); fs.unlinkSync(dst); } fs.copyFileSync(src, dst); }
  if (sha256File(dst) !== sha256File(src)) fail('staged timing differs from the frozen timing'); }
const plan = { hit: mplan.hit, end: mplan.end, outroSeconds: +(mplan.end - mplan.hit).toFixed(3), narration: { sha256: timing.sha256 }, source: 'music-audition/a-r2/plan.json (approved R2 / final mix)' };
fs.writeFileSync(join(P, 'plans', 'final.json'), JSON.stringify(plan, null, 1));
const reel = JSON.parse(fs.readFileSync(join(REEL, 'reels', `${DOC}.json`), 'utf8'));
for (const im of reel.images) if (im.from) fs.copyFileSync(join(OFF, im.from), join(REEL, 'public', im.src));
// media integrity: every clip and still the cut uses matches the manifest
const man = JSON.parse(fs.readFileSync(join(OUT, 'asset-manifest.json'), 'utf8'));
const shotsAll = Object.values(reel.shots).flat(), USED = { video: new Set(), still: new Set() };
for (const s of shotsAll) USED[s.kind].add(s.key);
for (const [, k] of reel.thumbs) USED.still.add(k);
for (const c of reel.chapters) USED.still.add(c.still);
for (const k of USED.video) { const m = [...man.pexels, ...man.pixabay].find((a) => a.key === k); if (!m) fail(`footage ${k} not in the manifest`); if (sha256File(join(REEL, 'public', ID, 'footage', `${k}.mp4`)) !== m.gradedSha256) fail(`footage ${k} differs from the manifest`); }
for (const k of USED.still) { const m = man.stills?.[k]; if (!m) fail(`still ${k} not in the manifest`); if (sha256File(join(REEL, 'public', ID, 'stills', `${k}.png`)) !== m.sha256) fail(`still ${k} differs from the manifest`); }
for (const k of ['flag-india', 'flag-nepal', 'flag-europe']) { const m = man.commons.find((a) => a.key === k); if (sha256File(join(REEL, 'public', ID, `${k}.svg`)) !== m.usedSha256) fail(`flag ${k} differs from the manifest`); }
console.log(`[render] media verified against the manifest: ${USED.video.size} clips, ${USED.still.size} stills, 3 flags (${shotsAll.length} shots)`);
const audioSeconds = Number(JSON.parse(sh(FFPROBE, ['-v', 'error', '-show_format', '-of', 'json', MIX]).stdout).format.duration);
const FPS = 30, frames = Math.round(plan.end * FPS);
if (Math.abs(audioSeconds - plan.end) > 0.5 / FPS) fail(`timeline ${plan.end} s does not fit the audio master ${audioSeconds} s`);
console.log(`[render] timeline: ${frames} frames = ${(frames / FPS).toFixed(3)} s; audio master ${audioSeconds.toFixed(3)} s; outro (OFFPAGE bumper) from ${plan.hit} s`);

// ---------------------------------------------------------------- 3. picture
function minimalPublic() {
  const M = join(REEL, 'out', '_public', ID); fs.rmSync(M, { recursive: true, force: true });
  for (const rel of ['fonts', 'logo', 'maps']) fs.cpSync(join(REEL, 'public', rel), join(M, rel), { recursive: true });
  const P0 = join(REEL, 'public', ID), P1 = join(M, ID);
  for (const rel of ['narration/final', 'plans/final.json', 'badge-weekly-on-light.png', 'flag-india.svg', 'flag-nepal.svg', 'flag-europe.svg']) fs.cpSync(join(P0, rel), join(P1, rel), { recursive: true });
  ensureDir(join(P1, 'footage')); ensureDir(join(P1, 'stills'));
  for (const k of USED.video) fs.copyFileSync(join(P0, 'footage', `${k}.mp4`), join(P1, 'footage', `${k}.mp4`));
  for (const k of USED.still) fs.copyFileSync(join(P0, 'stills', `${k}.png`), join(P1, 'stills', `${k}.png`));
  return M;
}
const PICTURE = join(OUT, '_picture.mp4'), MP4 = join(OUT, 'weekly-001-review-4.mp4'), HALF = join(OUT, 'weekly-001-review-4-540x960.mp4'), ALT = join(OUT, 'weekly-001-review-4-original-mix.mp4');
const STILLS = (() => { const i = process.argv.indexOf('--stills'); return i > 0 ? process.argv[i + 1].split(',').map(Number) : null; })();
if (!argv('--skip-picture')) {
  const serveUrl = await bundle({ entryPoint: join(REEL, 'src', 'index.ts'), publicDir: minimalPublic() });
  const inputProps = { reel: DOC, voice: 'final', preview: false };
  const composition = await selectComposition({ serveUrl, id: 'WeeklyDocR3', inputProps, timeoutInMilliseconds: 240000 });
  if (STILLS) {
    const { renderStill } = await import('@remotion/renderer'), SD = ensureDir(process.env.STILLS_DIR ?? join(REEL, 'out', '_stills4'));
    for (const t of STILLS) { const f = Math.min(frames - 1, Math.round(t * FPS)); await renderStill({ composition, serveUrl, frame: f, output: join(SD, `t${t.toFixed(2).padStart(6, '0')}.png`), inputProps, timeoutInMilliseconds: 240000 }); console.log(`[stills] ${t}s`); }
    process.exit(0);
  }
  if (composition.durationInFrames !== frames || composition.width !== 1080 || composition.height !== 1920 || composition.fps !== FPS) fail(`composition ${composition.width}x${composition.height} ${composition.fps} fps ${composition.durationInFrames} frames`);
  let last = -10;
  await renderMedia({ composition, serveUrl, codec: 'h264', crf: 16, pixelFormat: 'yuv420p', imageFormat: 'png', muted: true, outputLocation: PICTURE, inputProps, timeoutInMilliseconds: 240000,
    onProgress: ({ progress }) => { const p = Math.floor(progress * 100); if (p >= last + 10) { last = p; console.log(`[render] picture ${p}%`); } } });
}
function argv(k) { return process.argv.includes(k); }

// ---------------------------------------------------------------- 4. mux the approved master (AAC 320k), half-res copy
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', PICTURE, '-i', MIX, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', MP4]);
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', PICTURE, '-i', ORIGINAL, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', ALT]);
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', MP4, '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-crf', '23', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', HALF]);

// ---------------------------------------------------------------- 5. validation
const probe = (f) => JSON.parse(sh(FFPROBE, ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', f]).stdout);
const pr = probe(MP4), v = pr.streams.find((s) => s.codec_type === 'video'), a = pr.streams.find((s) => s.codec_type === 'audio');
const err = (args) => sh(FFMPEG, ['-hide_banner', '-nostats', ...args, '-f', 'null', '-'], { allowFail: true }).stderr.replace(/\r/g, '');
const L = err(['-i', MP4, '-vn', '-af', 'ebur128=peak=true']).split('Summary:').pop(), num = (s, re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
const black = [...err(['-i', MP4, '-an', '-vf', 'blackdetect=d=0.1:pix_th=0.05']).matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
// A/V sync: cross-correlate the decoded AAC with the master over the first 10 s (offset in ms)
const dec = join(OUT, '_dec.wav'); sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', MP4, '-vn', '-ac', '1', '-ar', '8000', '-t', '10', dec]);
const ref = join(OUT, '_ref.wav'); sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', MIX, '-ac', '1', '-ar', '8000', '-t', '10', ref]);
const pcm = (f) => { const b = fs.readFileSync(f), d = b.indexOf('data') + 8, n = (b.length - d) >> 1, x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = b.readInt16LE(d + 2 * i); return x; };
const X = pcm(dec), Y = pcm(ref); let best = 0, lag = 0;
for (let k = -80; k <= 80; k++) { let s = 0; for (let i = 1000; i < Math.min(X.length, Y.length) - 1000; i++) s += X[i] * Y[i + k]; if (s > best) { best = s; lag = k; } }
fs.unlinkSync(dec); fs.unlinkSync(ref);
// subtitles (as burned in) vs the frozen script
const { buildSubtitles } = await import(pathToFileURL(join(REEL, 'src', 'timeline.ts')).href);
const subs = buildSubtitles(timing, reel.subtitles), norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const ts = (s) => { const ms = Math.round(s * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
fs.writeFileSync(join(OUT, 'weekly-001-review-4.srt'), subs.map((s, i) => `${i + 1}\n${ts(s.start)} --> ${ts(s.end)}\n${s.text}\n`).join('\n'));
// speech-to-text of the delivered audio vs the frozen script
let stt = null;
if (process.env.ELEVENLABS_API_KEY) {
  const aud = join(OUT, '_aud.wav'); sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', MP4, '-vn', '-ac', '1', '-ar', '16000', aud]);
  const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('file', new Blob([fs.readFileSync(aud)]), 'a.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY }, body: fd }); fs.unlinkSync(aud);
  const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\bper cent\b/gi, 'percent').replace(/(\d)\s?%/g, '$1 percent').replace(/\b1st\b/gi, 'first').replace(/\bCOP\s?31\b/g, 'COP thirty-one').replace(/\bCOP\s?32\b/g, 'COP thirty-two').replace(/\boff[\s-]?page\b/gi, 'offpage').replace(/\([^)]*\)/g, '');
  const heard = (await r.json()).text, c = compareText(fold(timing.lines.map((l) => l.text).join(' ')), fold(heard)); stt = { wordForWord: c.wordsOk, diff: c.diff };
}
const report = {
  createdUtc: new Date().toISOString(), status: 'REVIEW RENDER 4 (chapter transitions) — not final, not locked',
  files: { review: { file: 'weekly-001-review-4.mp4', sha256: sha256File(MP4), bytes: fs.statSync(MP4).size }, half: { file: 'weekly-001-review-4-540x960.mp4', sha256: sha256File(HALF), bytes: fs.statSync(HALF).size }, srt: 'weekly-001-review-4.srt', originalMix: { file: 'weekly-001-review-4-original-mix.mp4', sha256: sha256File(ALT) } },
  video: { width: v.width, height: v.height, fps: v.r_frame_rate, frames: Number(v.nb_read_frames), expectedFrames: frames, framesOk: Number(v.nb_read_frames) === frames, codec: `${v.codec_name} ${v.profile} ${v.pix_fmt}`, crf: 16, seconds: +Number(v.duration).toFixed(3) },
  audio: { codec: `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch ${Math.round(a.bit_rate / 1000)} kb/s`, seconds: +Number(a.duration).toFixed(3), masterSeconds: +audioSeconds.toFixed(3), masterSha256: MIX_SHA['weekly-001-final-mix.wav'], lufs: num(L, /I:\s+(-?[\d.]+) LUFS/), truePeakDbtp: num(L, /Peak:\s+(-?[\d.]+) dBFS/) },
  sync: { avDurationDifferenceMs: Math.round((Number(a.duration) - Number(v.duration)) * 1000), audioOffsetVsMasterMs: +(lag / 8).toFixed(2), method: 'cross-correlation of the decoded AAC with the master, first 10 s, 8 kHz (±10 ms search)' },
  timeline: { end: plan.end, outroFrom: plan.hit, scenes: timing.lines.map((l, i) => ({ scene: l.scene, from: i ? l.clipStart : 0, to: i + 1 < timing.lines.length ? timing.lines[i + 1].clipStart : plan.hit })) },
  subtitles: { chunks: subs.length, textMatchesScript: norm(subs.map((s) => s.text).join(' ')) === norm(timing.lines.map((l) => l.text).join(' ')), overlaps: subs.filter((s, i) => i && s.start < subs[i - 1].end).length, shortestSeconds: +Math.min(...subs.map((s) => s.end - s.start)).toFixed(2), longestChars: Math.max(...subs.map((s) => s.text.length)) },
  blackFrames: black, stt,
  media: { shots: shotsAll.length, clips: [...USED.video], stills: [...USED.still] },
  chapters: reel.chapters.map((c) => ({ n: c.n, title: c.title.join(' '), from: c.from, to: c.to, seconds: c.seconds, still: c.still, sfx: c.sfx, nextWord: c.nextWord })),
};
fs.writeFileSync(join(OUT, 'render-report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify({ video: report.video, audio: report.audio, sync: report.sync, subtitles: report.subtitles, blackFrames: black, stt }, null, 1));
