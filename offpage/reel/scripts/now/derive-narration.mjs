/*
 * Derive a revised frozen narration from an existing one by dropping lines, without any new
 * text-to-speech: the kept lines are the same ElevenLabs takes, byte for byte, re-assembled with the
 * script's own pre-roll, pauses and tail (narrate.mjs's assembly). The source narration is only read.
 *
 *   node scripts/now/derive-narration.mjs --from <id> --to <new id>
 *   needs narration/<new id>.script.json whose lines are a subset of the source script's lines
 *   (same key, scene and text); writes narration/final/<new id>/ like narrate.mjs --final:
 *   L<n>.mp3 / L<n>.wav (copies), narration.wav, timing.json (+ "derivedFrom"), stt-check.json (kept lines)
 * Checks: every kept line's text is identical to the source; the new narration.wav equals the source's
 * samples up to the end of the last kept line when the kept lines are a prefix (the usual case).
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { FFMPEG, sh, ensureDir, probeDuration, sha256File } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const from = arg('--from'), to = arg('--to');
const SRC = join(REEL, 'narration', 'final', from), OUT = join(REEL, 'narration', 'final', to);
if (fs.existsSync(join(OUT, 'timing.json'))) { console.error(`[derive] REFUSING: ${OUT} is frozen`); process.exit(1); }
const st = JSON.parse(fs.readFileSync(join(SRC, 'timing.json'), 'utf8'));
if (sha256File(join(SRC, 'narration.wav')) !== st.sha256) { console.error('[derive] REFUSING: source narration.wav does not match its timing'); process.exit(1); }
const sstt = JSON.parse(fs.readFileSync(join(SRC, 'stt-check.json'), 'utf8'));
const script = JSON.parse(fs.readFileSync(join(REEL, 'narration', `${to}.script.json`), 'utf8'));
for (const l of script.lines) {
  const s = st.lines.find((x) => x.key === l.key);
  if (!s || s.text !== l.text || s.scene !== l.scene) { console.error(`[derive] REFUSING: ${l.key} is not an unchanged line of ${from}`); process.exit(1); }
}
ensureDir(OUT);
const ff = (a) => sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...a]);
const silence = (s, o) => ff(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', s.toFixed(3), '-c:a', 'pcm_s16le', o]);
const parts = [], lines = [];
let t = 0;
{ const f = join(OUT, '_pre.wav'); silence(script.pre, f); parts.push(f); t += script.pre; }
for (const [idx, line] of script.lines.entries()) {
  const s = st.lines.find((x) => x.key === line.key);
  for (const e of ['mp3', 'wav']) fs.copyFileSync(join(SRC, `${line.key}.${e}`), join(OUT, `${line.key}.${e}`));
  const dur = probeDuration(join(OUT, `${line.key}.wav`)), shift = t - s.clipStart;
  lines.push({ ...s, clipStart: +t.toFixed(3), clipDuration: +dur.toFixed(3), start: +(s.start + shift).toFixed(3), end: +(s.end + shift).toFixed(3), words: s.words.map((w) => ({ w: w.w, start: +(w.start + shift).toFixed(3), end: +(w.end + shift).toFixed(3) })) });
  parts.push(join(OUT, `${line.key}.wav`)); t += dur;
  const gap = idx === script.lines.length - 1 ? script.tail : line.pauseAfter;
  if (gap > 0) { const g = join(OUT, `_gap${idx}.wav`); silence(gap, g); parts.push(g); t += gap; }
}
const list = join(OUT, '_concat.txt'), wav = join(OUT, 'narration.wav');
fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'pcm_s16le', '-ar', '48000', '-ac', '2', wav]);
for (const p of parts) if (/[\\/]_(pre|gap\d+)\.wav$/.test(p)) fs.unlinkSync(p);
fs.unlinkSync(list);

// prefix check: samples of the new narration vs the source, up to the end of the last kept line
const pcm = (f, sec) => spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-i', f, '-t', String(sec), '-f', 's16le', '-'], { maxBuffer: 1 << 30 }).stdout;
const keptPrefix = script.lines.every((l, i) => st.lines[i]?.key === l.key);
const lastEnd = lines[lines.length - 1].end;
const prefixIdentical = keptPrefix ? pcm(wav, lastEnd).equals(pcm(join(SRC, 'narration.wav'), lastEnd)) : null;
const duration = +probeDuration(wav).toFixed(3);
const timing = {
  ...st, reel: to, mode: 'final', createdUtc: new Date().toISOString(),
  script: { pre: script.pre, tail: script.tail, sha256: sha256File(join(REEL, 'narration', `${to}.script.json`)) },
  duration, sha256: sha256File(wav), lines,
  derivedFrom: { reel: from, narrationSha256: st.sha256, keptLines: script.lines.map((l) => l.key), droppedLines: st.lines.filter((l) => !script.lines.some((k) => k.key === l.key)).map((l) => l.key), newTts: false, prefixSamplesIdentical: prefixIdentical, note: 'kept lines are the source takes, unchanged; no text-to-speech was run' },
};
fs.writeFileSync(join(OUT, 'timing.json'), JSON.stringify(timing, null, 1) + '\n');
fs.writeFileSync(join(OUT, 'stt-check.json'), JSON.stringify(sstt.filter((r) => script.lines.some((l) => l.key === r.line)), null, 1) + '\n');
console.log(`[derive] ${to}: narration.wav ${duration.toFixed(3)} s (source ${st.duration} s); dropped ${timing.derivedFrom.droppedLines.join(', ') || 'none'}; samples identical to the source up to ${lastEnd.toFixed(2)} s: ${prefixIdentical}`);
