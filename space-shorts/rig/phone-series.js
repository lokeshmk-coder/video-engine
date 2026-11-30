/*
 * SERIES TEMPLATE — "Inside Your Phone".
 *
 * Single source of truth for everything every episode shares unchanged:
 * palette, badge, end signature, caption band, length rules. Episodes set
 * only their own `episode` number + content; they never restate these.
 * Same shape as rig/leftovers-series.js, so the shared series components
 * (series-badge, series-hook-title, series-signature) read it unchanged
 * with `series: 'phone'`.
 *
 * Loaded twice:
 *   - in the page (index.html) -> SR.Series.phone
 *   - in Node via vm with a stub `window` (scripts/tts.mjs reads `length`
 *     when a config sets `seriesKey: 'phone'`)
 * so it must stay plain data (no DOM/THREE access at load time).
 */
(function (global) {
  const SR = (global.SR = global.SR || {});
  SR.Series = SR.Series || {};

  // vendored mono face (index.html @font-face; assets/fonts/CREDITS.md). Components
  // that use it gate their .ready on SR.Series.monoReady() so no frame is ever
  // drawn with a fallback font. Browser-only (never called at load time).
  SR.Series.MONO = '"JetBrains Mono", monospace';
  SR.Series.monoReady = function () {
    return document.fonts.load('700 40px "JetBrains Mono"', '0.µ×−').then((faces) => {
      if (!faces.length) throw new Error('JetBrains Mono failed to load');
    });
  };

  SR.Series.phone = {
    name: 'Inside Your Phone',

    // ---- palette: ONE accent (electric cyan) — never the Leftovers orange ----
    palette: {
      accent: '#22D3EE',
      accentGlow: 'rgba(34,211,238,0.55)',
      ink: '#0A1016',
      paper: '#EEF6F8',
      night: '#05080D',          // deep space / card background
      dim: '#8A94A3',            // secondary labels on dark
      white: '#FFFFFF',
    },

    // ---- badge: "INSIDE YOUR PHONE · #N", top-left, whole video ----
    badge: {
      text: (n) => `INSIDE YOUR PHONE · #${n}`,
      left: 56, top: 150,        // same slot as Leftovers (clear of the Shorts top bar)
      fontSize: 30,
      padX: 20, padY: 9,
      fill: 'rgba(5,8,13,0.62)',
      textColor: '#FFFFFF',
    },

    // ---- end signature: starts ON the VO signature line, runs to the end.
    // `sub` is the second card line; `underline` picks the accent word.
    signature: {
      text: "There's physics in your pocket.",
      sub: "Send this to someone who'd never guess.",
      underline: /^pocket/i,
      beat: 'signature',
    },

    // ---- captions: same band + rules as Leftovers (inset 141 -> <= 2 lines,
    // every line ends at x <= 883, no chunk on screen < ~0.8 s) ----
    captions: { size: 50, bottom: '25%', inset: 141 },

    // ---- honesty labels: small, low contrast, bottom-left above the safe zone ----
    // ONE slot just above the caption band (bottom 625 -> ends at y 1295; 2-line
    // captions start at y 1324). Under the band there are only ~49 px before the
    // safe zone, and the captions' 26 px pop-in slide dips into it.
    honesty: { left: 56, bottom: 625, size: 28, subSize: 28, color: 'rgba(214,226,236,0.62)' },   // >= 28 px (readability rule)

    // ---- length (frozen VO): target <= 72 s, accept <= 75 s ----
    length: { targetMax: 72, acceptMax: 75 },

    music: { enabled: false },
    loudness: { targetLufs: -17.6 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
