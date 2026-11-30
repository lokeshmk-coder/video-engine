/*
 * SERIES STYLE — "Hidden Tech" (rig v2, global audience: India, US, Philippines and others).
 * A copy of series-v2.js (PHONE2), not a change to it: the "Inside Your Phone" episodes keep
 * their config, voice and branding. Plain data (no DOM / THREE at import).
 *
 * What differs from PHONE2 is read through `series: 'hidden'` in the video config:
 *   badge, signature (ui/overlays-v2.js via octx.series; core/rig2.js picks the series).
 * Everything else below equals PHONE2 today and the shared rig still reads those values
 * from PHONE2 directly (look stack, captions, safe zones, footage grade, 3D kit). Changing
 * one of them only for Hidden Tech means wiring that reader to the series first.
 */
export const HIDDEN = {
  name: 'Hidden Tech',

  palette: {
    navy: '#0B1530',
    navyDeep: '#050914',
    gold: '#FFB627',
    goldGlow: 'rgba(255,182,39,0.55)',
    white: '#FFFFFF',
    dim: 'rgba(214,224,240,0.72)',
    red: '#FF4D4D',
  },

  fonts: {
    caption: '"Barlow Condensed", "Arial Narrow", sans-serif',
    title: '"Bebas Neue", "Barlow Condensed", sans-serif',
    mono: '"JetBrains Mono", monospace',
    preload: ['700 60px "Barlow Condensed"', '600 40px "Barlow Condensed"', '400 120px "Bebas Neue"', '700 40px "JetBrains Mono"'],
    preloadText: 'AZaz09→·.@',   // no ₹: no country-specific currency in this series
  },

  badge: { text: (n) => `HIDDEN TECH · #${n}`, left: 56, top: 150, size: 30 },

  captions: { size: 84, lineHeight: 1.0, bottom: 470, inset: 141, maxLines: 2, minChunk: 0.8 },
  clock: { right: 56, top: 140, size: 76, unitSize: 36, labelSize: 28 },
  honesty: { left: 56, bottom: 690, size: 28, subSize: 28, color: 'rgba(214,226,236,0.66)' },
  hook: { top: 300, size: 196, lineHeight: 0.86, subSize: 54 },

  signature: {
    text: 'This is Hidden Tech.',
    lines: ['This is', 'Hidden Tech.'],     // two deliberate lines
    left: 100, width: 880, subWidth: 720,   // centred on x = 540 (the phone card sits at 500); subline clear of the right rail
    sub: 'Follow for the tech you use every day but never see.',
    underline: /^hidden/i,
    beat: 'signature',
  },

  // narrators: primary for every episode; secondary for conversational / two-voice episodes only
  voices: {
    primary: { name: 'Alistair - Clear, Neutral and Informative', voiceId: 'l30f87tf05uxyknGdDw6', modelId: 'eleven_multilingual_v2',
      settings: { stability: 0.45, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true, speed: 0.95 } },
    secondary: { name: 'Hope - Professional, Clear and Natural', voiceId: 'WZlYpi1yf6zJhNWXih74', modelId: 'eleven_multilingual_v2',
      settings: { stability: 0.45, similarity_boost: 0.8, style: 0.2, use_speaker_boost: true, speed: 1.0 } },
  },

  grade: { saturation: 1.06, shadowTint: '#2a4a9a', highlightTint: '#ffd9a0', shadowAmt: 0.65, highlightAmt: 0.06, lift: 0.006 },

  // hybrid footage: same plate pipeline and grade as the phone series (core/footage.js, ui/footage-grade.js)
  footage: { grade: 'navyGold', sources: ['pexels', 'pixabay'], aiGenerated: false },

  // editorial rules for every Hidden Tech episode (global audience)
  rules: {
    spelling: 'en-US',                 // all on-screen text: US English ("organization", "fiber", "meters")
    currency: 'generic',               // no country-specific currency in words or symbols
    moneyVisuals: 'generic notes only; never real banknote designs or country symbols; real banknote faces masked in footage',
    brandSafety: 'mask bank names / logos, card brands, ATM manufacturer logos, readable screens',
  },

  length: { targetMax: 135, acceptMax: 140 },
  loudness: { integratedLufs: -14, truePeakDb: -1 },
};
