/*
 * Technical QA of a rendered Reel: picture format, duration, audio loudness, peaks and silence.
 * Layout (safe zone, minimum text size) is enforced while rendering: draw.ts refuses to render a
 * layout that breaks it.
 *
 *   node scripts/verify.mjs <file.mp4> --voice <alistair|george|max|final> [--reel 2026-11-19-shenzhen] [--json out.json]
 * The expected length comes from the music plan fitted to that narration (no fixed duration).
 * Exit code 1 if any check fails.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, FFPROBE, sh } from '../../tools/lib/common.mjs';
import { FORMATS } from '../../brand/formats.mjs';
import { STANDARDS } from '../../brand/brand.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const file = argv.find((a, i) => !a.startsWith('--') && !['--reel', '--json', '--voice'].includes(argv[i - 1]));
if (!file || !fs.existsSync(file)) { console.error('usage: node scripts/verify.mjs <file.mp4> [--reel id] [--json out.json]'); process.exit(2); }
const reel = JSON.parse(fs.readFileSync(join(REEL, 'reels', `${arg('--reel', '2026-11-19-shenzhen')}.json`), 'utf8'));
const fmt = FORMATS[reel.format];
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const vkey = arg('--voice') === 'final' ? voices.primary : arg('--voice');
if (!vkey) { console.error('verify: --voice <key> is required (the length comes from its music plan)'); process.exit(2); }
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${reel.id}-${vkey}.json`), 'utf8'));
const expectFrames = Math.round(plan.end * reel.fps);

const probe = JSON.parse(sh(FFPROBE, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout);
const v = probe.streams.find((s) => s.codec_type === 'video'), a = probe.streams.find((s) => s.codec_type === 'audio');
const [fn, fd] = v.r_frame_rate.split('/').map(Number), fps = fn / fd;
const frames = Number(v.nb_frames), vDur = frames / fps;

// loudness (EBU R128) and true peak over the whole file
const ebu = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true }).stderr;
const summary = ebu.slice(ebu.lastIndexOf('Summary:')).replace(/\r/g, '');   // ffmpeg on Windows writes CRLF
const num = (re) => { const m = summary.match(re); return m ? Number(m[1]) : null; };
const lufs = num(/I:\s+(-?[\d.]+) LUFS/), tp = num(/True peak:\s*\n\s*Peak:\s+(-?[\d.]+) dBFS/);
// silence: any run of 0.4 s below -50 dBFS
const sil = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-map', '0:a', '-af', 'silencedetect=noise=-50dB:d=0.4', '-f', 'null', '-'], { allowFail: true }).stderr;
const silences = [...sil.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Number(m[1]));

const L = STANDARDS.loudness, checks = {
  'video 1080x1920': v.width === fmt.width && v.height === fmt.height,
  [`frame rate ${reel.fps}`]: Math.abs(fps - reel.fps) < 1e-6,
  [`frames ${expectFrames} (${plan.end} s, from the narration)`]: frames === expectFrames,
  'H.264, yuv420p': v.codec_name === 'h264' && v.pix_fmt === 'yuv420p',
  'audio present (AAC, 48 kHz)': !!a && a.codec_name === 'aac' && Number(a.sample_rate) === 48000,
  [`audio ends within 0.1 s of the picture`]: !!a && Math.abs(Number(a.duration) - vDur) <= 0.1,
  [`integrated loudness ${L.integratedLufs} ± ${L.toleranceLu} LU`]: lufs != null && Math.abs(lufs - L.integratedLufs) <= L.toleranceLu,
  [`true peak <= ${L.truePeakDb} dBTP`]: tp != null && tp <= L.truePeakDb + 0.05,
  'no silence of 0.4 s or more': silences.length === 0,
};
const report = { file: file.replaceAll('\\', '/'), width: v.width, height: v.height, fps, frames, videoSeconds: +vDur.toFixed(3), container: Number(probe.format.duration), audio: a ? { codec: a.codec_name, rate: Number(a.sample_rate), seconds: Number(a.duration) } : null, lufs, truePeakDb: tp, silences, checks, pass: Object.values(checks).every(Boolean) };
for (const [k, ok] of Object.entries(checks)) console.log(`${ok ? 'PASS' : 'FAIL'}  ${k}`);
console.log(`      ${v.width}x${v.height} ${fps} fps, ${frames} frames (${vDur.toFixed(3)} s); ${lufs} LUFS, true peak ${tp} dBTP`);
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(report, null, 2) + '\n');
if (!report.pass) process.exitCode = 1;
