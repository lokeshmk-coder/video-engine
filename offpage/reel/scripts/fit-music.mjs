/*
 * Fit the OFFPAGE NOW music bed to a narration and render it with the musical engine (read-only
 * snapshot, see music/ENGINE.md). The reel's length comes from the narration, not a fixed number.
 *
 *   node scripts/fit-music.mjs --reel <id> (--audition <voice> | --final) [--palettes clock,strings,pulse] [--seed 1] [--build-at <scene>]
 *
 * Plan (80 BPM, a bar is 3.0 s, a beat 0.75 s):
 *   hit    the first beat at least HIT_AFTER s after the last spoken word: the logo hit, where the outro starts
 *   end    hit + OUTRO s (the outro length; brand/bumpers.mjs allows 1.0-1.5 s)
 *   Pulse  bar 1 up to the bar nearest the start of the scene --build-at (default "first")
 *   Build  up to the bar nearest the start of the last line (the question)
 *   Rise   the remaining bars up to the hit bar; a gap from the hit to the end of that bar keeps only the hit
 *   Tail   one empty bar if the outro runs past the hit bar (the hit rings into it)
 * Writes music/presets/now-tension-<id>-<voice>.toml (base + sections), music/plans/<id>-<voice>.json,
 * and renders each palette to music/renders/<id>/<voice>/.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { ensureDir, sha256File } from '../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel', '2026-11-19-shenzhen'), final = argv.includes('--final');
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8'));
const vkey = final ? voices.primary : arg('--audition');
if (!vkey) { console.error('[fit] --audition <voice> or --final (needs an approved primary voice)'); process.exit(1); }
const timingFile = final ? join(REEL, 'narration', 'final', id, 'timing.json') : join(REEL, 'narration', 'auditions', id, vkey, 'timing.json');
const timing = JSON.parse(fs.readFileSync(timingFile, 'utf8'));
const palettes = arg('--palettes', 'clock,strings,pulse').split(','), seed = Number(arg('--seed', '1')), buildAt = arg('--build-at', 'first');
const ENGINE = join(REEL, '.engine', 'musical-02b5535'), PY = process.env.MUSICAL_PYTHON || join(process.env.MUSICAL_HOME || join(homedir(), 'musical'), '.venv', 'Scripts', 'python.exe');
if (!fs.existsSync(join(ENGINE, 'src', 'musical'))) { console.error(`[fit] engine snapshot missing: ${ENGINE} (see music/ENGINE.md)`); process.exit(1); }

const BAR = 3.0, BEAT = 0.75, HIT_AFTER = 0.5, OUTRO = 1.5, FPS = 30;
const lines = timing.lines, last = lines[lines.length - 1], spokenEnd = last.end;
const byScene = (s) => { const l = lines.find((x) => x.scene === s); if (!l) { console.error(`[fit] no narration scene "${s}" (--build-at)`); process.exit(1); } return l; };
const hit = Math.ceil((spokenEnd + HIT_AFTER) / BEAT - 1e-9) * BEAT;
const end = Math.round((hit + OUTRO) * FPS) / FPS;
const hitBar = Math.floor(hit / BAR + 1e-9) + 1, hitBeat = Math.round((hit - (hitBar - 1) * BAR) / BEAT) + 1;
const pulse = Math.max(1, Math.round(byScene(buildAt).clipStart / BAR));
const build = Math.max(1, Math.round(last.clipStart / BAR) - pulse);
const rise = hitBar - pulse - build;
if (rise < 1) { console.error(`[fit] narration too short for the arrangement (rise ${rise} bars)`); process.exit(1); }
const tail = end > hitBar * BAR + 1e-6 ? 1 : 0, gapBeats = 5 - hitBeat;
const at = `${rise}:${hitBeat}`;

const sections = `
# ---- fitted by scripts/fit-music.mjs to ${timingFile.replace(REEL, 'reel').replaceAll('\\', '/')} ----
# narration ends ${spokenEnd.toFixed(2)} s; hit ${hit.toFixed(2)} s (bar ${hitBar} beat ${hitBeat}); reel ends ${end.toFixed(3)} s
[[sections]]
type = "intro"
label = "Pulse"
bars = ${pulse}
energy = 0.2
chords = "i"
layers = [
  { part = "sub_boom", at = ["1:1"], beats = 7, level = 112, mark = "open" },
  { part = "drone", degrees = [0, 4], octave = 3, level = 64 },
  { part = "pattern", rhythm = "clock" },
]

[[sections]]
type = "build"
label = "Build"
bars = ${build}
energy = 0.5
chords = "i i II i"
layers = [
  { part = "hits", voice = "taiko", at = ["1:1"], level = 96, mark = "build" },
  { part = "drone", degrees = [0, 4], octave = 3, level = 70 },
  { part = "ostinato", octave = 3 },
  { part = "tension", notes = ["b2"], every = 2, octave = 4, from = 55, to = 80 },
  { part = "pattern", rhythm = "clock_dense" },
]

[[sections]]
type = "rise"
label = "Rise"
bars = ${rise}
energy = 0.85
chords = "II i"
gap = { beats = ${gapBeats}, keep = ["fx", "taiko", "bass808", "kit"] }
layers = [
  { part = "drone", degrees = [0, 4], octave = 3, level = 74 },
  { part = "ostinato", octave = 3 },
  { part = "tension", notes = ["b2", "7"], every = 1, octave = 4, from = 80, to = 100 },
  { part = "pattern", rhythm = "clock_dense" },
  { part = "riser", octave = 4, from = 55, to = 112, stop_beats = ${gapBeats} },
  { part = "fx", reverse_end = ["${at}"], reverse_beats = 4, level = 96 },
  { part = "fx", impact_at = ["${at}"], level = 118, mark = "logo hit" },
  { part = "hits", voice = "taiko", at = ["${at}"], level = 120 },
  { part = "hits", voice = "crash", at = ["${at}"], level = 92 },
  { part = "sub_boom", at = ["${at}"], beats = 2, level = 124 },
]
${tail ? `
[[sections]]
type = "tail"
label = "Tail"
bars = 1
energy = 0.1
chords = "i"
layers = []
` : ''}
[reel]
from_bar = 1
to_bar = ${pulse + build + rise + tail}
tail_bars = 0
`;
const base = fs.readFileSync(join(REEL, 'music', 'presets', 'now-tension.base.toml'), 'utf8');
const name = `now-tension-${id}-${vkey}`, preset = join(REEL, 'music', 'presets', `${name}.toml`);
fs.writeFileSync(preset, base.replace('name = "now-tension"', `name = "${name}"`) + sections);
const plan = { reel: id, voice: vkey, narration: { timing: timingFile.replace(REEL, 'reel').replaceAll('\\', '/'), sha256: timing.sha256, spokenEnd }, bpm: 80, bar: BAR, hit: +hit.toFixed(3), end, outroSeconds: +(end - hit).toFixed(3), sections: { pulse, build, rise, tail }, buildAt, hitBar, hitBeat, seed, preset: preset.replace(REEL, 'reel').replaceAll('\\', '/'), presetSha256: sha256File(preset), engine: '02b5535', renders: {} };
console.log(`[fit] ${vkey}: spoken end ${spokenEnd.toFixed(2)} s -> hit ${hit.toFixed(2)} s (bar ${hitBar} beat ${hitBeat}), reel ${end.toFixed(3)} s; bars pulse ${pulse} build ${build} rise ${rise} tail ${tail}`);

const out = ensureDir(join(REEL, 'music', 'renders', id, vkey));
for (const p of palettes) {
  const r = spawnSync(PY, ['-m', 'musical.cli.main', 'theme', '--preset', preset, '--seed', String(seed), '--palette', p, '--render', '--sample-free', '-o', out], { encoding: 'utf8', env: { ...process.env, PYTHONPATH: join(ENGINE, 'src') } });
  if (r.status !== 0) { console.error(`[fit] engine failed (${p}):\n${(r.stderr || r.stdout).slice(-1500)}`); process.exit(1); }
  const wav = join(out, `${name}-s${seed}`, `${name}-s${seed}-${p}-sample-free.wav`);
  const report = fs.readFileSync(wav.replace(/\.wav$/, '.analysis.txt'), 'utf8').split('\n').filter((l) => /LUFS, true|PASS|MISS|FAIL|logo hit/.test(l)).map((l) => l.trim());
  plan.renders[p] = { wav: wav.replace(REEL, 'reel').replaceAll('\\', '/'), sha256: sha256File(wav), analysis: report };
  console.log(`[fit]   ${p}: ${report.join(' | ')}`);
}
ensureDir(join(REEL, 'music', 'plans'));
fs.writeFileSync(join(REEL, 'music', 'plans', `${id}-${vkey}.json`), JSON.stringify(plan, null, 1) + '\n');
