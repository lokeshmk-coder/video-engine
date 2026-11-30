/*
 * Africa outlines for OFFPAGE NOW DAILY BRIEF 001 (story 04, DR Congo): decodes the Natural Earth 1:110m
 * countries TopoJSON (public domain, via world-atlas 2.0.2, ISC; offpage/assets/maps/) into plain [lon, lat]
 * rings for every country with land inside the Africa frame, flagging the Democratic Republic of the Congo
 * (ISO 3166 numeric 180). Same decoding as scripts/build-map.mjs.
 *   node scripts/now/build-africa.mjs   -> src/now/db1-africa.json
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const REEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const topo = JSON.parse(fs.readFileSync(join(REEL, '..', 'assets', 'maps', 'world-atlas-2.0.2-countries-110m.json'), 'utf8'));
const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [+(x * sx + tx).toFixed(3), +(y * sy + ty).toFixed(3)]; }); });
const arcPts = (i) => (i >= 0 ? arcs[i] : arcs[~i].slice().reverse());
const ring = (ids) => ids.flatMap((i, k) => (k ? arcPts(i).slice(1) : arcPts(i)));
const FRAME = { lon0: -20, lon1: 56, lat0: 38, lat1: -36 };
const inside = ([lon, lat]) => lon >= FRAME.lon0 && lon <= FRAME.lon1 && lat <= FRAME.lat0 && lat >= FRAME.lat1;
const countries = [];
for (const g of topo.objects.countries.geometries) {
  const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
  const rings = polys.map((p) => ring(p[0])).filter((r) => r.some(inside));
  if (rings.length) countries.push({ id: g.id, name: g.properties?.name, drc: g.id === '180', rings });
}
if (!countries.some((c) => c.drc)) throw new Error('DRC (180) not found');
fs.writeFileSync(join(REEL, 'src', 'now', 'db1-africa.json'), JSON.stringify({ source: 'Natural Earth 1:110m admin-0 countries (public domain) via world-atlas 2.0.2 (ISC). Outer rings, [lon, lat] degrees.', frame: FRAME, countries }));
console.log(`[africa] ${countries.length} countries; DRC: ${countries.find((c) => c.drc).name}`);
