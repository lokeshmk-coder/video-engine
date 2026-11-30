/*
 * OFFPAGEMEDIA content pillars. Plain data.
 * Badge = "OFFPAGE" in ink followed by the pillar word on a signal-yellow block
 * (offpage/brand/reference/06-content-pillars.png).
 * Length ranges are working targets and can be tuned after the first releases.
 */
export const CATEGORIES = {
  now: {
    key: 'now',
    name: 'OFFPAGE NOW',
    badge: { prefix: 'OFFPAGE', word: 'NOW' },
    covers: 'Breaking news, outages, tech updates and important developments.',
    label: 'breaking',
    headlineRole: 'nowHeadline',       // Barlow Condensed ExtraBold (major headlines); Space Grotesk elsewhere
    formats: ['9x16', '1x1'],
    lengthSeconds: { min: 45, max: 75 },
    captions: 'burned-in',
    sources: { required: 'every factual beat', showAsOf: true },
    idPattern: 'yyyy-mm-dd-slug',
  },
  discover: {
    key: 'discover',
    name: 'OFFPAGE DISCOVER',
    badge: { prefix: 'OFFPAGE', word: 'DISCOVER' },
    covers: 'Science, technology, human behaviour, mysteries and surprising discoveries.',
    label: 'explainer',
    headlineRole: 'editorial',         // Playfair Display
    formats: ['9x16', '1x1'],
    lengthSeconds: { min: 30, max: 60 },
    captions: 'burned-in',
    sources: { required: 'data and study beats', showAsOf: false },
    idPattern: 'slug',
  },
  files: {
    key: 'files',
    name: 'OFFPAGE FILES',
    badge: { prefix: 'OFFPAGE', word: 'FILES' },
    covers: 'Deep-dive editorial storytelling and investigative explainers.',
    label: 'deepDive',
    headlineRole: 'editorial',         // Playfair Display
    formats: ['16x9', '9x16'],
    lengthSeconds: { min: 180, max: 480 },
    captions: 'sidecar-srt',           // burned in for the 9:16 cut
    sources: { required: 'citations on screen plus a full list in the description', showAsOf: false },
    idPattern: 'slug',
  },
};

export const categoryOf = (key) => {
  const c = CATEGORIES[key];
  if (!c) throw new Error(`unknown OFFPAGE category "${key}" (now | discover | files)`);
  return c;
};
