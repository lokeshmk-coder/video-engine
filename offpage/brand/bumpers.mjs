/*
 * OFFPAGE intro and outro ("bumpers") — configuration. Plain data plus one resolver.
 * The drawing code is paper/js/bumpers.js; both bumpers are pure functions of time.
 *
 * Rules (approved 2026-11-15):
 *   - OFFPAGE NOW and OFFPAGE DISCOVER open on the story hook. They never carry the intro.
 *   - The full intro is available to OFFPAGE FILES only, and only when a video asks for it.
 *   - The outro is 1 to 1.5 s: OFFPAGE. MEDIA lock-up, tagline, then @offpagemedia appearing last.
 *   - No like / subscribe buttons and no platform-specific elements, on any platform.
 */
export const BUMPERS = {
  intro: {
    seconds: 2.5,
    allowedIn: { now: false, discover: false, files: true },
    defaultIn: { now: false, discover: false, files: false },   // off unless the episode opts in
    beats: { tearStart: 0.0, tearEnd: 1.5, media: 1.55, rule: 1.7, tagline: 1.85, footerIn: [1.4, 2.0] },
    stepSeconds: 1 / 15,                                        // stop-motion cadence: moves "on twos" at 30 fps
  },
  outro: {
    seconds: 1.4,                                               // target; allowed range below
    range: [1.0, 1.5],
    defaultIn: { now: true, discover: true, files: true },
    handle: '@offpagemedia',
    handleEffect: 'type-on',                                    // 'type-on' | 'fade'
    beats: { footerIn: [0.0, 0.35], tagline: [0.2, 0.4], handle: [0.6, 1.05] },   // the handle arrives last
    stepSeconds: 1 / 15,
    platformElements: false,                                    // never: no like / subscribe / notify row
  },
};

/**
 * Which bumpers a video gets. `episode.bumpers` may set { intro: true|false, outro: true|false,
 * outroSeconds, handleEffect }. An intro request outside OFFPAGE FILES is refused, not ignored.
 */
export function bumpersFor(categoryKey, episode = {}) {
  const want = episode.bumpers || {}, I = BUMPERS.intro, O = BUMPERS.outro;
  if (!(categoryKey in I.allowedIn)) throw new Error(`unknown OFFPAGE category "${categoryKey}"`);
  if (want.intro && !I.allowedIn[categoryKey]) throw new Error(`the intro is not allowed in OFFPAGE ${categoryKey.toUpperCase()}: it must open on the story hook`);
  const outroSeconds = want.outroSeconds == null ? O.seconds : want.outroSeconds;
  if (outroSeconds < O.range[0] || outroSeconds > O.range[1]) throw new Error(`outro must be ${O.range[0]}-${O.range[1]} s (got ${outroSeconds})`);
  const effect = want.handleEffect || O.handleEffect;
  if (!['type-on', 'fade'].includes(effect)) throw new Error(`unknown handle effect "${effect}"`);
  return {
    intro: want.intro == null ? I.defaultIn[categoryKey] : !!want.intro,
    introSeconds: I.seconds,
    outro: want.outro == null ? O.defaultIn[categoryKey] : !!want.outro,
    outroSeconds,
    handle: O.handle,
    handleEffect: effect,
  };
}
