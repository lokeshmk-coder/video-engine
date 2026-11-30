/*
 * Loudness normalize — GENERIC, opt-in. Applies ONE linear gain to
 * audio/<id>/vo.wav so its integrated loudness hits a target (default the
 * channel's -17.6 LUFS). No compression/limiting — gain only; warns if the
 * true peak would exceed -1 dBFS.
 *
 *   SR_VIDEO=<id> node scripts/normalize.mjs [--lufs -17.6] [--dry-run]
 *
 * Pipeline slot: ... -> sfx -> normalize -> mux. sfx.mjs rebuilds vo.wav
 * from vo.wav.orig, so re-run this after any sfx re-mix. Never touches
 * vo.wav.orig (the frozen take). Imports nothing from capture/mux.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { FFMPEG, AUDIO_DIR, CONFIG_ID, sh } from './lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const TARGET = parseFloat(arg('--lufs', '-17.6'));
const VO = join(AUDIO_DIR, 'vo.wav');
if (!fs.existsSync(VO)) { console.error(`no ${VO}`); process.exit(1); }

function loudness(file) {
  const r = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true });
  const txt = (r.stderr || '') + (r.stdout || '');
  const s = txt.slice(txt.lastIndexOf('Summary:'));
  return {
    I: parseFloat((/I:\s+(-?[\d.]+) LUFS/.exec(s) || [])[1]),
    TP: parseFloat((/Peak:\s+(-?[\d.]+) dBFS/.exec(s) || [])[1]),
  };
}

const before = loudness(VO);
const g = TARGET - before.I;
console.log(`[normalize] ${CONFIG_ID}: ${before.I.toFixed(2)} LUFS (peak ${before.TP.toFixed(1)} dBFS) -> gain ${g >= 0 ? '+' : ''}${g.toFixed(2)} dB -> target ${TARGET}`);
if (argv.includes('--dry-run')) process.exit(0);
const tmp = join(AUDIO_DIR, 'vo.normalize.tmp.wav');
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', VO, '-af', `volume=${g.toFixed(3)}dB`, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', tmp]);
fs.renameSync(tmp, VO);
const after = loudness(VO);
console.log(`[normalize] now ${after.I.toFixed(2)} LUFS, true peak ${after.TP.toFixed(1)} dBFS`);
if (after.TP > -1) console.warn('[normalize] ⚠ true peak above -1 dBFS');
