/*
 * Audit assets/footage/ (+ assets/stills/ where a beat allows it) against
 * config/timeline.mjs's beat requirements. Never silently substitutes or
 * approves anything — prints a per-beat status table and exits non-zero
 * if any REQUIRED beat is unresolved, so an incomplete source set can't
 * slide into assemble.mjs unnoticed.
 *
 * A beat marked `footage.decisionNeeded` is reported as a DECISION, not
 * an ordinary missing-file gap — no known free/CC source exists for it
 * (or, per config/timeline.mjs's usage here, the source exists but the
 * content doesn't match the script), so "go find footage" is the wrong
 * instruction. See config/timeline.mjs's decisionNote / ../script.md.
 *
 * SHARED-SOURCE SAFETY CHECK: when the same `footage.pattern` is used by
 * more than one beat (one clip cut into several beats via `footage.trim`
 * per beat), a beat with NO `trim` set is refused rather than silently
 * falling back to "the whole file" — that default previously meant
 * caption-still.mjs would seek to an arbitrary point unrelated to what
 * that beat actually needs. Every beat sharing a pattern must have an
 * explicit trim once any of them does.
 *
 * OVERRUN CHECK (reads config/timeline.timing.json if it exists, i.e.
 * after tts.mjs has run): flags a beat whose MEASURED VO duration
 * exceeds its trim window (trim.end - trim.start). This is distinct from
 * the trimLen-vs-target check below, which compares against the
 * script's planning ESTIMATE and only catches windows too short —
 * neither catches "real narration ran longer than the verified-clean
 * footage window", which has come up more than once (hook, payoff,
 * curious-fact all needed manual correction for exactly this). Reported
 * as a warning, not blocking — assemble.mjs will still play past
 * trim.end into whatever follows in the source, which may or may not be
 * acceptable depending on what's there; that's a per-beat human call,
 * same as every other overrun so far.
 *
 *   node scripts/check-footage.mjs
 */
import fs from 'node:fs';
import {
  FOOTAGE_DIR, STILLS_DIR, TIMING_FILE, ensureDir, probeDuration, probeVideoInfo,
  findBeatAsset, loadTimeline,
} from './lib/common.mjs';

const timing = fs.existsSync(TIMING_FILE) ? JSON.parse(fs.readFileSync(TIMING_FILE, 'utf8')) : null;

const MIN_WIDTH = 1920;   // 16:9 landscape target: 1920x1080 (was 1080 for the vertical cut)
const LOW_WIDTH = 960;    // below this, an upscale reads as genuinely soft, not just "less crisp"

ensureDir(FOOTAGE_DIR);
ensureDir(STILLS_DIR);
const { BEATS } = await loadTimeline();

const footageCount = fs.readdirSync(FOOTAGE_DIR).filter((f) => /\.(mp4|mov|mkv|webm)$/i.test(f)).length;
const stillsCount = fs.existsSync(STILLS_DIR) ? fs.readdirSync(STILLS_DIR).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f)).length : 0;
console.log(`\nFootage: ${FOOTAGE_DIR} (${footageCount} clip(s))`);
console.log(`Stills:  ${STILLS_DIR} (${stillsCount} image(s))\n`);

// Patterns used by more than one beat = a shared source file cut via
// per-beat trim points, not one-file-per-beat.
const patternCounts = {};
for (const b of BEATS) if (b.footage?.pattern) patternCounts[b.footage.pattern] = (patternCounts[b.footage.pattern] || 0) + 1;

let anyBlocking = false;

for (const beat of BEATS) {
  const { pattern, required, note, stillsOk, decisionNeeded, decisionNote, trim, freezeTail } = beat.footage || {};

  // decisionNeeded is checked FIRST and unconditionally — even before the
  // "no pattern -> no footage needed" shortcut below. A beat can need a
  // real decision (e.g. a pending 3D render) with NO pattern set yet at
  // all; that must never be reported as an ordinary graphic-only beat.
  if (decisionNeeded) {
    console.log(`[${beat.id}] ⛔ DECISION NEEDED (not an ordinary sourcing gap)`);
    console.log(`         ${decisionNote || 'No free/CC source exists for this beat — see script.md.'}`);
    if (required) anyBlocking = true;
    continue;
  }

  // MONTAGE beats (NEW): several short sequential cuts from different
  // already-sourced files in one beat, instead of one pattern/trim.
  // Verified separately since there's no single `asset` to check —
  // each montage item gets its own resolve + remaining-footage check,
  // split evenly across the beat's MEASURED duration (assemble.mjs's
  // applyMontage() splits the same way).
  if (beat.footage?.montage) {
    const montage = beat.footage.montage;
    const measured = timing?.beats?.[beat.id]?.duration;
    const share = measured != null ? measured / montage.length : null;
    let ok = true;
    montage.forEach((item, i) => {
      const a = findBeatAsset(item.pattern, { stillsOk: item.stillsOk });
      if (!a) {
        console.log(`[${beat.id}] montage[${i}] MISSING — expected a file starting with "${item.pattern}-" in assets/footage/`);
        ok = false;
        return;
      }
      let d;
      try { d = probeDuration(a.path); } catch { d = null; }
      if (share != null && d != null && item.trim.start + share > d) {
        console.log(`[${beat.id}] montage[${i}] "${item.pattern}" — ⛔ needs ${share.toFixed(2)}s from ${item.trim.start}s but source is only ${d.toFixed(1)}s (${(item.trim.start + share - d).toFixed(2)}s short)`);
        ok = false;
      } else {
        console.log(`[${beat.id}] montage[${i}] "${item.pattern}" from ${item.trim.start}s${share != null ? ` (~${share.toFixed(2)}s share)` : ' (share unknown — run tts.mjs first)'} — ok`);
      }
    });
    if (required && !ok) anyBlocking = true;
    continue;
  }

  if (!pattern) {
    console.log(`[${beat.id}] no footage needed (${note || 'graphic-only beat'})`);
    continue;
  }

  const asset = findBeatAsset(pattern, { stillsOk });
  const isShared = patternCounts[pattern] > 1;

  if (asset && isShared && asset.kind === 'video' && !trim) {
    console.log(`[${beat.id}] ⛔ TRIM NOT SET — "${pattern}" is a shared source (${patternCounts[pattern]} beats). Without footage.trim this beat has no defined in/out point. See script.md.`);
    if (required) anyBlocking = true;
    continue;
  }

  if (!asset) {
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
  else if (info.width < LOW_WIDTH) {
    flags.push(`resolution ${info.width}x${info.height} is well below the 1920-wide target (${(MIN_WIDTH / info.width).toFixed(1)}x upscale) — expect visibly soft, verify with an actual render`);
  } else if (info.width < MIN_WIDTH) {
    flags.push(`resolution ${info.width}x${info.height} is below the 1920-wide target (${(MIN_WIDTH / info.width).toFixed(1)}x upscale) — usable, some softness expected`);
  }
  if (trim) {
    // Shared-source-file-with-trim-points model (one clip, many beats).
    if (trim.end > (dur ?? 0)) {
      flags.push(`trim.end (${trim.end}s) is past the source's actual duration (${dur?.toFixed(1)}s) — re-check the clip`);
    }
    if (trim.start >= trim.end) {
      flags.push(`trim.start (${trim.start}) >= trim.end (${trim.end}) — invalid range`);
    }
    const trimLen = trim.end - trim.start;
    if (trimLen < targetLen * 0.6) {
      flags.push(`trimmed segment is only ${trimLen.toFixed(1)}s, target beat is ~${targetLen}s`);
    }
    const measured = timing?.beats?.[beat.id]?.duration;
    if (measured != null && measured > trimLen) {
      if (freezeTail) {
        // Overrun is EXPECTED and handled — assemble.mjs plays video up
        // to freezeTail.at, then holds a still for the remainder. Just
        // confirm the tail still actually exists rather than silently
        // trusting the config.
        const tailAsset = findBeatAsset(freezeTail.pattern, { stillsOk: true });
        if (!tailAsset) {
          flags.push(`⛔ freezeTail configured (pattern "${freezeTail.pattern}") but no still found for it in assets/stills/ — assemble.mjs will throw`);
        } else if (tailAsset.kind !== 'image') {
          flags.push(`freezeTail pattern "${freezeTail.pattern}" resolved to a VIDEO, not a still — expected an image`);
        } else {
          flags.push(`overrun (+${(measured - trimLen).toFixed(2)}s) covered by freezeTail -> ${tailAsset.path.split(/[\\/]/).pop()}, handoff at ${freezeTail.at}s — ok`);
        }
      } else {
        flags.push(`⛔ OVERRUN: measured VO is ${measured.toFixed(2)}s but the verified-clean window is only ${trimLen.toFixed(2)}s (+${(measured - trimLen).toFixed(2)}s past it) — will play into whatever follows in the source; review before assembling`);
      }
    }
  } else if (asset.kind === 'video' && dur && dur < targetLen * 0.6) {
    flags.push(`clip is only ${dur.toFixed(1)}s, target beat is ~${targetLen}s — will need looping/freeze`);
  }
  if (asset.kind === 'image') {
    flags.push('STILL IMAGE — will be Ken-Burns-panned to fill the beat, not native motion; confirm that reads fine in caption-still.mjs');
  }

  const status = flags.length ? `⚠ ${flags.join('; ')}` : 'ok';
  const trimNote = trim ? ` [trim ${trim.start}s-${trim.end}s]` : '';
  console.log(`[${beat.id}] ${asset.path.split(/[\\/]/).pop()} (${asset.kind})${trimNote} — ${info.width || '?'}x${info.height || '?'}${dur ? `, source ${dur.toFixed(1)}s` : ''} — ${status}`);
}

console.log('');
if (anyBlocking) {
  console.log('❌ One or more REQUIRED beats are unresolved (missing footage, or an open decision). See notes above and ../script.md before running scripts/assemble.mjs.');
  process.exit(1);
} else {
  console.log('✅ All required beats resolved. (This checks resolution/duration only — still review scripts/caption-still.mjs output before assembling.)');
}
