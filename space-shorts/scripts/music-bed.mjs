/*
 * MUSIC BED — Evolution's Leftovers series ONLY (PRODUCTION_STANDARDS.md,
 * "Music bed — Leftovers series only"). Not a channel-wide step.
 *
 * Mixes the series bed under a segment's VO and normalizes the result to the
 * series loudness target, in place on audio/<id>/vo.wav (same stash pattern
 * as scripts/sfx.mjs: the pristine VO is kept as vo.wav.orig, and every run
 * rebuilds from it — idempotent).
 *
 *   SR_VIDEO=<id> node scripts/music-bed.mjs [--bed <file>] [--dry-run]
 *
 * Levels come from rig/leftovers-series.js -> music (loaded here via vm):
 *   bedDb       bed loudness relative to the VO's integrated loudness
 *               (e.g. -22 -> the bed sits 22 LU under the voice)
 *   gapLiftDb   extra gain ONLY inside the TEST silence gaps (lines whose
 *               beat is 'test'), ramped over 0.25 s, so the pauses aren't dead
 *   targetLufs  final integrated loudness of the mix (-17.6, channel match)
 *   fadeOut     bed fade at the end
 *
 * DUCKING: the VO timeline is known exactly (timing.json lines[]), so the
 * bed's gain is an explicit envelope keyed to those windows rather than a
 * compressor sidechain — deterministic, no pumping, and the gap lift lands
 * exactly on the measured silences.
 *
 * Bed source: --bed, else series music.src. If neither exists, a SILENT
 * PLACEHOLDER is used (logged loudly) so the pipeline and loudness step can
 * be exercised before the real track arrives.
 *
 * Pipeline slot: capture -> (broll) -> (sfx) -> music-bed -> mux.
 * Imports nothing from capture/mux; modifies no rig file.
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { join } from 'node:path';
import { ROOT, FFMPEG, AUDIO_DIR, TIMING_FILE, CONFIG_ID, loadConfig, sh, probeDuration } from './lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const DRY = argv.includes('--dry-run');

// ---- series config (the same file the page loads) ----
const CONFIG = loadConfig();
const seriesName = (CONFIG.meta.series || '').toLowerCase().includes('leftovers') ? 'leftovers' : null;
if (!seriesName) { console.error(`[music-bed] ${CONFIG_ID} is not a Leftovers episode — refusing (series-only step).`); process.exit(1); }
const sandbox = { console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(join(ROOT, 'rig', 'leftovers-series.js'), 'utf8'), sandbox);
const M = sandbox.SR.Series.leftovers.music;
if (!M || M.enabled === false) { console.error('[music-bed] music is DISABLED for the Leftovers series (rig/leftovers-series.js) — VO + SFX only. Nothing done.'); process.exit(1); }

const timing = JSON.parse(fs.readFileSync(TIMING_FILE, 'utf8'));
const VO = join(AUDIO_DIR, 'vo.wav');
const ORIG = join(AUDIO_DIR, 'vo.wav.orig');
if (!fs.existsSync(VO)) { console.error(`no ${VO} — run tts first.`); process.exit(1); }
const base = fs.existsSync(ORIG) ? ORIG : VO;
const dur = probeDuration(base);

// ---- loudness probe (ebur128 integrated LUFS + true peak) ----
function loudness(file) {
  const r = sh(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { allowFail: true });
  const txt = (r.stderr || '') + (r.stdout || '');
  const summary = txt.slice(txt.lastIndexOf('Summary:'));
  const I = parseFloat((/I:\s+(-?[\d.]+|-inf) LUFS/.exec(summary) || [])[1]);
  const TP = parseFloat((/Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(summary) || [])[1]);
  return { I: Number.isFinite(I) ? I : -Infinity, TP: Number.isFinite(TP) ? TP : -Infinity };
}

// ---- bed source ----
let bed = arg('--bed') || (M.src ? join(ROOT, M.src) : null);
let placeholder = false;
if (!bed || !fs.existsSync(bed)) {
  placeholder = true;
  bed = join(AUDIO_DIR, 'bed-placeholder-silent.wav');
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(dur + 1), '-c:a', 'pcm_s16le', bed]);
}

const voL = loudness(base);
const bedL = placeholder ? { I: -Infinity, TP: -Infinity } : loudness(bed);
// bed gain so its integrated loudness sits bedDb under the VO's
const bedGainDb = Number.isFinite(bedL.I) ? (voL.I + M.bedDb) - bedL.I : 0;

// TEST gaps: silence after each 'test' line (between its end and the next line's start)
const lines = timing.lines.filter((l) => !l.silent);
const gaps = [];
lines.forEach((l, i) => {
  const next = lines[i + 1];
  if (l.beat === 'test' && next) gaps.push([l.end, next.start]);
});
const RAMP = 0.25;
const w = gaps.map(([a, b]) => `min(max((t-${a.toFixed(3)})/${RAMP},0),1)*min(max((${b.toFixed(3)}-t)/${RAMP},0),1)`).join('+') || '0';
const volExpr = `pow(10,(${bedGainDb.toFixed(3)}+${M.gapLiftDb}*(${w}))/20)`;

console.log(`[music-bed] ${CONFIG_ID}  VO ${dur.toFixed(2)}s  ${voL.I.toFixed(1)} LUFS (base: ${base === ORIG ? 'vo.wav.orig' : 'vo.wav'})`);
console.log(`            bed: ${placeholder ? 'SILENT PLACEHOLDER (no series track yet)' : bed.replace(ROOT, '.')}  ${placeholder ? '' : bedL.I.toFixed(1) + ' LUFS'}`);
console.log(`            bed under VO ${M.bedDb} LU  (gain ${bedGainDb.toFixed(1)} dB)  +${M.gapLiftDb} dB in ${gaps.length} TEST gaps: ${gaps.map(([a, b]) => `${a.toFixed(2)}-${b.toFixed(2)}`).join(', ')}`);
if (DRY) { console.log('[music-bed] --dry-run: nothing written.'); process.exit(0); }

if (!fs.existsSync(ORIG)) { fs.copyFileSync(VO, ORIG); console.log('[music-bed] stashed pristine VO -> vo.wav.orig'); }

// ---- mix: VO + enveloped, looped, faded bed ----
const mixTmp = join(AUDIO_DIR, 'vo.bed.tmp.wav');
sh(FFMPEG, [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-i', ORIG, '-stream_loop', '-1', '-i', bed,
  '-filter_complex',
  `[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${dur.toFixed(4)},asetpts=N/SR/TB,` +
  `volume='${volExpr}':eval=frame,afade=t=out:st=${Math.max(0, dur - M.fadeOut).toFixed(3)}:d=${M.fadeOut}[bed];` +
  `[0:a][bed]amix=inputs=2:normalize=0:duration=first[mix]`,
  '-map', '[mix]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', mixTmp,
]);

// ---- normalize (linear gain only, no dynamics) to the series target ----
const mixL = loudness(mixTmp);
const g = M.targetLufs - mixL.I;
const outTmp = join(AUDIO_DIR, 'vo.norm.tmp.wav');
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', mixTmp, '-af', `volume=${g.toFixed(3)}dB`, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outTmp]);
fs.unlinkSync(mixTmp);
fs.renameSync(outTmp, VO);
const fin = loudness(VO);
console.log(`[music-bed] mix ${mixL.I.toFixed(1)} LUFS -> gain ${g >= 0 ? '+' : ''}${g.toFixed(2)} dB -> ${fin.I.toFixed(1)} LUFS, true peak ${fin.TP.toFixed(1)} dBFS  -> ${VO.replace(ROOT, '.')}`);
if (fin.TP > -1) console.warn(`[music-bed] ⚠ true peak ${fin.TP.toFixed(1)} dBFS above -1 dBFS`);
if (placeholder) console.log('[music-bed] NOTE: placeholder bed (silent) — re-run once the series track is in assets/leftovers/music/.');
console.log(`[music-bed] next: SR_VIDEO=${CONFIG_ID} npm run mux   (revert: cp vo.wav.orig vo.wav)`);
