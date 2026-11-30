/*
 * DBFX — small reusable effect helpers for THIS video only (per the brief:
 * "build as small functions in this video's folder, not in shared rig
 * code"). Pure DOM/CSS/SVG, no Three.js.
 *
 * DETERMINISM: every effect that isn't a plain GSAP tween (grain, glitch)
 * is driven by an explicit `update(frame)` call keyed to the INTEGER frame
 * number, using a seeded hash (mulberry32, from ../rig/prng.js, reused
 * unchanged) — never Math.random(), never requestAnimationFrame. Re-
 * rendering the same frame number always reproduces the same noise.
 */
(function (global) {
  const SR = global.SR; // reused rig/prng.js exposes SR.mulberry32

  function hashNoise(frame, salt) {
    const seed = ((Math.floor(frame) * 2654435761) ^ (salt * 40503)) >>> 0;
    return SR.mulberry32(seed)();
  }

  // ---- grain: seeded canvas noise, redrawn per frame -----------------------
  function makeGrain(canvasEl, opts) {
    const o = Object.assign({ opacity: 0.06, cell: 2 }, opts);
    const ctx = canvasEl.getContext('2d');
    const w = canvasEl.width, h = canvasEl.height;
    const cols = Math.ceil(w / o.cell), rows = Math.ceil(h / o.cell);
    canvasEl.style.opacity = String(o.opacity);
    return {
      update(frame) {
        const img = ctx.createImageData(w, h);
        const d = img.data;
        // one hash per grain CELL (not per pixel — 1080x1920 per-pixel
        // hashing is wasted work no viewer can resolve at 2px cells)
        for (let cy = 0; cy < rows; cy++) {
          for (let cx = 0; cx < cols; cx++) {
            const n = hashNoise(frame, cy * 977 + cx * 2654435761);
            const v = Math.floor(n * 255);
            const x0 = cx * o.cell, y0 = cy * o.cell;
            for (let y = y0; y < Math.min(y0 + o.cell, h); y++) {
              for (let x = x0; x < Math.min(x0 + o.cell, w); x++) {
                const i = (y * w + x) * 4;
                d[i] = d[i + 1] = d[i + 2] = v;
                d[i + 3] = 255;
              }
            }
          }
        }
        ctx.putImageData(img, 0, 0);
      },
    };
  }

  // ---- glitch: RGB split + slice displacement, seeded per frame -----------
  // el: the target element to glitch (its own visual is left alone; three
  // ghost clones are stacked on top with mix-blend-mode:screen and offset).
  // Caller mounts the three clones (see buildGlitchLayer) and passes them in.
  function makeGlitch(layers, opts) {
    const o = Object.assign({ seedSalt: 1 }, opts);
    const { redEl, cyanEl, sliceEls } = layers;
    return {
      // active: boolean (caller decides the on/off window via GSAP opacity
      // of the whole layer group, or by only calling update during the
      // burst) — this just recomputes the seeded jitter for frame `frame`.
      update(frame) {
        const n1 = hashNoise(frame, o.seedSalt + 1);
        const n2 = hashNoise(frame, o.seedSalt + 2);
        const n3 = hashNoise(frame, o.seedSalt + 3);
        const dx = (n1 - 0.5) * 18;
        redEl.style.transform = `translate(${dx}px, ${(n2 - 0.5) * 4}px)`;
        cyanEl.style.transform = `translate(${-dx}px, ${(n3 - 0.5) * 4}px)`;
        sliceEls.forEach((s, i) => {
          const n = hashNoise(frame, o.seedSalt + 10 + i);
          const shift = (n - 0.5) * 60;
          s.style.transform = `translateX(${shift}px)`;
        });
      },
    };
  }

  // builds the DOM for a glitch layer (3 RGB-split clones + N horizontal
  // slice divs with clip-path) over `targetSelector`'s box — appended as a
  // sibling positioned absolutely over it. Returns { root, layers } where
  // `layers` is what makeGlitch() expects.
  function buildGlitchLayer(parentEl, cloneOfEl, sliceCount) {
    const root = document.createElement('div');
    Object.assign(root.style, { position: 'absolute', inset: '0', opacity: '0', pointerEvents: 'none' });
    parentEl.appendChild(root);

    // clones are re-sized to fill the glitch root exactly (100%/100%),
    // which for an <img> that was cloned from an explicit-size element
    // (e.g. the hook's face-anchored crop — see buildHook) has a DIFFERENT
    // aspect ratio than 100%/100%'s own box — objectFit:cover keeps it
    // from squashing/stretching. Harmless no-op for a <div> clone (e.g. the
    // terminal's own glitch target), since object-fit only affects
    // replaced elements.
    //
    // PERFORMANCE (CP-A round 3): these used to carry a CSS `filter`
    // (sepia/hue-rotate, to fake a red/cyan channel split) — cheap in
    // isolation, but stacked on an already-expensive filtered source image
    // it was part of what made a glitch-window frame blow past Playwright's
    // screenshot timeout. Now PLAIN <img> copies — offset + mix-blend-mode
    // only, no filter of any kind — per the review's explicit instruction.
    function clone() {
      const c = cloneOfEl.cloneNode(true);
      Object.assign(c.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover',
        mixBlendMode: 'screen',
      });
      root.appendChild(c);
      return c;
    }
    const redEl = clone();
    const cyanEl = clone();

    const n = sliceCount || 5;
    const sliceEls = [];
    const sliceH = 100 / n;
    for (let i = 0; i < n; i++) {
      const s = cloneOfEl.cloneNode(true);
      Object.assign(s.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover',
        clipPath: `inset(${(i * sliceH).toFixed(2)}% 0 ${(100 - (i + 1) * sliceH).toFixed(2)}% 0)`,
      });
      root.appendChild(s);
      sliceEls.push(s);
    }
    return { root, layers: { redEl, cyanEl, sliceEls } };
  }

  // ---- stamp: big Anton text, scale 1.4->1.0 + slight rotation + flash ----
  // Adds tweens to the shared MASTER timeline at `at` (absolute seconds) —
  // per the brief's "ONE master GSAP timeline", not an independent player.
  function addStamp(master, el, at, opts) {
    const o = Object.assign({ rotation: -4, duration: 0.32, hold: 0.9 }, opts);
    master.set(el, { opacity: 1, scale: 1.4, rotation: o.rotation, transformOrigin: '50% 50%' }, at);
    master.to(el, { scale: 1, duration: o.duration, ease: 'back.out(2.2)' }, at);
    if (o.flashEl) {
      master.set(o.flashEl, { opacity: 0.9 }, at);
      master.to(o.flashEl, { opacity: 0, duration: 0.12 }, at + 0.03);
    }
    if (o.fadeOutAt != null) {
      master.to(el, { opacity: 0, duration: 0.25 }, o.fadeOutAt);
    }
  }

  // ---- kenBurns: slow scale/translate on a background image --------------
  function addKenBurns(master, el, at, duration, from, to) {
    master.set(el, Object.assign({ transformOrigin: '50% 50%' }, from), at);
    master.to(el, Object.assign({ duration, ease: 'none' }, to), at);
  }

  global.DBFX = { hashNoise, makeGrain, makeGlitch, buildGlitchLayer, addStamp, addKenBurns };
})(window);
