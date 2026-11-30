/**
 * Loads the OFFPAGE paper kit and outro module (unchanged, from offpage/paper/js) and the brand
 * layer (offpage/brand), plus the fonts and images a reel needs. Everything is loaded once per
 * render tab; drawing is then a pure function of time (see draw.ts).
 */
import { staticFile } from 'remotion';
import * as BRAND from '../../brand/brand.mjs';
import * as BUMPER_CONFIG from '../../brand/bumpers.mjs';
import '../../paper/js/paperkit.js';
import '../../paper/js/bumpers.js';
import type { ReelData } from './reels';

export const K = window.PAPER;
K.init(BRAND);
window.OFFPAGE_BUMPER_CONFIG = BUMPER_CONFIG;
export { BRAND, BUMPER_CONFIG };

const FONTS: [family: string, file: string, descriptors: FontFaceDescriptors][] = [
  ['Space Grotesk', 'fonts/SpaceGrotesk.ttf', { weight: '300 700' }],
  ['Barlow Condensed', 'fonts/BarlowCondensed-ExtraBold.ttf', { weight: '800' }],
  ['Inter', 'fonts/Inter.ttf', { weight: '100 900' }],
  ['IBM Plex Mono', 'fonts/IBMPlexMono-Regular.ttf', { weight: '400' }],
  ['IBM Plex Mono', 'fonts/IBMPlexMono-Medium.ttf', { weight: '500' }],
  ['IBM Plex Mono', 'fonts/IBMPlexMono-SemiBold.ttf', { weight: '600' }],
  ['Playfair Display', 'fonts/PlayfairDisplay.ttf', { weight: '400 900', style: 'normal' }],
  ['Playfair Display', 'fonts/PlayfairDisplay-Italic.ttf', { weight: '400 900', style: 'italic' }],
];
/** Faces actually used; each must be available before the first frame is drawn. */
const FACES = ['italic 700 40px "Playfair Display"', '700 40px "Space Grotesk"', '500 40px "Space Grotesk"', '800 40px "Barlow Condensed"', '400 40px "Inter"', '600 40px "Inter"', '500 30px "IBM Plex Mono"'];

const image = (src: string) => new Promise<HTMLImageElement>((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => no(new Error(`image failed to load: ${src}`));
  i.src = src;
});

export type Assets = { wordmark: HTMLImageElement; wordmarkReverse: HTMLImageElement; portraits: Record<string, HTMLCanvasElement>; images: Record<string, HTMLImageElement> };

let pending: Promise<Assets> | null = null;
export function loadAssets(reel: Pick<ReelData, 'portraits'>): Promise<Assets> {
  if (pending) return pending;
  pending = (async () => {
    for (const [family, file, d] of FONTS) {
      const face = new FontFace(family, `url(${staticFile(file)})`, d);
      await face.load();
      (document.fonts as unknown as { add(f: FontFace): void }).add(face);   // FontFaceSet.add is missing from TS 5.5 DOM types
    }
    await Promise.all(FACES.map((f) => document.fonts.load(f, 'AZaz09.:')));
    const missing = FACES.filter((f) => !document.fonts.check(f));
    if (missing.length) throw new Error(`brand fonts not loaded: ${missing.join('; ')} (run npm run assets)`);
    const [wordmark, wordmarkReverse] = await Promise.all([image(staticFile('logo/offpage-wordmark.svg')), image(staticFile('logo/offpage-wordmark-reverse.svg'))]);
    // portraits: monochrome ink-to-ivory duotone with a 45-degree dot screen, made once
    const portraits: Record<string, HTMLCanvasElement> = {};
    for (const [i, p] of reel.portraits.entries()) {
      const img = await image(staticFile(`photos/${p.key}.png`));
      const c = document.createElement('canvas');
      // optional per plate (NOW 004 full-bleed photos): canvas width and dot size; portraits keep 560 px / 5
      const pw = (p as { canvasWidth?: number }).canvasWidth ?? 560, ht = (p as { halftone?: number }).halftone ?? 5;
      c.width = pw; c.height = Math.round(pw * img.height / img.width);
      const x = c.getContext('2d')!;
      x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, c.width, c.height);
      portraits[p.key] = K.duotone(c, { contrast: p.tone.contrast, gamma: p.tone.gamma, grain: 0.06, halftone: ht, seed: 11 + i });
    }
    // optional extra images a reel declares (OFFPAGE WEEKLY: the kit's series badge), loaded as-is
    const images: Record<string, HTMLImageElement> = {};
    for (const im of ((reel as { images?: { key: string; src: string }[] }).images ?? [])) images[im.key] = await image(staticFile(im.src));
    return { wordmark, wordmarkReverse, portraits, images };
  })();
  return pending;
}
