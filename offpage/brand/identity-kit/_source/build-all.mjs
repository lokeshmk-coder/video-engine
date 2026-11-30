/*
 * Rebuild the whole identity kit and run every check, in order. Run from offpage/:
 *   node brand/identity-kit/_source/build-all.mjs [path to a SHA-256 snapshot of brand/ for the source-integrity check]
 * Steps: render (SVG→PNG, favicon.ico) → tests (size sweep, avatars, layout, contrast data) → display tests
 *        → board + guidelines + USAGE-GUIDE.md → inventory → QC report.
 * Writes only inside brand/identity-kit/.
 */
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const SRC = dirname(fileURLToPath(import.meta.url)), KIT = join(SRC, '..');
const snapshot = process.argv[2] || join(SRC, 'source-snapshot.sha256');
const run = (cmd, args, cwd) => {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: false });
  if (r.status !== 0) { console.error(`step failed: ${cmd} ${args.join(' ')}`); process.exit(r.status || 1); }
};
run(process.execPath, [join(SRC, 'render.mjs')], KIT);
run(process.execPath, [join(SRC, 'build-tests.mjs')], KIT);
run('python', ['-I', join(SRC, 'display_tests.py')], KIT);
run(process.execPath, [join(SRC, 'build-docs.mjs')], KIT);
run('python', ['-I', join(SRC, 'inventory.py')], KIT);
if (fs.existsSync(snapshot)) run('python', ['-I', join(SRC, 'qc.py'), KIT, snapshot], KIT);
else console.log(`\n(no source snapshot at ${snapshot}: QC skipped. Create one with sha256sum over brand/ before editing.)`);
