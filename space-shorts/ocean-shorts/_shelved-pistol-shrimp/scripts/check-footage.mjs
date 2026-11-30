/*
 * Audit assets/footage/ (+ assets/stills/ where a beat allows it) against
 * config/timeline.mjs's beat requirements. Never silently substitutes or
 * approves anything — prints a per-beat status table and exits non-zero
 * if any REQUIRED beat is unresolved, so an incomplete source set can't
 * slide into assemble.mjs unnoticed.
 *
 * A beat marked `footage.decisionNeeded` (currently just `snap`) is
 * reported as a DECISION, not an ordinary missing-file gap — no known
 * free/CC source exists for it, so "go find footage" is the wrong
 * instruction. See config/timeline.mjs's decisionNote / ../script.md.
 *
 *   node scripts/check-footage.mjs
 */
import fs from 'node:fs';
import {
  FOOTAGE_DIR, STILLS_DIR, ensureDir, probeDuration, probeVideoInfo,
  findBeatAsset, loadTimeline,
} from './lib/common.mjs';

const MIN_WIDTH = 1080;  // vertical short target: 1080x1920

ensureDir(FOOTAGE_DIR);
ensureDir(STILLS_DIR);
const { BEATS } = await loadTimeline();

const footageCount = fs.readdirSync(FOOTAGE_DIR).filter((f) => /\.(mp4|mov|mkv|webm)$/i.test(f)).length;
const stillsCount = fs.existsSync(STILLS_DIR) ? fs.readdirSync(STILLS_DIR).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f)).length : 0;
console.log(`\nFootage: ${FOOTAGE_DIR} (${footageCount} clip(s))`);
console.log(`Stills:  ${STILLS_DIR} (${stillsCount} image(s))\n`);

let anyBlocking = false;

for (const beat of BEATS) {
  const { pattern, required, note, stillsOk, decisionNeeded, decisionNote } = beat.footage || {};
  if (!pattern) {
    console.log(`[${beat.id}] no footage needed (${note || 'graphic-only beat'})`);
    continue;
  }

  const asset = findBeatAsset(pattern, { stillsOk });

  if (!asset) {
    if (decisionNeeded) {
      console.log(`[${beat.id}] ⛔ DECISION NEEDED (not an ordinary sourcing gap)`);
      console.log(`         ${decisionNote || 'No free/CC source exists for this beat — see script.md.'}`);
      if (required) anyBlocking = true;
      continue;
    }
    const level = required ? 'MISSING (required)' : 'missing (optional — can reuse another beat)';
    console.log(`[${beat.id}] ${level} — expected a file starting with "${pattern}-" in assets/footage/${stillsOk ? ' or assets/stills/' : ''}`);
    if (note) console.log(`         note: ${note}`);
    if (required) anyBlocking = true;
    continue;
  }

  let info, dur;
  try {
    info = probeVideoInfo(asset.path);
    dur = asset.kind === 'video' ? probeDuration(asset.path) : null;
  } catch (e) {
    console.log(`[${beat.id}] ⚠ ffprobe failed on ${asset.path}: ${e.message.split('\n')[0]}`);
    if (required) anyBlocking = true;
    continue;
  }

  const targetLen = (beat.targetEnd ?? 0) - (beat.targetStart ?? 0);
  const flags = [];
  if (!info.width || !info.height) flags.push('could not read resolution');
  else if (info.width < MIN_WIDTH && info.height < MIN_WIDTH) {
    flags.push(`resolution ${info.width}x${info.height} is below usable (want >=1920x1080 source)`);
  }
  if (asset.kind === 'video' && dur && dur < targetLen * 0.6) {
    flags.push(`clip is only ${dur.toFixed(1)}s, target beat is ~${targetLen}s — will need looping/freeze`);
  }
  if (asset.kind === 'image') {
    flags.push('STILL IMAGE — will be Ken-Burns-panned to fill the beat, not native motion; confirm that reads fine in caption-still.mjs');
  }
  if (decisionNeeded) flags.push('resolves the decision noted in config/timeline.mjs — confirm this was a deliberate choice, not a placeholder someone forgot');

  const status = flags.length ? `⚠ ${flags.join('; ')}` : 'ok';
  console.log(`[${beat.id}] ${asset.path.split(/[\\/]/).pop()} (${asset.kind}) — ${info.width || '?'}x${info.height || '?'}${dur ? `, ${dur.toFixed(1)}s` : ''} — ${status}`);
}

console.log('');
if (anyBlocking) {
  console.log('❌ One or more REQUIRED beats are unresolved (missing footage, or an open decision). See notes above and ../script.md before running scripts/assemble.mjs.');
  process.exit(1);
} else {
  console.log('✅ All required beats resolved. (This checks resolution/duration only — still review scripts/caption-still.mjs output before assembling.)');
}
