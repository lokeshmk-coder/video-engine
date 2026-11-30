/*
 * WEEKLY 001 TEST FIXTURE — for code review and layout tests before any voice exists.
 * Builds public/<reel>/narration/test/timing.json with ESTIMATED word times (no audio; pace 161 wpm
 * spread by word length) and a matching plans/test.json, and copies the kit's WEEKLY badge.
 * Nothing here is used by a final render: finals read narration/final + plans/final.
 *   node scripts/weekly/fixture.mjs
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), OFF = join(REEL, '..');
const reel = JSON.parse(fs.readFileSync(join(REEL, 'reels', 'weekly-001-reel.json'), 'utf8'));
const draft = JSON.parse(fs.readFileSync(join(OFF, reel.narration.draft.replace(/^offpage\//, '')), 'utf8'));
const P = join(REEL, 'public', reel.id);
const wps = draft.paceWpm / 60;
let t = draft.pre; const lines = [];
for (const l of draft.lines) {
  const ws = l.text.split(/\s+/).filter(Boolean), dur = ws.length / wps, total = ws.reduce((a, w) => a + w.length + 2, 0);
  let wt = t; const words = ws.map((w) => { const d = dur * (w.length + 2) / total, x = { w, start: +wt.toFixed(3), end: +(wt + d * 0.92).toFixed(3) }; wt += d; return x; });
  lines.push({ key: l.key, scene: l.scene, text: l.text, clipStart: +Math.max(0, t - 0.25).toFixed(3), start: +t.toFixed(3), end: +(t + dur).toFixed(3), words });
  t += dur + l.pauseAfter;
}
const sha256 = crypto.createHash('sha256').update(JSON.stringify(lines)).digest('hex');
const nt = { voice: { key: 'test', name: 'TEST FIXTURE — estimated timings, no audio', voiceId: 'none' }, model: 'none', settings: {}, duration: +t.toFixed(3), sha256, lines };
const hit = +(t + 0.3).toFixed(3), plan = { hit, end: +(hit + draft.outro).toFixed(3), outroSeconds: draft.outro, narration: { sha256 } };
for (const d of ['narration/test', 'plans']) fs.mkdirSync(join(P, d), { recursive: true });
fs.writeFileSync(join(P, 'narration', 'test', 'timing.json'), JSON.stringify(nt, null, 1));
fs.writeFileSync(join(P, 'plans', 'test.json'), JSON.stringify(plan, null, 1));
for (const im of reel.images) fs.copyFileSync(join(OFF, im.from), join(REEL, 'public', im.src));
console.log(`[fixture] ${lines.length} lines, speech ends ${t.toFixed(1)} s, outro hit ${hit} s, end ${plan.end} s → ${P}`);
