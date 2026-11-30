/*
 * GBWorld — pure SVG-construction + procedural-layout helpers for the
 * goosebumps-2d vector world. No timing/animation logic lives here (that's
 * js/scene.js's job) — this module only builds DOM/geometry and hands
 * back references for scene.js to wire onto the master GSAP timeline.
 *
 * All "randomness" (hair placement, jitter) is seeded via SR.makeRng
 * (rig/prng.js, reused unchanged) and computed ONCE at build time — never
 * per-frame, never Math.random(). Re-running the build (e.g. a re-render)
 * always lays out the same hairs in the same places.
 */
(function (global) {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs, parent) {
    const e = document.createElementNS(SVG_NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---- hair field: a patch of vellus-hair descriptors ----------------------
  // Returns [{x,y,restAngle,standAngle,len,bend,width}], local to whatever
  // group the caller mounts them in. `restAngle`/`standAngle` are degrees
  // from straight-up (0 = vertical), matching the "hair lies mostly flat"
  // (large |restAngle|, ~55-80deg) -> "hair stands up" (small |standAngle|,
  // ~4-16deg) piloerection read the brief asks for.
  function makeHairField(seed, opts) {
    const o = Object.assign({
      count: 140, w: 1080, h: 1920, marginX: 40, marginY: 40,
      minLen: 14, maxLen: 30, restMin: 50, restMax: 82, standMin: 4, standMax: 16,
    }, opts);
    const rng = SR.makeRng(seed);
    const hairs = [];
    for (let i = 0; i < o.count; i++) {
      const x = rng.range(o.marginX, o.w - o.marginX);
      const y = rng.range(o.marginY, o.h - o.marginY);
      const len = rng.range(o.minLen, o.maxLen);
      const bend = rng.range(-6, 6) * rng.sign();
      const restAngle = rng.range(o.restMin, o.restMax) * rng.sign();
      const standAngle = rng.range(o.standMin, o.standMax) * rng.sign();
      const width = rng.range(1.1, 2.0);
      hairs.push({ x, y, len, bend, restAngle, standAngle, width });
    }
    return hairs;
  }

  // mounts a hair field as SVG <g> elements; returns the array of {group,
  // path, bump} DOM refs in the SAME order as `hairs` so scene.js can
  // zip them with the descriptors for GSAP tweening / staggering.
  function mountHairField(parent, hairs, opts) {
    const o = Object.assign({ stroke: 'var(--muted)', bumpFill: 'var(--skin-deep)' }, opts);
    const out = [];
    for (const h of hairs) {
      const g = svgEl('g', {}, parent);
      const bump = svgEl('circle', {
        cx: 0, cy: 0, r: 0, fill: o.bumpFill, opacity: 0.55,
      }, g);
      const path = svgEl('path', {
        d: `M0,0 Q${h.bend},${-h.len * 0.55} 0,${-h.len}`,
        stroke: o.stroke, 'stroke-width': h.width.toFixed(2), fill: 'none',
        'stroke-linecap': 'round', opacity: 0.75,
      }, g);
      out.push({ g, path, bump, h });
    }
    return out;
  }

  // ---- generic pore/freckle speckle field (pure texture, no animation) ----
  function mountSpeckles(parent, seed, opts) {
    const o = Object.assign({ count: 90, w: 1080, h: 1920, minR: 1, maxR: 2.6, fill: 'var(--skin-deep)', opacity: 0.18 }, opts);
    const rng = SR.makeRng(seed);
    for (let i = 0; i < o.count; i++) {
      svgEl('circle', {
        cx: rng.range(0, o.w).toFixed(1), cy: rng.range(0, o.h).toFixed(1),
        r: rng.range(o.minR, o.maxR).toFixed(2), fill: o.fill, opacity: o.opacity,
      }, parent);
    }
  }

  // ---- original generic cat silhouette (side profile, sitting) ------------
  // Simple flat shapes only (no known character) — body/head ovals, wedge
  // ears, tail curve, four short leg stubs. Returns refs for the parts the
  // WHY beat needs (bodyPath, for the fur field to mount along its edge).
  function buildCatSilhouette(parent, opts) {
    const o = Object.assign({ cx: 0, cy: 0, scale: 1, fill: 'var(--skin-deep)' }, opts);
    const g = svgEl('g', { transform: `translate(${o.cx},${o.cy}) scale(${o.scale})` }, parent);
    // body: rounded sitting silhouette built from a single smooth path
    const body = svgEl('path', {
      d: 'M -170,60 C -230,60 -250,-40 -200,-110 C -170,-150 -110,-170 -40,-170 '
        + 'C 30,-170 90,-150 120,-100 C 150,-55 150,10 120,55 '
        + 'C 150,40 190,10 210,40 C 225,62 205,80 175,78 '
        + 'C 190,110 150,135 110,120 C 60,150 -110,150 -160,110 '
        + 'C -190,120 -220,100 -210,75 C -205,62 -188,58 -170,60 Z',
      fill: o.fill,
    }, g);
    // head
    svgEl('circle', { cx: -150, cy: -190, r: 62, fill: o.fill }, g);
    // ears (simple wedges)
    svgEl('path', { d: 'M -196,-232 L -180,-270 L -160,-238 Z', fill: o.fill }, g);
    svgEl('path', { d: 'M -140,-238 L -118,-272 L -104,-232 Z', fill: o.fill }, g);
    // tail
    const tail = svgEl('path', {
      d: 'M 175,78 C 240,60 270,-10 240,-70 C 220,-108 180,-120 165,-100',
      fill: 'none', stroke: o.fill, 'stroke-width': 46, 'stroke-linecap': 'round',
    }, g);
    return { g, body, tail };
  }

  global.GBWorld = { svgEl, makeHairField, mountHairField, mountSpeckles, buildCatSilhouette };
})(window);
