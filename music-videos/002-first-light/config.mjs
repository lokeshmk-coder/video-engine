/*
 * "First Light" — the ONE file to tweak. Everything the film does is read
 * from here (by the browser renderer and by every script) through
 * js/timing.mjs, which turns bars into seconds and frames.
 *
 * Units: positions are in BARS (0-based, 1 bar = 4 beats = 3.333 s at 72 BPM)
 * unless a key says otherwise; durations of fades are in BEATS. After an
 * edit:   node scripts/plates.mjs   (only if `shots` changed — cached per shot)
 *         node scripts/capture.mjs --scale 0.5 && node scripts/mux.mjs --preview
 * The full render (capture.mjs without --scale) notices the config changed
 * and re-renders from scratch; an interrupted render resumes where it stopped.
 */
export default {
  track: {
    // title, engine version, preset and seed are NOT typed here: they are read
    // from the music engine's own render record (below) into {title} {engine}
    // {preset} {seed}; the artist comes from ../artist.mjs ({artist_name} {artist_handle})
    metadata: 'music/first-light.wav.metadata.json',
    key: 'D minor', bpm: 72, beatsPerBar: 4,
    audioSeconds: 109.974, musicEnds: 106.667,        // rest is reverb tail
  },

  fps: 30,

  // [label, startBar, bars, roman numerals (one per bar)]
  sections: [
    ['Intro', 0, 4, 'i VI III VII'],
    ['A', 4, 8, 'i VI III VII i VI iv V'],
    ['B', 12, 8, 'VI III VII i VI III iv V'],
    ['Climax', 20, 8, 'i VI III VII i VI iv V'],
    ['Outro', 28, 4, 'i VI iv i'],                    // the Outro label runs on through the reverb tail
  ],
  chordNames: { i: 'Dm', III: 'F', iv: 'Gm', V: 'A', VI: 'Bb', VII: 'C' },

  // ---- picture ---------------------------------------------------------------
  // Each shot covers [bar, bar+bars). Cuts sit exactly on bar lines; the
  // dissolve INTO a shot lasts `xfade` beats and is centred on its first bar
  // line (so ~half a beat either side). clip = footage/footage.json key;
  // in = source second at the shot's bar line; speed = source seconds per
  // film second (0.5 = half-speed, frame-blended). Motion: zoom [from,to]
  // (1 = whole plate, plates carry 10% margin) and pan [x,y] from→to in
  // fractions of the free margin (-1…1; y<0 = camera drifts up).
  shots: [
    // Intro — night → blue hour, slow push-in, no hard cuts
    { id: 'I1', bar: 0, bars: 2, clip: 'pexels:27442169', in: 0.25, speed: 0.62, zoom: [1.0, 1.06], pan: [[0, 0.1], [0, 0.25]] },
    { id: 'I2', bar: 2, bars: 2, clip: 'pexels:35997189', in: 6, speed: 1, zoom: [1.02, 1.08], pan: [[0, 0], [0, 0.1]] },
    // A — pre-dawn glow over mist
    { id: 'A1', bar: 4, bars: 3, clip: 'pexels:32171945', in: 4, speed: 1.4, zoom: [1.0, 1.05], pan: [[0, 0], [0, 0]] },
    { id: 'A2', bar: 7, bars: 3, clip: 'pexels:30541076', in: 0.5, speed: 0.92, zoom: [1.0, 1.05], pan: [[-0.2, 0], [0, 0]] },
    { id: 'A3', bar: 10, bars: 2, clip: 'pexels:29615833', in: 3, speed: 1.4, zoom: [1.03, 1.07], pan: [[0, 0.2], [0, 0]] },
    // B — clouds catching orange light, birds; 2-bar cutting
    { id: 'B1', bar: 12, bars: 2, clip: 'pexels:13288990', in: 0.5, speed: 1, zoom: [1.0, 1.05], pan: [[0.3, 0], [-0.1, 0]] },
    { id: 'B2', bar: 14, bars: 2, clip: 'pexels:34023407', in: 0.6, speed: 0.75, zoom: [1.0, 1.04], pan: [[0, 0], [0, -0.2]] },
    { id: 'B3', bar: 16, bars: 2, clip: 'pexels:15877986', in: 5.5, speed: 1, zoom: [1.04, 1.0], pan: [[0, 0], [0, 0]], cropStrength: 1 },
    { id: 'B4', bar: 18, bars: 2, clip: 'pexels:3868973', in: 0.5, speed: 1, zoom: [1.0, 1.06], pan: [[0, 0.3], [0, 0.5]] },
    // Climax — the sun breaks the horizon on the climax downbeat; brightest, gentle upward drift
    { id: 'C1', bar: 20, bars: 2, clip: 'pexels:15160201', in: 30.5, speed: 1.8, zoom: [1.06, 1.1], pan: [[0, 0.5], [0, -0.1]] },
    { id: 'C2', bar: 22, bars: 2, clip: 'pixabay:30850', in: 19.4, speed: 1.4, zoom: [1.06, 1.1], pan: [[0, 0.5], [0, -0.3]] },
    { id: 'C3', bar: 24, bars: 2, clip: 'pexels:27773030', in: 41.5, speed: 1.2, zoom: [1.04, 1.08], pan: [[0, 0.4], [0, -0.3]] },
    { id: 'C4', bar: 26, bars: 2, clip: 'pexels:28972726', in: 1.5, speed: 1, zoom: [1.06, 1.1], pan: [[0, 0.5], [0, -0.4]] },
    // Outro — calm golden morning, motion slows; O2 runs on under the end card
    { id: 'O1', bar: 28, bars: 2, clip: 'pexels:30541076', in: 14.6, speed: 0.95, zoom: [1.03, 1.05], pan: [[0, 0], [0, 0]] },
    { id: 'O2', bar: 30, bars: 3.3, clip: 'pexels:31345816', in: 24, speed: 0.6, zoom: [1.02, 1.04], pan: [[0, 0], [0, 0]] },
  ],
  xfadeBeats: 1,                                       // default dissolve; per shot: { xfade: 0.5 }

  // Colour grade keyframes, applied at the START of each section and eased
  // across `gradeBlendBars` bars. exposure/contrast/saturation are CSS-filter
  // multipliers; bloom scales the reactive bloom (Climax = light rays/glow);
  // tint = colour soft-lit over the frame at `amount`; lift =
  // colour screened into the shadows at `amount`.
  gradeBlendBars: 1,
  grades: {
    Intro: { exposure: 0.86, contrast: 1.06, saturation: 0.85, tint: ['#2a4a8c', 0.30], lift: ['#0a1430', 0.08], bloom: 0.5 },
    A: { exposure: 0.95, contrast: 1.05, saturation: 0.95, tint: ['#7a6a8c', 0.14], lift: ['#140e24', 0.05], bloom: 0.8 },
    B: { exposure: 1.0, contrast: 1.06, saturation: 1.04, tint: ['#e09050', 0.12], lift: ['#1c0e08', 0.04], bloom: 1 },
    Climax: { exposure: 1.06, contrast: 1.08, saturation: 1.1, tint: ['#ffb060', 0.20], lift: ['#301808', 0.05], bloom: 1.5 },
    Outro: { exposure: 1.02, contrast: 1.02, saturation: 1.0, tint: ['#f0c070', 0.16], lift: ['#24140a', 0.04], bloom: 1.1 },
  },

  // ---- audio-reactive layer (features from scripts/analyze-audio.mjs) -----------
  audio: {
    rms: { windowMs: 100, attackMs: 120, releaseMs: 600 },               // envelope smoothing
    onsets: { maxHz: 150, thresholdK: 2.2, minGapMs: 280 },               // low-band onset picker
    pitch: { minHz: 250, maxHz: 2500, smoothFrames: 5 },                  // flute-register tracker
  },
  reactive: {
    brightness: 0.07,          // + exposure at full envelope (env is 0…1 over the track)
    bloom: { base: 0.10, env: 0.22, threshold: 0.62, radius: 0.012 },    // radius as fraction of frame width
    vignette: { base: 0.42, env: -0.18 },                                 // loud = more open
    pulse: {                   // low-frequency hits (timpani) → brightness + scale pulse
      decayMs: 300, brightness: 0.09, scale: 0.015, bloom: 0.12,
      strengthGain: 3,         // onset strength × this, capped at 1 (the climax downbeat hit is ~1.5 raw)
      sectionGain: { Intro: 0, A: 0.25, B: 0.45, Climax: 1, Outro: 0.2 },
    },
  },

  // ---- melody line ---------------------------------------------------------
  // OFF: on the full mix the 250–2500 Hz tracker practically never loses
  // confidence, so the line read as a permanent fixture rather than a
  // melody. Code kept; set true to bring it back.
  pitchLine: {
    enabled: false,
    sections: ['A', 'B', 'Climax'], fadeBars: 1,           // fades in/out across a bar at the edges
    historySec: 4.5,                                      // trail length
    minConfidence: 0.35, fullConfidence: 0.6,             // below min → invisible; ramps to full
    minRunSec: 0.3, smoothSec: 0.1,                       // drop confident runs shorter than this; glide between notes
    hzRange: [280, 1200],                                 // mapped bottom→top of the band
    landscape: { x: [0.3, 0.7], y: 0.80, height: 0.07 },  // fractions of frame (y = the band's baseline)
    vertical: { x: [0.12, 0.88], y: 0.66, height: 0.05 },
    color: '#ffe6c4', width: 2, glow: 7, opacity: 0.5,
  },

  // ---- type ------------------------------------------------------------------
  type: {
    font: 'Inter',
    color: '#ffffff',
    // readability on bright footage: a soft dark text shadow + an optional
    // faint, blurred translucent backing. Sizes are fractions of 1080 px; pad in em.
    readable: {
      shadow: { alpha: 0.6, blur: 0.007, offsetY: 0.0012 },
      backing: { alpha: 0.24, padX: 0.75, padY: 0.55, blur: 0.006, radius: 0.4 },
    },
    title: { text: '{title}', from: 0, to: 5, fadeIn: 1.4, fadeOut: 1.4, opacity: 0.88, size: 0.042, sizeVert: 0.056, tracking: 0.32, weight: 300, backing: false },
    label: { opacity: 0.85, size: 0.0155, sizeVert: 0.025, weight: 400, tracking: 0.06, separator: ' · ', backing: true },
    endCard: {
      fromBar: 32, xfadeBeats: 1.5,                      // dissolves in on the bar after the music's last chord
      lines: ['{title} — composed by {artist_name}', 'made with musical v{engine} · preset {preset} · seed {seed}', '{artist_handle}'],
      sizes: [0.03, 0.014, 0.012], opacities: [0.92, 0.8, 0.65], weights: [300, 400, 400], tracking: [0.04, 0.08, 0.1],
      gaps: [0, 2.4, 2.6],                                // baseline of each line below the previous one, in that line's em
      backing: false,                                     // shadow only: the card already sits on a dimmed, blurred plate (true = one faint panel)
      bgBlur: 0.012, bgDim: 0.62,                         // the outro shot, blurred + dimmed, behind the card
    },
  },

  // ---- outputs ---------------------------------------------------------------
  outputs: {
    full: { width: 1920, height: 1080, from: 0, to: null },                // to null = whole track
    short: {
      width: 1080, height: 1920, from: 56.667, to: 96.667,                 // last 3 bars of B → climax → first Outro bar
      audioFade: 1.0, videoFade: 1.0,
      titleSec: 3,                                                         // title at the top for the first 3 s
      label: { x: 0.065, y: 0.775 },                                       // clear of the Shorts UI
      title: { y: 0.15 },
    },
  },
  landscapeLayout: { label: { x: 0.035, y: 0.94 }, title: { y: 0.5 } },
  plates: { margin: 1.1, jpegQ: 3 },
  smartCrop: { strength: 0.75, smoothSec: 1.5 },    // vertical: 0 = plain centre, 1 = follow the light fully (per shot: cropStrength)
};
