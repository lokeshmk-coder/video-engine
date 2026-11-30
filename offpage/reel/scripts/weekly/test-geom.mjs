/*
 * Numeric accuracy tests for the WEEKLY chart geometry (src/weekly/geom.ts) and for every figure the
 * WEEKLY 001 reel data puts on screen. Node runs the .ts module directly (type stripping, Node ≥ 22.6).
 *   node scripts/weekly/test-geom.mjs
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { bar, percentLabels, gauge, grid, ledger } from '../../src/weekly/geom.ts';

const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const D = JSON.parse(fs.readFileSync(join(REEL, 'reels', 'weekly-001-reel.json'), 'utf8')).scenes;
let n = 0; const ok = (name, fn) => { fn(); n++; console.log(`  ✓ ${name}`); };
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);

console.log('geometry');
ok('bar: widths proportional to values and exactly fill the bar', () => {
  const s = bar([{ key: 'a', value: 3500 }, { key: 'b', value: 11500 }], 80, 900);
  near(s[0].w, 900 * 3500 / 15000); near(s[0].x + s[0].w, s[1].x); near(s[1].x + s[1].w, 980);
  near(s[0].share, 3500 / 15000); near(s[1].share, 11500 / 15000);
});
ok('bar: percent labels round to 23% / 77% and sum to 100', () => {
  assert.deepEqual(percentLabels(bar([{ key: 'a', value: 3500 }, { key: 'b', value: 11500 }], 0, 1)), ['23%', '77%']);
  const L = percentLabels(bar([{ key: 'a', value: 1 }, { key: 'b', value: 1 }, { key: 'c', value: 1 }], 0, 1));
  assert.equal(L.reduce((a, s) => a + parseInt(s), 0), 100);
});
ok('bar: rejects zero, negative and non-finite values', () => {
  assert.throws(() => bar([{ key: 'a', value: 0 }], 0, 10)); assert.throws(() => bar([{ key: 'a', value: -1 }], 0, 10)); assert.throws(() => bar([{ key: 'a', value: NaN }], 0, 10)); assert.throws(() => bar([], 0, 10));
});
ok('gauge: 99% → 90% ends exactly at 90% of the full width', () => {
  const g0 = gauge(99, 90, 0, 100, 800), g1 = gauge(99, 90, 1, 100, 800), gx = gauge(99, 90, 7, 100, 800);
  near(g0.fillW, 792); near(g1.fillW, 720); near(gx.fillW, 720); near(g1.pct, 90);
  assert.throws(() => gauge(99, 120, 1, 0, 10));
});
ok('grid: 24 of 27 filled, 9 per row, 3 rows', () => {
  const c = grid(27, 24, 9, 0, 0, 40, 10);
  assert.equal(c.length, 27); assert.equal(c.filter((x) => x.filled).length, 24);
  assert.equal(new Set(c.map((x) => x.y)).size, 3); assert.ok(c.slice(24).every((x) => !x.filled));
  assert.throws(() => grid(27, 28, 9, 0, 0, 1, 1)); assert.throws(() => grid(27, 2.5, 9, 0, 0, 1, 1));
});
ok('ledger: cards stack without overlap', () => {
  const L = ledger([1, 2, 3], 100, { pad: 20, tagH: 32, lh: 40, gap: 12 });
  for (let i = 1; i < L.length; i++) assert.ok(L[i].y >= L[i - 1].y + L[i - 1].h);
});

console.log('WEEKLY 001 data (verification.md Rev 3)');
ok('Nepal bar: ₹3,500 cr grants + ₹11,500 cr credit = ₹15,000 cr (rows 1.1–1.3, 1.6)', () => {
  const v = D.nepal.bar.segments.map((s) => s.value);
  assert.deepEqual(v, [3500, 11500]); assert.equal(v[0] + v[1], D.nepal.bar.total); assert.equal(D.nepal.bar.total, 15000);
});
ok('Equipment timeline: 2 + 5 + 1 = 8 scheme years, FY2026–27 → FY2033–34 (rows 2.3, 2.8)', () => {
  const v = D.equipment.timeline.segments.map((s) => s.value);
  assert.deepEqual(v, [2, 5, 1]); assert.equal(v.reduce((a, b) => a + b, 0), 8);
  assert.deepEqual(D.equipment.timeline.segments.map((s) => s.years), ['2026–28', '2028–33', '2033–34']);
});
ok('RBI gauge: from 99% to 90% of the requirement (rows 3.2, 3.5)', () => { assert.equal(D.rbi.gauge.from, 99); assert.equal(D.rbi.gauge.to, 90); });
ok('EU grid: 27 member states, 24 supported (row 5.5)', () => { assert.equal(D.eu.grid.n, 27); assert.equal(D.eu.grid.k, 24); });
ok('COP31 ledger carries no Carbon Brief-only figure (editor decision 5)', () => {
  const txt = JSON.stringify(D.cop31);
  for (const banned of ['120', 'ocean', 'methane', 'roadmap', 'Antalya pact', 'ANTALYA PACT']) assert.ok(!txt.toLowerCase().includes(banned.toLowerCase()), `COP31 scene mentions "${banned}"`);
});
ok('EU: the €45 bn is labelled a proposal and never "approved"', () => {
  const card = D.eu.loan; assert.match(card.status, /PROPOSAL/); assert.match(card.date, /PROPOSAL/);
  assert.ok(!/approved/i.test(JSON.stringify(D.eu).replace(/NOT APPROVED/g, '')), 'an "approved" label outside "NOT APPROVED"');
});
console.log(`${n} tests passed`);
