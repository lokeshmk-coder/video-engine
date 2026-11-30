/**
 * Reel data files. Each reel is one JSON file in reels/; add a new one here to make it renderable.
 */
import shenzhen from '../reels/2026-11-19-shenzhen.json';

export type Line = { t: string; hl?: boolean | string[] };
export type Portrait = { key: string; country: string; name: string; source: string; sha256: string; crop: number[]; tone: { contrast: number; gamma: number } };
export type ReelData = typeof shenzhen;

export const REELS: Record<string, ReelData> = {
  [shenzhen.id]: shenzhen,
};

export const reelOf = (id: string): ReelData => {
  const r = REELS[id];
  if (!r) throw new Error(`unknown reel "${id}" (known: ${Object.keys(REELS).join(', ')})`);
  return r;
};
