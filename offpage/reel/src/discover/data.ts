/** DISCOVER explainer data files (reels/<id>.json with "mode": "explainer"). */
import d001 from '../../reels/discover-001-internet-down.json';
import n002 from '../../reels/now-002-shenzhen-agreement.json';
import d002 from '../../reels/discover-002-why-do-we-dream.json';
import n003 from '../../reels/now-003-world-in-five-001.json';
import n004 from '../../reels/now-004-ai-borrowed-money.json';
import n004r2 from '../../reels/now-004-ai-borrowed-money-r2.json';
import w001 from '../../reels/weekly-001-reel.json';
import db001 from '../../reels/now-daily-brief-001.json';
import { registerN2 } from '../now/n2';
import { registerN3 } from '../now/n3';
import { registerN4 } from '../now/n4';
import { registerD2 } from './d2';
import { registerW1 } from '../weekly/w1';
import { registerDB1 } from '../now/db1';

registerN2(n002);   // OFFPAGE NOW 002 uses the explainer composition with its own scene set
registerD2();       // OFFPAGE DISCOVER 002: scene set "d2."
registerN3();       // THE WORLD IN FIVE 001: scene set "n3."
registerN4(n004);   // OFFPAGE NOW 004: scene set "n4."
registerN4(n004r2); // NOW 004 revision 2 (same scenes and source line; no spoken sign-off)
registerW1();       // OFFPAGE WEEKLY 001: scene set "w1." (charts: bar, gauge, grid, ledger)
registerDB1();      // OFFPAGE NOW DAILY BRIEF 001: scene set "db1."

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const EXPLAINERS: Record<string, any> = { [d001.id]: d001, [n002.id]: n002, [d002.id]: d002, [n003.id]: n003, [n004.id]: n004, [n004r2.id]: n004r2, [w001.id]: w001, [db001.id]: db001 };
export const explainerOf = (id: string) => {
  const d = EXPLAINERS[id];
  if (!d) throw new Error(`unknown explainer "${id}" (known: ${Object.keys(EXPLAINERS).join(', ')})`);
  return d;
};
