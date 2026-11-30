// prints "t_hook,t_s6,t_s7 names" for the three look-dev stills, from the config's own anchors
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadConfig } from '../../scripts/lib/common.mjs';
const id = 'phone-02-upi';
const C = loadConfig(join(ROOT, 'config', `${id}.js`));
const tf = join(ROOT, 'config', `${id}.timing.json`);
const T = fs.existsSync(tf) ? JSON.parse(fs.readFileSync(tf, 'utf8')) : C.estimatedTiming;
const B = T.beats; Object.defineProperty(B, '_lines', { value: T.lines || [] });
const w = C.world(B);
const npci = w.find((m) => m.module === 'npciSwitch'), vault = w.find((m) => m.module === 'vault' && !m.id);
console.log([0, npci.lockAt + 1.15, vault.debitAt + 0.33].map((x) => x.toFixed(2)).join(',') + ' a_hook_frame1,b_s6_npci_lockon,c_s7_vault_debit');
