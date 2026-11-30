/*
 * FOOTAGE GRADES (rig v2, hybrid footage). Plain data (no DOM / THREE), so the
 * Node conform step (rig-v2/scripts/footage.mjs) imports it. A grade is an
 * ffmpeg filter chain applied ONCE, when a clip is conformed to its image
 * sequence — the browser never grades footage, so every frame on disk is
 * exactly what is composited.
 *
 * navyGold — "Sciensmith navy/gold", the series look for real footage:
 *   slightly darker (mids pulled down, gamma 0.94), cooler shadows (blue lift
 *   in the toe, a navy black floor instead of #000), controlled highlights
 *   (white point 0.9, top shoulder compressed, highlights NOT warmed) and
 *   ~12 % less saturation, so the gold overlays (#FFB627) are the warmest,
 *   brightest thing in frame.
 */
export const FOOTAGE_GRADES = {
  navyGold: [
    'eq=gamma=0.94:contrast=1.04:saturation=0.88',
    'colorbalance=rs=-0.05:gs=-0.015:bs=0.08:rm=-0.02:gm=0:bm=0.025:rh=0:gh=0:bh=0',
    "curves=r='0/0.012 0.25/0.2 0.5/0.44 0.8/0.75 1/0.9':g='0/0.02 0.25/0.21 0.5/0.45 0.8/0.76 1/0.9':b='0/0.06 0.25/0.25 0.5/0.48 0.8/0.77 1/0.9'",
  ].join(','),
  // navyGoldWarm — navyGold for warm café / shop interiors (Hidden Tech #2): a little less blue in the
  // toe and mids, a touch more saturation, same highlight ceiling (0.9) so the gold overlays still win.
  navyGoldWarm: [
    'eq=gamma=0.95:contrast=1.04:saturation=0.94',
    'colorbalance=rs=-0.02:gs=-0.01:bs=0.05:rm=0.01:gm=0:bm=0.0:rh=0:gh=0:bh=0',
    "curves=r='0/0.014 0.25/0.21 0.5/0.455 0.8/0.76 1/0.9':g='0/0.02 0.25/0.21 0.5/0.45 0.8/0.755 1/0.9':b='0/0.05 0.25/0.235 0.5/0.46 0.8/0.75 1/0.88'",
  ].join(','),
  none: 'null',
};
