/*
 * SERIES STYLE V2 — "Inside Your Phone", episode 2 onward (rig v2 only).
 * Single source of truth for what every v2 episode shares: palette, type,
 * badge, caption band, clock slot, honesty slot, signature, grade, loudness.
 * Plain data (no DOM / THREE at import) so Node scripts can import it too.
 * Ep 1 keeps rig/phone-series.js (cyan, r128) untouched.
 */
export const PHONE2 = {
  name: 'Inside Your Phone',

  palette: {
    navy: '#0B1530',          // background family: #0B1530 -> #050914
    navyDeep: '#050914',
    gold: '#FFB627',          // the followed object, its paths, key numbers
    goldGlow: 'rgba(255,182,39,0.55)',
    white: '#FFFFFF',
    dim: 'rgba(214,224,240,0.72)',
    red: '#FF4D4D',           // ONLY the debit flash
  },

  fonts: {
    caption: '"Barlow Condensed", "Arial Narrow", sans-serif',   // 700, OFL, bundled
    title: '"Bebas Neue", "Barlow Condensed", sans-serif',       // OFL, bundled
    mono: '"JetBrains Mono", monospace',                          // OFL (assets/fonts)
    // every face a frame may use; rig2 awaits all of them before the first draw
    preload: ['700 60px "Barlow Condensed"', '600 40px "Barlow Condensed"', '400 120px "Bebas Neue"', '700 40px "JetBrains Mono"'],
    preloadText: 'AZaz09₹→·.@',
  },

  badge: { text: (n) => `INSIDE YOUR PHONE · #${n}`, left: 56, top: 150, size: 30 },

  // captions: no box; bold condensed white; {braced} words in gold. Band and
  // rules carried over from the series: inset 141 (every line ends x <= 939 at
  // 1080 wide, clear of the right rail), <= 2 lines, >= 0.8 s per chunk, nothing
  // key in the bottom ~22 %.
  captions: { size: 84, lineHeight: 1.0, bottom: 470, inset: 141, maxLines: 2, minChunk: 0.8 },

  // running clock: top-right, same top line as the badge
  clock: { right: 56, top: 140, size: 76, unitSize: 36, labelSize: 28 },   // all text >= 28 px

  // honesty / source labels: one slot just above the caption band
  honesty: { left: 56, bottom: 690, size: 28, subSize: 28, color: 'rgba(214,226,236,0.66)' },

  hook: { top: 300, size: 196, lineHeight: 0.86, subSize: 54 },

  signature: {
    text: "There's a whole world inside your phone.",
    underline: /^world/i,
    beat: 'signature',
  },

  // shared colour grade (rig-v2/core/post.js GradeShader, linear light)
  grade: { saturation: 1.06, shadowTint: '#2a4a9a', highlightTint: '#ffd9a0', shadowAmt: 0.65, highlightAmt: 0.06, lift: 0.006 },

  length: { targetMax: 135, acceptMax: 140 },
  loudness: { integratedLufs: -14, truePeakDb: -1 },
};
