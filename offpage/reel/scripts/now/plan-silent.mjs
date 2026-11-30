/*
 * Timing plan for an OFFPAGE NOW explainer with NO music (OFFPAGE NOW 005): the same fields the Explainer
 * composition reads from a fit-music plan (hit, end, outroSeconds, narration sha256), without a score.
 *
 *   node scripts/now/plan-silent.mjs --reel <id> [--after 0.6] [--outro 1.4]
 *   hit = last spoken word + AFTER (rounded to a frame): the outro bumper starts there; end = hit + OUTRO.
 * Writes music/plans/<id>-<primary voice>.json. The outro length must be in brand/bumpers.mjs's range.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256File } from '../../../tools/lib/common.mjs';
import { BUMPERS } from '../../../brand/bumpers.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel'), AFTER = Number(arg('--after', '0.6')), OUTRO = Number(arg('--outro', String(BUMPERS.outro.seconds))), FPS = 30;
if (!id) { console.error('usage: --reel <id>'); process.exit(2); }
const [lo, hi] = BUMPERS.outro.range; if (OUTRO < lo || OUTRO > hi) { console.error(`outro must be ${lo}-${hi} s`); process.exit(1); }
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const tf = join(REEL, 'narration', 'final', id, 'timing.json'), nt = JSON.parse(fs.readFileSync(tf, 'utf8'));
if (sha256File(join(REEL, 'narration', 'final', id, 'narration.wav')) !== nt.sha256) { console.error('narration.wav does not match its timing'); process.exit(1); }
const spokenEnd = Math.max(...nt.lines.map((l) => l.end));
const hit = Math.round((spokenEnd + AFTER) * FPS) / FPS, end = Math.round((hit + OUTRO) * FPS) / FPS;
const plan = {
  reel: id, voice: voices.primary,
  narration: { timing: tf.replace(REEL, 'reel').replaceAll('\\', '/'), sha256: nt.sha256, spokenEnd },
  music: null, note: 'narration only: no music bed, no sound effects, silent outro (plan-silent.mjs)',
  hit: +hit.toFixed(3), end: +end.toFixed(3), outroSeconds: +(end - hit).toFixed(3), renders: {},
};
const out = join(REEL, 'music', 'plans', `${id}-${voices.primary}.json`);
if (fs.existsSync(out) && !argv.includes('--force')) { console.error(`[plan] REFUSING: ${out} exists`); process.exit(1); }
fs.writeFileSync(out, JSON.stringify(plan, null, 1) + '\n');
console.log(`[plan] ${id}: spoken end ${spokenEnd.toFixed(2)} s -> hit ${plan.hit} s, end ${plan.end} s (${Math.round(plan.end * FPS)} frames)`);
