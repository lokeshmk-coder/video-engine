/*
 * SERIES TEMPLATE — "Evolution's Leftovers" (6 episodes).
 *
 * Single source of truth for everything every episode shares unchanged:
 * palette, badge, end signature, caption band. Episodes set only
 * their own `episode` number + content; they never restate these values.
 *
 * Loaded twice:
 *   - in the page (index.html) -> SR.Series.leftovers, read by
 *     rig/series-badge.js, rig/series-signature.js and episode components
 *   - in Node via vm with a stub `window` (e.g. scripts/music-bed.mjs, which
 *     reads `music` and refuses while it is disabled)
 * so it must stay plain data (no DOM/THREE access at load time).
 */
(function (global) {
  const SR = (global.SR = global.SR || {});
  SR.Series = SR.Series || {};

  // A 1080x1920 layout layer scaled to the actual stage width, so series
  // overlays can be authored in frame px and still sit right in a
  // `--scale 0.5` capture. Browser-only (never called at load time).
  SR.Series.frameLayer = function frameLayer(mountEl, z) {
    const el = document.createElement('div');
    const k = (mountEl.clientWidth || 1080) / 1080;
    Object.assign(el.style, {
      position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px',
      transform: `scale(${k})`, transformOrigin: '0 0', pointerEvents: 'none',
      zIndex: String(z == null ? 8 : z), overflow: 'hidden',
    });
    mountEl.appendChild(el);
    return el;
  };

  SR.Series.leftovers = {
    name: "Evolution's Leftovers",

    // ---- palette: ONE accent for highlights, labels, glows, rays ----
    palette: {
      accent: '#FF6B2C',         // warm coral-orange: reads as "light" on dark, visible on #F2F2F2
      accentGlow: 'rgba(255,107,44,0.55)',
      ink: '#111111',            // text/symbols on light backgrounds
      paper: '#F2F2F2',          // flat light card background (test cards)
      night: '#0B0F14',          // dark scene background (3D / diagrams)
      dim: '#8A94A3',            // secondary labels on dark
      white: '#FFFFFF',
    },

    // ---- badge: "LEFTOVER #N", top-left, whole video ----
    badge: {
      text: (n) => `LEFTOVER #${n}`,
      left: 56, top: 150,        // px in the 1080x1920 frame (clear of the Shorts top bar)
      fontSize: 30,
      padX: 20, padY: 9,
      fill: 'rgba(11,15,20,0.62)',
      textColor: '#FFFFFF',
    },

    // ---- end signature: SERIES RULE — the card starts ON the VO signature
    // line ("Your body is full of leftovers. ..."), not a fixed final N
    // seconds, so the on-screen line lands as it is spoken; it runs to the
    // end of the video. Same motion every episode (rig/series-signature.js).
    // Episodes pass `beats: B`; the card resolves its own start from
    // beats[signature.beat].start. (Ep01: 39.58 s, ~4.3 s on screen.)
    signature: {
      text: 'Your body is full of leftovers.',
      beat: 'signature',         // the vo.lines beat name every episode uses for the signature line
    },

    // ---- captions: series band, clear of the bottom ~22% Shorts UI ----
    captions: { size: 50, bottom: '25%' },

    // ---- music: NONE for the whole series (decided 2026-10-13) — VO + SFX
    // only, mixed to the channel's -17.6 LUFS. scripts/music-bed.mjs stays in
    // the repo unused and refuses to run while this is disabled.
    music: { enabled: false },
    loudness: { targetLufs: -17.6 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
