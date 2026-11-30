/*
 * Sync and integrity checks for a narration-only OFFPAGE NOW final (OFFPAGE NOW 005):
 *   - speech-to-text of the final MP4's audio WITH word timestamps, matched in order against the frozen
 *     narration timing's words: per-word start offset (picture cue time vs heard time)
 *   - the MP4's decoded audio against the production master: sample offset and residual (AAC coding only?)
 *   - decoded clipping, the last spoken word vs the outro hit, the transcript's last words (no tagline)
 *
 *   node scripts/now/sync-qa.mjs --reel <id> --mp4 <final.mp4> --master <master.wav> --out <qa.json>
 */
import fs from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, sh, sha256File, elevenLabsKey } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel'), MP4 = resolve(REEL, arg('--mp4')), MASTER = resolve(REEL, arg('--master')), OUTF = resolve(REEL, arg('--out'));
const nt = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'final', id, 'timing.json'), 'utf8'));
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${id}-${voices.primary}.json`), 'utf8'));
const f32 = (f, ch = 2) => { const b = sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', f, '-map', '0:a:0', '-ac', String(ch), '-ar', '48000', '-f', 'f32le', '-'], { encoding: 'buffer' }).stdout; return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

// 1. STT with word timestamps
const wav = OUTF.replace(/\.json$/, '._stt.wav');
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', MP4, '-vn', '-ac', '1', '-ar', '16000', wav]);
const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('file', new Blob([fs.readFileSync(wav)]), 'final.wav');
const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': elevenLabsKey() }, body: fd });
fs.unlinkSync(wav);
if (!r.ok) throw new Error('STT ' + r.status);
const j = await r.json(), heard = j.words.filter((w) => w.type === 'word');
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^(\d+)(st|nd|rd|th)$/, '$1');
const ref = nt.lines.flatMap((l) => l.words.map((w) => ({ w: w.w, start: w.start, line: l.key })));
const pairs = []; let k = 0;
for (const rw of ref) { for (let s = k; s < Math.min(heard.length, k + 4); s++) if (norm(heard[s].text) === norm(rw.w)) { pairs.push({ word: rw.w, line: rw.line, cue: rw.start, heard: heard[s].start, d: +(heard[s].start - rw.start).toFixed(3) }); k = s + 1; break; } }
const ds = pairs.map((p) => p.d).sort((a, b) => a - b), med = ds[ds.length >> 1];
const worst = [...pairs].sort((a, b) => Math.abs(b.d - med) - Math.abs(a.d - med)).slice(0, 5);
// 2. decoded audio vs master
const A = f32(MP4), M = f32(MASTER);
const win = 48000 * 2, at = Math.round(48000 * 10) * 2;   // a 1 s stereo window at 10 s (speech)
let best = { lag: 0, err: Infinity };
for (let lag = -4096; lag <= 4096; lag++) { let e = 0; for (let i = 0; i < win; i += 8) { const a = A[at + i + lag * 2] ?? 0, m = M[at + i]; e += (a - m) ** 2; } if (e < best.err) best = { lag, err: e }; }
let sig = 0, res = 0; const n = Math.min(M.length, A.length - Math.max(0, best.lag * 2));
for (let i = 0; i < n; i++) { const m = M[i], a = A[i + best.lag * 2] ?? 0; sig += m * m; res += (a - m) ** 2; }
let clip = 0; for (const v of A) if (Math.abs(v) >= 0.99997) clip++;
const lastWordEnd = Math.max(...heard.map((w) => w.end));
const qa = {
  file: MP4, sha256: sha256File(MP4), createdUtc: new Date().toISOString(),
  sync: { matchedWords: pairs.length, scriptWords: ref.length, medianOffsetS: med, minOffsetS: ds[0], maxOffsetS: ds.at(-1), within100ms: pairs.filter((p) => Math.abs(p.d - med) <= 0.1).length, worst },
  audioVsMaster: { master: MASTER, masterSha256: sha256File(MASTER), lagSamples: best.lag, residualDb: +(10 * Math.log10(res / sig)).toFixed(1) },
  decodedClippedSamples: clip,
  ending: { lastHeardWordEnd: +lastWordEnd.toFixed(2), outroHit: plan.hit, end: plan.end, transcriptTail: j.text.split(/\s+/).slice(-8).join(' ') },
  transcript: j.text,
};
fs.writeFileSync(OUTF, JSON.stringify(qa, null, 1) + '\n');
console.log(JSON.stringify({ ...qa, transcript: undefined }, null, 1));
