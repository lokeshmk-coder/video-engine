/*
 * OFFPAGE FILES delivery + QA (after the picture render). Nothing is published or uploaded.
 *
 *   node scripts/files/final-qa.mjs --reel files-001-electricity --out out/files-001/final --name <stem>
 *        [--picture <muted picture.mp4>] [--no-stt]
 *
 * 1. mux    <stem>.mp4            picture (video stream copied bit for bit) + primary master (static gain)
 *           alt-narration-untouched/<stem>.mp4   the same picture + the 0 dB master
 * 2. checks per MP4: 1920x1080, 30 fps, frame count from the narration, H.264 yuv420p, AAC 48 kHz,
 *           audio/picture length, loudness, true peak; music before the outro hit (decoded MP4 vs
 *           narration x gain: AAC noise only); silences (allowed only in the intro, planned pauses, outro)
 * 3. subtitles .srt; text = script; timing rules; reading speed
 * 4. speech-to-text of the final audio vs the approved script (ElevenLabs scribe_v1)
 * 5. black / frozen frames; contact sheets (2 frames per second); safe-zone overlay frames
 * 6. cover.png (1920x1080, no subtitles) + cover-1280x720.jpg
 * 7. qa.json and BUILD.md (hashes, versions, commands)
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { FFMPEG, FFPROBE, sh, ensureDir, sha256File, elevenLabsKey, MODULE_SOURCES } from '../../../tools/lib/common.mjs';
import { compareText } from '../../../tools/lib/stt-compare.mjs';
import { STANDARDS } from '../../../brand/brand.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', 'files-001-electricity'), OUT = ensureDir(join(REEL, arg('--out', 'out/files-001/final'))), name = arg('--name', 'offpage-files-001-how-electricity-reaches-your-home');
const PIC = join(REEL, arg('--picture', join(arg('--out', 'out/files-001/final'), '_render', 'picture.mp4')));
const QA = ensureDir(join(OUT, 'qa')), rel = (p) => p.replace(REEL, '').replace(/^[\\/]/, '').replaceAll('\\', '/');
const d = JSON.parse(fs.readFileSync(join(REEL, 'reels', `${id}.json`), 'utf8'));
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const nt = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'final', id, 'timing.json'), 'utf8'));
const sc = JSON.parse(fs.readFileSync(join(REEL, 'narration', `${id}.script.json`), 'utf8'));
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${id}-${voices.primary}.json`), 'utf8'));
const AUD = join(REEL, 'out', 'audio', id, voices.primary), FPS = 30, D = plan.end, HIT = plan.hit;
const masters = fs.readdirSync(AUD).filter((x) => x.startsWith(`${d.audio.palette}-outro-only`)).map((x) => ({ dir: x, rep: JSON.parse(fs.readFileSync(join(AUD, x, 'master.report.json'), 'utf8')) }));
const primary = masters.find((m) => m.rep.gainDb !== 0), untouched = masters.find((m) => m.rep.gainDb === 0);
if (!primary || !untouched) { console.error('[qa] run scripts/files/master.mjs (auto gain) and --gain-db 0 first'); process.exit(1); }
if (!fs.existsSync(PIC)) { console.error(`[qa] missing picture ${rel(PIC)}`); process.exit(1); }
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-nostats', '-loglevel', 'error', '-y', ...a]);
const qa = { createdUtc: new Date().toISOString(), files: {} };

// ---- 1. mux
const outputs = [[primary, join(OUT, `${name}.mp4`)], [untouched, join(ensureDir(join(OUT, 'alt-narration-untouched')), `${name}.mp4`)]];
for (const [m, mp4] of outputs) ff(['-i', PIC, '-i', join(AUD, m.dir, 'master.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-t', String(D), '-movflags', '+faststart', mp4]);
const vmd5 = (f) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', f, '-map', '0:v', '-c', 'copy', '-f', 'md5', '-']).stdout.trim();
const picMd5 = vmd5(PIC);

// ---- 2. technical and audio checks
const measure = (file, extra = []) => {
  const s = sh(FFMPEG, ['-hide_banner', '-nostats', ...extra, '-i', file, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true }).stderr.split('Summary:').pop().replace(/\r/g, '');
  const num = (re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
  return { integrated: num(/I:\s+(-?[\d.]+) LUFS/), truePeak: num(/True peak:\s*\n\s*Peak:\s+(-?[\d.]+) dBFS/), lra: num(/LRA:\s+(-?[\d.]+) LU/) };
};
const pcm = (file, extra = []) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', ...extra, '-i', file, '-map', '0:a', '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], { maxBuffer: 2 ** 31 - 1 }); return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4); };
const N = pcm(join(REEL, 'narration', 'final', id, 'narration.wav'));
const words = nt.lines.flatMap((l) => l.words), planned = [[0, nt.lines[0].start + 0.05]];
for (let i = 1; i < words.length; i++) if (words[i].start - words[i - 1].end > 0.3) planned.push([words[i - 1].end - 0.05, words[i].start + 0.05]);
planned.push([words.at(-1).end - 0.05, HIT + 0.05]);
for (const [m, mp4] of outputs) {
  const pr = JSON.parse(sh(FFPROBE, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4]).stdout);
  const v = pr.streams.find((s) => s.codec_type === 'video'), a = pr.streams.find((s) => s.codec_type === 'audio'), [fn, fd] = v.r_frame_rate.split('/').map(Number);
  const L = measure(mp4), outro = measure(mp4, ['-ss', String(HIT)]), E = pcm(mp4), g = Math.pow(10, m.rep.gainDb / 20), hitN = Math.floor(HIT * 48000) * 2;
  let se = 0, sr = 0; for (let i = 0; i < Math.min(hitN, N.length); i++) { const x = E[i] - N[i] * g; se += x * x; sr += (N[i] * g) ** 2; }
  let tailPeak = 0; for (let i = N.length + 4800; i < hitN - 4800; i++) tailPeak = Math.max(tailPeak, Math.abs(E[i]));
  const rms = (a0, b0) => { let s = 0, c = 0; for (let i = Math.floor(a0 * 48000) * 2; i < Math.min(E.length, Math.floor(b0 * 48000) * 2); i++) { s += E[i] * E[i]; c++; } return c ? +(10 * Math.log10(s / c + 1e-20)).toFixed(1) : null; };
  const pauses = planned.slice(1, -1).map(([a0, b0]) => rms(a0 + 0.1, b0 - 0.1)).filter((x) => x != null);
  const sil = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', mp4, '-map', '0:a', '-af', 'silencedetect=noise=-50dB:d=0.4', '-f', 'null', '-'], { allowFail: true }).stderr;
  const silences = [...sil.matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((x) => [+x[1], +x[2]]);
  // the TTS word timings run on past the audible end of a word (measured up to 0.37 s in FILES 001),
  // so a planned pause may start up to 0.4 s before the aligned word end; it may not end late
  const unplanned = silences.filter(([s0, s1]) => !planned.some(([p0, p1]) => s0 >= p0 - 0.4 && s1 <= p1 + 0.15));
  const Ls = STANDARDS.loudness, frames = Number(v.nb_frames);
  const checks = {
    'video 1920x1080': v.width === 1920 && v.height === 1080, 'frame rate 30': fn / fd === 30,
    [`frames ${Math.round(D * FPS)} (${D} s, from the narration)`]: frames === Math.round(D * FPS),
    'H.264 yuv420p': v.codec_name === 'h264' && v.pix_fmt === 'yuv420p', 'AAC 48 kHz stereo': a.codec_name === 'aac' && Number(a.sample_rate) === 48000 && a.channels === 2,
    'audio ends within 0.1 s of the picture': Math.abs(Number(a.duration) - frames / FPS) <= 0.1,
    'picture identical to the render (stream copy)': vmd5(mp4) === picMd5,
    [`true peak <= ${Ls.truePeakDb} dBTP`]: L.truePeak <= Ls.truePeakDb + 0.05,
    'no music under the intro or the narration (decoded MP4 = narration x gain, AAC noise only)': 10 * Math.log10(se / sr) < -25 && tailPeak < 0.003,
    'music present under the outro': outro.integrated != null && outro.integrated > -40,
    'no silence outside the intro, planned pauses and the outro gap': unplanned.length === 0,
  };
  qa.files[rel(mp4)] = { sha256: sha256File(mp4), bytes: fs.statSync(mp4).size, master: m.dir, gainDb: m.rep.gainDb, width: v.width, height: v.height, frames, seconds: frames / FPS,
    loudness: L, brandTarget: `${Ls.integratedLufs} LUFS ± ${Ls.toleranceLu} (${Math.abs(L.integrated - Ls.integratedLufs) <= Ls.toleranceLu ? 'met' : 'NOT met: open editorial decision, see report'})`,
    outroSegment: outro, residualVsNarrationDb: +(10 * Math.log10(se / sr)).toFixed(1), peakBetweenLastWordAndHit: tailPeak, pauseRmsDbfs: { min: Math.min(...pauses), max: Math.max(...pauses), count: pauses.length },
    silences: silences.length, unplannedSilences: unplanned, checks, pass: Object.values(checks).every(Boolean) };
  for (const [k, ok] of Object.entries(checks)) console.log(`${ok ? 'PASS' : 'FAIL'}  ${rel(mp4).split('/').slice(-2).join('/')}: ${k}`);
  console.log(`      ${L.integrated} LUFS, TP ${L.truePeak} dBTP, LRA ${L.lra}; residual ${qa.files[rel(mp4)].residualVsNarrationDb} dB; pauses ${Math.min(...pauses)}..${Math.max(...pauses)} dBFS`);
}
const MP4 = outputs[0][1];

// ---- 3. subtitles
const { buildSubtitles } = await import(pathToFileURL(join(REEL, 'src', 'timeline.ts')).href);
const subs = buildSubtitles(nt, d.subtitles);
const tc = (s) => { const ms = Math.round(s * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
const srt = subs.map((s, i) => `${i + 1}\n${tc(s.start)} --> ${tc(s.end)}\n${s.text}\n`).join('\n');
fs.writeFileSync(join(OUT, `${name}.srt`), srt); fs.writeFileSync(join(OUT, 'alt-narration-untouched', `${name}.srt`), srt);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), scriptText = sc.lines.map((l) => l.text).join(' ');
const cps = subs.map((s) => s.text.length / (s.end - s.start));
qa.subtitles = { chunks: subs.length, textMatchesScript: norm(subs.map((s) => s.text).join(' ')) === norm(scriptText), exactTextMatch: subs.map((s) => s.text).join(' ') === scriptText.replace(/\s+/g, ' '),
  shortestSeconds: +Math.min(...subs.map((s) => s.end - s.start)).toFixed(2), longestChars: Math.max(...subs.map((s) => s.text.length)), overlaps: subs.filter((s, i) => i && s.start < subs[i - 1].end - 1e-6).length,
  maxCharsPerSecond: +Math.max(...cps).toFixed(1), meanCharsPerSecond: +(cps.reduce((a, b) => a + b, 0) / cps.length).toFixed(1), over20cps: cps.filter((x) => x > 20).length,
  startsBeforeWord: +Math.max(...subs.map((s) => { const w = words.find((x) => x.start >= s.start - 0.3); return w ? w.start - s.start : 0; })).toFixed(2) };
console.log(`[qa] subtitles: ${subs.length} chunks; text = script: ${qa.subtitles.textMatchesScript} (exact ${qa.subtitles.exactTextMatch}); shortest ${qa.subtitles.shortestSeconds} s; longest ${qa.subtitles.longestChars} chars; overlaps ${qa.subtitles.overlaps}; max ${qa.subtitles.maxCharsPerSecond} cps`);

// ---- 4. speech-to-text of the final audio
if (!argv.includes('--no-stt')) {
  const KEY = elevenLabsKey();
  if (!KEY) qa.stt = { skipped: 'no ELEVENLABS_API_KEY' };
  else {
    const wav = join(QA, '_final-audio.mp3');
    ff(['-i', MP4, '-vn', '-ac', '1', '-ar', '22050', '-b:a', '64k', wav]);
    const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('file', new Blob([fs.readFileSync(wav)]), 'final.mp3');
    const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd });
    fs.unlinkSync(wav);
    if (!r.ok) qa.stt = { error: `${r.status} ${(await r.text()).slice(0, 200)}` };
    else {
      const heard = (await r.json()).text, tags = heard.match(/\[[^\]]*\]|\([^)]*\)/g) || [];
      const UKUS = { despatch: 'dispatch', centre: 'center', centres: 'centers', neighbourhoods: 'neighborhoods' };
      // spoken day-of-month ordinals ("twenty-eighth") as digits ("28th"), the way the line-by-line check heard them
      const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30 };
      const ordinals = (s) => s.replace(/\b(?:(twenty|thirty)[- ])?(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|thirtieth)\b/gi, (m, tens, o) => { const n = (tens ? (tens.toLowerCase() === 'twenty' ? 20 : 30) : 0) + ORD[o.toLowerCase()]; return `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`; });
      const fold = (s) => ordinals(s).replace(/[A-Za-z]+/g, (w) => UKUS[w.toLowerCase()] || w);
      const c = compareText(fold(scriptText), fold(heard.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')));
      qa.stt = { heard, soundTags: tags, wordsOk: c.wordsOk, diff: c.diff, numbersScript: c.numbersScript, numbersHeard: c.numbersHeard };
    }
  }
  console.log(`[qa] STT of the final audio: ${qa.stt.wordsOk ? 'matches the approved script word for word' : JSON.stringify(qa.stt).slice(0, 400)}`);
}

// ---- 5. black / frozen frames, contact sheets, safe-zone frames
const scan = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', MP4, '-vf', 'blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.0005:d=3', '-an', '-f', 'null', '-'], { allowFail: true }).stderr;
qa.black = [...scan.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
qa.freezes = [...scan.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_end: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
console.log(`[qa] black segments: ${qa.black.length}; still holds of 3 s or more: ${qa.freezes.length ? qa.freezes.map((f) => f.join('-')).join(', ') : 'none'}`);
for (const f of fs.readdirSync(QA)) if (/^(sheet|safe)-.*\.(png|jpg)$/.test(f)) fs.unlinkSync(join(QA, f));
ff(['-i', MP4, '-vf', "select='not(mod(n\\,15))',scale=384:-1,tile=5x6:padding=4:color=0x333333", '-vsync', 'vfr', '-q:v', '3', join(QA, 'sheet-%02d.jpg')]);
qa.sheets = fs.readdirSync(QA).filter((f) => /^sheet-\d+\.jpg$/.test(f)).length;
const SZ = { top: 54, bottom: 1026, left: 96, right: 1824 };
const keyT = [['intro', 1.5], ['title', nt.lines[5].end - 0.2], ['stepup', nt.lines[11].end + 0.3], ['iberia', nt.lines[32].end + 0.3], ['india', nt.lines[28].end + 0.3], ['outro', HIT + 1.0]];
for (const [n, t] of keyT) ff(['-ss', t.toFixed(3), '-i', MP4, '-frames:v', '1', '-vf', `drawbox=x=${SZ.left}:y=${SZ.top}:w=${SZ.right - SZ.left}:h=${SZ.bottom - SZ.top}:color=0xF1CC3D@0.9:t=3,drawbox=x=0:y=${Math.round(1080 * 0.86)}:w=1920:h=${1080 - Math.round(1080 * 0.86)}:color=0xFF0000@0.25:t=fill`, '-update', '1', join(QA, `safe-${n}.png`)]);
qa.safeZoneFrames = { note: 'yellow = 16:9 safe zone (brand/formats.mjs); red band = bottom 14 %, where mobile players draw the progress bar and controls when paused', frames: keyT.map(([n, t]) => `qa/safe-${n}.png @ ${t.toFixed(2)} s`) };

// ---- 6. cover (title scene, no subtitles, no preview mark)
const titleLine = nt.lines.find((l) => l.scene === 'title'), coverT = titleLine.end - 0.2, coverProps = join(OUT, 'cover-props.json');
fs.writeFileSync(coverProps, JSON.stringify({ reel: id, voice: 'final', audio: null, preview: false, cover: true }));
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
sh(npx, ['remotion', 'still', 'src/index.ts', 'Documentary', join(OUT, 'cover.png'), `--frame=${Math.round(coverT * FPS)}`, `--props=${coverProps}`, '--timeout=240000'], { cwd: REEL, shell: true });
ff(['-i', join(OUT, 'cover.png'), '-vf', 'scale=1280:720:flags=lanczos', '-q:v', '2', '-frames:v', '1', '-update', '1', join(OUT, 'cover-1280x720.jpg')]);
qa.cover = { seconds: +coverT.toFixed(2), files: ['cover.png (1920x1080)', 'cover-1280x720.jpg (YouTube thumbnail size, under 2 MB)'], jpgBytes: fs.statSync(join(OUT, 'cover-1280x720.jpg')).size };

// chapters for the video description (YouTube: the first must be 0:00, each at least 10 s)
const chapTimes = d.chapters.map((c) => { const i = sc.lines.findIndex((l) => l.chapter === c.n); return { ...c, t: i === 0 ? 0 : nt.lines[i - 1].end + 0.25 }; });
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
fs.writeFileSync(join(OUT, 'chapters.txt'), chapTimes.map((c) => `${mmss(c.t)} ${String(c.n).padStart(2, '0')} · ${c.title}`).join('\n') + '\n');
qa.chapters = { list: chapTimes.map((c) => [mmss(c.t), c.title]), shortestSeconds: +Math.min(...chapTimes.map((c, i) => (chapTimes[i + 1]?.t ?? D) - c.t)).toFixed(1) };
fs.writeFileSync(join(OUT, 'qa.json'), JSON.stringify(qa, null, 1) + '\n');

// ---- 7. build record
const ver = (p) => JSON.parse(fs.readFileSync(join(REEL, 'node_modules', p, 'package.json'), 'utf8')).version;
const man = JSON.parse(fs.readFileSync(join(REEL, '..', 'assets', 'footage', 'files-001', 'manifest.json'), 'utf8'));
const used = new Set(); const walk = (o) => { for (const [k, v] of Object.entries(o)) { if (k === 'footage' && typeof v === 'string') used.add(v); else if (v && typeof v === 'object') walk(v); } }; walk(d.scenes);
const P = qa.files[rel(MP4)], A2 = qa.files[rel(outputs[1][1])];
const md = [
  `# ${name}.mp4 — build record`, '',
  `Rendered for editorial review on ${new Date().toISOString().slice(0, 10)}. **Not published, not uploaded, not committed.**`, '',
  '| | |', '|---|---|',
  `| File | \`${rel(MP4)}\`, ${(P.bytes / 1048576).toFixed(1)} MB, sha256 \`${P.sha256}\` |`,
  `| Alternate | \`${rel(outputs[1][1])}\` (narration untouched, 0 dB), sha256 \`${A2.sha256}\` |`,
  `| Picture | 1920x1080, 30 fps, ${P.frames} frames, H.264 yuv420p CRF 16; render \`${rel(PIC)}\` sha256 \`${sha256File(PIC)}\`; video stream copied unchanged into both MP4s |`,
  `| Sound | AAC 320 kb/s 48 kHz stereo. Primary: static +${P.gainDb} dB on the narration, ${P.loudness.integrated} LUFS, ${P.loudness.truePeak} dBTP. Alternate: ${A2.loudness.integrated} LUFS, ${A2.loudness.truePeak} dBTP. No compression or limiting. |`,
  `| Length | ${D} s = 2.5 s FILES intro + narration (spoken ${nt.lines[0].start}–${nt.lines.at(-1).end} s) + gap to the logo hit (${HIT} s) + ${plan.outroSeconds} s outro. Derived from the narration; no fixed duration. |`,
  `| Script | \`${sc.source.file}\` sha256 \`${sc.source.sha256}\`; ${sc.lines.length} narrated paragraphs, narrated text sha256 \`${sc.source.narratedSha256}\` |`,
  `| Narrator | ${nt.voice.name}, voice id \`${nt.voice.voiceId}\`, model \`${nt.model}\`, settings \`${JSON.stringify(nt.settings)}\`, ${nt.outputFormat} |`,
  `| Narration | \`narration/final/${id}/narration.wav\` sha256 \`${nt.sha256}\`; STT check ${nt.lines.length}/${nt.lines.length} paragraphs word for word on the first take; ElevenLabs request ids in timing.json |`,
  `| Music | Outro only. musical engine commit \`02b5535\` (read-only snapshot), preset \`${plan.preset}\` sha256 \`${plan.presetSha256}\`, seed ${plan.seed}, palette \`${d.audio.palette}\`, \`--sample-free\`; render sha256 \`${plan.renders[d.audio.palette].sha256}\`; segment ${HIT}–${D} s, fades 0.25/0.8 s |`,
  `| Footage | ${used.size} Pexels clips (Pexels License), graded to the ink/ivory duotone: ${[...used].map((s) => `${s} (#${man[s].pexelsId}, ${man[s].author})`).join('; ')}. Hashes in \`offpage/assets/footage/files-001/manifest.json\`. |`,
  `| Map | Natural Earth 1:110m land via world-atlas 2.0.2 (public domain) |`,
  `| Software | Remotion ${ver('remotion')}, @remotion/cli ${ver('@remotion/cli')}, React ${ver('react')}, TypeScript ${ver('typescript')}, Node ${process.version}; ffmpeg-static ${MODULE_SOURCES['ffmpeg-static']?.version ?? '?'} |`,
  `| Licence basis | Remotion Free License (OFFPAGE operated by one individual; see README) |`,
  '', '## Reproduce', '', 'From `offpage/reel/` (Node 24; `ELEVENLABS_API_KEY` and `PEXELS_API_KEY` in the environment only for steps that call those APIs):', '', '```bash',
  'node scripts/files/script-lines.mjs --write                       # parse the approved script.md (verifies its sha256)',
  'node scripts/files/make-script-json.mjs                           # scenes + pauses; text unchanged',
  `node scripts/files/narrate-files.mjs --reel ${id} --final         # FROZEN: refuses to overwrite`,
  `node scripts/fit-music.mjs --reel ${id} --final --palettes ${d.audio.palette} --build-at ${plan.buildAt}`,
  `node scripts/files/master.mjs --reel ${id} && node scripts/files/master.mjs --reel ${id} --gain-db 0`,
  'node scripts/files/fetch-footage.mjs                              # skips clips whose graded hash matches',
  `node scripts/files/prepare-files.mjs --reel ${id}`,
  `node scripts/files/render-picture.mjs --reel ${id} --out ${rel(dirname(PIC))}   # H.264 CRF 16 yuv420p, muted; 1000-frame chunks, retried, joined by stream copy`,
  `node scripts/files/final-qa.mjs --reel ${id} --out ${rel(OUT)} --name ${name}`, '```', '',
  '## QA results', '', '```json', JSON.stringify({ primary: P.checks, alternate: A2.checks, subtitles: qa.subtitles, sttWordsOk: qa.stt?.wordsOk, black: qa.black, stillHolds: qa.freezes }, null, 1), '```', '',
].join('\n');
fs.writeFileSync(join(OUT, 'BUILD.md'), md);
console.log(`[qa] wrote ${rel(OUT)}: MP4 x2, SRT, cover, qa/ (${qa.sheets} sheets, safe-zone frames), qa.json, BUILD.md`);
