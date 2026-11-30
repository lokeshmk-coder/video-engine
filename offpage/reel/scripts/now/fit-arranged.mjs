/*
 * Fit a story-following arrangement (music/arrangements/<id>.json) to a frozen narration and render it
 * with the musical engine snapshot — the same engine, command, seed handling and plan format as
 * scripts/fit-music.mjs, so mix.mjs, prepare-assets.mjs and the compositions use it unchanged.
 *
 *   node scripts/now/fit-arranged.mjs --reel <id>
 *
 * 80 BPM: a bar is 3.0 s, a beat 0.75 s. Each section starts on the bar nearest its scene's first frame
 * (the line's clipStart) and runs to the next section; the outro section starts on the hit, the first
 * downbeat at least "hitAfter" s after the last word, and lasts one bar (the reel ends "outro" s after
 * the hit; the mix trims and fades the rest). Accents go on the beat nearest their narration word.
 * Writes music/presets/now-ambient-<id>-<voice>.toml, music/plans/<id>-<voice>.json and renders to
 * music/renders/<id>/<voice>/.
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { ensureDir, sha256File } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const id = arg('--reel');
const voices = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'voices.json'), 'utf8')), vkey = voices.primary;
const timingFile = join(REEL, 'narration', 'final', id, 'timing.json'), timing = JSON.parse(fs.readFileSync(timingFile, 'utf8'));
const A = JSON.parse(fs.readFileSync(join(REEL, 'music', 'arrangements', `${id}.json`), 'utf8'));
const ENGINE = join(REEL, '.engine', 'musical-02b5535'), PY = process.env.MUSICAL_PYTHON || join(process.env.MUSICAL_HOME || join(homedir(), 'musical'), '.venv', 'Scripts', 'python.exe');
if (!fs.existsSync(join(ENGINE, 'src', 'musical'))) { console.error(`[fit-arr] engine snapshot missing: ${ENGINE} (see music/ENGINE.md)`); process.exit(1); }

const BAR = 3.0, BEAT = 0.75, FPS = 30, lines = timing.lines, spokenEnd = lines[lines.length - 1].end;
const hitBar = Math.ceil((spokenEnd + A.hitAfter) / BAR - 1e-9) + 1, hit = (hitBar - 1) * BAR;   // bar n starts at (n-1)*BAR
const end = Math.round((hit + A.outro) * FPS) / FPS;
const sceneStart = (s) => { const i = lines.findIndex((l) => l.scene === s); if (i < 0) throw new Error(`no scene ${s}`); return i ? lines[i].clipStart : 0; };
const word = ([k, w]) => { const l = lines.find((x) => x.key === k), h = l?.words.find((x) => x.w === w); if (!h) throw new Error(`no word "${w}" in ${k}`); return h.start; };

// section bars
const secs = A.sections.map((s) => ({ ...s, startBar: s.outro ? hitBar : Math.round(sceneStart(s.scene) / BAR) + 1 }));
secs.forEach((s, i) => { s.bars = s.outro ? 1 : (i + 1 < secs.length ? secs[i + 1].startBar : hitBar) - s.startBar; if (s.bars < 1) throw new Error(`section ${s.label}: ${s.bars} bars`); });
// TOML inline values
const tv = (v) => Array.isArray(v) ? `[${v.map(tv).join(', ')}]` : typeof v === 'string' ? JSON.stringify(v) : typeof v === 'boolean' ? String(v) : String(v);
const inline = (o) => `{ ${Object.entries(o).map(([k, v]) => `${k} = ${tv(v)}`).join(', ')} }`;
const accents = [];
const body = secs.map((s) => {
  const layers = s.layers.map((l) => ({ ...l }));
  for (const a of s.accents ?? []) {
    const t = word(a.cue), rel = t - (s.startBar - 1) * BAR, beatIdx = Math.round(rel / BEAT), bar = Math.floor(beatIdx / 4) + 1, beat = (beatIdx % 4) + 1;
    if (bar < 1 || bar > s.bars) throw new Error(`accent ${a.cue} falls outside ${s.label}`);
    const L = { ...a.layer };
    if (L.part === 'sub_boom' || L.part === 'hits') L.at = [`${bar}:${beat}`];
    if (a.toEnd) L.bars = [bar, s.bars];
    if (a.note) { L.track = 'lead'; L.bars = [bar, bar]; L.rhythm = '.'.repeat((beat - 1) * 4) + 'x' + '.'.repeat(15 - (beat - 1) * 4); }
    if (a.mark) L.mark = a.mark;
    layers.push(L);
    accents.push({ section: s.label, cue: a.cue, word: +t.toFixed(3), at: +((s.startBar - 1) * BAR + (bar - 1) * BAR + (beat - 1) * BEAT).toFixed(3), position: `${s.startBar + bar - 1}:${beat}`, part: L.part });
  }
  return `\n[[sections]]\ntype = ${tv(s.type)}\nlabel = ${tv(s.label)}\nbars = ${s.bars}\nenergy = ${s.energy}\nchords = ${tv(s.chords)}\nlayers = [\n${layers.map((l) => `  ${inline(l)},`).join('\n')}\n]\n`;
}).join('');
const totalBars = secs.reduce((n, s) => n + s.bars, 0);
const header = `\n# ---- fitted by scripts/now/fit-arranged.mjs to ${timingFile.replace(REEL, 'reel').replaceAll('\\', '/')} ----\n# narration ends ${spokenEnd.toFixed(2)} s; hit ${hit.toFixed(2)} s (bar ${hitBar} beat 1); reel ends ${end.toFixed(3)} s\n`;
const base = fs.readFileSync(join(REEL, A.base), 'utf8');
const name = `now-ambient-${id}-${vkey}`, preset = join(REEL, 'music', 'presets', `${name}.toml`);
fs.writeFileSync(preset, base.replace('name = "now-ambient"', `name = "${name}"`) + header + body + `\n[reel]\nfrom_bar = 1\nto_bar = ${totalBars}\ntail_bars = 0\n`);
const plan = {
  reel: id, voice: vkey, narration: { timing: timingFile.replace(REEL, 'reel').replaceAll('\\', '/'), sha256: timing.sha256, spokenEnd }, bpm: 80, bar: BAR, hit: +hit.toFixed(3), end, outroSeconds: +(end - hit).toFixed(3),
  arrangement: { file: `music/arrangements/${id}.json`, sha256: sha256File(join(REEL, 'music', 'arrangements', `${id}.json`)), sections: secs.map((s) => ({ label: s.label, type: s.type, startBar: s.startBar, bars: s.bars, from: +((s.startBar - 1) * BAR).toFixed(2), to: +((s.startBar - 1 + s.bars) * BAR).toFixed(2), chords: s.chords })), accents },
  sections: Object.fromEntries(secs.map((s) => [s.type, s.bars])), hitBar, hitBeat: 1, seed: A.seed, preset: preset.replace(REEL, 'reel').replaceAll('\\', '/'), presetSha256: sha256File(preset), engine: '02b5535', renders: {},
};
console.log(`[fit-arr] ${vkey}: spoken end ${spokenEnd.toFixed(2)} s -> hit ${hit.toFixed(2)} s (bar ${hitBar}), reel ${end.toFixed(3)} s; ${totalBars} bars`);
for (const s of plan.arrangement.sections) console.log(`  bars ${String(s.startBar).padStart(2)}-${String(s.startBar + s.bars - 1).padEnd(2)} ${String(s.from).padStart(5)}-${String(s.to).padEnd(5)} s  ${s.chords.padEnd(10)} ${s.label}`);
for (const a of accents) console.log(`  accent ${a.part} at ${a.at} s (bar ${a.position}) for "${a.cue[1]}" spoken at ${a.word} s`);

const out = ensureDir(join(REEL, 'music', 'renders', id, vkey)), p = A.palette;
const r = spawnSync(PY, ['-m', 'musical.cli.main', 'theme', '--preset', preset, '--seed', String(A.seed), '--palette', p, '--render', '--sample-free', '-o', out], { encoding: 'utf8', env: { ...process.env, PYTHONPATH: join(ENGINE, 'src') } });
if (r.status !== 0) { console.error(`[fit-arr] engine failed:\n${(r.stderr || r.stdout).slice(-2500)}`); process.exit(1); }
const wav = join(out, `${name}-s${A.seed}`, `${name}-s${A.seed}-${p}-sample-free.wav`);
const report = fs.readFileSync(wav.replace(/\.wav$/, '.analysis.txt'), 'utf8').split('\n').filter((l) => /LUFS, true|PASS|MISS|FAIL|logo hit|305|8%/.test(l)).map((l) => l.trim());
plan.renders[p] = { wav: wav.replace(REEL, 'reel').replaceAll('\\', '/'), sha256: sha256File(wav), analysis: report };
console.log(`[fit-arr]   ${p}: ${report.join(' | ')}`);
ensureDir(join(REEL, 'music', 'plans'));
fs.writeFileSync(join(REEL, 'music', 'plans', `${id}-${vkey}.json`), JSON.stringify(plan, null, 1) + '\n');
