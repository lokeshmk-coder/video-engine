/*
 * OFFPAGEMEDIA brand tokens. Single source of truth; plain data, no DOM or
 * Node APIs, so both scripts and the render page can load it.
 *
 * Authority: offpage/brand/reference/ (approved identity board v1.0).
 * Do not restyle these values inside an engine, template or episode.
 */

export const IDENTITY = {
  name: 'OFFPAGEMEDIA',
  wordmark: 'OFFPAGE.',
  wordmarkStackedSub: 'MEDIA',
  lockup: 'OFFPAGEMEDIA.',
  tagline: 'Beyond the Obvious',
  positioning: 'An independent media publication for news, discoveries and ideas that deserve a closer look.',
  descriptor: 'Independent discovery and news media',
  handle: '@offpagemedia',
};

/** The only three brand colours. Everything else is derived from them. */
export const PALETTE = {
  ivory: '#F1EDE2',
  ink: '#171717',
  signal: '#F1CC3D',
};

// ---- derivation helpers (pure) ----
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
/** Linear mix of two hex colours, t in 0..1. */
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
/** Ink at an opacity, for shadows over any surface. */
export const inkAlpha = (a) => { const [r, g, b] = rgb(PALETTE.ink); return `rgba(${r},${g},${b},${a})`; };

/**
 * Derived tones. Only ivory, ink, signal and pure white (paper fibre
 * highlight) enter the maths. Step values are provisional until style frames
 * are approved against the reference board, then fixed here.
 */
export const DERIVED = {
  paper: {
    base: PALETTE.ivory,
    light: mix(PALETTE.ivory, '#FFFFFF', 0.45),   // torn-edge core, highlights
    shade1: mix(PALETTE.ivory, PALETTE.ink, 0.05), // lower sheets
    shade2: mix(PALETTE.ivory, PALETTE.ink, 0.11),
    shade3: mix(PALETTE.ivory, PALETTE.ink, 0.18),
  },
  inkPaper: {
    base: PALETTE.ink,
    lift1: mix(PALETTE.ink, PALETTE.ivory, 0.06),  // black paper catching light
    lift2: mix(PALETTE.ink, PALETTE.ivory, 0.12),
  },
  signal: {
    base: PALETTE.signal,
    shade: mix(PALETTE.signal, PALETTE.ink, 0.14), // folded corner, depth
    light: mix(PALETTE.signal, '#FFFFFF', 0.22),
  },
  shadow: {
    contact: inkAlpha(0.28),
    soft: inkAlpha(0.16),
    far: inkAlpha(0.09),
  },
  /** Monochrome imagery: photographs are mapped onto ink -> ivory only. */
  duotone: { shadows: PALETTE.ink, highlights: PALETTE.ivory },
};

/**
 * Type roles. Files are under offpage/brand/fonts/<family>/ (see fonts/README.md).
 * Space Grotesk: primary brand type. Barlow Condensed ExtraBold: major OFFPAGE NOW headlines only.
 * Playfair Display: DISCOVER and FILES headlines. Inter: supporting text. IBM Plex Mono: metadata.
 * The OFFPAGE. wordmark is traced artwork (brand/logo) and is never set in any of these faces.
 */
export const TYPE = {
  logo: { family: 'Space Grotesk', weight: 700 },
  headline: { family: 'Space Grotesk', weight: 700 },
  nowHeadline: { family: 'Barlow Condensed', weight: 800 },   // major OFFPAGE NOW headlines only (approved 2026-11-15)
  ui: { family: 'Space Grotesk', weight: 700 },
  editorial: { family: 'Playfair Display', weight: 700, style: 'italic' },
  editorialRoman: { family: 'Playfair Display', weight: 400 },
  body: { family: 'Inter', weight: 400 },
  caption: { family: 'Inter', weight: 600 },
  label: { family: 'IBM Plex Mono', weight: 500, transform: 'uppercase', tracking: 0.12 },
  timestamp: { family: 'IBM Plex Mono', weight: 400 },
};
export const cssFont = (role, px) => {
  const r = TYPE[role];
  return `${r.style || 'normal'} ${r.weight} ${px}px "${r.family}"`;
};

/** Lower-third / label styles as shown on the board. */
export const LABELS = {
  breaking: { text: 'BREAKING NEWS', fill: PALETTE.signal, color: PALETTE.ink },
  explainer: { text: 'EXPLAINER', fill: PALETTE.ivory, color: PALETTE.ink },
  deepDive: { text: 'DEEP DIVE', fill: PALETTE.ink, color: PALETTE.ivory },
  source: { prefix: 'SOURCE: ', fill: null, outline: PALETTE.ink, color: PALETTE.ink },
};

/** Visual style constants shared by every template. */
export const STYLE = {
  description: 'Editorial paper collage: torn edges, layered cutouts, realistic shadows and paper textures, monochrome imagery, yellow highlights.',
  light: { angleDeg: 135, elevation: 0.6 },   // one light direction for every shadow
  cadence: { fps: 30, boilFrames: 3, stepOn: 2 }, // stop-motion feel: redraw jitter every 3 frames, large moves on twos
  highlight: { color: PALETTE.signal, textOn: PALETTE.ink },
};

/** Readability and audio standards (carried over from the doodle and rig-v2 QA rules). */
export const STANDARDS = {
  text: { minPx: 28, captionMaxLines: 2, captionMinSeconds: 0.8, labelMinSeconds: 0.8 },
  loudness: { integratedLufs: -14, toleranceLu: 0.5, truePeakDb: -1, bedUnderVoiceMinDb: 18 },
  intro: { seconds: 2.5 },          // OFFPAGE FILES only, opt-in per video (brand/bumpers.mjs)
  outro: { seconds: [1, 1.5] },
};

/** Names that must not appear in any new OFFPAGE video, subtitle, thumbnail or description. */
export const RETIRED_NAMES = ['Sciensmith', 'Hidden Tech', 'Inside Your Phone', "Evolution's Leftovers"];

/** Every colour a frame is allowed to contain (for the palette QA gate). */
export const ALLOWED_COLOURS = [
  PALETTE.ivory, PALETTE.ink, PALETTE.signal,
  ...Object.values(DERIVED.paper), ...Object.values(DERIVED.inkPaper), ...Object.values(DERIVED.signal),
];
