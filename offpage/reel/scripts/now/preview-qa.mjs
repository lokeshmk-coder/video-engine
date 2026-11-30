/*
 * Light QA for a half-resolution preview (the full final-qa.mjs runs on the 1080x1920 final).
 *   node scripts/now/preview-qa.mjs --reel <id> --mp4 out/now-004/preview/<name>.mp4 [--stt]
 * Writes next to the MP4: <name>.srt (the same chunks as burned in) and <name>.qa.json:
 *   format (size, fps, frames vs the plan, codecs), loudness and true peak, black frames and still holds,
 *   subtitles (text = script, no overlaps, shortest, longest), optional speech-to-text of the preview audio.
 */
import fs from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FFMPEG, FFPROBE, sh, sha256File, elevenLabsKey } from '../../../tools/lib/common.mjs';
import { compareText } from '../../../tools/lib/stt-compare.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel'), MP4 = join(REEL, arg('--mp4')), stem = MP4.replace(/\.mp4$/, '');
const reel = JSON.parse(fs.readFileSync(join(REEL, 'reels', `${id}.json`), 'utf8'));
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const nt = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'final', id, 'timing.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${id}-${voices.primary}.json`), 'utf8'));
const { buildSubtitles } = await import(pathToFileURL(join(REEL, 'src', 'timeline.ts')).href);
const subs = buildSubtitles(nt, reel.subtitles);

// subtitles
const ts = (s) => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
fs.writeFileSync(`${stem}.srt`, subs.map((s, i) => `${i + 1}\n${ts(s.start)} --> ${ts(s.end)}\n${s.text}\n`).join('\n'));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9%$]+/g, ' ').trim();
const script = nt.lines.map((l) => l.text).join(' ');
const subtitles = { chunks: subs.length, textMatchesScript: norm(subs.map((s) => s.text).join(' ')) === norm(script), overlaps: subs.filter((s, i) => i && s.start < subs[i - 1].end).length, shortestSeconds: +Math.min(...subs.map((s) => s.end - s.start)).toFixed(2), longestChars: Math.max(...subs.map((s) => s.text.length)), highlighted: subs.filter((s) => s.hl.length).map((s) => s.text) };

// format
const p = JSON.parse(sh(FFPROBE, ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', MP4]).stdout);
const v = p.streams.find((s) => s.codec_type === 'video'), a = p.streams.find((s) => s.codec_type === 'audio');
const expected = Math.round(plan.end * 30);
const format = { width: v.width, height: v.height, fps: v.r_frame_rate, frames: Number(v.nb_read_frames), expectedFrames: expected, framesOk: Number(v.nb_read_frames) === expected, video: `${v.codec_name} ${v.pix_fmt}`, audio: a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : null, seconds: Number(p.format.duration) };

// loudness, black, freeze
const err = (af, vf) => sh(FFMPEG, ['-hide_banner', '-nostats', '-i', MP4, ...(af ? ['-af', af, '-vn'] : ['-vf', vf, '-an']), '-f', 'null', '-'], { allowFail: true }).stderr.replace(/\r/g, '');
const L = err('ebur128=peak=true').split('Summary:').pop(), num = (s, re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; };
const audio = { lufs: num(L, /I:\s+(-?[\d.]+) LUFS/), truePeak: num(L, /True peak:\s*\n\s*Peak:\s+(-?[\d.]+) dBFS/) };
const black = [...err(null, 'blackdetect=d=0.1:pic_th=0.98').matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
const freezes = [...err(null, 'freezedetect=n=0.001:d=2').matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)/g)].map((m) => ({ start: +m[1], seconds: +m[2] }));

// speech-to-text of the preview audio (optional; uses the API)
let stt = null;
if (argv.includes('--stt')) {
  const KEY = elevenLabsKey(), wav = `${stem}._stt.wav`;
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', MP4, '-t', String(plan.hit), '-ac', '1', '-ar', '16000', wav]);
  const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('file', new Blob([fs.readFileSync(wav)]), 'preview.wav');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd });
  fs.unlinkSync(wav);
  if (r.ok) { const heard = (await r.json()).text, fold = (s) => s.replace(/\boff[\s-]?page\b/gi, 'offpage').replace(/\$\s?([\d.,]+)(\s*(?:billion|million|trillion))?/gi, (_, n, u) => `${n}${u ?? ''} dollars`).replace(/(\d)\s?%/g, '$1 percent').replace(/\bcenters\b/gi, 'centres'); const c = compareText(fold(script), fold(heard)); stt = { wordsOk: c.wordsOk, diff: c.diff, numbersOk: c.numbersOk, numbersScript: c.numbersScript, numbersHeard: c.numbersHeard, heard }; }
  else stt = { error: `${r.status}` };
}
const qa = { file: basename(MP4), sha256: sha256File(MP4), createdUtc: new Date().toISOString(), format, audio, black, freezes, subtitles, stt };
fs.writeFileSync(`${stem}.qa.json`, JSON.stringify(qa, null, 1) + '\n');
console.log(JSON.stringify({ ...qa, stt: stt && { wordsOk: stt.wordsOk, numbersOk: stt.numbersOk, diff: stt.diff } }, null, 1));
