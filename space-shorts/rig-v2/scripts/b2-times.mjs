// times + names of the Checkpoint B2 stills, from the frozen VO words + the config's own anchors
import fs from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadConfig } from '../../scripts/lib/common.mjs';
const C = loadConfig(join(ROOT, 'config', 'phone-02-upi.js'));
const T = JSON.parse(fs.readFileSync(join(ROOT, 'config', 'phone-02-upi.timing.json'), 'utf8'));
const B = T.beats; Object.defineProperty(B, '_lines', { value: T.lines });
const w = (beat, word) => T.lines.find((l) => l.beat === beat).words.find((x) => x.w.toLowerCase().replace(/[^a-z0-9]/g, '') === word.replace(/[^a-z0-9]/g, '')).start;
const world = C.world(B), npci = world.find((m) => m.module === 'npciSwitch');
const shots = [
  ['01_hook_frame1', 0],
  ['02_S4_tower', w('radio', 'hundred') + 0.2],
  ['03_S4_fibre_pulse', w('radio', 'fibre-optic') + 0.3],
  ['04_S6_npci_navy', npci.lockAt + 1.15],
  ['05_S7_debit', w('yourbank', 'takes') + 0.33],
  ['06_S8_credit', w('shopbank', 'add') + 0.45],
  ['07_S10_received_pop', B.soundbox.start + 0.6],
  ['08_S11_9000_per_second', w('scale', 'second.') + 0.25],
  ['09_S12_both_bars_full', w('history', 'half') + 0.2],
];
console.log(shots.map((s) => s[1].toFixed(2)).join(',') + ' ' + shots.map((s) => s[0]).join(','));
