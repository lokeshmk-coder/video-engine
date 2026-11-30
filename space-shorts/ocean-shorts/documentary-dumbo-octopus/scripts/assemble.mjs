/*
 * Final assembly: cut each beat's footage/still to its MEASURED duration
 * (from config/timeline.timing.json, written by tts.mjs — never the
 * script's target seconds), burn in its caption/card, concat all beats,
 * mix in vo.wav.
 *
 * Two separate refusal mechanisms, deliberately not conflated:
 *   ORDINARY missing footage  -> blocked unless you pass
 *     --allow-placeholder (draft only, output is named accordingly).
 *   `footage.decisionNeeded`  -> ALWAYS blocked, no flag overrides it.
 *     Currently just `snap`: no free/CC source exists, so there is
 *     nothing to "draft around" — it needs an actual chosen asset
 *     (licensed stock clip or a 3D-rendered insert) dropped into
 *     assets/footage/ as `snap-*`. See config/timeline.mjs's
 *     decisionNote / ../script.md.
 *
 * Run scripts/check-footage.mjs and scripts/caption-still.mjs (and look
 * at the results) before this.
 *
 * NEW for this documentary: beats with long continuous narration use
 * MULTIPLE caption cues (config/timeline.captions.json, built by
 * scripts/build-multi-captions.mjs) instead of one static
 * `caption.card` — see applyMultiCaptionOverlay() below. Falls back to
 * the ordinary single-card path for beats with no multi-caption cues.
 *
 *   node scripts/tts.mjs                    # first: real narration + measured timing
 *   node scripts/build-multi-captions.mjs   # sentence-level cues for long segments
 *   node scripts/render-card.mjs --all
 *   node scripts/check-footage.mjs
 *   node scripts/caption-still.mjs  # review every beat
 *   node scripts/assemble.mjs       # then this
 *   node scripts/assemble.mjs --allow-placeholder   # rough draft of ORDINARY gaps only
 */
import fs from 'node:fs';
import { join } from 'node:path';
import {
  CARDS_OUT_DIR, AUDIO_DIR, FINAL_DIR, TIMING_FILE, FFMPEG, ROOT,
  ensureDir, sh, findBeatAsset, scaleCropFragment, loadTimeline,
} from './lib/common.mjs';

const W = 1920, H = 1080; // reformatted from 1080x1920 vertical to 16:9 landscape — see script.md
const ALLOW_PLACEHOLDER = process.argv.includes('--allow-placeholder');
const CAPTIONS_FILE = join(ROOT, 'config', 'timeline.captions.json');
const multiCaptions = fs.existsSync(CAPTIONS_FILE) ? JSON.parse(fs.readFileSync(CAPTIONS_FILE, 'utf8')) : {};

/** NEW for this documentary: several caption cues within one beat's
 * continuous narration, synced to sentence boundaries (built by
 * scripts/build-multi-captions.mjs), instead of one static card for the
 * whole beat — a 30-85s segment can't sensibly carry a single caption.
 * Appends one `-loop 1` input per cue and chains them with
 * `overlay=...:enable='between(t,start,end)'` so exactly one cue shows
 * at a time; `bgLabel` is the already-scaled/cropped footage label to
 * overlay onto, `startInputIndex` is the next free ffmpeg input index. */
function applyMultiCaptionOverlay({ args, baseFilter, bgLabel, dur, cues, startInputIndex }) {
  let currentLabel = bgLabel;
  let inputIndex = startInputIndex;
  const stages = [];
  cues.forEach((cue, i) => {
    args.push('-loop', '1', '-i', join(CARDS_OUT_DIR, cue.card), '-t', String(dur));
    const nextLabel = i === cues.length - 1 ? 'out' : `mc${i}`;
    stages.push(`[${currentLabel}][${inputIndex}:v]overlay=0:0:enable='between(t,${cue.start},${cue.end})'[${nextLabel}]`);
    currentLabel = nextLabel;
    inputIndex++;
  });
  return `${baseFilter};${stages.join(';')}`;
}

/** Ken-Burns zoompan filter fragment (no labels) for a still held `secs`
 * seconds, panned toward {fx,fy} — shared by the plain still-image path
 * and the hybrid video+freeze-tail path so both zoom identically. */
function kenBurnsFragment(w, h, secs, fx, fy) {
  const frames = Math.round(secs * 30);
  const panX = `max(0,min(iw-iw/zoom,${fx}*iw-(iw/zoom)/2))`;
  const panY = `max(0,min(ih-ih/zoom,${fy}*ih-(ih/zoom)/2))`;
  return `scale=${w * 2}:-1,zoompan=z='min(zoom+0.0006,1.15)':x='${panX}':y='${panY}':d=${frames}:s=${w}x${h}:fps=30`;
}

if (!fs.existsSync(TIMING_FILE)) {
  console.error(`No ${TIMING_FILE} — run scripts/tts.mjs first (timing must come from measured audio, not guessed).`);
  process.exit(1);
}
const timing = JSON.parse(fs.readFileSync(TIMING_FILE, 'utf8'));
const voWav = join(AUDIO_DIR, 'vo.wav');
if (!fs.existsSync(voWav)) {
  console.error(`No ${voWav} — run scripts/tts.mjs first.`);
  process.exit(1);
}

const { BEATS } = await loadTimeline();

// Patterns used by more than one beat = a shared source file cut via
// per-beat trim points, not one-file-per-beat.
const patternCounts = {};
for (const b of BEATS) if (b.footage?.pattern) patternCounts[b.footage.pattern] = (patternCounts[b.footage.pattern] || 0) + 1;

ensureDir(FINAL_DIR);
const tmpDir = ensureDir(join(FINAL_DIR, '_tmp'));
const clips = [];
let blocked = [];
let blockedDecisions = [];

for (const beat of BEATS) {
  const t = timing.beats[beat.id];
  if (!t) { console.error(`no measured timing for beat "${beat.id}" — re-run tts.mjs`); process.exit(1); }
  const dur = t.duration;
  const cardNameEarly = beat.caption?.card;
  const cardPngEarly = cardNameEarly ? join(CARDS_OUT_DIR, cardNameEarly.replace(/\.html$/, '.png')) : null;

  if (beat.footage?.montage) {
    // MONTAGE (NEW): several short sequential cuts from DIFFERENT
    // already-sourced files in one beat — e.g. a "three sightings"
    // recap reusing brief moments from three other beats' sources, no
    // new footage needed. Splits the beat's MEASURED duration evenly
    // across the montage items (check-footage.mjs verifies each item
    // has enough remaining footage for its share the same way), builds
    // one sub-clip per item, concatenates them, then overlays this
    // beat's single caption card (if any) on top of the whole thing —
    // montage beats are short enough for one static card, not
    // multi-caption.
    const items = beat.footage.montage;
    const share = dur / items.length;
    const subClips = [];
    items.forEach((item, i) => {
      const a = findBeatAsset(item.pattern, { stillsOk: item.stillsOk });
      if (!a) throw new Error(`montage: no asset for pattern "${item.pattern}" (beat "${beat.id}", item ${i})`);
      const scaleCrop = scaleCropFragment(W, H, item.cropFocus);
      const sub = join(tmpDir, `${beat.id}-m${i}.mp4`);
      sh(FFMPEG, [
        '-hide_banner', '-y', '-loglevel', 'error',
        '-ss', String(item.trim.start), '-i', a.path, '-t', String(share),
        '-filter_complex', `[0:v]${scaleCrop}[out]`, '-map', '[out]',
        '-r', '30', '-pix_fmt', 'yuv420p', sub,
      ]);
      subClips.push(sub);
    });
    const concatBase = join(tmpDir, `${beat.id}-montage.mp4`);
    const listFile3 = join(tmpDir, `${beat.id}-montage-concat.txt`);
    fs.writeFileSync(listFile3, subClips.map((c) => `file '${c}'`).join('\n'));
    sh(FFMPEG, ['-hide_banner', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile3, '-c', 'copy', concatBase]);

    const haveCardM = cardNameEarly && fs.existsSync(cardPngEarly);
    if (haveCardM) {
      sh(FFMPEG, [
        '-hide_banner', '-y', '-loglevel', 'error',
        '-i', concatBase, '-loop', '1', '-i', cardPngEarly, '-t', String(dur),
        '-filter_complex', '[0:v][1:v]overlay=0:0[out]', '-map', '[out]',
        '-r', '30', '-pix_fmt', 'yuv420p', join(tmpDir, `${beat.id}.mp4`),
      ]);
    } else {
      fs.copyFileSync(concatBase, join(tmpDir, `${beat.id}.mp4`));
    }
    clips.push(join(tmpDir, `${beat.id}.mp4`));
    continue;
  }

  const graphicOnly = !beat.footage?.pattern && !beat.footage?.montage;
  let asset = graphicOnly ? null : findBeatAsset(beat.footage.pattern, { stillsOk: beat.footage.stillsOk });
  const isShared = !graphicOnly && patternCounts[beat.footage.pattern] > 1;
  const trimNotSet = asset && isShared && asset.kind === 'video' && !beat.footage.trim && !beat.footage.decisionNeeded;
  // decisionNeeded means the file existing doesn't mean the beat is
  // resolved (content mismatch, or no free source at all) — never build
  // a clip from it silently.
  if (trimNotSet || beat.footage?.decisionNeeded) asset = null;
  const cardName = beat.caption?.card;
  const cardPng = cardName ? join(CARDS_OUT_DIR, cardName.replace(/\.html$/, '.png')) : null;
  const haveCard = cardName && fs.existsSync(cardPng);
  const clipOut = join(tmpDir, `${beat.id}.mp4`);

  if (!graphicOnly && !asset) {
    if (beat.footage.decisionNeeded || trimNotSet) {
      blockedDecisions.push(trimNotSet ? `${beat.id} (trim not set)` : beat.id);
      continue; // NEVER produced, not even under --allow-placeholder
    }
    blocked.push(beat.id);
    if (!ALLOW_PLACEHOLDER) continue;
  }
  if (cardName && !haveCard) {
    console.warn(`[${beat.id}] ⚠ card PNG missing, continuing without it — run render-card.mjs first.`);
  }

  const args = ['-hide_banner', '-y', '-loglevel', 'error'];
  let filter;

  if (graphicOnly) {
    if (haveCard) {
      args.push('-loop', '1', '-i', cardPng, '-t', String(dur));
      filter = `[0:v]scale=${W}:${H}[out]`;
    } else {
      args.push('-f', 'lavfi', '-i', `color=c=0x1E293B:s=${W}x${H}:d=${dur}`);
      filter = `[0:v]null[out]`;
    }
  } else if (asset && asset.kind === 'video' && beat.footage.freezeTail && beat.footage.trim && dur > (beat.footage.freezeTail.at - beat.footage.trim.start) + 0.02) {
    // HYBRID: real video for the clean portion, then hold the last-clean
    // frame (with a continuing Ken-Burns zoom, not a hard freeze) for the
    // remainder of the beat's MEASURED duration. Built for payoff: real
    // VO overran the verified-clean glide window by ~0.78s, and rather
    // than expose the caption-bleed/empty-frame tail (confirmed via a
    // rendered still) or trim the line, the tail is covered by
    // assets/stills/payoff-tail.jpg — extracted at the exact same source
    // instant the video portion ends on, so the two segments join on a
    // near-identical frame with zero visible jump. Two sub-clips built
    // separately, then concatenated into this beat's single clipOut;
    // skips the shared filter/encode call below via `continue`.
    const videoSecs = beat.footage.freezeTail.at - beat.footage.trim.start;
    const tailSecs = dur - videoSecs;
    const scaleCrop = scaleCropFragment(W, H, beat.footage.cropFocus);
    const fx = beat.footage.cropFocus?.x ?? 0.5;
    const fy = beat.footage.cropFocus?.y ?? 0.5;

    // BUG FOUND (real assembled-video review, not just caption-still.mjs —
    // that script never exercises this branch): this branch only ever
    // checked `haveCard` (a single static card), so a multiCaption beat
    // with a freezeTail (e.g. arctic, once its overrun needed one) got
    // NO captions at all, silently, for the beat's entire duration.
    // Fixed by splitting the cue list at the video/tail boundary — a cue
    // straddling it (arctic's did) is clipped into a piece on each side,
    // not dropped or duplicated whole.
    const cues = multiCaptions[beat.id];
    function splitCuesAt(boundary) {
      const before = [], after = [];
      for (const c of (cues || [])) {
        if (c.start < boundary) before.push({ ...c, end: Math.min(c.end, boundary) });
        if (c.end > boundary) after.push({ ...c, start: Math.max(c.start, boundary) - boundary, end: c.end - boundary });
      }
      return { before, after };
    }
    const { before: videoCues, after: tailCues } = cues ? splitCuesAt(videoSecs) : { before: null, after: null };

    const videoSub = join(tmpDir, `${beat.id}-a.mp4`);
    const vArgs = ['-hide_banner', '-y', '-loglevel', 'error', '-ss', String(beat.footage.trim.start), '-i', asset.path, '-t', String(videoSecs)];
    let vFilter;
    if (videoCues?.length) {
      vFilter = applyMultiCaptionOverlay({ args: vArgs, baseFilter: `[0:v]${scaleCrop}[bg]`, bgLabel: 'bg', dur: videoSecs, cues: videoCues, startInputIndex: 1 });
    } else if (haveCard) {
      vArgs.push('-loop', '1', '-i', cardPng, '-t', String(videoSecs));
      vFilter = `[0:v]${scaleCrop}[bg];[bg][1:v]overlay=0:0[out]`;
    } else {
      vFilter = `[0:v]${scaleCrop}[out]`;
    }
    vArgs.push('-filter_complex', vFilter, '-map', '[out]', '-r', '30', '-pix_fmt', 'yuv420p', videoSub);
    sh(FFMPEG, vArgs);

    const tailAsset = findBeatAsset(beat.footage.freezeTail.pattern, { stillsOk: true });
    if (!tailAsset) throw new Error(`freezeTail: no still found for pattern "${beat.footage.freezeTail.pattern}" (beat "${beat.id}")`);
    const tailSub = join(tmpDir, `${beat.id}-b.mp4`);
    const zoom = kenBurnsFragment(W, H, tailSecs, fx, fy);
    const tArgs = ['-hide_banner', '-y', '-loglevel', 'error', '-loop', '1', '-i', tailAsset.path, '-t', String(tailSecs)];
    let tFilter;
    if (tailCues?.length) {
      tFilter = applyMultiCaptionOverlay({ args: tArgs, baseFilter: `[0:v]${zoom}[bg]`, bgLabel: 'bg', dur: tailSecs, cues: tailCues, startInputIndex: 1 });
    } else if (haveCard) {
      tArgs.push('-loop', '1', '-i', cardPng, '-t', String(tailSecs));
      tFilter = `[0:v]${zoom}[bg];[bg][1:v]overlay=0:0[out]`;
    } else {
      tFilter = `[0:v]${zoom}[out]`;
    }
    tArgs.push('-filter_complex', tFilter, '-map', '[out]', '-r', '30', '-pix_fmt', 'yuv420p', tailSub);
    sh(FFMPEG, tArgs);

    const listFile2 = join(tmpDir, `${beat.id}-concat.txt`);
    fs.writeFileSync(listFile2, `file '${videoSub}'\nfile '${tailSub}'`);
    sh(FFMPEG, ['-hide_banner', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile2, '-c', 'copy', clipOut]);
    clips.push(clipOut);
    continue;
  } else if (asset && asset.kind === 'video') {
    if (beat.footage.trim) {
      // Shared source file cut into multiple beats: seek to THIS beat's
      // trim point and take exactly `dur` (the beat's MEASURED narration
      // length) from there — trim.end is a planning/review bound, not
      // itself the cut length, since final length always comes from the
      // real audio, never the target script.
      args.push('-ss', String(beat.footage.trim.start), '-i', asset.path, '-t', String(dur));
    } else {
      args.push('-stream_loop', '-1', '-i', asset.path, '-t', String(dur));
    }
    const scaleCrop = scaleCropFragment(W, H, beat.footage.cropFocus);
    const cues = multiCaptions[beat.id];
    if (cues?.length) {
      // Multi-cue path takes priority over a single static card — a beat
      // built for multi-caption has no single `caption.card` anyway.
      filter = applyMultiCaptionOverlay({ args, baseFilter: `[0:v]${scaleCrop}[bg]`, bgLabel: 'bg', dur, cues, startInputIndex: 1 });
    } else if (haveCard) {
      // -loop 1 -t dur is REQUIRED here — a bare `-i cardPng` (single PNG,
      // no loop) fed into overlay produced a wildly wrong output duration
      // in testing (a 5.48s beat rendered as 22.37s) rather than cleanly
      // stopping when input[0] ends. Found via ffprobe on the assembled
      // stat.mp4, root-caused by isolating the overlay in a standalone
      // ffmpeg run. Same fix applied to every other card-overlay branch
      // below (they were latent instances of the same bug, not yet hit).
      args.push('-loop', '1', '-i', cardPng, '-t', String(dur));
      filter = `[0:v]${scaleCrop}[bg];[bg][1:v]overlay=0:0[out]`;
    } else {
      filter = `[0:v]${scaleCrop}[out]`;
    }
  } else if (asset && asset.kind === 'image') {
    // Still image: loop it for the beat's duration with a slow Ken Burns
    // zoom so it doesn't read as a dead slide in a moving-footage cut.
    // Centered on footage.cropFocus (default 0.5/0.5, i.e. plain center —
    // same convention as scaleCropFragment/caption-still.mjs, so the
    // approved review still and the final render frame the same subject).
    const fx = beat.footage.cropFocus?.x ?? 0.5;
    const fy = beat.footage.cropFocus?.y ?? 0.5;
    args.push('-loop', '1', '-i', asset.path, '-t', String(dur));
    const zoom = kenBurnsFragment(W, H, dur, fx, fy);
    if (haveCard) {
      args.push('-loop', '1', '-i', cardPng, '-t', String(dur)); // see the video-kind branch's comment on why -loop 1 -t dur is required
      filter = `[0:v]${zoom}[bg];[bg][1:v]overlay=0:0[out]`;
    } else {
      filter = `[0:v]${zoom}[out]`;
    }
  } else {
    // ALLOW_PLACEHOLDER draft path only (ordinary gap, not a decisionNeeded beat).
    args.push('-f', 'lavfi', '-i', `color=c=0xE0218A:s=${W}x${H}:d=${dur}`);
    const label = `FOOTAGE NEEDED: ${beat.id}`.replace(/:/g, '\\:');
    const base = `[0:v]drawtext=text='${label}':fontcolor=white:fontsize=54:x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.6:boxborderw=20[base]`;
    filter = haveCard ? (args.push('-loop', '1', '-i', cardPng, '-t', String(dur)), `${base};[base][1:v]overlay=0:0[out]`) : base.replace('[base]', '[out]');
  }

  args.push('-filter_complex', filter, '-map', '[out]', '-r', '30', '-pix_fmt', 'yuv420p', clipOut);
  sh(FFMPEG, args);
  clips.push(clipOut);
}

if (blockedDecisions.length) {
  console.error(
    `\n⛔ Refusing to assemble — these beats have an open DECISION, not a sourcing gap: ${blockedDecisions.join(', ')}.\n` +
    `No flag overrides this. See config/timeline.mjs's decisionNote / ../script.md, choose a licensed stock\n` +
    `clip or a 3D-rendered insert, and drop the result into assets/footage/ as e.g. "snap-<anything>.mp4".`
  );
}
if (blocked.length && !ALLOW_PLACEHOLDER) {
  console.error(
    `\n❌ Refusing to assemble — these beats have no sourced footage: ${blocked.join(', ')}.\n` +
    `Drop footage/stills into assets/ (see script.md for what each beat needs), or re-run with\n` +
    `--allow-placeholder for a rough draft cut with magenta placeholder slates (never for a final).`
  );
}
if (blockedDecisions.length || (blocked.length && !ALLOW_PLACEHOLDER)) {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  process.exit(1);
}

// Concat the beat clips, then mux the VO on top.
const listFile = join(tmpDir, 'concat.txt');
fs.writeFileSync(listFile, clips.map((c) => `file '${c}'`).join('\n'));
const silentOut = join(tmpDir, 'video-only.mp4');
sh(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', silentOut]);

const finalName = ALLOW_PLACEHOLDER ? 'dumbo-documentary-DRAFT-with-placeholders.mp4' : 'dumbo-documentary-final.mp4';
const finalOut = join(FINAL_DIR, finalName);
sh(FFMPEG, [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-i', silentOut, '-i', voWav,
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest',
  finalOut,
]);

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(`\n${ALLOW_PLACEHOLDER ? '⚠ DRAFT (has placeholder beats)' : '✓'} -> ${finalOut}`);
if (ALLOW_PLACEHOLDER && blocked.length) console.log(`Placeholder beats: ${blocked.join(', ')} — not publishable as-is.`);
