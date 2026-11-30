/*
 * Back up the 60 sole-copy final videos and verify them. Plain Node, no dependencies.
 * NOT RUN YET: needs the owner's approval and a destination.
 *
 *   node media-backup/backup-sole-copies.mjs plan   <destination>   show what would happen; writes nothing
 *   node media-backup/backup-sole-copies.mjs copy   <destination>   copy, then verify every file by SHA-256
 *   node media-backup/backup-sole-copies.mjs verify <destination>   verify an existing backup only
 *
 * <destination> is a folder on an external drive or inside a cloud-synced folder,
 * e.g.  F:\  or  C:\Users\<you>\OneDrive\Backups . Files land in
 * <destination>\offpage-sole-copy-finals-20261115\<same relative path as in the repository>.
 *
 * Safety:
 *   - sources are only read; nothing in the repository is modified, moved, renamed or deleted
 *   - an existing destination file is never overwritten: if it is there it is verified instead
 *   - a file counts as backed up only if the copy's SHA-256 equals the manifest's
 *   - the destination must not be inside the repository
 * Result: <destination folder>\backup-status.json and .csv, plus a copy of the checksum file.
 * The manifest in the repository (sole-copy-finals.csv) is not edited by this tool.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '..');
const [mode, destArg] = process.argv.slice(2);
if (!['plan', 'copy', 'verify'].includes(mode) || !destArg) { console.error('usage: node media-backup/backup-sole-copies.mjs <plan|copy|verify> <destination folder>'); process.exit(2); }
const DEST_ROOT = path.resolve(destArg), DEST = path.join(DEST_ROOT, 'offpage-sole-copy-finals-20261115');
const rel = path.relative(REPO, DEST_ROOT);
if (!rel.startsWith('..') && !path.isAbsolute(rel)) { console.error('[backup] REFUSING: the destination is inside the repository.'); process.exit(2); }
if (!fs.existsSync(DEST_ROOT)) { console.error(`[backup] destination does not exist: ${DEST_ROOT}`); process.exit(2); }

const manifest = fs.readFileSync(path.join(HERE, 'sole-copy-finals.sha256'), 'utf8').trim().split(/\r?\n/).map((l) => { const m = l.match(/^([0-9a-f]{64}) \*(.+)$/); return { sha: m[1], rel: m[2] }; });
function sha256(file) { const h = crypto.createHash('sha256'), fd = fs.openSync(file, 'r'), buf = Buffer.alloc(1 << 22); let n; while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) h.update(buf.subarray(0, n)); fs.closeSync(fd); return h.digest('hex'); }
const sameDrive = path.parse(DEST_ROOT).root.toLowerCase() === path.parse(REPO).root.toLowerCase();
const total = manifest.reduce((s, f) => s + fs.statSync(path.join(REPO, f.rel)).size, 0);
console.log(`[backup] mode ${mode}; ${manifest.length} files, ${(total / 1e9).toFixed(2)} GB -> ${DEST}`);
if (sameDrive) console.log('[backup] NOTE: destination is on the same drive as the repository. That is only a real backup if the folder syncs to a cloud service.');
try { const s = fs.statfsSync(DEST_ROOT); const free = s.bavail * s.bsize; console.log(`[backup] free space at destination: ${(free / 1e9).toFixed(1)} GB`); if (mode === 'copy' && free < total * 1.05) { console.error('[backup] REFUSING: not enough free space.'); process.exit(2); } } catch { /* statfs not available */ }
if (mode === 'plan') { for (const f of manifest) console.log(`  ${fs.existsSync(path.join(DEST, f.rel)) ? 'exists (would verify)' : 'would copy          '}  ${f.rel}`); process.exit(0); }

const results = []; let ok = 0, failed = 0;
for (const [i, f] of manifest.entries()) {
  const src = path.join(REPO, f.rel), dst = path.join(DEST, f.rel); let status, detail = '';
  try {
    if (mode === 'copy' && !fs.existsSync(dst)) {
      if (sha256(src) !== f.sha) throw new Error('source no longer matches the manifest');
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst, fs.constants.COPYFILE_EXCL);          // never overwrites
      const st = fs.statSync(src); fs.utimesSync(dst, st.atime, st.mtime);
    }
    if (!fs.existsSync(dst)) { status = 'MISSING'; }
    else { const got = sha256(dst); status = got === f.sha ? 'VERIFIED' : 'MISMATCH'; if (status === 'MISMATCH') detail = `got ${got}`; }
  } catch (e) { status = 'ERROR'; detail = e.message; }
  status === 'VERIFIED' ? ok++ : failed++;
  results.push({ path: f.rel, sha256: f.sha, status, detail });
  console.log(`  [${String(i + 1).padStart(2)}/${manifest.length}] ${status.padEnd(8)} ${f.rel}${detail ? '  (' + detail + ')' : ''}`);
}
fs.mkdirSync(DEST, { recursive: true });
const report = { destination: DEST, checkedAt: new Date().toISOString(), files: manifest.length, verified: ok, notVerified: failed, complete: failed === 0, results };
fs.writeFileSync(path.join(DEST, 'backup-status.json'), JSON.stringify(report, null, 1));
fs.writeFileSync(path.join(DEST, 'backup-status.csv'), 'path,sha256,status,detail\n' + results.map((r) => [r.path, r.sha256, r.status, r.detail].join(',')).join('\n') + '\n');
if (!fs.existsSync(path.join(DEST, 'sole-copy-finals.sha256'))) fs.copyFileSync(path.join(HERE, 'sole-copy-finals.sha256'), path.join(DEST, 'sole-copy-finals.sha256'));
console.log(`[backup] verified ${ok} of ${manifest.length}; not verified ${failed}. ${failed === 0 ? 'BACKUP COMPLETE AND VERIFIED.' : 'BACKUP NOT COMPLETE.'}`);
process.exitCode = failed ? 1 : 0;
