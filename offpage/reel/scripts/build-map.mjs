/*
 * World land outlines for map scenes: decodes the TopoJSON in offpage/assets/maps (Natural Earth 1:110m
 * land, public domain, via the world-atlas 2.0.2 package, ISC licence) into plain [lon, lat] rings.
 *   node scripts/build-map.mjs   -> offpage/assets/maps/land-110m.rings.json
 */
import fs from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const MAPS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'maps');
const topo = JSON.parse(fs.readFileSync(join(MAPS, 'world-atlas-2.0.2-land-110m.json'), 'utf8'));
const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [+(x * sx + tx).toFixed(3), +(y * sy + ty).toFixed(3)]; }); });
const arcPts = (i) => (i >= 0 ? arcs[i] : arcs[~i].slice().reverse());
const ring = (ids) => ids.flatMap((i, k) => (k ? arcPts(i).slice(1) : arcPts(i)));
const rings = [];
for (const g of topo.objects.land.geometries) {
  const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
  for (const p of polys) rings.push(ring(p[0]));   // outer rings only; lakes are not drawn at this scale
}
fs.writeFileSync(join(MAPS, 'land-110m.rings.json'), JSON.stringify({ source: 'Natural Earth 1:110m land (public domain) via world-atlas 2.0.2 (ISC). Outer rings, [lon, lat] degrees.', rings }));
console.log(`[map] ${rings.length} rings, ${rings.reduce((s, r) => s + r.length, 0)} points`);
