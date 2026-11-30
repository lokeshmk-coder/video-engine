/*
 * Emit a sidecar .srt subtitle file from the measured VO timing.
 *
 *   node scripts/srt.mjs                 -> out/<id>.srt
 *   SR_VIDEO=<config id> node scripts/srt.mjs
 *
 * Generic across every config — nothing video-specific lives here. One SRT
 * cue per SPOKEN line (the silent `hook` hold is skipped), each cue keyed
 * to that line's measured spoken span.
 *
 * Line -> window mapping is the SAME one captions.cues() uses in the
 * configs: VO.lines[i] pairs with the sub-beat key LINE_KEYS[i], where the
 * key is the bare beat name when that beat appears once and `<beat>_<n>`
 * when it repeats (scripts/tts.mjs assigns those exact keys). We rebuild
 * that key list here with the same `subKeys` rule, then read each line's
 * start/end from timing.json `lines[]` (the ordered per-line detail) by
 * key — so the SRT windows match the burned-in captions frame for frame.
 *
 * Depends only on scripts/lib/common.mjs. Does NOT touch mux.mjs or any
 * other script; run it alongside the normal build whenever you want the
 * sidecar file (e.g. for a YouTube caption upload).
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, TIMING_FILE, loadConfig, ensureDir } from './lib/common.mjs';

// same rule tts.mjs / the configs use: bare beat name if it occurs once,
// `<beat>_<n>` (1-based) if the beat name repeats across vo.lines.
function subKeys(lines) {
  const count = {};
  lines.forEach((l) => (count[l.beat] = (count[l.beat] || 0) + 1));
  const seen = {};
  return lines.map((l) => {
    seen[l.beat] = (seen[l.beat] || 0) + 1;
    return count[l.beat] > 1 ? `${l.beat}_${seen[l.beat]}` : l.beat;
  });
}

// seconds -> "HH:MM:SS,mmm"
function srtTime(sec) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const milli = ms % 1000;
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(h)}:${p(m)}:${p(s)},${p(milli, 3)}`;
}

const CONFIG = loadConfig();
const ID = CONFIG.meta.id;

let timing;
try {
  timing = JSON.parse(fs.readFileSync(TIMING_FILE, 'utf8'));
} catch (e) {
  console.error(`No timing.json for "${ID}" — run \`npm run tts\` (or \`npm run build\`) first.`);
  process.exit(1);
}

const voLines = (CONFIG.vo && CONFIG.vo.lines) || [];
const keys = subKeys(voLines);
// key -> spoken text (only lines that actually have text)
const textByKey = {};
voLines.forEach((l, i) => {
  if (l.text) textByKey[keys[i]] = l.text.trim();
});

// Preferred source: timing.json `lines[]` — already in timeline order,
// one row per line with its measured spoken span. Keep the spoken rows we
// have text for and pair each with its window.
let rows = (timing.lines || [])
  .filter((r) => !r.silent && textByKey[r.key] != null)
  .map((r) => ({ start: r.start, end: r.end, text: textByKey[r.key] }));

// Fallback for legacy timing.json written before tts.mjs emitted `lines[]`:
// pair each VO line with timing.beats[<key>], in vo.lines order — the exact
// mapping captions.cues() uses (it reads B[key] === timing.beats[key]).
if (!rows.length) {
  rows = voLines
    .map((l, i) => ({ l, w: (timing.beats || {})[keys[i]] }))
    .filter(({ l, w }) => l.text && w)
    .map(({ l, w }) => ({ start: w.start, end: w.end, text: l.text.trim() }));
}

if (!rows.length) {
  console.error('No spoken lines found to write — nothing to do.');
  process.exit(1);
}

const srt = rows
  .map((r, i) => `${i + 1}\n${srtTime(r.start)} --> ${srtTime(r.end)}\n${r.text}\n`)
  .join('\n');

const outFile = join(ensureDir(join(ROOT, 'out')), `${ID}.srt`);
fs.writeFileSync(outFile, srt, 'utf8');

console.log(`[srt] ${rows.length} cues  ${srtTime(rows[0].start)} -> ${srtTime(rows[rows.length - 1].end)}`);
console.log(`[srt] wrote ${outFile.replace(ROOT, '.')}`);
