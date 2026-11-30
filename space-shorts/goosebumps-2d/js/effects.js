/*
 * GBFX — small reusable effect helpers for THIS video only. Copied from
 * deep-blue-2d/js/effects.js (per the brief: copy the 2D toolkit into
 * this folder rather than importing across folders, so neither video can
 * break the other) and extended with a couple of goosebumps-2d-only
 * helpers (typeOn, camera). Pure DOM/CSS/SVG, no Three.js.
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
  // (copied unchanged from deep-blue-2d — available for reuse, not every
  // beat in THIS video needs it; the goosebumps script has no "dramatized
  // terminal" moment, so it goes unused here, but stays in the toolkit.)
  function makeGlitch(layers, opts) {
    const o = Object.assign({ seedSalt: 1 }, opts);
    const { redEl, cyanEl, sliceEls } = layers;
    return {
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

  function buildGlitchLayer(parentEl, cloneOfEl, sliceCount) {
    const root = document.createElement('div');
    Object.assign(root.style, { position: 'absolute', inset: '0', opacity: '0', pointerEvents: 'none' });
    parentEl.appendChild(root);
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

  // ---- kenBurns: slow scale/translate on a background element -------------
  function addKenBurns(master, el, at, duration, from, to) {
    master.set(el, Object.assign({ transformOrigin: '50% 50%' }, from), at);
    master.to(el, Object.assign({ duration, ease: 'none' }, to), at);
  }

  // ---- typeOn: deterministic character-by-character reveal ----------------
  // Same idiom as deep-blue-2d/js/scene.js's inline master.call() loops
  // (cold-open date stamp, bug terminal cursor/print lines), promoted to a
  // shared helper since THIS video types on several callout labels.
  function typeOn(master, el, text, at, opts) {
    const o = Object.assign({ charDur: 0.035, cursor: false }, opts);
    master.set(el, { opacity: 1 }, at);
    for (let c = 0; c <= text.length; c++) {
      master.call(() => {
        el.textContent = text.slice(0, c) + (o.cursor && c < text.length ? '_' : '');
      }, null, at + c * o.charDur);
    }
  }

  // ---- camera: world-space pan/zoom on a single #world layer --------------
  // transformOrigin MUST be '0 0' on the target (set once at boot) — with
  // that, GSAP's x/y + scale compose as translate(x,y) then scale(s), so a
  // world-space point (cx,cy) renders at screen position
  // (x + s*cx, y + s*cy). Solving x/y so that point lands at the frame
  // CENTER (540,960) gives the simple camera-at-a-point formula below —
  // reused by every beat instead of each hand-deriving the same algebra.
  function cameraAt(cx, cy, scale) {
    return { x: 540 - cx * scale, y: 960 - cy * scale, scale };
  }

  global.GBFX = {
    hashNoise, makeGrain, makeGlitch, buildGlitchLayer, addStamp, addKenBurns,
    typeOn, cameraAt,
  };
})(window);
