/*
 * TIMELINE CONFIG — "Dumbo Octopus"
 * Ocean vertical, video 1 (pivoted from the shelved pistol-shrimp video
 * — see ../../_shelved-pistol-shrimp/ for that reference work). Real
 * footage from a SINGLE shared NOAA clip cut into multiple beats via
 * per-beat `footage.trim`, not one file per beat — see ../script.md for
 * the full caption-position map and review history.
 *
 * `targetStart`/`targetEnd` are the SCRIPT-LOCKED target from script.md —
 * a planning aid only; real cut points come from measured VO duration
 * (scripts/tts.mjs), never guessed. footage.trim: {start, end} (seconds
 * into the SOURCE FILE) is now LOCKED for every beat below (confirmed via
 * check-footage.mjs + rendered caption-still.mjs review).
 *
 * DESIGN: `hook`/`payoff` (0-4.5s source) and `curious-fact`/`stat`/
 * `curious-humor`/`button` (15-37.5s source) are each meant to read as
 * ONE continuous shot under changing narration/captions — standard
 * B-roll-under-VO, not four separately-cut clips. This is why their trim
 * ranges chain back-to-back with no gaps.
 *
 * `stat`'s trim is DELIBERATELY placed over NOAA's own burned-in "1,200
 * meters (3,940 feet) depth" caption (source ~19-25s) rather than
 * avoiding it — depth-card.html's opaque top bar is sized to fully
 * occlude it. See that file's comment for the exact measurement.
 *
 * NOTE on the 24s->25s fix: the original brief listed curious-humor as
 * 24-31s, which overlaps stat's 19-25s by 1s — adjusted to 25-31s so the
 * four-beat resting sequence has no gaps OR overlaps, per the explicit
 * "no gaps or overlaps" instruction. Flagging the change rather than
 * silently applying it.
 *
 * HOOK/PAYOFF REWORKED (current design) — hook is the still, payoff has
 * the real glide video. Earlier iterations tried it the other way
 * (hook=video, payoff=freeze-frame chained after it) and hit real
 * problems along the way — a rewind when both had independent fixed
 * trims, then not enough clean gliding footage left for payoff once
 * hook's real narration consumed most of it. Current shape avoids that
 * entirely: hook's line no longer needs motion ("Meet one of the
 * deepest-living octopuses...") so it's a still pulled from
 * curious-fact's own already-clean 15.5-19s resting window (NOT the
 * shared 0-6.6s glide range at all — no interaction with payoff's
 * window, no chaining logic needed). payoff carries the ONLY line that
 * actually needs to show swimming ("It swims by flapping its ears...")
 * and now owns the full 0-6.6s glide range from the start, uncontested.
 *
 * LINE CAPTIONS (hook/payoff/curious-fact/curious-humor/button): static,
 * whole-sentence captions burned in for the beat's full duration — no
 * word-level timing/highlighting, so no Whisper alignment needed.
 * `caption.captionLine` is the source text; `render-card.mjs --captions`
 * renders it into captions/cards/line-caption.html and saves
 * line-caption-<beatId>.png, which `caption.card` then points at
 * directly (not the usual <template>.html -> <template>.png convention,
 * since one template produces six DIFFERENT per-beat PNGs here — see
 * render-card.mjs's comment). `stat` deliberately keeps only its
 * existing depth-card.html — no captionLine, untouched. `outro` has no
 * captionLine either: it's graphic-only (no footage to overlay a second
 * card onto), and its VO line is already near-verbatim its endcard
 * tagline, so the caption text was added directly into endcard.html
 * instead of needing a second overlay slot — see that file's comment.
 *
 * GLIDE WINDOW, re-verified fresh for this rework (not assumed from
 * earlier numbers, since the context genuinely changed — payoff now
 * owns this range from t=0 rather than starting wherever hook happened
 * to end): sampled the full 0-7s at cropFocus=0.88, octopus clearly
 * lit and in-frame through ~6.6s, visibly dimming by 6.7s, essentially
 * gone by 6.8s, NOAA's "Nope." caption appearing ~6.9s. payoff's trim
 * uses 6.6s as the reference boundary.
 *
 * `hook`'s still (assets/stills/hook-freeze.jpg) is a RAW, uncropped
 * frame (same convention as payoff's old freeze-frame) — cropFocus is
 * applied at render time, not baked in. Pulled from source t=16.0s,
 * squarely inside curious-fact's own already-verified-clean 15.5-19s
 * window; the octopus is essentially motionless there so any instant in
 * that range looks the same. Uses curious-fact's own cropFocus (center,
 * 0.5/0.5) since it's the same footage/framing.
 */
export const VIDEO_ID = 'dumbo-octopus';

export const VOICE = {
  provider: 'elevenlabs',
  name: 'Tony',
  // Always pin the id explicitly — do not resolve by name (per house rule).
  voiceId: '1OaX9RPWpMIJElNXQlIp',
  modelId: 'eleven_multilingual_v2',
  voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
};

export const BEATS = [
  {
    id: 'hook',
    targetStart: 0, targetEnd: 4,
    // REWRITTEN — no longer needs to show motion (that's payoff's line
    // now). See file header's "HOOK/PAYOFF REWORKED" note.
    vo: 'Meet one of the deepest-living octopuses we know of.',
    caption: { card: 'line-caption-hook.png', captionLine: 'Meet one of the deepest-living octopuses we know of.' },
    footage: {
      pattern: 'hook', required: true, stillsOk: true,
      cropFocus: { x: 0.5, y: 0.5 },
      note: 'STILL, not video. assets/stills/hook-freeze.jpg — a raw frame from source t=16.0s, inside curious-fact\'s own already-verified-clean 15.5-19s window (distinct pattern \'hook\' so it never touches the shared \'dumbo\' video). Same cropFocus as curious-fact (center) since it\'s the same footage/framing. Held for the full measured VO duration with a Ken-Burns zoom.',
    },
  },
  {
    id: 'payoff',
    targetStart: 4, targetEnd: 9,
    // REWRITTEN — now carries the motion claim ("swims by flapping its
    // ears"), so it needs the real glide footage, not a freeze-frame.
    // See file header's "HOOK/PAYOFF REWORKED" note.
    vo: "It swims by flapping its ears. Yes — ears. That's the actual reason it's called the dumbo octopus.",
    caption: { card: 'line-caption-payoff.png', captionLine: "It swims by flapping its ears. Yes — ears. That's the actual reason it's called the dumbo octopus." },
    footage: {
      pattern: 'dumbo', required: true,
      trim: { start: 0, end: 6.6 }, // 6.6s = verified last-clean instant, see file header's "GLIDE WINDOW" note.
      cropFocus: { x: 0.88, y: 0.5 },
      // HYBRID TAIL: real VO measured 7.38s, 0.78s past the 6.6s clean
      // window — confirmed via a rendered transition still that the raw
      // overrun shows NOAA's "Nope." caption with no octopus in frame.
      // Rather than expose that or trim the line, assemble.mjs plays real
      // video 0-6.6s then holds assets/stills/payoff-tail.jpg (extracted
      // at that SAME t=6.6s instant, so the two segments join on a
      // near-identical frame) with a continuing Ken-Burns zoom for the
      // remaining ~0.78s, totaling the full measured duration. `at` is
      // the source timestamp where video hands off to the still — same
      // value as trim.end here, but a distinct field since they mean
      // different things (trim.end is the planning bound used for the
      // overrun check; `at` is the literal handoff point assemble.mjs
      // uses to split the beat into two sub-clips).
      freezeTail: { pattern: 'payoff-tail', at: 6.6 },
      note: 'VIDEO, not a still — this beat now owns the real 0-6.6s glide range from the start (no chaining needed, hook no longer touches this footage at all). cropFocus 0.88 (right-leaning) re-verified fresh across the full 0-7s range: octopus stays in frame throughout the clean portion. See freezeTail above for how the 0.78s overrun is handled.',
    },
  },
  {
    id: 'curious-fact',
    targetStart: 9, targetEnd: 15,
    vo: "It also doesn't have an ink sac. It doesn't need one — nothing's hunting it a mile underwater.",
    caption: { card: 'line-caption-curious-fact.png', captionLine: "It also doesn't have an ink sac. It doesn't need one — nothing's hunting it a mile underwater." },
    footage: {
      pattern: 'dumbo', required: true,
      trim: { start: 15.5, end: 19 }, // was 15 — the assembled render showed a fading residual of NOAA's caption at exactly t=15.0; finer sampling found it doesn't fully clear until ~15.4-15.5s (the earlier 1fps caption map wasn't precise enough to catch this). Confirmed clean at 15.5 via a rendered still.
      cropFocus: { x: 0.5, y: 0.5 },
      note: 'First beat of the continuous resting-phase shot (15.5-37.5s total, shared with stat/curious-humor/button). NOT the original 9-15s target window — that range is covered by NOAA\'s own "Just a squishy dumbo octopus!" caption. Clean, centered, stable here.',
    },
  },
  {
    id: 'stat',
    targetStart: 15, targetEnd: 21,
    vo: 'Some live over 7,000 meters down. Most submarines can\'t even follow it that far.',
    caption: { card: 'depth-card.html', text: '7,000+ meters' },
    footage: {
      pattern: 'dumbo', required: true,
      trim: { start: 19, end: 25 },
      cropFocus: { x: 0.5, y: 0.5 },
      note: 'DELIBERATELY placed over NOAA\'s own "1,200 meters (3,940 feet) depth" caption (source y=0-~280px, left-anchored reveal, not a moving sweep as first estimated from coarse sampling) — depth-card.html\'s opaque top bar (560px, solid, non-transparent) fully occludes it rather than dodging via crop (a crop can\'t dodge it: the caption grows to ~77% width, wider than our kept ~31.6% center slice). 7,000m is a species-level max-depth claim — this filmed individual was at 1,200m; VO/captions must not imply otherwise.',
    },
  },
  {
    id: 'curious-humor',
    targetStart: 21, targetEnd: 28,
    // REWRITTEN (was a gliding-motion line the source can't deliver a
    // second time — see script.md §1, resolved). Matches the actual
    // available footage: resting on the sand, not gliding.
    vo: "So it just... sits there. Unbothered. Main character energy, from a beanbag chair on the ocean floor.",
    caption: { card: 'line-caption-curious-humor.png', captionLine: "So it just... sits there. Unbothered. Main character energy, from a beanbag chair on the ocean floor." },
    footage: {
      pattern: 'dumbo', required: true,
      trim: { start: 25, end: 31 }, // was 24 in the original brief — see file header note (1s overlap fix)
      cropFocus: { x: 0.5, y: 0.5 },
      note: 'Continues the resting-phase shot immediately after stat. Clean, centered, stable.',
    },
  },
  {
    id: 'button',
    targetStart: 28, targetEnd: 33,
    vo: 'No predators, no rush, no ink required. Honestly? Living its best life.',
    caption: { card: 'line-caption-button.png', captionLine: 'No predators, no rush, no ink required. Honestly? Living its best life.' },
    footage: {
      pattern: 'dumbo', required: true,
      trim: { start: 31, end: 37.5 },
      cropFocus: { x: 0.5, y: 0.5 },
      note: 'Final beat of the continuous resting-phase shot. Ends at 37.5s — confirmed precisely as the last safe instant before NOAA\'s own end-card cross-fade begins; never trim past this.',
    },
  },
  {
    id: 'outro',
    targetStart: 33, targetEnd: 38,
    vo: "That's the secret: the deep ocean's scariest reputation, and its chillest resident.",
    caption: { card: 'endcard.html', text: null },
    footage: { pattern: null, required: false, note: 'Sciensmith end card graphic only, no footage.' },
  },
];
