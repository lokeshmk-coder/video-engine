/*
 * Rig v2 shared math. Everything downstream of a frame is a pure function
 * of the master time t (same rule as the r128 rig): no Date.now(), no
 * frame-to-frame integration, all randomness from a seeded PRNG.
 */

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const clamp01 = (x) => clamp(x, 0, 1);
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const smoother = (x) => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
export const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeIn = (x) => Math.pow(clamp01(x), 3);
export const easeInOut = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const EASES = { linear: clamp01, smooth, smoother, out: easeOut, in: easeIn, inOut: easeInOut };

/** 0..1 progress of t through [a, b] */
export const prog = (t, a, b) => clamp01((t - a) / Math.max(1e-6, b - a));
/** window envelope: fades in over fi after a, out over fo before b */
export const env = (t, a, b, fi = 0.25, fo = 0.25) => Math.min(prog(t, a, a + fi), 1 - prog(t, b - fo, b));

/** mulberry32 — same generator as rig/prng.js (ported, not imported) */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function makeRng(seed) {
  const r = mulberry32(seed);
  return {
    next: r,
    range: (lo, hi) => lo + (hi - lo) * r(),
    int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * r()),
    pick: (arr) => arr[Math.floor(r() * arr.length)],
    onSphere: () => {
      const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      return [s * Math.cos(th), u, s * Math.sin(th)];
    },
  };
}

/** cheap smooth 1D value noise (deterministic) */
export function noise1(x, seed = 0) {
  const h = (n) => { const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u) * 2 - 1;
}

/**
 * Keyed scalar track: [{t, v, ease?}] — value at t, eased per segment
 * (segment uses the ease of its END key; default 'inOut'). Holds outside.
 */
export function track(keys) {
  const ks = keys.slice().sort((a, b) => a.t - b.t);
  return (t) => {
    if (t <= ks[0].t) return ks[0].v;
    for (let i = 1; i < ks.length; i++) {
      if (t <= ks[i].t) {
        const a = ks[i - 1], b = ks[i];
        const e = EASES[b.ease || 'inOut'];
        return lerp(a.v, b.v, e((t - a.t) / Math.max(1e-6, b.t - a.t)));
      }
    }
    return ks[ks.length - 1].v;
  };
}

/**
 * Centripetal Catmull-Rom (alpha 0.5, Barry-Goldman) on arrays — used by the
 * camera / token paths. Unlike the uniform form it cannot overshoot or loop
 * when neighbouring keys are very different distances apart (a 2 m move next
 * to a 300 m flight).
 */
export function catmull(p0, p1, p2, p3, u) {
  const d = (a, b) => Math.max(1e-4, Math.pow(Math.hypot(...a.map((x, i) => x - b[i])), 0.5));
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const t = t1 + (t2 - t1) * u;
  const L = (a, b, ta, tb) => a.map((x, i) => ((tb - t) * x + (t - ta) * b[i]) / (tb - ta));
  const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
  const B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
  return L(B1, B2, t1, t2);
}

/** uniform Catmull-Rom (kept for reference; paths use the centripetal form above) */
export function catmullUniform(p0, p1, p2, p3, u) {
  const u2 = u * u, u3 = u2 * u;
  return p1.map((_, i) =>
    0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * u + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * u2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * u3));
}

/**
 * Keyed vector path: keys [{t, p:[...], ease?}] -> p(t). Positions follow a
 * Catmull-Rom spline through every key (so a fly-through stays smooth);
 * timing along each segment is eased (ease of the END key, default 'inOut';
 * 'linear' keeps speed through a key). `hold: true` on a key makes the
 * spline treat it as a corner (tangent zero), for still shots.
 */
export function pathTrack(keys) {
  const ks = keys.slice().sort((a, b) => a.t - b.t);
  return (t) => {
    if (t <= ks[0].t) return ks[0].p.slice();
    const n = ks.length;
    for (let i = 1; i < n; i++) {
      if (t <= ks[i].t) {
        const a = ks[i - 1], b = ks[i];
        const u = EASES[b.ease || 'inOut']((t - a.t) / Math.max(1e-6, b.t - a.t));
        const p0 = a.hold || i < 2 ? a.p : ks[i - 2].p;
        const p3 = b.hold || i + 1 >= n ? b.p : ks[i + 1].p;
        return catmull(p0, a.p, b.p, p3, u);
      }
    }
    return ks[n - 1].p.slice();
  };
}

/** beat-relative helper for configs: seg(B, 'qr', 0.2) = 20% into beat qr */
export const seg = (B, k, f) => B[k].start + (B[k].end - B[k].start) * f;
