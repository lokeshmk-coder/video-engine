/*
 * SFX layer — GENERIC, reusable across every segment.
 *
 * Mixes one or more short sound-effect cues UNDER a segment's VO track.
 * The VO stays the dominant audio; cues sit well below it in level
 * (PRODUCTION_STANDARDS.md — "SFX sits clearly under the VO").
 *
 *   SR_VIDEO=<id> node scripts/sfx.mjs --clip <file.wav> --at <sec> [--gain <dB>]
 *   SR_VIDEO=<id> node scripts/sfx.mjs --cue <file>@<sec>@<dB> [--cue ...] [--dry-run]
 *
 *   --clip / --at / --gain   single-cue shorthand (default gain -16 dB)
 *   --cue file@sec@dB        repeatable; overrides the shorthand
 *   --dry-run               print the plan, touch nothing
 *   --stem                  OPTIONAL: build the cues as a separate track first
 *                           (audio/<id>/sfx.wav: cues over silence, VO length),
 *                           then mix vo.wav.orig + sfx.wav -> vo.wav. Same rule
 *                           as without it: the frozen take is never modified.
 *
 * How it works:
 *   - The pristine VO is stashed once as audio/<id>/vo.wav.orig the first
 *     time this runs. Every run rebuilds audio/<id>/vo.wav from that
 *     stash + the cues given THIS run (idempotent; not additive across
 *     runs — pass all cues in one invocation).
 *   - Each cue is delayed to its start time and attenuated by its gain,
 *     then amix'd under the VO with duration=first (VO length preserved).
 *   - `npm run mux` then picks up vo.wav unchanged.
 *
 * Revert: `SR_VIDEO=<id> npm run tts` (regenerates vo.wav) then
 *         `rm audio/<id>/vo.wav.orig`.
 *
 * Imports nothing from capture.mjs / mux.mjs; modifies no rig file.
 * Pipeline slot: capture -> broll -> sfx -> mux.
 */
import fs from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, FFMPEG, FFPROBE, AUDIO_DIR, CONFIG_ID, sh,
} from './lib/common.mjs';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const has = (k) => argv.includes(k);
const argAll = (k) => argv.reduce((a, v, i) => (v === k && argv[i + 1] ? [...a, argv[i + 1]] : a), []);

// ---- gather cues ----
let cues = argAll('--cue').map((s) => {
  const [file, at, db] = s.split('@');
  return { file, at: parseFloat(at), gainDb: db != null ? parseFloat(db) : -16 };
});
if (!cues.length && arg('--clip')) {
  cues = [{ file: arg('--clip'), at: parseFloat(arg('--at', 'NaN')), gainDb: parseFloat(arg('--gain', '-16')) }];
}
if (!cues.length || cues.some((c) => !c.file || Number.isNaN(c.at))) {
  console.error('Usage: SR_VIDEO=<id> node scripts/sfx.mjs --clip <file.wav> --at <sec> [--gain <dB>]');
  console.error('   or: SR_VIDEO=<id> node scripts/sfx.mjs --cue <file>@<sec>@<dB> [--cue ...]');
  process.exit(1);
}
for (const c of cues) {
  if (!fs.existsSync(c.file)) { console.error(`cue file not found: ${c.file}`); process.exit(1); }
}

const VO = join(AUDIO_DIR, 'vo.wav');
const ORIG = join(AUDIO_DIR, 'vo.wav.orig');
if (!fs.existsSync(VO)) { console.error(`no ${VO} — run \`npm run tts\` first.`); process.exit(1); }

const probeDur = (f) => parseFloat((sh(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nk=1:nw=1', f]).stdout || '0').trim()) || 0;
const voDur = probeDur(fs.existsSync(ORIG) ? ORIG : VO);

console.log(`[sfx] segment ${CONFIG_ID}  VO ${voDur.toFixed(2)}s  (base: ${fs.existsSync(ORIG) ? 'vo.wav.orig' : 'vo.wav'})`);
for (const c of cues) {
  const d = probeDur(c.file);
  const over = c.at + d > voDur + 1e-3;
  console.log(`      cue "${c.file.replace(ROOT, '.')}"  ${d.toFixed(2)}s  @ ${c.at.toFixed(2)}s  gain ${c.gainDb} dB${over ? '  ⚠ extends past VO end (will be trimmed)' : ''}`);
}
if (has('--dry-run')) { console.log('[sfx] --dry-run: nothing written.'); process.exit(0); }

// stash pristine VO once
if (!fs.existsSync(ORIG)) { fs.copyFileSync(VO, ORIG); console.log(`[sfx] stashed pristine VO -> ${ORIG.replace(ROOT, '.')}`); }

// ---- build the ffmpeg mix ----
const inputs = ['-i', ORIG];
const parts = [];
const labels = ['[0:a]'];
cues.forEach((c, i) => {
  inputs.push('-i', c.file);
  const ms = Math.max(0, Math.round(c.at * 1000));
  const lin = Math.pow(10, c.gainDb / 20).toFixed(5);
  parts.push(`[${i + 1}:a]adelay=${ms}|${ms},volume=${lin}[s${i}]`);
  labels.push(`[s${i}]`);
});
const fc = `${parts.join(';')}${parts.length ? ';' : ''}${labels.join('')}amix=inputs=${labels.length}:normalize=0:duration=first[mix]`;

const tmpOut = join(AUDIO_DIR, 'vo.sfx.tmp.wav');
if (has('--stem')) {
  // 1) SFX-only track: silence of the VO's length + every cue
  const STEM = join(AUDIO_DIR, 'sfx.wav');
  const sIn = ['-f', 'lavfi', '-t', voDur.toFixed(3), '-i', 'anullsrc=r=48000:cl=stereo'];
  cues.forEach((c) => sIn.push('-i', c.file));
  const sParts = cues.map((c, i) => { const ms = Math.max(0, Math.round(c.at * 1000)); return `[${i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms}|${ms},volume=${Math.pow(10, c.gainDb / 20).toFixed(5)}[s${i}]`; });
  const sFc = `${sParts.join(';')};[0:a]${cues.map((c, i) => `[s${i}]`).join('')}amix=inputs=${cues.length + 1}:normalize=0:duration=first[mix]`;
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...sIn, '-filter_complex', sFc, '-map', '[mix]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', STEM]);
  console.log(`[sfx] wrote SFX track -> ${STEM.replace(ROOT, '.')}`);
  // 2) mix: pristine VO + SFX track
  sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-i', ORIG, '-i', STEM,
    '-filter_complex', '[0:a][1:a]amix=inputs=2:normalize=0:duration=first[mix]', '-map', '[mix]',
    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', tmpOut]);
} else sh(FFMPEG, [
  '-hide_banner', '-loglevel', 'error', '-y',
  ...inputs,
  '-filter_complex', fc,
  '-map', '[mix]',
  '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le',
  tmpOut,
]);
fs.renameSync(tmpOut, VO);

const newDur = probeDur(VO);
console.log(`[sfx] mixed ${cues.length} cue(s) under the VO -> ${VO.replace(ROOT, '.')}  (${newDur.toFixed(2)}s)`);
console.log(`[sfx] next: \`SR_VIDEO=${CONFIG_ID} npm run mux\`   (revert: re-run tts + rm ${ORIG.replace(ROOT, '.')})`);
