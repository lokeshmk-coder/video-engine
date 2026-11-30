/*
 * Build reels/weekly-001-doc.json (review render 2) from the VERIFIED review-render-1 data
 * (reels/weekly-001-reel.json: every figure, label, source and cue is copied unchanged) plus the documentary
 * shot list and captions. Credits come from the asset manifest (licence and owner as recorded at download).
 *   node scripts/weekly/build-doc-data.mjs
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const EPR = join(REEL, '..', 'episodes', 'weekly', '001-week-of-28-nov-2026', 'reel', 'review-render-2');
const base = JSON.parse(fs.readFileSync(join(REEL, 'reels', 'weekly-001-reel.json'), 'utf8'));
const man = JSON.parse(fs.readFileSync(join(EPR, 'asset-manifest.json'), 'utf8'));

// on-screen credit lines per asset (licence terms: GODL-India and CC BY 3.0/4.0 require attribution, "MODIFIED" because
// the photos are graded; public domain gets a courtesy credit; Pexels/Pixabay need none). Lines fit the 9:16 column.
const credit = {
  'nepal-meeting': ['PHOTO: PRIME MINISTER’S OFFICE, INDIA · GODL-INDIA'],
  'nepal-reception': ['PHOTO: PRIME MINISTER’S OFFICE, INDIA · GODL-INDIA'],
  'rbi-mumbai': ['PHOTO: SAILKO · CC BY 3.0 · MODIFIED'],
  'cop31-plenary': ['PHOTO: PRESS INFORMATION DEPT, BANGLADESH · PD'],
  'costa-kyiv': ['PHOTO: DATI BENDO / EUROPEAN UNION, 2026', 'CC BY 4.0 · MODIFIED'],
};
// captions: the manifest's own (place and date as recorded on the source page), split at " · " to fit
const fit = (s, max = 50) => { const out = []; for (const p of s.split(' · ')) { const l = out.at(-1); if (l && (l + ' · ' + p).length <= max) out[out.length - 1] = l + ' · ' + p; else out.push(p); } return out; };
const caption = Object.fromEntries([...man.commons, ...man.pixabay.filter((p) => p.caption)].filter((p) => p.caption).map((p) => [p.key, fit(p.caption)]));
const isVideo = (k) => man.pexels.some((p) => p.key === k) || man.pixabay.some((p) => p.key === k && p.kind === 'video');
const seconds = (k) => (man.pexels.find((p) => p.key === k) ?? man.pixabay.find((p) => p.key === k))?.gradedSeconds ?? Infinity;
// generic footage is never captioned with a place: it is labelled as file footage, illustrative
const S = (key, from, box = 'tile', o = {}) => ({ key, kind: isVideo(key) ? 'video' : 'still', from, box, motion: o.motion ?? 'push', clipAt: o.clipAt ?? 0.5,
  caption: caption[key] ?? (isVideo(key) ? ['FILE FOOTAGE · ILLUSTRATIVE'] : null), credit: credit[key] ?? null });

const shots = {
  open: [S('press', '@start', 'full', { motion: 'push' }), S('excavator', ['L1', 'Approved.'], 'full', { clipAt: 2 }), S('eu-flag', ['L1', 'Deferred.'], 'full', { clipAt: 1 })],
  nepal: [S('nepal-meeting', '@start', 'full', { motion: 'push-up' }), S('kathmandu', ['L2', 'Most'], 'tile', { motion: 'pan-r' }), S('rebuild', ['L2', 'Three'], 'tile'),
    S('hydro', ['L2', 'Eleven'], 'tile', { clipAt: 2 }), S('power-lines', ['L2', 'energy'], 'tile', { motion: 'pan-l', clipAt: 3 }), S('nepal-reception', ['L2', 'still'], 'tile', { motion: 'push' })],
  equipment: [S('pb-india-construction', '@start', 'full'), S('excavator', ['L3', 'construction'], 'tile', { motion: 'pan-r', clipAt: 4 }),
    S('tunnel', ['L3', 'budget'], 'tile', { clipAt: 2 }), S('welding', ['L3', 'not'], 'tile', { clipAt: 3 }), S('assembly', ['L3', 'Incentives'], 'tile', { clipAt: 2 }), S('machining', ['L3', 'Whether'], 'tile', { clipAt: 3 })],
  rbi: [S('rbi-mumbai', '@start', 'full', { motion: 'push-up' }), S('counting', ['L4', 'Banks', 2], 'tile', { clipAt: 1 }), S('mumbai', ['L4', 'twoweek'], 'tile', { motion: 'pan-r', clipAt: 2 }), S('rbi-mumbai', ['L4', 'change'], 'tile', { motion: 'push' })],
  cop31: [S('cop31-plenary', '@start', 'full', { motion: 'push' }), S('solar', ['L5', 'progress'], 'tile', { clipAt: 3 }), S('cop31-plenary', ['L5', 'But'], 'tile', { motion: 'pan-l' }), S('wind', ['L5', 'just'], 'tile', { clipAt: 4 })],
  eu: [S('pb-eu-flags-brussels', '@start', 'full', { clipAt: 1 }), S('costa-kyiv', ['L6', 'twentyfour'], 'tile', { motion: 'push-up' }), S('pb-berlaymont', ['L6', 'Support'], 'tile', { motion: 'pan-r' }), S('eu-flags-building', ['L6', 'EU\'s', 2], 'tile', { clipAt: 1 })],
  close: [],
};
// the close: one small thumbnail per story row (stills and still frames of footage)
const thumbs = [['NEPAL', 'nepal-meeting'], ['EQUIPMENT', 'excavator'], ['RBI', 'rbi-mumbai'], ['COP31', 'cop31-plenary'], ['EU', 'pb-berlaymont']];

const doc = { ...base, id: 'weekly-001-doc', render: 'review render 2: documentary treatment', narrationOf: 'weekly-001-reel', sceneSet: 'w2.',
  status: 'review render 2 — figures, labels, cues and sources copied unchanged from reels/weekly-001-reel.json (verified); documentary shot list added',
  shots, thumbs, images: [...base.images, { key: 'flag-india', src: 'weekly-001-reel/flag-india.svg', from: null }, { key: 'flag-nepal', src: 'weekly-001-reel/flag-nepal.svg', from: null }, { key: 'flag-europe', src: 'weekly-001-reel/flag-europe.svg', from: null },
    ...thumbs.map(([, k]) => ({ key: `thumb-${k}`, src: `weekly-001-reel/stills/${k}.png`, from: null }))] };
// EU: both €45 bn proposals as separate cards, both PROPOSAL · NOT APPROVED (editor decision 28 Nov, render 2) (approved carousel slide 12 wording; Commission 30 Oct (S20) and 18 Nov (S24))
doc.scenes = JSON.parse(JSON.stringify(base.scenes));
doc.scenes.eu.cards = [
  { date: '30 OCT · COMMISSION PROPOSAL', amount: '€45 BN', line: ['REMAINING 2027 TRANCHE OF THE', 'EXISTING €90 BN LOAN'], status: 'PROPOSAL · NOT APPROVED' },
  { date: '18 NOV · COMMISSION PROPOSAL', amount: 'UP TO €45 BN', line: ['SEPARATE ADDITIONAL LOAN', 'FOR 2027'], status: 'PROPOSAL · NOT APPROVED' },
];
doc.scenes.eu.cardsCue = ['L6', 'Support'];
doc.scenes.eu.sources = ['SOURCES: EUROPEAN COUNCIL, 27 NOV 2026 ·', 'EUROPEAN COMMISSION, 30 OCT & 18 NOV 2026'];
doc.scenes.open.inkCue = ['L1', 'This'];        // the ink sheet rises over the opening footage
doc.scenes.rbi.changeCue = ['L4', 'change'];     // the two-week-average chip makes way for the two "not" chips
doc.scenes.nepal.flagsCue = ['L2', "Nepal's"];   // the two national flags (official SVGs, public domain) beside the story label
// timing check: every cue is a spoken word; every clip window fits its graded clip (no freeze frames)
const timing = JSON.parse(fs.readFileSync(join(REEL, 'narration', 'final', 'weekly-001-reel', 'timing.json'), 'utf8'));
const nrm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const lines = Object.fromEntries(timing.lines.map((l, i) => [l.scene, { start: i ? l.clipStart : 0, end: i + 1 < timing.lines.length ? timing.lines[i + 1].clipStart : 126.667, l }]));
const cueT = (sc, f) => { if (f === '@start') return lines[sc].start; const L = timing.lines.find((x) => x.key === f[0]), w = L.words.filter((x) => nrm(x.w) === nrm(f[1]));
  const n = f[2] ?? 1; if (!w.length || (w.length > 1 && f[2] == null) || !w[n - 1]) throw new Error(`cue ${f.join(' ')}: ${w.length} matches (give the occurrence when > 1)`); return w[n - 1].start; };
for (const [sc, list] of Object.entries(shots)) list.forEach((s, i) => { s.t = +cueT(sc, s.from).toFixed(3); });
for (const [sc, list] of Object.entries(shots)) list.forEach((s, i) => { const until = i + 1 < list.length ? list[i + 1].t : lines[sc].end;
  if (s.kind === 'video' && s.clipAt + (until - s.t) + 0.4 > seconds(s.key)) throw new Error(`${sc}/${s.key}: needs ${(s.clipAt + until - s.t + 0.4).toFixed(1)} s of a ${seconds(s.key)} s clip`); });
fs.writeFileSync(join(REEL, 'reels', 'weekly-001-doc.json'), JSON.stringify(doc, null, 1));
const used = new Set([...Object.values(shots).flat().map((s) => s.key), ...thumbs.map((t) => t[1]), 'flag-india', 'flag-nepal', 'flag-europe']);
console.log(`[doc] ${Object.values(shots).flat().length} shots; assets used: ${used.size}; unused: ${[...man.commons, ...man.pexels, ...man.pixabay].map((a) => a.key).filter((k) => !used.has(k)).join(', ')}`);
