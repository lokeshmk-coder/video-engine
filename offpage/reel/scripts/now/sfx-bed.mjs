/*
 * Build a reel's sound-effects bed from sfx/<id>.sfx.json and the frozen narration timing.
 *   node scripts/now/sfx-bed.mjs --reel now-004-ai-borrowed-money
 *   -> out/audio/<id>/sfx/bed.wav (48 kHz stereo, 24-bit, exactly the reel's length) + bed.report.json
 *
 * Each event starts on a narration word ("cue" + "offset"), at a scene's first frame ("sceneStart") or
 * at a fixed time ("at"); it is trimmed ("dur" or "until" a word), faded, and its level set so the
 * processed clip measures the event's "lufs" (ebur128). Nothing is set by ear. The report gives, for
 * every narration line, how far the bed sits under the voice (RMS over the line, dB), and the bed's
 * loudness and true peak. The bed is mixed by audio-revision.mjs --bed.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { FFMPEG, sh, ensureDir, sha256File } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel');
const spec = JSON.parse(fs.readFileSync(join(REEL, 'sfx', `${id}.sfx.json`), 'utf8'));
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const NAR = join(REEL, 'narration', 'final', id), nt = JSON.parse(fs.readFileSync(join(NAR, 'timing.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(join(REEL, 'music', 'plans', `${id}-${voices.primary}.json`), 'utf8'));
if (plan.narration.sha256 !== nt.sha256) { console.error('[sfx-bed] REFUSING: the music plan was fitted to a different narration'); process.exit(1); }
const D = plan.end, OUT = ensureDir(join(REEL, 'out', 'audio', id, 'sfx')), TMP = ensureDir(join(OUT, '_tmp'));
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const lufs = (f) => { const s = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true }).stderr.split('Summary:').pop().replace(/\r/g, ''); const n = (re) => { const m = s.match(re); return m ? parseFloat(m[1]) : null; }; return { I: n(/I:\s+(-?[\d.]+) LUFS/), TP: n(/True peak:\s*\n\s*Peak:\s+(-?[\d.]+) dBFS/) }; };
const word = ([k, w]) => { const l = nt.lines.find((x) => x.key === k); const hit = l?.words.find((x) => x.w === w); if (!hit) throw new Error(`no word "${w}" in ${k}`); return hit; };
const sceneStart = (name) => { const i = nt.lines.findIndex((l) => l.scene === name); if (i < 0) throw new Error(`no scene ${name}`); return i ? nt.lines[i].clipStart : 0; };
const probe = (f) => Number(sh(FFMPEG.replace(/ffmpeg(\.exe)?$/i, (m) => m), ['-hide_banner', '-i', f], { allowFail: true }).stderr.match(/Duration: (\d+):(\d+):([\d.]+)/).slice(1).reduce((a, x, i) => a + Number(x) * [3600, 60, 1][i], 0));

const events = [];
for (const [i, e] of spec.events.entries()) {
  const src = join(REEL, 'sfx', spec.soundsFrom ?? id, `${e.sound}.mp3`);   // soundsFrom: reuse another reel's generated sounds
  if (!fs.existsSync(src)) throw new Error(`missing sound ${e.sound} (run sfx-gen.mjs)`);
  const start = Math.max(0, (e.at != null ? e.at : e.sceneStart ? sceneStart(e.sceneStart) : word(e.cue).start) + (e.offset ?? 0));
  const full = probe(src), dur = Math.min(full, e.dur ?? (e.until ? word(e.until).end - start : full), D - start);
  const fi = e.fadeIn ?? 0.01, fo = Math.min(e.fadeOut ?? 0.05, dur / 2);
  const shaped = join(TMP, `e${i}-shaped.wav`), placed = join(TMP, `e${i}.wav`);
  ff(['-i', src, '-af', `aresample=48000,aformat=channel_layouts=stereo,atrim=0:${dur.toFixed(3)},afade=t=in:st=0:d=${fi},afade=t=out:st=${(dur - fo).toFixed(3)}:d=${fo}`, '-c:a', 'pcm_f32le', shaped]);
  const m = lufs(shaped), gain = e.lufs - m.I, ms = Math.round(start * 1000);
  ff(['-i', shaped, '-af', `volume=${gain.toFixed(2)}dB,adelay=${ms}|${ms},apad=whole_dur=${D}`, '-c:a', 'pcm_f32le', placed]);
  events.push({ sound: e.sound, start: +start.toFixed(3), dur: +dur.toFixed(3), fadeIn: fi, fadeOut: fo, measuredLufs: m.I, targetLufs: e.lufs, gainDb: +gain.toFixed(2), file: placed });
  console.log(`[sfx-bed] ${e.sound.padEnd(12)} ${start.toFixed(2).padStart(6)} s  ${dur.toFixed(2)} s  ${m.I} -> ${e.lufs} LUFS (${gain >= 0 ? '+' : ''}${gain.toFixed(1)} dB)`);
}
const bed = join(OUT, 'bed.wav');
ff([...events.flatMap((e) => ['-i', e.file]), '-filter_complex', `${events.map((_, i) => `[${i}:a]`).join('')}amix=inputs=${events.length}:normalize=0:duration=longest,atrim=0:${D}[o]`, '-map', '[o]', '-c:a', 'pcm_s24le', '-ar', '48000', bed]);
fs.rmSync(TMP, { recursive: true, force: true });

// margins: RMS of narration vs bed over each spoken line
const pcm = (f) => { const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4); };
const N = pcm(join(NAR, 'narration.wav')), B = pcm(bed), rms = (X, a, b) => { let s = 0, c = 0; for (let i = Math.floor(a * 48000); i < Math.min(X.length, b * 48000); i++) { s += X[i] * X[i]; c++; } return 10 * Math.log10(s / Math.max(1, c) + 1e-20); };
const margins = nt.lines.map((l) => ({ line: l.key, from: l.start, to: l.end, voiceDb: +rms(N, l.start, l.end).toFixed(1), bedDb: +rms(B, l.start, l.end).toFixed(1), underDb: +(rms(N, l.start, l.end) - rms(B, l.start, l.end)).toFixed(1) }));
const bl = lufs(bed);
const report = { reel: id, createdUtc: new Date().toISOString(), narration: { sha256: nt.sha256 }, spec: { file: `sfx/${id}.sfx.json`, sha256: sha256File(join(REEL, 'sfx', `${id}.sfx.json`)) }, seconds: D, bed: { file: `out/audio/${id}/sfx/bed.wav`, sha256: sha256File(bed), lufs: bl.I, truePeak: bl.TP }, minUnderVoiceDb: Math.min(...margins.map((m) => m.underDb)), margins, events: events.map(({ file, ...e }) => e) };
fs.writeFileSync(join(OUT, 'bed.report.json'), JSON.stringify(report, null, 1) + '\n');
console.log(`[sfx-bed] bed ${bl.I} LUFS, TP ${bl.TP}; under the voice: min ${report.minUnderVoiceDb} dB (${margins.map((m) => `${m.line} ${m.underDb}`).join(', ')})`);
