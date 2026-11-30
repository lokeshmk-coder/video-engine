/*
 * FINAL safe-area specification for the identity kit (v1.2).
 * brand/formats.mjs is a source file and is not modified; its 9:16 zones are adopted unchanged,
 * and its provisional 1:1 / 16:9 margins are confirmed here. At the apply stage, copy these values
 * into formats.mjs (and drop `provisional`).
 *
 * `text`    = everything that must be read: type, logos, badges, labels, highlight blocks.
 * `crops`   = how platforms crop the frame in other places. Key content (logo, badge, headline) must also sit inside these.
 * `exclude` = platform UI that covers part of the text area.
 * Imagery, grounds and torn-paper decoration may bleed to the edge.
 */
import { FORMATS } from '../../formats.mjs';
const F9 = FORMATS['9x16'].safe;

export const SAFE = {
  reel: {
    size: [1080, 1920], use: 'Reels / Shorts covers and frames (9:16)',
    text: { x0: 64, y0: 300, x1: 1016, y1: F9.bottom },
    exclude: [{ x0: F9.railX, y0: F9.railY, x1: 1080, y1: F9.bottom, why: 'action rail (brand/formats.mjs)' }],
    crops: [{ name: 'Profile grid 3:4', x0: 0, y0: 240, x1: 1080, y1: 1680 }, { name: 'Feed preview 4:5', x0: 0, y0: 285, x1: 1080, y1: 1635 }],
    notes: `Top ${F9.top} px and bottom 22 % (from y ${F9.bottom}) carry platform UI (brand/formats.mjs). The profile grid shows the centre 3:4 (y 240–1680); some feed surfaces show the centre 4:5 (y 285–1635). Key content therefore sits in y 300–${F9.bottom}.`,
  },
  story: {
    size: [1080, 1920], use: 'Instagram Stories (9:16)',
    text: { x0: 64, y0: 250, x1: 1016, y1: 1670 }, exclude: [], crops: [],
    notes: 'The profile row covers about the top 250 px and the reply bar about the bottom 250 px.',
  },
  feed45: {
    size: [1080, 1350], use: 'Feed post / carousel 4:5 (recommended feed format)',
    text: { x0: 64, y0: 64, x1: 1016, y1: 1286 }, exclude: [],
    crops: [{ name: 'Profile grid 3:4', x0: 34, y0: 0, x1: 1046, y1: 1350 }],
    notes: 'The profile grid trims 34 px from each side. A 64 px margin clears it.',
  },
  feed34: {
    size: [1080, 1440], use: 'Feed post / carousel 3:4 (matches the profile grid)',
    text: { x0: 64, y0: 64, x1: 1016, y1: 1376 }, exclude: [], crops: [],
    notes: 'Shown uncropped in the profile grid.',
  },
  feed11: {
    size: [1080, 1080], use: 'Feed post / carousel 1:1',
    text: { x0: 60, y0: 60, x1: 1020, y1: 1020 }, exclude: [],
    crops: [{ name: 'Profile grid 3:4', x0: 135, y0: 0, x1: 945, y1: 1080, coverOnly: true }],
    notes: 'Confirms the formats.mjs 60 px margin. The profile grid crops a square post to its centre 810 px (x 135–945), so on a carousel COVER the logo, badge and headline sit inside x 135–945. Slides after the first are never shown in the grid.',
  },
  video: {
    size: [1920, 1080], use: 'Video 16:9 (OFFPAGE FILES, YouTube)',
    text: { x0: 96, y0: 54, x1: 1824, y1: 1026 },
    exclude: [{ x0: 0, y0: 880, x1: 1920, y1: 1080, why: 'caption zone (brand/formats.mjs caption top 880): no graphics during captioned speech' }],
    crops: [],
    notes: 'Confirms the formats.mjs graphics-safe area (5 % each side). Lower thirds and labels stay above y 880 so platform captions never cover them.',
  },
  thumb: {
    size: [1280, 720], use: 'YouTube thumbnail',
    text: { x0: 56, y0: 36, x1: 1224, y1: 684 },
    exclude: [{ x0: 1100, y0: 640, x1: 1280, y1: 720, why: 'duration badge' }],
    crops: [], notes: 'YouTube overlays the duration at bottom right. Keep text out of the last 180 × 80 px.',
  },
  og: {
    size: [1200, 630], use: 'Website Open Graph / share image',
    text: { x0: 60, y0: 40, x1: 1140, y1: 590 }, exclude: [],
    crops: [{ name: 'X / Twitter 2:1', x0: 0, y0: 15, x1: 1200, y1: 615 }, { name: 'Messaging square', x0: 285, y0: 0, x1: 915, y1: 630, logoOnly: true }],
    notes: 'Large cards show 1.91:1 or 2:1 (y 15–615). Some messaging apps show a centred square (x 285–915), so the site card keeps its logo inside it.',
  },
};
