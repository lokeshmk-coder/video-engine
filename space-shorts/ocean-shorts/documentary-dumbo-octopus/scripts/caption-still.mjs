/*
 * Render ONE reviewable still per beat: a real frame from that beat's
 * footage/still (if present) or an explicit placeholder slate (never a
 * silent substitution), with its caption/card composited on top exactly
 * as it will appear in the final cut.
 *
 * THREE different placeholder slates, deliberately distinct so they
 * can't be confused at a glance in out/review/:
 *   magenta "FOOTAGE NEEDED"   — ordinary sourcing gap, go find a clip/still.
 *   ink+orange "DECISION NEEDED" — no free/CC source exists at all, or
 *     (as used here) the source exists but its content doesn't match
 *     what the script needs; resolving it is a human call, not a
 *     sourcing task. See config/timeline.mjs's decisionNote / ../script.md.
 *   dark-red "TRIM NOT SET" — a beat shares a source file/pattern with
 *     another beat (one clip cut into several beats) but has no
 *     `footage.trim` — rendering a frame anyway would silently show an
 *     arbitrary, likely-wrong moment from the shared file. Refused
 *     instead of guessed.
 * Never let any of these slide through as an ordinary "it worked" frame.
 *
 * This is the stage-gate step — per the house rule, nothing gets promoted
 * to assemble.mjs on the strength of a description alone. Run this, look
 * at out/review/, THEN decide per beat.
 *
 *   node scripts/caption-still.mjs            # every beat
 *   node scripts/caption-still.mjs snap       # just one beat
 */
import fs from 'node:fs';
import { join } from 'node:path';
import {
  CARDS_OUT_DIR, REVIEW_DIR, FFMPEG,
  ensureDir, sh, findBeatAsset, scaleCropFragment, loadTimeline,
} from './lib/common.mjs';

const W = 1920, H = 1080; // reformatted from 1080x1920 vertical to 16:9 landscape — see script.md
const only = process.argv[2];

ensureDir(REVIEW_DIR);
const { BEATS } = await loadTimeline();

// Patterns used by more than one beat = a shared source file cut via
// per-beat trim points, not one-file-per-beat.
const patternCounts = {};
for (const b of BEATS) if (b.footage?.pattern) patternCounts[b.footage.pattern] = (patternCounts[b.footage.pattern] || 0) + 1;

for (const beat of BEATS) {
  if (only && beat.id !== only) continue;
  const out = join(REVIEW_DIR, `${beat.id}-still.png`);

  if (beat.footage?.montage) {
    // MONTAGE beat — representative frame from the FIRST item only (a
    // full multi-frame review isn't built here; assemble.mjs's actual
    // concat is the real check). Cheap sanity check, not exhaustive.
    const first = beat.footage.montage[0];
    const a = findBeatAsset(first.pattern, { stillsOk: first.stillsOk });
    const cardName = beat.caption?.card;
    const cardPng = cardName ? join(CARDS_OUT_DIR, cardName.replace(/\.html$/, '.png')) : null;
    const haveCard = cardName && fs.existsSync(cardPng);
    if (!a) {
      console.log(`[${beat.id}] ⚠ montage[0] asset "${first.pattern}" not found`);
      continue;
    }
    const scaleCrop = scaleCropFragment(W, H, first.cropFocus);
    const args2 = ['-hide_banner', '-y', '-loglevel', 'error', '-ss', String(first.trim.start + 1), '-i', a.path];
    let filter2 = `[0:v]${scaleCrop}[out]`;
    if (haveCard) { args2.push('-loop', '1', '-i', cardPng); filter2 = `[0:v]${scaleCrop}[bg];[bg][1:v]overlay=0:0[out]`; }
    args2.push('-filter_complex', filter2, '-map', '[out]', '-frames:v', '1', out);
    sh(FFMPEG, args2);
    console.log(`[${beat.id}] -> ${out}  (montage — showing item[0] "${first.pattern}" only, not the full concat)`);
    continue;
  }

  const graphicOnly = !beat.footage?.pattern && !beat.footage?.montage; // e.g. endcard — no footage in this beat by design
  let asset = graphicOnly ? null : findBeatAsset(beat.footage.pattern, { stillsOk: beat.footage.stillsOk });
  const isShared = !graphicOnly && patternCounts[beat.footage.pattern] > 1;
  const trimNotSet = asset && isShared && asset.kind === 'video' && !beat.footage.trim && !beat.footage.decisionNeeded;
  // decisionNeeded means the FILE existing is not the same as the beat
  // being resolved (its content doesn't match what the script needs, or
  // no free source exists at all) — never render it as an ordinary frame.
  if (trimNotSet || beat.footage?.decisionNeeded) asset = null;
  const cardName = beat.caption?.card;
  const cardPng = cardName ? join(CARDS_OUT_DIR, cardName.replace(/\.html$/, '.png')) : null;
  const haveCard = cardName && fs.existsSync(cardPng);
  if (cardName && !haveCard) {
    console.log(`[${beat.id}] ⚠ card PNG missing — run: node scripts/render-card.mjs ${cardName}`);
  }

  const args = ['-hide_banner', '-y', '-loglevel', 'error'];
  let filter;
  let flag = '';

  if (graphicOnly) {
    if (haveCard) {
      // Full-bleed graphic beat (e.g. end card) — the card IS the frame.
      args.push('-i', cardPng);
      filter = `[0:v]scale=${W}:${H}[out]`;
    } else {
      args.push('-f', 'lavfi', '-i', `color=c=0xE0218A:s=${W}x${H}:d=1`);
      const label = `CARD NOT RENDERED: ${beat.id}`.replace(/:/g, '\\:');
      filter = `[0:v]drawtext=text='${label}':fontcolor=white:fontsize=48:x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.6:boxborderw=20[out]`;
      flag = '  (⚠ card not rendered yet)';
    }
  } else if (asset) {
    if (asset.kind === 'video') {
      // Grab a representative frame. For a shared source file cut into
      // multiple beats (footage.trim set), that's the middle of THIS
      // beat's trim range within the source — not the target window,
      // which describes the final beat's timing, not the source file's.
      const mid = beat.footage.trim
        ? (beat.footage.trim.start + beat.footage.trim.end) / 2
        : ((beat.targetStart ?? 0) + (beat.targetEnd ?? 2)) / 2 - (beat.targetStart ?? 0);
      args.push('-ss', String(Math.max(0, mid)), '-i', asset.path);
    } else {
      args.push('-i', asset.path); // still image — the file itself is the frame
    }
    const scaleCrop = scaleCropFragment(W, H, beat.footage.cropFocus);
    if (haveCard) {
      // -loop 1 for consistency with assemble.mjs (a bare `-i cardPng` fed
      // into overlay there produced a wildly wrong output duration —
      // harmless here since -frames:v 1 below caps output regardless, but
      // keeping the two scripts' overlay setup identical avoids relying
      // on that to mask it).
      args.push('-loop', '1', '-i', cardPng);
      filter = `[0:v]${scaleCrop}[bg];[bg][1:v]overlay=0:0[out]`;
    } else {
      filter = `[0:v]${scaleCrop}[out]`;
    }
    if (asset.kind === 'image') flag = '  (still image — will be Ken-Burns-panned in the final cut, not native motion)';
  } else if (beat.footage.decisionNeeded) {
    // No free/CC source exists at all — a DECISION placeholder, visually
    // distinct from an ordinary missing-footage gap.
    args.push('-f', 'lavfi', '-i', `color=c=0x1E293B:s=${W}x${H}:d=1`);
    const line1 = `DECISION NEEDED\\: ${beat.id}`;
    const line2 = 'stock clip or 3D insert - see script.md';
    const base = `[0:v]drawtext=text='${line1}':fontcolor=0xF2994A:fontsize=48:x=(w-text_w)/2:y=(h/2)-60:box=1:boxcolor=black@0.5:boxborderw=20[t1];` +
      `[t1]drawtext=text='${line2}':fontcolor=white:fontsize=30:x=(w-text_w)/2:y=(h/2)+20:box=1:boxcolor=black@0.5:boxborderw=16[base]`;
    filter = haveCard ? (args.push('-loop', '1', '-i', cardPng), `${base};[base][1:v]overlay=0:0[out]`) : base.replace('[base]', '[out]');
    flag = '  (⛔ DECISION NEEDED — not an ordinary placeholder, see script.md)';
  } else if (trimNotSet) {
    // Shared source file found, but no trim point for THIS beat — refuse
    // rather than seek to an arbitrary, likely-wrong frame.
    args.push('-f', 'lavfi', '-i', `color=c=0x4A1414:s=${W}x${H}:d=1`);
    const line1 = `TRIM NOT SET\\: ${beat.id}`;
    const line2 = `shared source "${beat.footage.pattern}" needs footage.trim`;
    const base = `[0:v]drawtext=text='${line1}':fontcolor=0xF2994A:fontsize=48:x=(w-text_w)/2:y=(h/2)-60:box=1:boxcolor=black@0.5:boxborderw=20[t1];` +
      `[t1]drawtext=text='${line2}':fontcolor=white:fontsize=28:x=(w-text_w)/2:y=(h/2)+20:box=1:boxcolor=black@0.5:boxborderw=16[base]`;
    filter = haveCard ? (args.push('-loop', '1', '-i', cardPng), `${base};[base][1:v]overlay=0:0[out]`) : base.replace('[base]', '[out]');
    flag = '  (⛔ TRIM NOT SET — see script.md)';
  } else {
    // Footage IS required/expected for this beat but none has been
    // sourced yet -> an explicit placeholder slate, never a silent
    // stand-in. Bright magenta so it can never be mistaken for a real frame.
    args.push('-f', 'lavfi', '-i', `color=c=0xE0218A:s=${W}x${H}:d=1`);
    const label = `FOOTAGE NEEDED: ${beat.id}`.replace(/:/g, '\\:');
    const base = `[0:v]drawtext=text='${label}':fontcolor=white:fontsize=54:x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.6:boxborderw=20[base]`;
    filter = haveCard ? (args.push('-loop', '1', '-i', cardPng), `${base};[base][1:v]overlay=0:0[out]`) : base.replace('[base]', '[out]');
    flag = '  (⚠ PLACEHOLDER — no footage sourced yet)';
  }

  args.push('-filter_complex', filter, '-map', '[out]', '-frames:v', '1', out);
  sh(FFMPEG, args);
  console.log(`[${beat.id}] -> ${out}${flag}`);
}

console.log(`\nReview stills written to ${REVIEW_DIR} — check each one before running assemble.mjs.`);
