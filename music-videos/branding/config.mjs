/*
 * "The Ghost Composer" channel branding: the ONE file to tweak. All colours
 * and text for every asset live here; scripts/draw.js only reads them.
 * After an edit:   node scripts/render.mjs     (≈10 s, rewrites every output)
 *
 * Palette = the First Light grades (night → blue hour → dawn), so the channel
 * art and the videos read as one family. The name and handle come from the
 * shared ../artist.mjs (also used by every video's end card).
 */
import artist from '../artist.mjs';

export default {
  channel: {
    name: artist.artist_name,
    handle: artist.artist_handle,
    tagline: 'Music written in code',
  },

  font: 'Inter',                       // ../002-first-light/assets/fonts/Inter-Var.ttf (SIL OFL 1.1)

  colors: {
    night: '#04081a',                  // top of the sky / deepest background
    navy: '#0b1530',                   // profile background
    navyLift: '#16244a',               // the soft centre of the profile background
    blueHour: '#2a4a8c',               // First Light Intro tint
    mauve: '#6a5a86',                  // First Light A tint
    rose: '#c4706a',
    ember: '#e09050',                  // First Light B tint
    dawn: '#ffb060',                   // First Light Climax tint
    gold: '#f0c070',                   // First Light Outro tint
    glow: '#ffe6c4',                   // the melody line colour in the video
    lineTop: '#bcd2ff',                // ghost stroke: cool at the head …
    lineBottom: '#ffd29a',             // … warm at the hem (night → dawn)
    ground: '#0a0712',                 // below the banner horizon
    text: '#ffffff',
  },

  // 800×800, must survive a 98×98 circle crop: thick stroke, no text.
  profile: {
    size: 800,
    stroke: 0.045,                     // line width as a fraction of the size
    eye: { rx: 0.042, ry: 0.031, tilt: -22, dx: 0.075, y: 0.43 },  // tilted like note heads
    fillAlpha: 0.10,                   // faint body fill so the silhouette holds when tiny
    dawnGlow: 0.32,                    // warm glow rising behind the hem
  },

  // 150×150 transparent: the same mark, single colour, heavier line.
  watermark: { size: 150, stroke: 0.06, color: '#ffffff', opacity: 0.92, shadow: 0.35 },   // shadow = dark halo so it reads on bright frames

  banner: {
    width: 2048, height: 1152,
    safe: { width: 1235, height: 338 },                 // centred; text must sit inside
    horizon: 0.735,                                      // fraction of height
    stars: { count: 190, seed: 7, maxY: 0.58 },
    // two faint score staves that bow away from the text block
    // (y at the left/right edges and at the centre, in px)
    staves: [
      { yEdge: 520, yMid: 300, spacing: 12, alpha: 0.16, melodyAlpha: 0.55,
        melody: [2, 4, 3, 6, 5, 7, 8, 6, 5, 3, 4, 2, 1, 3, 5, 4, 6, 8, 7, 5] },
      { yEdge: 640, yMid: 782, spacing: 12, alpha: 0.12, melodyAlpha: 0.38,
        melody: [5, 4, 2, 3, 1, 2, 4, 6, 5, 3, 2, 4, 3, 5, 7, 6, 4, 3, 5, 4] },
    ],
    name: { size: 112, weight: 300, tracking: 0.06, y: 0.47, maxWidth: 0.9 },   // y and maxWidth relative to the safe area
    tagline: { size: 34, weight: 400, tracking: 0.22, y: 0.80, opacity: 0.85 },
    // below the horizon (seen on TVs, which show the full 2048×1152): a faint
    // reflection of the horizon glow + soft low mist bands, kept dark so the
    // safe-area text stays the brightest thing on screen
    mist: { glow: 0.22, glowSquash: 0.34, bands: 8, alpha: 0.17, blur: 30, seed: 11, maxLuma: 60 },
  },

  thumbnail: {
    width: 1280, height: 720, jpegQuality: 0.92,
    video: '../002-first-light/out/002-first-light.mp4',  // the stock-footage render
    // which frame: `at` = a fixed film time (s); null = the brightest frame
    // (mean luma) of the mp4 inside `search`. Either way the frame itself is
    // re-rendered CLEAN (no label, end card or line) by
    // ../002-first-light/scripts/capture.mjs --clean.
    at: 0,                                                 // the film's first shot: stars over the ridge
    search: { from: 75, to: 85 },                          // (used when at = null: the climax sunburst, 79.40 s)
    // crop of the 1920×1080 frame (16:9). Full frame for the first shot; the
    // sunburst version used { x: 170, y: 0, width: 1700 } to tighten on the sun.
    crop: { x: 0, y: 0, width: 1920 },
    title: { text: 'FIRST LIGHT', size: 168, weight: 800, tracking: 0.04, maxWidth: 0.9, baseline: 0.80 },
    subtitle: { text: `by ${artist.artist_name}`, size: 40, weight: 500, tracking: 0.2, baseline: 0.905, opacity: 0.95 },
    scrim: { from: 0.42, alpha: 0.78 },                    // dark gradient behind the type
  },

  // 1080×1920 cover for the 9:16 Short: a clean vertical frame of the Short
  // (rendered by ../002-first-light/scripts/capture.mjs --layout vert --clean).
  // In the Short it is at at − 56.667 s (77.0 → 0:20). Type sits above the
  // bottom quarter, where the Shorts shelf overlays the video title.
  shortThumbnail: {
    width: 1080, height: 1920, jpegQuality: 0.92,
    at: 77.0,                                              // film time: the sunburst over the sea of fog
    crop: { x: 0, y: 0, width: 1080 },
    title: { text: 'FIRST LIGHT', size: 150, weight: 800, tracking: 0.04, maxWidth: 0.88, baseline: 0.70 },
    subtitle: { text: `by ${artist.artist_name}`, size: 46, weight: 500, tracking: 0.16, baseline: 0.752, opacity: 0.95 },
    scrim: { from: 0.42, alpha: 0.72 },
  },
};
