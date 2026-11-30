/*
 * Fetch CC0 models from Poly Pizza into assets/phone-02/models/<publicID>.glb.
 * The licence is re-read from each model's own page; anything that is not
 * "CC0" is refused. Writes assets/phone-02/models/manifest.json (title,
 * creator, licence, page URL, file URL) — the source for CREDITS.md.
 *   node rig-v2/scripts/fetch-models.mjs <publicID> ...
 */
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, ensureDir } from '../../scripts/lib/common.mjs';

const DIR = ensureDir(join(ROOT, 'assets', 'phone-02', 'models'));
const MF = join(DIR, 'manifest.json');
const manifest = fs.existsSync(MF) ? JSON.parse(fs.readFileSync(MF, 'utf8')) : {};
for (const id of process.argv.slice(2)) {
  const page = `https://poly.pizza/m/${id}`;
  const h = await (await fetch(page)).text();
  // the model's OWN record uses capitalised keys (Title / Creator.Username / Licence);
  // lower-case "licence" entries on the page belong to related models
  const lic = (h.match(/"Licence":"([^"]+)"/) || [])[1];
  const title = (h.match(/"Title":"([^"]+)"/) || [])[1];
  const creator = (h.match(/"Creator":\{"Username":"([^"]+)"/) || [])[1];
  const glb = (h.match(/https:\/\/static\.poly\.pizza\/[0-9a-f-]+\.glb/) || [])[0];
  if (!lic || !lic.startsWith('CC0')) { console.log(`REFUSED ${id} ${title}: licence ${lic}`); continue; }
  if (!glb) { console.log(`NO GLB ${id}`); continue; }
  const buf = Buffer.from(await (await fetch(glb)).arrayBuffer());
  if (buf.toString('latin1', 0, 4) !== 'glTF') { console.log(`BAD FILE ${id}`); continue; }
  fs.writeFileSync(join(DIR, `${id}.glb`), buf);
  manifest[id] = { title, creator, licence: lic, page, file: glb, bytes: buf.length };
  console.log(`ok ${id}  ${title}  (${creator}, ${lic})  ${(buf.length / 1024).toFixed(0)} KB`);
}
fs.writeFileSync(MF, JSON.stringify(manifest, null, 2));
