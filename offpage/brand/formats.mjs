/*
 * Output formats and safe zones, in pixels of the output frame. Plain data.
 *
 * 9x16 zones are the ones the doodle QA already enforces for Shorts / Reels
 * (top UI, bottom 22 %, right action rail). 1x1 and 16x9 margins are
 * provisional and are confirmed during style frames.
 */
export const FORMATS = {
  '9x16': {
    key: '9x16', width: 1080, height: 1920, fps: 30,
    use: 'Reels, Shorts',
    safe: { top: 130, bottom: Math.round(1920 * 0.78), left: 40, right: 1040, railX: 936, railY: 900 },
    caption: { cx: 540, top: 246, maxWidth: 820, maxLines: 2 },
  },
  '1x1': {
    key: '1x1', width: 1080, height: 1080, fps: 30,
    use: 'Instagram feed, carousel',
    safe: { top: 60, bottom: 1020, left: 60, right: 1020, railX: null, railY: null },
    caption: { cx: 540, top: 120, maxWidth: 880, maxLines: 2 },
    provisional: true,
  },
  '16x9': {
    key: '16x9', width: 1920, height: 1080, fps: 30,
    use: 'OFFPAGE FILES, YouTube',
    safe: { top: 54, bottom: 1026, left: 96, right: 1824, railX: null, railY: null },
    caption: { cx: 960, top: 880, maxWidth: 1400, maxLines: 2 },
    provisional: true,
  },
};

export const formatOf = (key) => {
  const f = FORMATS[key];
  if (!f) throw new Error(`unknown format "${key}" (9x16 | 1x1 | 16x9)`);
  return f;
};
