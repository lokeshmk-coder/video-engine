/*
 * The city outside the window: sky, three depths of buildings with lit
 * windows, the wet street four floors below with its streetlights and the
 * occasional car, and the rain falling between us and all of it.
 *
 * Everything is real geometry in world centimetres, projected through the
 * same camera as the room, so parallax through the window is physically
 * consistent with every camera move. Lights are drawn as disc bokeh sized by
 * the camera's circle of confusion — the city is (almost) always out of
 * focus, the way it would be through a lens focused on a coffee cup.
 */
(function (global) {
  const { V, css, clamp, lerp, smooth, noise1, hash } = MV;

  const STREET_Y = -1300;        // street level relative to our floor
  const W = { warm: [1.0, 0.72, 0.42], white: [0.86, 0.88, 0.95], cool: [0.62, 0.74, 1.0], sodium: [1.0, 0.58, 0.24], red: [1.0, 0.16, 0.12], tv: [0.55, 0.68, 1.0], head: [1.0, 0.94, 0.82], tail: [1.0, 0.12, 0.08] };

  function build(seed) {
    const rng = SR.makeRng(seed);
    const buildings = [], lights = [];
    // depth bands: [zNear, zFar, xSpan, hMin, hMax, colour, haze]
    const bands = [
      { z: [26000, 34000], x: 26000, h: [1200, 5200], w: [1400, 3600], col: [0.05, 0.062, 0.09], density: 0.075, win: [300, 380], tall: true },
      { z: [7000, 11000], x: 9000, h: [300, 3400], w: [900, 2200], col: [0.032, 0.04, 0.062], density: 0.12, win: [280, 340] },
      { z: [4300, 4900], x: 5200, h: [-200, 2200], w: [800, 1700], col: [0.022, 0.026, 0.04], density: 0.15, win: [260, 320], across: true },
    ];
    for (const b of bands) {
      let x = -b.x;
      while (x < b.x) {
        const w = rng.range(b.w[0], b.w[1]);
        let top = rng.range(b.h[0], b.h[1]);
        const z = rng.range(b.z[0], b.z[1]);
        // keep a gap across the street, a little right of centre, so the deep
        // city shows through between the near buildings
        if (b.across && x + w > -700 && x < 300) top = Math.min(top, rng.range(-700, -400));
        const bl = { x0: x, x1: x + w, top, z, col: b.col, band: b };
        buildings.push(bl);
        // lit windows
        const floorH = rng.range(b.win[0], b.win[1]), colW = rng.range(220, 320);
        const ww = colW * rng.range(0.42, 0.62), wh = floorH * rng.range(0.45, 0.6);
        for (let y = STREET_Y + floorH * 1.4; y < top - floorH * 0.6; y += floorH) {
          // whole floors tend to be awake or asleep together
          const floorK = rng.next() < 0.3 ? 2.4 : 0.55;
          for (let cx = x + colW * 0.6; cx < x + w - colW * 0.4; cx += colW) {
            const r = rng.next();
            if (r > b.density * floorK) continue;
            const kind = rng.next();
            const col = kind < 0.62 ? W.warm : kind < 0.9 ? W.white : kind < 0.97 ? W.cool : W.tv;
            lights.push({
              p: V(cx, y, z - 2), w: ww, h: wh, col,
              i: (0.18 + 1.05 * Math.pow(rng.next(), 2.2)) * (b.across ? 1.0 : 1.2),
              tv: col === W.tv, seed: rng.int(1, 1e6),
              off: rng.next() < 0.02 ? rng.range(20, 80) : null, // a few go dark
            });
          }
        }
        if (b.tall && top > 7000 && rng.next() < 0.7) {
          lights.push({ p: V(x + w / 2, top + 150, z - 5), w: 90, h: 90, col: W.red, i: 2.2, blink: rng.range(0, 2) });
        }
        x += w + rng.range(40, b.across ? 260 : 900);
      }
    }
    // two small signs far off: a pharmacy cross and a red hotel sign
    lights.push({ p: V(1900, 600, 8200), w: 160, h: 160, col: [0.25, 0.95, 0.75], i: 1.5, sign: true, seed: 3 });
    lights.push({ p: V(-4200, 1500, 9800), w: 420, h: 120, col: [1.0, 0.25, 0.22], i: 1.3, sign: true, seed: 4 });
    // the one other window still awake at 2AM — straight across, warm lamp
    lights.push({ p: V(-1150, 260, 4290), w: 150, h: 120, col: [1.0, 0.66, 0.36], i: 1.05, seed: 7 });

    // streetlights: two rows along the street
    const street = [];
    for (const z of [2700, 3750]) {
      for (let x = -8000; x <= 8000; x += 2600) street.push({ p: V(x + (z > 3000 ? 1300 : 0), STREET_Y + 750, z) });
    }
    // traffic: sparse, it's 2AM. deterministic schedule over the whole film
    const cars = [];
    let t = -6;
    while (t < 95) {
      const dir = rng.next() < 0.5 ? 1 : -1;
      cars.push({ t0: t, dir, v: rng.range(950, 1450), z: dir > 0 ? 3050 : 3400, x0: dir > 0 ? -9000 : 9000, seed: rng.int(1, 1e6) });
      t += rng.range(1.8, 4.6);
    }
    // outdoor rain streaks (world positions, recycled by time)
    const drops = [];
    for (let i = 0; i < 520; i++) drops.push({ x: rng.range(-1, 1), z: rng.range(320, 1500), ph: rng.next(), v: rng.range(780, 980), k: rng.next() });
    // low clouds
    const clouds = [];
    for (let i = 0; i < 14; i++) clouds.push({ x: rng.range(-60000, 60000), y: rng.range(9000, 22000), r: rng.range(7000, 16000), z: 90000, a: rng.range(0.25, 0.6), seed: i });
    return { buildings, lights, street, cars, drops, clouds };
  }

  // bokeh sprites (white disc with a soft edge + faint rim), tinted per colour
  const spriteCache = new Map();
  function sprite(col) {
    const key = col.join(',');
    if (spriteCache.has(key)) return spriteCache.get(key);
    const c = MV.canvas(64, 64), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 31);
    g.addColorStop(0, css(col, 0.78));
    g.addColorStop(0.72, css(col, 0.84));
    g.addColorStop(0.88, css(col, 1));
    g.addColorStop(1, css(col, 0));
    x.fillStyle = g; x.beginPath(); x.arc(32, 32, 31, 0, Math.PI * 2); x.fill();
    spriteCache.set(key, c);
    return c;
  }
  const soft = new Map();
  function softSprite(col) {
    const key = col.join(',');
    if (soft.has(key)) return soft.get(key);
    const c = MV.canvas(64, 64), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, css(col, 1)); g.addColorStop(0.25, css(col, 0.45)); g.addColorStop(1, css(col, 0));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    soft.set(key, c);
    return c;
  }

  function carState(car, t) {
    const x = car.x0 + car.dir * car.v * (t - car.t0);
    return { x, y: STREET_Y + 70, z: car.z };
  }

  /*
   * Draw the outside. Returns nothing; draws the blurred view into `ctx`
   * and a sharp version into `sharpCtx` (for the raindrop lenses).
   *   st: { t, rain, nightFade, focusCoc }  — focusCoc = blur for far depth
   */
  function draw(city, ctx, sharpCtx, cam, st, comp) {
    const { t } = st;
    const Wd = cam.W, Hd = cam.H;
    const bg = st.bgCanvas, b = bg.getContext('2d');
    b.setTransform(1, 0, 0, 1, 0, 0);

    // --- sky -------------------------------------------------------------
    const hz = cam.p(V(cam.pos.x, cam.pos.y, cam.pos.z + 1e7)).y;
    const top = cam.p(V(cam.pos.x, cam.pos.y + 6e6, cam.pos.z + 1e7)).y;
    const g = b.createLinearGradient(0, top, 0, hz);
    g.addColorStop(0, css([0.018, 0.028, 0.055]));
    g.addColorStop(0.55, css([0.05, 0.065, 0.1]));
    g.addColorStop(0.86, css([0.11, 0.115, 0.14]));
    g.addColorStop(1, css([0.16, 0.13, 0.13]));
    b.fillStyle = g; b.fillRect(0, 0, Wd, Hd);
    // clouds lit from below by the city
    b.globalCompositeOperation = 'lighter';
    for (const c of city.clouds) {
      const drift = c.x + t * 220;
      const p = cam.p(V(drift, c.y, c.z));
      if (p.z < 10) continue;
      const R = cam.px(c.r, p.z);
      const gg = b.createRadialGradient(p.x, p.y, 0, p.x, p.y, R);
      gg.addColorStop(0, css([0.06, 0.055, 0.06], c.a));
      gg.addColorStop(1, css([0.06, 0.055, 0.06], 0));
      b.fillStyle = gg; b.fillRect(p.x - R, p.y - R, 2 * R, 2 * R);
    }
    b.globalCompositeOperation = 'source-over';

    // --- buildings (far → near) -------------------------------------------
    const order = city.buildings.slice().sort((a, c) => c.z - a.z);
    for (const bl of order) {
      const pts = [V(bl.x0, STREET_Y - 400, bl.z), V(bl.x1, STREET_Y - 400, bl.z), V(bl.x1, bl.top, bl.z), V(bl.x0, bl.top, bl.z)];
      const sp = MV.projectPoly(cam, pts);
      if (!sp) continue;
      const minX = Math.min(...sp.map((q) => q.x)), maxX = Math.max(...sp.map((q) => q.x));
      if (maxX < -50 || minX > Wd + 50) continue;
      // haze toward the bottom (wet air glowing orange from the street)
      const yTop = Math.min(...sp.map((q) => q.y)), yBot = Math.max(...sp.map((q) => q.y));
      const gb = b.createLinearGradient(0, yTop, 0, yBot);
      const haze = bl.band.across ? 0.0 : bl.band.tall ? 0.5 : 0.25;
      gb.addColorStop(0, css(MV.cmix(bl.col, [0.07, 0.08, 0.11], haze * 0.5)));
      gb.addColorStop(1, css(MV.cmix(bl.col, [0.2, 0.14, 0.11], 0.25 + haze * 0.35)));
      b.beginPath(); MV.pathPoly(b, sp); b.fillStyle = gb; b.fill();
    }

    // --- street (only visible when looking down) --------------------------
    const roadPts = [V(-12000, STREET_Y, 2500), V(12000, STREET_Y, 2500), V(12000, STREET_Y, 3900), V(-12000, STREET_Y, 3900)];
    const rp = MV.projectPoly(cam, roadPts);
    if (rp && Math.min(...rp.map((q) => q.y)) < Hd) {
      b.beginPath(); MV.pathPoly(b, rp); b.fillStyle = css([0.03, 0.03, 0.035]); b.fill();
      // sodium pools on the wet asphalt
      b.globalCompositeOperation = 'lighter';
      for (const s of city.street) MV.planePool(b, cam, V(s.p.x, STREET_Y, s.p.z), 900, [0.22, 0.12, 0.05], 0.9);
      b.globalCompositeOperation = 'source-over';
    }

    // fog: wet air between us and the city
    const fog = b.createLinearGradient(0, top, 0, Hd);
    fog.addColorStop(0, css([0.1, 0.11, 0.14], 0.0));
    fog.addColorStop(0.7, css([0.12, 0.12, 0.15], 0.12 + 0.08 * st.rain));
    fog.addColorStop(1, css([0.14, 0.12, 0.12], 0.18));
    b.fillStyle = fog; b.fillRect(0, 0, Wd, Hd);

    // --- sharp copy for the raindrop lenses ----------------------------------
    if (sharpCtx) {
      const sc = sharpCtx.canvas;
      sharpCtx.setTransform(1, 0, 0, 1, 0, 0);
      sharpCtx.globalCompositeOperation = 'source-over';
      sharpCtx.drawImage(bg, 0, 0, sc.width, sc.height);
    }
    // --- blurred background into ctx ----------------------------------------
    const farCoc = cam.coc(4000);
    comp.blurDraw(ctx, bg, farCoc / 2.3);

    // --- lights: bokeh ------------------------------------------------------
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (sharpCtx) { sharpCtx.save(); sharpCtx.globalCompositeOperation = 'lighter'; }
    const ks = sharpCtx ? sharpCtx.canvas.width / Wd : 1;
    const drawLight = (p, sizeCm, col, I) => {
      const s = cam.p(p);
      if (s.z < 50 || s.x < -200 || s.x > Wd + 200 || s.y < -200 || s.y > Hd + 200) return;
      const d0 = Math.max(1.2, cam.px(sizeCm, s.z));
      const D = Math.max(d0, cam.coc(s.z));
      const a = Math.min(0.9, I * Math.pow(d0 / D, 1.6) * 1.15);
      if (a > 0.004) { ctx.globalAlpha = a; ctx.drawImage(sprite(col), s.x - D / 2, s.y - D / 2, D, D); }
      if (sharpCtx) {
        const r = d0 * ks;
        sharpCtx.globalAlpha = Math.min(1, I * 0.9);
        sharpCtx.drawImage(softSprite(col), s.x * ks - r, s.y * ks - r, 2 * r, 2 * r);
      }
    };
    for (const L of city.lights) {
      let I = L.i;
      if (L.off != null) I *= 1 - smooth(L.off, L.off + 0.4, t);
      if (L.tv) I *= 0.55 + 0.45 * noise1(L.seed, t * 3.1);
      if (L.blink != null) { const ph = ((t + L.blink) % 2.4) / 2.4; I *= ph < 0.18 ? Math.sin((ph / 0.18) * Math.PI) : 0; }
      if (I <= 0.01) continue;
      drawLight(L.p, Math.sqrt(L.w * L.h), L.col, I);
    }
    for (const s of city.street) {
      drawLight(s.p, 120, W.sodium, 2.0);
      // long wet reflection under each lamp
      for (let k = 1; k <= 4; k++) drawLight(V(s.p.x, STREET_Y + 2, s.p.z - k * 90), 110, W.sodium, 0.55 / k);
    }
    for (const car of city.cars) {
      const c = carState(car, t);
      if (Math.abs(c.x) > 9500) continue;
      const front = c.x + car.dir * 210, back = c.x - car.dir * 210;
      drawLight(V(front, c.y, c.z - 60), 70, W.head, 2.6);
      drawLight(V(front, c.y, c.z + 60), 70, W.head, 2.6);
      drawLight(V(back, c.y + 10, c.z - 60), 55, W.tail, 1.6);
      drawLight(V(back, c.y + 10, c.z + 60), 55, W.tail, 1.6);
      // headlight wash on the wet road ahead, and its smeared reflection
      drawLight(V(front + car.dir * 500, STREET_Y + 2, c.z), 500, W.head, 0.5);
      for (let k = 1; k <= 3; k++) drawLight(V(front, STREET_Y + 2, c.z - 80 * k), 90, W.head, 0.6 / k);
    }
    ctx.restore();
    if (sharpCtx) sharpCtx.restore();

    // --- rain falling outside -------------------------------------------------
    const nRain = Math.floor(city.drops.length * clamp(st.rain));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const span = 900; // cm vertical recycle span centred on camera height
    for (let i = 0; i < nRain; i++) {
      const d = city.drops[i];
      const zz = d.z;
      const yy = cam.pos.y + span / 2 - (((d.ph * span + d.v * t) % span) + span) % span;
      const p = cam.p(V(cam.pos.x + d.x * zz * 0.9, yy, cam.pos.z + zz));
      if (p.z < 60) continue;
      const len = cam.px(d.v / 48, p.z);       // 1/48 s shutter
      const wid = Math.max(0.6, cam.px(0.12, p.z));
      const blur = cam.coc(p.z);
      const a = (0.05 + 0.07 * d.k) * clamp(4 / (wid + blur * 0.5));
      ctx.strokeStyle = css([0.62, 0.66, 0.74], a);
      ctx.lineWidth = wid + blur * 0.35;
      ctx.beginPath(); ctx.moveTo(p.x - len * 0.08, p.y - len / 2); ctx.lineTo(p.x + len * 0.08, p.y + len / 2); ctx.stroke();
    }
    ctx.restore();
  }

  // cars currently passing (for the light sweeping across the ceiling)
  function carsAt(city, t) {
    return city.cars.map((c) => ({ ...carState(c, t), dir: c.dir })).filter((c) => Math.abs(c.x) < 5200);
  }

  global.City = { build, draw, carsAt, STREET_Y };
})(window);
