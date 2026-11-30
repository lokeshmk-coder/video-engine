// prints "t1,t2,...  n1,n2,..." = midpoints of scenes S1-S13 (frozen timing if present, else estimated)
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadConfig } from '../../scripts/lib/common.mjs';
const id = process.argv[2] || 'phone-02-upi';
const C = loadConfig(join(ROOT, 'config', `${id}.js`));
const tf = join(ROOT, 'config', `${id}.timing.json`);
const T = fs.existsSync(tf) ? JSON.parse(fs.readFileSync(tf, 'utf8')) : C.estimatedTiming;
const B = T.beats;
const S = [['S01_stall-hook', 0, B.hook.end], ['S02_qr', B.qr.start, B.qr.end], ['S03_pin', B.pin.start, B.pin.end], ['S04_radio-fibre', B.radio.start, B.radio.end],
  ['S05_app-bank', B.appbank.start, B.appbank.end], ['S06_npci-switch', B.lookup.start, B.lookup.end], ['S07_your-bank', B.yourbank.start, B.yourbank.end],
  ['S08_shop-bank', B.shopbank.start, B.shopbank.end], ['S09_return', B.back.start, B.back.end], ['S10_soundbox', B.soundbox.start, B.total.end],
  ['S11_scale', B.scale.start, B.scale.end], ['S12_history', B.history.start, B.history.end], ['S13_signature', B.signature.start, T.duration]];
const extra = process.argv.includes('--extra') ? process.argv[process.argv.indexOf('--extra') + 1].split(',') : [];
console.log(S.map(([, a, b]) => ((a + b) / 2).toFixed(2)).join(',') + ' ' + S.map(([n]) => n).join(','));
