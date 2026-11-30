/*
 * Audio features for the reactive layer → music/features.json.
 *
 *   node scripts/analyze-audio.mjs
 *
 * Checks the WAV against music/release.json, cross-checks config.mjs's
 * section bars against the music engine's own analysis.json (fails if they
 * disagree by more than 1 ms), then runs scripts/analyze_audio.py through
 * `uv run` (numpy + scipy, declared inline — no project venv needed).
 */
import fs from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { ROOT, WAV, loadConfig, checkWav, sh } from './lib/common.mjs';

checkWav();
const R = await loadConfig();
const engine = JSON.parse(fs.readFileSync(join(ROOT, 'music', 'analysis.json'), 'utf8'));
for (const s of engine.sections) {
  const mine = R.sections.find((x) => x.label === s.label);
  if (!mine) throw new Error(`analysis.json section ${s.label} not in config`);
  if (Math.abs(mine.t0 - s.start) > 0.001) throw new Error(`${s.label} starts at ${mine.t0.toFixed(4)} s in config, ${s.start} s in analysis.json`);
  const end = s.label === R.sections[R.sections.length - 1].label ? R.track.musicEnds : mine.t1;
  if (Math.abs(end - s.end) > 0.001) throw new Error(`${s.label} ends at ${end} s in config, ${s.end} s in analysis.json`);
}
console.log(`[analyze] sections match analysis.json (${engine.sections.map((s) => `${s.label} ${s.start}`).join(', ')})`);

const params = { fps: R.fps, frames: R.frames, bpm: R.track.bpm, musicEnds: R.track.musicEnds, ...R.audio };
const pfile = join(os.tmpdir(), `first-light-params-${process.pid}.json`);
fs.writeFileSync(pfile, JSON.stringify(params));
const out = join(ROOT, 'music', 'features.json');
const t0 = Date.now();
sh('uv', ['run', '--quiet', join(ROOT, 'scripts', 'analyze_audio.py'), WAV, pfile, out]);
fs.unlinkSync(pfile);
console.log(`[analyze] → music/features.json (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
