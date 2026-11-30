/**
 * Sciensmith visual design system.
 *
 * Every component in this video engine must import colors, fonts, and
 * easing curves from here — never hardcode a color, font family, or
 * easing curve elsewhere. This is what keeps every generated video
 * looking like one product instead of a pile of one-off animations.
 */

export const colors = {
  teal: '#0F6E8C',
  tealDark: '#0A5670',
  tealTint: '#E4F1F5',

  orange: '#F2994A',
  orangeDark: '#B96A25',
  orangeTint: '#FDEBD9',

  green: '#27AE60',
  greenDark: '#1D7F46',
  greenTint: '#E1F5EA',

  ink: '#1E293B',
  inkSoft: '#54607A',
  inkFaint: '#8A93A6',

  paper: '#F7F5F0',
  paperLine: '#E2DED4',
  white: '#FFFFFF',

  // Scoped narrowly to AI content (the "AI Fundamentals" subject line,
  // starting with aiOrigin) — not part of the core teal/orange/green
  // palette every other topic uses. Purely additive; nothing above this
  // point changed to make room for it.
  aiAccent: '#6C5CE7',
  aiAccentTint: '#EAE7FB',
} as const;

export const fonts = {
  /** Titles, labels, on-screen headings. */
  display: "'Space Grotesk', sans-serif",
  /** Captions, narration text, body copy. */
  body: "'Inter', sans-serif",
  /** Stats, numeric readouts, technical annotations. */
  mono: "'JetBrains Mono', monospace",
  /** The Sciensmith brand wordmark only (TitleCard's dark variant) — not general titles/labels. */
  wordmark: "'Bricolage Grotesque', sans-serif",
} as const;

export const video = {
  width: 1920,
  height: 1080,
  fps: 30,
} as const;

/**
 * Cubic-bezier easing curves, as arrays consumable by Remotion's
 * `Easing.bezier(...)`.
 *
 * - `standard`: for things "arriving" on screen — labels, arrows, cards.
 *   Fast start, gentle settle.
 * - `smooth`: for continuous motion — electron flow, anything that loops
 *   or travels steadily rather than arriving once.
 */
export const easing = {
  standard: [0.4, 0.0, 0.2, 1] as [number, number, number, number],
  smooth: [0.25, 0.1, 0.25, 1] as [number, number, number, number],
};

/**
 * Burned-in caption styling — the single shared look for on-screen
 * captions across every video, via `components/CaptionOverlay.tsx`. Dark,
 * semi-transparent bar behind light text so it reads over any scene
 * background: the light `paper` background every scene but a dark
 * TitleCard uses, and TitleCard's own dark `teal` background alike.
 */
export const captionStyle = {
  fontFamily: fonts.body,
  fontSize: 38,
  fontWeight: 500,
  lineHeight: 1.4,
  color: colors.white,
  // colors.ink (#1E293B) at 50% opacity — not a named theme color since
  // every other color here is fully opaque; this is the one deliberate
  // exception. Originally 0.85, which read fine but fully obscured the
  // animation behind the caption band; 0.5 keeps text readable while the
  // scene underneath stays visible through it, not hidden by it.
  backgroundColor: 'rgba(30, 41, 59, 0.5)',
  paddingX: 36,
  paddingY: 18,
  borderRadius: 14,
  maxWidth: 1500,
  /** Distance from the bottom edge of the canvas. */
  bottomMargin: 90,
} as const;

export type AccentVariant = 'teal' | 'orange' | 'green' | 'ai';

/**
 * Resolve an accent color name to its {base, dark, tint} triplet.
 * `dark` is unused today (only Label.tsx calls `accent()`, and it only
 * reads `base`/`tint`) — `ai` has no dedicated dark shade of its own
 * (only the two colors given: aiAccent/aiAccentTint), so it reuses
 * `base` there rather than inventing a color nothing asked for.
 */
export const accent = (variant: AccentVariant) => {
  switch (variant) {
    case 'teal':
      return { base: colors.teal, dark: colors.tealDark, tint: colors.tealTint };
    case 'orange':
      return { base: colors.orange, dark: colors.orangeDark, tint: colors.orangeTint };
    case 'green':
      return { base: colors.green, dark: colors.greenDark, tint: colors.greenTint };
    case 'ai':
      return { base: colors.aiAccent, dark: colors.aiAccent, tint: colors.aiAccentTint };
  }
};
