/*
 * Render ONE reviewable still per beat: a real frame from that beat's
 * footage/still (if present) or an explicit placeholder slate (never a
 * silent substitution), with its caption/card composited on top exactly
 * as it will appear in the final cut.
 *
 * Two DIFFERENT placeholder slates, deliberately distinct so they can't
 * be confused at a glance in out/review/:
 *   magenta "FOOTAGE NEEDED"   — ordinary sourcing gap, go find a clip/still.
 *   ink+orange "DECISION NEEDED" — no free/CC source exists at all
 *     (currently just `snap`); resolving it is a choice (licensed stock
 *     vs. a 3D insert), not a sourcing task. See config/timeline.mjs's
 *     decisionNote / ../script.md. Never let this slide through as an
 *     ordinary placeholder.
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

const W = 1080, H = 1920;
const only = process.argv[2];

ensureDir(REVIEW_DIR);
const { BEATS } = await loadTimeline();

for (const beat of BEATS) {
  if (only && beat.id !== only) continue;
  const out = join(REVIEW_DIR, `${beat.id}-still.png`);
  const graphicOnly = !beat.footage?.pattern; // e.g. endcard — no footage in this beat by design
  const asset = graphicOnly ? null : findBeatAsset(beat.footage.pattern, { stillsOk: beat.footage.stillsOk });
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
      // Grab a frame from the middle of the target window as the review
      // frame — representative without landing on a cut/transition.
      const mid = ((beat.targetStart ?? 0) + (beat.targetEnd ?? 2)) / 2 - (beat.targetStart ?? 0);
      args.push('-ss', String(Math.max(0, mid)), '-i', asset.path);
    } else {
      args.push('-i', asset.path); // still image — the file itself is the frame
    }
    const scaleCrop = scaleCropFragment(W, H, beat.footage.cropFocus);
    if (haveCard) {
      args.push('-i', cardPng);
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
    filter = haveCard ? (args.push('-i', cardPng), `${base};[base][1:v]overlay=0:0[out]`) : base.replace('[base]', '[out]');
    flag = '  (⛔ DECISION NEEDED — not an ordinary placeholder, see script.md)';
  } else {
    // Footage IS required/expected for this beat but none has been
    // sourced yet -> an explicit placeholder slate, never a silent
    // stand-in. Bright magenta so it can never be mistaken for a real frame.
    args.push('-f', 'lavfi', '-i', `color=c=0xE0218A:s=${W}x${H}:d=1`);
    const label = `FOOTAGE NEEDED: ${beat.id}`.replace(/:/g, '\\:');
    const base = `[0:v]drawtext=text='${label}':fontcolor=white:fontsize=54:x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.6:boxborderw=20[base]`;
    filter = haveCard ? (args.push('-i', cardPng), `${base};[base][1:v]overlay=0:0[out]`) : base.replace('[base]', '[out]');
    flag = '  (⚠ PLACEHOLDER — no footage sourced yet)';
  }

  args.push('-filter_complex', filter, '-map', '[out]', '-frames:v', '1', out);
  sh(FFMPEG, args);
  console.log(`[${beat.id}] -> ${out}${flag}`);
}

console.log(`\nReview stills written to ${REVIEW_DIR} — check each one before running assemble.mjs.`);
