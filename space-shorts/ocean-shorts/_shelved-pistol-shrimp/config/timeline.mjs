/*
 * TIMELINE CONFIG — "The Shrimp That Fights With Sunlight" (pistol shrimp)
 * Ocean vertical, video 1. Real-footage-first edit, not a procedural rig
 * config — see ../script.md for the human-readable version and per-beat
 * footage notes.
 *
 * `targetStart`/`targetEnd` are the SCRIPT-LOCKED target from script.md —
 * a planning aid only. The real cut points come from measured VO audio
 * duration per beat (scripts/tts.mjs writes those into
 * config/timeline.timing.json once narration is generated) — never guess
 * timing from these targets alone.
 *
 * footage.pattern: glob-ish prefix scripts/check-footage.mjs looks for in
 * assets/footage/ (e.g. "hook" matches "hook-01.mp4", "hook-alpheus.mov").
 * footage.required: false means the beat can run on a REUSED clip from
 * another beat (see script.md) rather than needing its own source file.
 * footage.risk: a known-sourcing-risk note surfaced by check-footage.mjs
 * even before any file is dropped in, per the brief's requirement to flag
 * beats where suitable NOAA footage may not exist at usable resolution.
 *
 * card: references a file in ../captions/cards/ rendered via
 * scripts/render-card.mjs (Playwright) and composited as a PNG overlay.
 * Beats without `card` get plain ffmpeg drawtext (or no on-screen text at
 * all, for pure narration beats).
 *
 * SOURCING (updated — pistol shrimp is a shallow-water/reef species,
 * outside NOAA Ocean Exploration's deep-sea ROV coverage; see
 * ../assets/footage/README.md for the full policy):
 *   footage.stillsOk: true  a CC-licensed Commons STILL image (in
 *     ../assets/stills/, filename prefixed with the pattern, checked via
 *     scripts/lib/common.mjs#findBeatAsset) can satisfy this beat if no
 *     video clip is found. Only set where a static shot genuinely works
 *     (hook/claw/normal) — never for a beat that needs real motion.
 *   footage.decisionNeeded: true  this beat has NO known free/CC source
 *     (video or still) — resolving it is a human decision (see
 *     footage.decisionNote), not a sourcing task. check-footage.mjs and
 *     caption-still.mjs surface this distinctly from an ordinary
 *     "missing" beat and must keep doing so — never let it silently fall
 *     back to a placeholder via --allow-placeholder.
 */
export const VIDEO_ID = 'pistol-shrimp';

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
    vo: 'This shrimp is 4 centimeters long. It could still knock you out.',
    caption: null,
    footage: { pattern: 'hook', required: true, stillsOk: true, note: 'Static/near-static full-body shot, claw visible. A CC-licensed Commons still works here — it IS a static beat.' },
  },
  {
    id: 'claw',
    targetStart: 4, targetEnd: 9,
    vo: 'Not with venom. Not with a bite. With a sound.',
    caption: null,
    footage: { pattern: 'claw', required: true, stillsOk: true, note: 'Close-up/macro on the oversized claw. A CC-licensed Commons macro/specimen still is a strong fit here.' },
  },
  {
    id: 'snap',
    targetStart: 9, targetEnd: 15,
    vo: 'It snaps its claw so fast, it rips a bubble out of the water itself.',
    caption: { text: null, fallbackNote: 'If no slow-mo sourced: freeze-frame + short caption reinforcing the snap.' },
    footage: {
      pattern: 'snap', required: true,
      note: 'Slow-motion (or a strong freeze-frame moment) of the snap itself.',
      decisionNeeded: true,
      decisionNote:
        'No public-domain or CC-licensed VIDEO of an actual pistol shrimp claw ' +
        'snap is known to exist. The well-known slow-mo footage traces to ' +
        'Versluis et al., Science 2000 (academic paper) — NOT freely reusable; ' +
        'do not source or use it, and do not substitute an unrelated species. ' +
        'This is a decision, not a sourcing gap — pick ONE: ' +
        '(a) a short LICENSED stock clip (separate sourcing + cost, needs sign-off), or ' +
        '(b) a small Three.js-rendered insert for just this beat (reuse ../../../rig/, ' +
        'composited into an otherwise real-footage video, per PRODUCTION_STANDARDS.md). ' +
        'Whichever is chosen, drop the resulting file in as `snap-<anything>.mp4` — ' +
        'the pipeline does not default to either on its own.',
    },
  },
  {
    id: 'decibels',
    targetStart: 15, targetEnd: 21,
    vo: 'That bubble collapsing is louder than a gunshot. Underwater. From a shrimp.',
    caption: { card: 'decibel-card.html', text: '218 decibels' },
    footage: { pattern: 'claw', required: false, stillsOk: true, note: 'Reuses claw or snap footage (video or still) under the stat card.' },
  },
  {
    id: 'heat',
    targetStart: 21, targetEnd: 28,
    vo: "And for a split second, it's nearly as hot as the surface of the sun.",
    caption: { card: 'sun-comparison-card.html', text: null },
    footage: { pattern: 'claw', required: false, stillsOk: true, note: 'Reuses claw or snap footage (video or still), or a cutaway, under the comparison graphic.' },
  },
  {
    id: 'normal',
    targetStart: 28, targetEnd: 33,
    vo: 'It just casually has a sun-hot cannon on its face. And goes back to vacuuming sand.',
    caption: null,
    footage: {
      pattern: 'normal', required: true, stillsOk: true,
      note: 'Ordinary burrow/foraging/sand-sifting behavior — lands the contrast. A Commons still of the shrimp at its burrow (e.g. with a goby partner) works if no video is sourced.',
      // The approved Hobgood still has the shrimp at lower-left, goby
      // dominating center-right — a dead-center crop loses the shrimp
      // entirely. Shift the crop focus toward the shrimp. Re-check in
      // caption-still.mjs output if the source file ever changes.
      cropFocus: { x: 0.15, y: 0.6 },
    },
  },
  {
    id: 'endcard',
    targetStart: 33, targetEnd: 38,
    vo: "That's the secret: the ocean's smallest weapons are its scariest.",
    caption: { card: 'endcard.html', text: null },
    footage: { pattern: null, required: false, note: 'Sciensmith end card graphic only, no footage.' },
  },
];
