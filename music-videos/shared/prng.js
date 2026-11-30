/*
 * Deterministic PRNG (mulberry32), vendored UNCHANGED (below this header)
 * from space-shorts/rig/prng.js when music-videos/ became its own project
 * (2026-10-03). 001-coffee-at-2am depends on it; its verify.mjs proves the
 * frames are still byte-identical. Never call Math.random() inside a film.
 */
(function (global) {
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // convenience: seeded gaussian-ish and range helpers
  function makeRng(seed) {
    const r = mulberry32(seed);
    return {
      next: r,
      range: (lo, hi) => lo + (hi - lo) * r(),
      int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * r()),
      sign: () => (r() < 0.5 ? -1 : 1),
      onSphere: () => {
        // uniform point on unit sphere
        const u = r() * 2 - 1;
        const theta = r() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        return { x: s * Math.cos(theta), y: u, z: s * Math.sin(theta) };
      },
    };
  }
  global.SR = global.SR || {};
  global.SR.mulberry32 = mulberry32;
  global.SR.makeRng = makeRng;
})(window);
