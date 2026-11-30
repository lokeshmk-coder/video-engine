/*
 * OFFPAGE WEEKLY 001 — music AUDITION: fit an audition arrangement to the FROZEN narration and render
 * only two excerpt windows (opening, closing) with the musical engine snapshot. Not the final score.
 *
 *   node scripts/weekly/music-audition.mjs --concept a|b|a-r2 [--stems]
 *
 * Same engine, command, seed handling and preset structure as scripts/now/fit-arranged.mjs (unchanged),
 * plus: tempo from the arrangement, events placed to the nearest sixteenth (the WEEKLY signature on the
 * three opening words, one transition note in each pause before a new story, the signature's return at
 * the hit). The frozen narration is read-only and its checksum is verified against FROZEN.json first.
 * Writes music/presets/weekly-001-audition-<c>-{open,close}.toml, music/renders/weekly-001-audition/<c>/,
 * and the plan to episodes/.../reel/music-audition/<c>/plan.json.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { ensureDir, sha256File } from '../../../tools/lib/common.mjs';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const c = arg('--concept', 'a').toLowerCase();
const FINAL = join(REEL, 'narration', 'final', 'weekly-001-reel'), FROZEN = JSON.parse(fs.readFileSync(join(FINAL, 'FROZEN.json'), 'utf8'));
for (const [f, h] of Object.entries(FROZEN.files)) if (sha256File(join(FINAL, f)) !== h) throw new Error(`frozen file changed: ${f}`);
const timing = JSON.parse(fs.readFileSync(join(FINAL, 'timing.json'), 'utf8')), lines = timing.lines;
const A = JSON.parse(fs.readFileSync(join(REEL, 'music', 'arrangements', `weekly-001-audition-${c}.json`), 'utf8'));
const ENGINE = join(REEL, '.engine', 'musical-02b5535'), PY = process.env.MUSICAL_PYTHON || join(process.env.MUSICAL_HOME || join(homedir(), 'musical'), '.venv', 'Scripts', 'python.exe');
const BEAT = 60 / A.bpm, BAR = 4 * BEAT, STEP = BAR / 16, spokenEnd = lines.at(-1).end;
// the hit (closing signature) lands on the first BEAT at least hitAfter s after the last word; the outro section starts on that beat's bar
const hit = Math.ceil((spokenEnd + A.hitAfter) / BEAT - 1e-9) * BEAT, hitBar = Math.floor(hit / BAR + 1e-9) + 1, end = Math.round((hit + A.outro) * 30) / 30;
const sceneStart = (s) => { const i = lines.findIndex((l) => l.scene === s); return i ? lines[i].clipStart : 0; };
const wordAt = ([k, w]) => { const h = lines.find((x) => x.key === k)?.words.find((x) => x.w === w); if (!h) throw new Error(`no word "${w}" in ${k}`); return h.start; };

const secs = A.sections.map((s) => ({ ...s, layers: s.layers.map((l) => ({ ...l })), startBar: s.outro ? hitBar : Math.round(sceneStart(s.scene) / BAR) + 1 }));
// the outro runs from the hit's bar to the reel end (at least one bar, so the signature can ring)
secs.forEach((s, i) => { s.bars = s.outro ? Math.max(1, Math.ceil((end + 0.6) / BAR - 1e-9) - (hitBar - 1)) : (i + 1 < secs.length ? secs[i + 1].startBar : hitBar) - s.startBar; if (s.bars < 1) throw new Error(`section ${s.label}: ${s.bars} bars`); });
const events = [];
/** a single pitched hit on the lead (or another track) at absolute time t */
function place(t, spec, label) {
  const idx = Math.round(t / STEP), absBar = Math.floor(idx / 16) + 1, step = idx % 16;
  const s = secs.find((x) => absBar >= x.startBar && absBar < x.startBar + x.bars); if (!s) throw new Error(`event ${label} at ${t}s outside the arrangement`);
  const bar = absBar - s.startBar + 1;
  s.layers.push({ part: 'chords', track: spec.track ?? 'lead', voicing: spec.voicing, octave: spec.octave, level: spec.level, length: spec.length, bars: [bar, bar], rhythm: '.'.repeat(step) + 'x' + '.'.repeat(15 - step) });
  events.push({ label, at: +(idx * STEP).toFixed(3), wanted: +t.toFixed(3), position: `${absBar}:${step + 1}/16`, section: s.type });
}
// the WEEKLY signature on the opening words, a transition note in each pause before a new story, the signature at the hit
const open = secs.find((s) => s.signatureCues);
open.signatureCues.forEach((cue, i) => place(wordAt(cue), { ...A.signature.notes[i], length: A.signature.length }, `signature ${i + 1} on "${cue[1]}"`));
lines.forEach((l, i) => { if (i === 0 || l.scene === lines[i - 1].scene) return; place(lines[i - 1].end + A.transition.offset, A.transition, `transition into ${l.scene}`); });
const out_ = secs.find((s) => s.outro);
out_.signatureSteps.forEach((st, i) => place(hit + st * STEP, { ...A.signature.notes[i], length: A.signature.length }, `closing signature ${i + 1}`));
// the outro's held layers start with the closing signature (not at the bar line before it)
const hitStepInBar = Math.round((hit - (hitBar - 1) * BAR) / STEP);
if (hitStepInBar > 0) for (const l of out_.layers) if (!l.rhythm && l.part === 'drone') { /* the drone may start at the bar: it is the bed */ } else if (l.rhythm && l.track !== 'lead') l.rhythm = '.'.repeat(hitStepInBar) + l.rhythm.slice(0, 16 - hitStepInBar);

const tv = (v) => Array.isArray(v) ? `[${v.map(tv).join(', ')}]` : typeof v === 'string' ? JSON.stringify(v) : String(v);
const inline = (o) => `{ ${Object.entries(o).map(([k, v]) => `${k} = ${tv(v)}`).join(', ')} }`;
// --split: also render the bed without the lead (signature/transitions) and the lead alone, so the mix can treat them separately
const isLead = (l) => l.track === 'lead';
const bodyOf = (keep) => secs.map((s) => { const ls = s.layers.filter(keep); return `\n[[sections]]\ntype = ${tv(s.type)}\nlabel = ${tv(s.label)}\nbars = ${s.bars}\nenergy = ${s.energy}\nchords = ${tv(s.chords)}\nlayers = [\n${(ls.length ? ls : [{ part: 'chords', track: 'lead', voicing: 'root', octave: 4, level: 1, rhythm: '................' }]).map((l) => `  ${inline(l)},`).join('\n')}\n]\n`; }).join('');
const body = bodyOf(() => true);
const BODIES = { full: body, bed: bodyOf((l) => !isLead(l)), lead: bodyOf(isLead) };
const totalBars = secs.reduce((n, s) => n + s.bars, 0);
// excerpt windows: opening = bar 1 up to the bar after the equipment transition (+ ~4 s); closing = from ~18 s before the last word to the end
const eqStart = sceneStart('equipment'), openTo = Math.ceil((eqStart + 4) / BAR), closeFrom = Math.floor((spokenEnd - 18) / BAR) + 1;
// the engine renders the whole arrangement once (its [reel] window does not limit theme renders); the excerpts are cut in the mix step
const windows = argv.includes('--split') ? { full: [1, totalBars], bed: [1, totalBars], lead: [1, totalBars] } : { full: [1, totalBars] }, excerpts = { open: [0, +(openTo * BAR).toFixed(3)], close: [+((closeFrom - 1) * BAR).toFixed(3), end] };
const base = fs.readFileSync(join(REEL, A.base), 'utf8');
const plan = { concept: A.concept, title: A.title, bpm: A.bpm, bar: +BAR.toFixed(4), mode: base.match(/mode = "(\w+)"/)[1], tonic: 'D', narration: { file: 'reel/narration/final/weekly-001-reel/narration.wav', sha256: timing.sha256, spokenEnd }, hit: +hit.toFixed(3), hitBar, end, totalBars,
  sections: secs.map((s) => ({ label: s.label, type: s.type, startBar: s.startBar, bars: s.bars, from: +((s.startBar - 1) * BAR).toFixed(2), to: +((s.startBar - 1 + s.bars) * BAR).toFixed(2), chords: s.chords, layers: s.layers.filter((l) => !l.rhythm || l.track !== 'lead').map((l) => l.part + (l.track ? `/${l.track}` : '')) })),
  excerpts, events, arrangement: { file: `music/arrangements/weekly-001-audition-${c}.json`, sha256: sha256File(join(REEL, 'music', 'arrangements', `weekly-001-audition-${c}.json`)) }, base: { file: A.base, sha256: sha256File(join(REEL, A.base)) }, engine: '02b5535', seed: A.seed, renders: {} };
console.log(`[music] concept ${A.concept} "${A.title}": ${A.bpm} BPM, bar ${BAR.toFixed(3)} s, ${totalBars} bars; spoken end ${spokenEnd.toFixed(2)} s, hit ${hit.toFixed(2)} s (bar ${hitBar}), end ${end}s`);
for (const s of plan.sections) console.log(`  bars ${String(s.startBar).padStart(2)}-${String(s.startBar + s.bars - 1).padEnd(2)} ${String(s.from).padStart(6)}-${String(s.to).padEnd(6)} ${s.chords.padEnd(7)} ${s.label}`);
for (const e of events) console.log(`  event ${e.label.padEnd(34)} at ${e.at}s (wanted ${e.wanted}s) bar ${e.position}`);

const OUT = ensureDir(join(REEL, 'music', 'renders', 'weekly-001-audition', c));
for (const [w, [from, to]] of Object.entries(windows)) {
  const name = `weekly-001-audition-${c}-${w}`, preset = join(REEL, 'music', 'presets', `${name}.toml`);
  fs.writeFileSync(preset, base.replace(/name = "weekly-[^"]+"/, `name = "${name}"`) + `\n# ---- fitted by scripts/weekly/music-audition.mjs to the frozen narration (sha256 ${timing.sha256.slice(0, 16)}…); AUDITION render "${w}" ----\n` + BODIES[w] + `\n[reel]\nfrom_bar = ${from}\nto_bar = ${to}\ntail_bars = 0\n`);
  const r = spawnSync(PY, ['-m', 'musical.cli.main', 'theme', '--preset', preset, '--seed', String(A.seed), '--palette', A.palette, '--render', '--sample-free', ...(argv.includes('--stems') ? ['--stems'] : []), '-o', OUT], { encoding: 'utf8', env: { ...process.env, PYTHONPATH: join(ENGINE, 'src') } });
  if (r.status !== 0) { console.error(`[music] engine failed:\n${(r.stderr || r.stdout).slice(-3000)}`); process.exit(1); }
  const wav = join(OUT, `${name}-s${A.seed}`, `${name}-s${A.seed}-${A.palette}-sample-free.wav`);
  const analysis = fs.readFileSync(wav.replace(/\.wav$/, '.analysis.txt'), 'utf8').split('\n').filter((l) => /LUFS, true|PASS|MISS|FAIL/.test(l)).map((l) => l.trim());
  plan.renders[w] = { bars: [from, to], startsAt: +((from - 1) * BAR).toFixed(4), wav: wav.replace(REEL, 'reel').replaceAll('\\', '/'), sha256: sha256File(wav), preset: preset.replace(REEL, 'reel').replaceAll('\\', '/'), presetSha256: sha256File(preset), analysis };
  console.log(`[music]   ${w} bars ${from}-${to}: ${analysis.join(' | ')}`);
}
const P = ensureDir(join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel', 'music-audition', c));
fs.writeFileSync(join(P, 'plan.json'), JSON.stringify(plan, null, 1) + '\n');
void crypto;
