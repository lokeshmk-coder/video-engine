/*
 * ORBIT SHELL — hero scene of Inside Your Phone #1 (GPS). 3D + projected DOM.
 *
 * ONE scene for the whole episode; every beat is a camera move, a highlight
 * or a relabel of the same pieces:
 *   - Earth (night side): procedural land + city-light dots (seeded, no
 *     imagery) and a thin atmosphere glow
 *   - a generic phone at P (top of the globe) — small in 3D; its screen is
 *     shown magnified in a zoom-in INSET (phone card + leader line). The
 *     screen is one canvas (generic dark map, cyan blue dot, true-position
 *     marker), also used as the 3D phone's screen texture
 *   - 4 satellites "SAT 1-4" on slow orbit arcs
 *   - signal spheres: translucent shells with a bright rim (the only bloom),
 *     expanding from a satellite until they reach P
 *   - rings: each sphere's intersection with Earth's surface (all pass
 *     through P), drawn from P outward; a converging highlight -> one point
 * Bloom: rig bloom threshold sits above every lit/textured surface; only the
 * additive glows here (sphere rims, satellite pulses, the fix point/flash)
 * cross it.
 *
 * Body contract: constructor(scene, opts) -> .group, .ready, .tw,
 * get position(), update(t). Pure function of t. The scene drives the rig
 * camera itself from `camera` keys (eased segments), then re-centres the
 * starfield on it.
 *
 * Windows are INSIDE [at, end] (fade in after `at`, out before `end`).
 * opts: { id, kind:'orbitShell', series, start, end,
 *   earthRadius = 10, orbitRadius = 22, satScale, satSpeed (rad/s), seed,
 *   sats: [{ name, dir:[x,y,z], move:[x,y,z] }],
 *   camera: [[t, [px,py,pz], [lx,ly,lz], fov], ...],
 *   inset: [[t, cx, cy, h, alpha], ...], insetLeader: [[t, alpha], ...],
 *   txOff: { start, end },                      // crossed-out transmit icon on screen
 *   arrows: { start, end, sats },               // downward-only chevrons sat -> phone
 *   satLabels: { start, end },
 *   pulses: [{ sat, at }], highlight: [{ sat, at, end }],
 *   tag: { sat, at, end, dx, dy },              // "I'M HERE · 12:00:00.000000000"
 *   dimLine: { sat, at, dur, end, text },
 *   spheres: [{ sat, at, dur, end, rest }], rings: [{ sat, at, dur, end }],
 *   converge: { at, dur, end }, clockFix: { sat, at, end },
 *   halo: [[t, px], ...], drift: { at, dur, dir:[x,y], px, zoomTo },
 *   snap: { at, dur }, flash: { at },
 *   scrim: [[t, alpha], ...], bottomShade }
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const easeIO = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
  const backOut = (x) => { x = clamp01(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const env = (t, a, b, fi, fo) => (t < a || t > b ? 0 : Math.min(clamp01((t - a) / (fi || 0.3)), clamp01((b - t) / (fo || 0.3))));
  const lerp = (a, b, k) => a + (b - a) * k;
  // piecewise-linear over [[t, v], ...]
  function pw(keys, t, def) {
    if (!keys || !keys.length) return def;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], (t - keys[i - 1][0]) / Math.max(1e-6, keys[i][0] - keys[i - 1][0]));
    }
    return keys[keys.length - 1][1];
  }
  // eased segments over [[t, ...values], ...] (every value eased together)
  function seg(keys, t) {
    if (t <= keys[0][0]) return keys[0];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const k = easeIO((t - keys[i - 1][0]) / Math.max(1e-6, keys[i][0] - keys[i - 1][0]));
        return keys[i].map((v, j) => (j === 0 ? t : Array.isArray(v) ? v.map((x, m) => lerp(keys[i - 1][j][m], x, k)) : lerp(keys[i - 1][j], v, k)));
      }
    }
    return keys[keys.length - 1];
  }

  // ---- seeded 3D value noise (Earth land mask) ----
  function hash3(x, y, z, s) {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440670441) + Math.imul(s, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y, z, s) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const fx = x - xi, fy = y - yi, fz = z - zi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const c = (a, b, d) => hash3(xi + a, yi + b, zi + d, s);
    const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
    const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
    return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
  }
  function fbm(x, y, z, s) {
    let a = 0.5, f = 1, sum = 0;
    for (let o = 0; o < 5; o++) { sum += a * vnoise(x * f, y * f, z * f, s + o * 17); a *= 0.5; f *= 2.03; }
    return sum;
  }

  function glowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  class OrbitShell {
    constructor(scene, o) {
      this.o = o;
      const S = SR.Series[o.series || 'phone'];
      const P = (this.P = S.palette);
      this.ACC = new THREE.Color(P.accent);
      this.R = o.earthRadius || 10;
      this.RO = o.orbitRadius || 22;
      this.group = new THREE.Group();
      scene.add(this.group);
      this.tw = {};
      const G = this.group;
      this.glow = glowTexture();

      // lights for the phone + satellites (Earth is unlit / self-coloured)
      G.add(new THREE.HemisphereLight(0x9fc4ff, 0x0d141c, 0.55));
      const key = new THREE.DirectionalLight(0xffffff, 0.65); key.position.set(-12, 30, 22); G.add(key);

      // ---- Earth ----
      this.earth = new THREE.Mesh(new THREE.SphereGeometry(this.R, 128, 96), new THREE.MeshBasicMaterial({ map: this.earthTexture(o.seed || 22) }));
      // texture pole away from P (the top): local -z (an equator point) -> world +y
      this.earth.rotation.x = Math.PI / 2;
      G.add(this.earth);
      const atmo = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(0x3b86c8) } },
        vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 uColor; varying vec3 vN; void main(){ float k = pow(clamp(0.72 - dot(vN, vec3(0.0,0.0,1.0)), 0.0, 1.0), 3.4); gl_FragColor = vec4(uColor * min(k * 1.5, 0.45), 1.0); }',
        side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
      });
      G.add(new THREE.Mesh(new THREE.SphereGeometry(this.R * 1.045, 96, 64), atmo));

      // ---- phone at P (top of the globe), facing +z ----
      this.Pn = new THREE.Vector3(0, 1, 0);
      this.Pw = new THREE.Vector3(0, this.R, 0);
      this.screen = this.makeScreen();
      this.phone = this.makePhone();
      G.add(this.phone);
      this.baseGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: this.ACC, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 }));
      this.baseGlow.position.copy(this.Pw).addScaledVector(this.Pn, 0.05);
      this.baseGlow.scale.set(1.6, 1.6, 1);
      G.add(this.baseGlow);

      // ---- satellites + orbit arcs ----
      this.sats = (o.sats || []).map((s, i) => {
        const d = new THREE.Vector3().fromArray(s.dir).normalize();
        const mv = new THREE.Vector3().fromArray(s.move || [1, 0, 0]);
        mv.addScaledVector(d, -mv.dot(d)).normalize();
        const body = this.makeSat(i);
        G.add(body);
        const arcPts = [];
        for (let k = 0; k <= 160; k++) {
          const a = (k / 160 - 0.5) * 1.6;
          arcPts.push(d.clone().multiplyScalar(Math.cos(a)).addScaledVector(mv, Math.sin(a)).multiplyScalar(this.RO));
        }
        const arc = new THREE.Line(new THREE.BufferGeometry().setFromPoints(arcPts), new THREE.LineDashedMaterial({ color: 0x6f8396, dashSize: 0.5, gapSize: 0.35, transparent: true, opacity: 0.55 }));
        arc.computeLineDistances();
        G.add(arc);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: this.ACC, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
        G.add(glow);
        return { s, i, d, mv, body, arc, glow, pos: new THREE.Vector3() };
      });

      // ---- signal spheres ----
      const shellMat = () => new THREE.ShaderMaterial({
        uniforms: { uColor: { value: this.ACC.clone() }, uOpacity: { value: 0 }, uRim: { value: 1 } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; uniform float uRim; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(vN, vV)); float rim = pow(f, 3.2); float a = uOpacity * (0.05 + 0.95 * rim); gl_FragColor = vec4(uColor * (0.4 + 2.4 * uRim * rim) * a, a); }',
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      this.spheres = (o.spheres || []).map((sp) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 48), shellMat());
        m.visible = false;
        G.add(m);
        return { sp, m };
      });

      // ---- rings: sphere ∩ Earth, a ribbon on the surface, rebuilt per frame ----
      this.RN = 220;
      this.rings = (o.rings || []).map((rg) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((this.RN + 1) * 2 * 3), 3));
        const idx = [];
        for (let k = 0; k < this.RN; k++) { const a = 2 * k, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
        geo.setIndex(idx);
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: this.ACC, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
        m.frustumCulled = false;
        m.visible = false;
        G.add(m);
        return { rg, m };
      });

      // converge highlight (ring in P's tangent plane) + the fix point
      this.conv = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 96), new THREE.MeshBasicMaterial({ color: this.ACC, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      this.conv.rotation.x = -Math.PI / 2;
      this.conv.position.copy(this.Pw).addScaledVector(this.Pn, 0.06);
      G.add(this.conv);
      this.point = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
      this.point.position.copy(this.Pw).addScaledVector(this.Pn, 0.15);
      G.add(this.point);
      this.pointTint = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: this.ACC, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
      this.pointTint.position.copy(this.point.position);
      G.add(this.pointTint);

      this.buildDom();
      this._v = new THREE.Vector3();
      this._a = new THREE.Vector3(); this._b = new THREE.Vector3();
      this.ready = SR.Series.monoReady();
    }

    // ---------------------------------------------------------------- Earth
    earthTexture(seed) {
      const W = 4096, H = 2048, w = 1024, h = 512;
      const small = document.createElement('canvas'); small.width = w; small.height = h;
      const sg = small.getContext('2d');
      const img = sg.createImageData(w, h);
      const Lp = [0, 0, -1];            // texture point that ends up under P
      const land = (x, y, z) => {
        const dx = x - Lp[0], dy = y - Lp[1], dz = z - Lp[2];
        return fbm(x * 1.7 + 11, y * 1.7 + 3, z * 1.7 + 7, seed) + 0.32 * Math.exp(-(dx * dx + dy * dy + dz * dz) / 0.12);
      };
      this._land = land;
      for (let py = 0; py < h; py++) {
        const th = (py + 0.5) / h * Math.PI;
        for (let px = 0; px < w; px++) {
          const ph = (px + 0.5) / w * Math.PI * 2;
          const x = -Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th);
          const L = land(x, y, z);
          const k = 4 * (py * w + px);
          const shore = clamp01((L - 0.5) / 0.03);
          // ocean #03070d -> land #0b131b
          img.data[k] = lerp(3, 11, shore); img.data[k + 1] = lerp(7, 19, shore); img.data[k + 2] = lerp(13, 27, shore); img.data[k + 3] = 255;
        }
      }
      sg.putImageData(img, 0, 0);
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = true;
      g.drawImage(small, 0, 0, W, H);
      // city lights: clustered seeded dots on land (denser around P)
      const rng = SR.makeRng(seed * 7 + 1);
      const toPx = (x, y, z) => {
        const th = Math.acos(Math.max(-1, Math.min(1, y)));
        let ph = Math.atan2(z, -x); if (ph < 0) ph += Math.PI * 2;
        return [ph / (Math.PI * 2) * W, th / Math.PI * H];
      };
      const dot = (x, y, z, a, s) => {
        const [px, py] = toPx(x, y, z);
        const st = Math.max(1, s / Math.max(0.15, Math.sin(Math.acos(Math.max(-1, Math.min(1, y))))));
        g.fillStyle = `rgba(255,214,150,${a.toFixed(3)})`;
        g.fillRect(px - st / 2, py - s / 2, st, s);
      };
      const cities = [];
      const onS = () => { const q = rng.onSphere(); return [q.x, q.y, q.z]; };
      for (let i = 0; i < 2600 && cities.length < 340; i++) {
        const p = onS();
        if (land(p[0], p[1], p[2]) > 0.53) cities.push(p);
      }
      cities.push(Lp);
      for (const cp of cities) {
        const n = 6 + Math.floor(rng.next() * 30);
        const spread = 0.008 + rng.next() * 0.03;
        for (let j = 0; j < n; j++) {
          const x = cp[0] + (rng.next() - 0.5) * spread * 2, y = cp[1] + (rng.next() - 0.5) * spread * 2, z = cp[2] + (rng.next() - 0.5) * spread * 2;
          const l = Math.hypot(x, y, z);
          dot(x / l, y / l, z / l, 0.25 + rng.next() * 0.5, 1.5 + rng.next() * 2);
        }
      }
      for (let i = 0; i < 26000; i++) {
        const p = onS();
        if (land(p[0], p[1], p[2]) > 0.52 && rng.next() < 0.5) dot(p[0], p[1], p[2], 0.12 + rng.next() * 0.3, 1.2 + rng.next() * 1.4);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

    // ---------------------------------------------------------------- phone
    makeScreen() {
      // the phone card: bezel + screen, drawn per frame (also the 3D screen texture)
      const c = document.createElement('canvas'); c.width = 400; c.height = 840;
      // generic dark street map, pre-rendered once (map px; true position at its centre)
      const m = document.createElement('canvas'); m.width = m.height = 1600;
      const g = m.getContext('2d');
      const rng = SR.makeRng(4242);
      g.fillStyle = '#0c141c'; g.fillRect(0, 0, 1600, 1600);
      g.fillStyle = '#0e2019';
      for (let i = 0; i < 26; i++) g.fillRect(rng.range(0, 1500), rng.range(0, 1500), rng.range(60, 180), rng.range(50, 160));
      g.strokeStyle = '#0b2433'; g.lineWidth = 46; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-50, 1180); g.bezierCurveTo(400, 1000, 700, 1350, 1650, 1080); g.stroke();
      const road = (w, col, n, jit) => {
        g.strokeStyle = col; g.lineWidth = w;
        for (let i = 0; i < n; i++) {
          const v = rng.next() < 0.5, p = rng.range(0, 1600), a = rng.range(-jit, jit);
          g.beginPath();
          if (v) { g.moveTo(p, -20); g.lineTo(p + a * 1600, 1620); } else { g.moveTo(-20, p); g.lineTo(1620, p + a * 1600); }
          g.stroke();
        }
      };
      road(3, '#16212b', 70, 0.06);
      road(7, '#1c2a37', 22, 0.08);
      road(12, '#24384a', 7, 0.12);
      return { c, ctx: c.getContext('2d'), map: m, tex: new THREE.CanvasTexture(c) };
    }

    makePhone() {
      const ph = new THREE.Group();
      const w = 0.62, h = 1.3, r = 0.09;
      const shape = new THREE.Shape();
      shape.moveTo(-w / 2 + r, -h / 2); shape.lineTo(w / 2 - r, -h / 2); shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      shape.lineTo(w / 2, h / 2 - r); shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); shape.lineTo(-w / 2 + r, h / 2);
      shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); shape.lineTo(-w / 2, -h / 2 + r); shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 8 });
      geo.translate(0, 0, -0.035);
      ph.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x232b34, metalness: 0.5, roughness: 0.4 })));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, h * 0.955), new THREE.MeshBasicMaterial({ map: this.screen.tex }));
      scr.position.z = 0.052;
      ph.add(scr);
      ph.position.copy(this.Pw).addScaledVector(this.Pn, h / 2 + 0.03);
      return ph;
    }

    drawScreen(t) {
      const o = this.o, A = this.P.accent;
      const { ctx: g, map } = this.screen;
      const W = 400, H = 840;
      g.clearRect(0, 0, W, H);
      const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
      // bezel
      rr(4, 4, W - 8, H - 8, 58); g.fillStyle = '#1a2129'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#3c4854'; g.stroke();
      const sx = 20, sy = 20, sw = W - 40, sh = H - 40;
      g.save(); rr(sx, sy, sw, sh, 42); g.clip();
      // drift + snap state
      let off = 0, zoom = 1;
      const dr = o.drift, sn = o.snap;
      if (dr && t >= dr.at) {
        const k = easeIO((t - dr.at) / dr.dur);
        let back = 0;
        if (sn && t >= sn.at) back = backOut((t - sn.at) / sn.dur);
        off = k * (1 - back);
        zoom = lerp(1, lerp(dr.zoomTo || 0.5, 1, back), k);
      }
      const cx = sx + sw / 2, cy = sy + sh * 0.56;
      g.save(); g.translate(cx, cy); g.scale(zoom, zoom); g.drawImage(map, -800, -800); g.restore();
      // N badge (generic compass)
      g.fillStyle = 'rgba(12,20,28,0.85)'; g.beginPath(); g.arc(sx + sw - 44, sy + 50, 24, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9fb0bf'; g.font = '900 24px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', sx + sw - 44, sy + 51);
      const dx = (dr ? dr.dir[0] : 0) * off * (dr ? dr.px : 0), dy = (dr ? dr.dir[1] : 0) * off * (dr ? dr.px : 0);
      // true-position marker (from just before the drift)
      const mk = dr ? env(t, dr.at - 0.5, 1e9, 0.3, 0.3) : 0;
      if (mk > 0) {
        g.globalAlpha = mk;
        if (off > 0.02) {
          g.setLineDash([10, 9]); g.strokeStyle = 'rgba(200,210,220,0.7)'; g.lineWidth = 4;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx, cy + dy); g.stroke(); g.setLineDash([]);
        }
        g.strokeStyle = '#c8d2da'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 25, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(cx - 36, cy); g.lineTo(cx - 14, cy); g.moveTo(cx + 14, cy); g.lineTo(cx + 36, cy);
        g.moveTo(cx, cy - 36); g.lineTo(cx, cy - 14); g.moveTo(cx, cy + 14); g.lineTo(cx, cy + 36); g.stroke();
        g.globalAlpha = 1;
      }
      // accuracy halo + blue dot
      const hr = pw(o.halo, t, 0);
      if (hr > 1) {
        g.fillStyle = 'rgba(34,211,238,0.16)'; g.strokeStyle = 'rgba(34,211,238,0.55)'; g.lineWidth = 3;
        g.beginPath(); g.arc(cx + dx, cy + dy, hr, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      g.fillStyle = 'rgba(34,211,238,0.22)'; g.beginPath(); g.arc(cx + dx, cy + dy, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d4dee6'; g.beginPath(); g.arc(cx + dx, cy + dy, 19, 0, Math.PI * 2); g.fill();
      g.fillStyle = A; g.beginPath(); g.arc(cx + dx, cy + dy, 14, 0, Math.PI * 2); g.fill();
      // snap flash: cyan rim around the screen
      if (sn) {
        const f = env(t, sn.at + sn.dur * 0.5, sn.at + sn.dur * 0.5 + 0.7, 0.08, 0.6);
        if (f > 0) { g.globalAlpha = f; g.lineWidth = 16; g.strokeStyle = A; rr(sx + 8, sy + 8, sw - 16, sh - 16, 36); g.stroke(); g.globalAlpha = 1; }
      }
      // crossed-out transmit icon (hook)
      const tx = o.txOff ? env(t, o.txOff.start - 1, o.txOff.end, 0.01, 0.35) : 0;
      if (tx > 0) {
        g.globalAlpha = tx;
        g.fillStyle = 'rgba(5,8,13,0.62)'; g.fillRect(sx, sy, sw, sh);
        const ix = cx, iy = sy + sh * 0.33;
        g.fillStyle = 'rgba(16,24,32,0.92)'; g.beginPath(); g.arc(ix, iy, 112, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#3c4854'; g.lineWidth = 4; g.stroke();
        g.strokeStyle = '#6f7a86'; g.fillStyle = '#6f7a86'; g.lineWidth = 11; g.lineCap = 'round';
        g.beginPath(); g.moveTo(ix, iy - 8); g.lineTo(ix, iy + 70); g.stroke();
        g.beginPath(); g.moveTo(ix - 30, iy + 70); g.lineTo(ix + 30, iy + 70); g.stroke();
        g.beginPath(); g.arc(ix, iy - 14, 13, 0, Math.PI * 2); g.fill();
        for (const r of [38, 66]) {
          g.beginPath(); g.arc(ix, iy - 14, r, -Math.PI * 0.27, Math.PI * 0.27); g.stroke();
          g.beginPath(); g.arc(ix, iy - 14, r, Math.PI * 0.73, Math.PI * 1.27); g.stroke();
        }
        g.strokeStyle = '#05080d'; g.lineWidth = 26; g.beginPath(); g.moveTo(ix - 76, iy - 76); g.lineTo(ix + 76, iy + 76); g.stroke();
        g.strokeStyle = '#b4bec8'; g.lineWidth = 12; g.beginPath(); g.moveTo(ix - 76, iy - 76); g.lineTo(ix + 76, iy + 76); g.stroke();
        g.lineCap = 'butt'; g.globalAlpha = 1;
      }
      g.restore();
      this.screen.tex.needsUpdate = true;
    }

    // ------------------------------------------------------------ satellites
    makeSat(i) {
      const sat = new THREE.Group();
      const foil = new THREE.MeshStandardMaterial({ color: 0x7d6632, metalness: 0.5, roughness: 0.6 });
      const pc = document.createElement('canvas'); pc.width = 128; pc.height = 64;
      const pg = pc.getContext('2d');
      pg.fillStyle = '#1b2f57'; pg.fillRect(0, 0, 128, 64);
      pg.strokeStyle = '#4a6396'; pg.lineWidth = 2;
      for (let x = 0; x <= 128; x += 16) { pg.beginPath(); pg.moveTo(x, 0); pg.lineTo(x, 64); pg.stroke(); }
      for (let y = 0; y <= 64; y += 16) { pg.beginPath(); pg.moveTo(0, y); pg.lineTo(128, y); pg.stroke(); }
      const panel = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(pc), metalness: 0.3, roughness: 0.5, emissive: 0x08142a });
      sat.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 1.1), foil));
      for (const sx of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.9), panel); p.position.x = sx * 1.85; sat.add(p);
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), foil); strut.rotation.z = Math.PI / 2; strut.position.x = sx * 0.62; sat.add(strut);
      }
      const ant = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x7f8893, metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide }));
      ant.rotation.x = -Math.PI / 2; ant.position.z = 0.75;
      sat.add(ant);
      const s = this.o.satScale || 0.5;
      sat.scale.set(s, s, s);
      return sat;
    }

    satPos(st, t, out) {
      const a = (this.o.satSpeed || 0) * t;
      return out.copy(st.d).multiplyScalar(Math.cos(a)).addScaledVector(st.mv, Math.sin(a)).multiplyScalar(this.RO);
    }

    // ------------------------------------------------------------------ DOM
    buildDom() {
      const ui = document.getElementById('ui');
      const P = this.P;
      this.under = SR.Series.frameLayer(ui, 6);           // scene scrim + bottom shade (under captions)
      this.scrim = document.createElement('div');
      Object.assign(this.scrim.style, { position: 'absolute', inset: '0', background: '#05080d', opacity: '0' });
      this.under.appendChild(this.scrim);
      if (this.o.bottomShade) {
        const bs = document.createElement('div');
        Object.assign(bs.style, { position: 'absolute', left: '0', right: '0', bottom: '0', height: '40%', opacity: String(this.o.bottomShade),
          background: 'linear-gradient(to top, rgba(5,8,13,0.95) 0%, rgba(5,8,13,0.6) 45%, rgba(5,8,13,0) 100%)' });
        this.under.appendChild(bs);
      }
      this.layer = SR.Series.frameLayer(ui, 12);
      const NS = 'http://www.w3.org/2000/svg';
      this.svg = document.createElementNS(NS, 'svg');
      this.svg.setAttribute('width', '1080'); this.svg.setAttribute('height', '1920');
      Object.assign(this.svg.style, { position: 'absolute', left: '0', top: '0', overflow: 'visible' });
      this.layer.appendChild(this.svg);
      const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || this.svg).appendChild(e); return e; };
      this.mk = mk;
      // chevrons: 3 per satellite
      this.chev = this.sats.map(() => [0, 1, 2].map(() => mk('path', { d: 'M 0 -20 L 0 10 M -11 0 L 0 12 L 11 0', fill: 'none', stroke: P.accent, 'stroke-width': '5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '0' })));
      // dimension line
      this.dim = mk('g', { opacity: '0' });
      this.dimLine = mk('line', { stroke: '#d6e2ec', 'stroke-width': '3' }, this.dim);
      this.dimT1 = mk('line', { stroke: '#d6e2ec', 'stroke-width': '3' }, this.dim);
      this.dimT2 = mk('line', { stroke: '#d6e2ec', 'stroke-width': '3' }, this.dim);
      // sat4 -> phone link + inset leader
      this.link = mk('line', { stroke: P.accent, 'stroke-width': '3', 'stroke-dasharray': '10 9', opacity: '0' });
      this.leader = mk('g', { opacity: '0' });
      this.leaderLine = mk('line', { stroke: '#c8d2da', 'stroke-width': '2.5' }, this.leader);
      this.leaderRing = mk('circle', { r: '30', fill: 'none', stroke: '#c8d2da', 'stroke-width': '2.5' }, this.leader);

      const label = (txt, size, color) => {
        const el = document.createElement('div');
        el.textContent = txt;
        Object.assign(el.style, { position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', opacity: '0',
          fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: size + 'px', color, letterSpacing: '1px',
          textShadow: '0 0 10px rgba(0,0,0,0.95), 0 3px 12px rgba(0,0,0,0.9)' });
        this.layer.appendChild(el);
        return el;
      };
      this.satLabelEls = this.sats.map((st) => label(st.s.name, 28, '#c9d4de'));
      this.dimLabel = label(this.o.dimLine ? this.o.dimLine.text : '', 40, '#ffffff');
      // message tag
      this.tag = document.createElement('div');
      Object.assign(this.tag.style, { position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', opacity: '0',
        padding: '10px 16px', borderRadius: '10px', border: `2px solid ${P.accent}`, background: 'rgba(5,8,13,0.82)',
        fontFamily: SR.Series.MONO, fontWeight: '700', fontSize: '30px', color: '#ffffff' });
      this.tagHead = document.createElement('span'); this.tagHead.textContent = "I'M HERE · "; this.tagHead.style.color = P.accent;
      this.tagTime = document.createElement('span');
      this.tag.appendChild(this.tagHead); this.tag.appendChild(this.tagTime);
      this.layer.appendChild(this.tag);
      // clock-fix chip
      this.fix = document.createElement('div');
      Object.assign(this.fix.style, { position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', opacity: '0', display: 'flex', alignItems: 'center', gap: '10px',
        padding: '8px 16px 8px 10px', borderRadius: '999px', border: `2px solid ${P.accent}`, background: 'rgba(5,8,13,0.82)',
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: '30px', color: '#ffffff', letterSpacing: '1px' });
      this.fix.innerHTML = `<svg width="38" height="38" viewBox="0 0 38 38"><circle cx="19" cy="19" r="15" fill="none" stroke="${P.accent}" stroke-width="3.5"/><path d="M19 10 V19 L25 23" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></svg><span>CLOCK FIX</span>`;
      this.layer.appendChild(this.fix);
      // inset (magnified phone card)
      this.inset = this.screen.c;
      Object.assign(this.inset.style, { position: 'absolute', left: '0', top: '0', transformOrigin: '0 0', opacity: '0',
        filter: 'drop-shadow(0 10px 30px rgba(0,0,0,0.75))' });
      this.layer.appendChild(this.inset);
    }

    proj(v) {
      const p = this._v.copy(v).project(this.cam);
      return { x: (p.x + 1) / 2 * 1080, y: (1 - p.y) / 2 * 1920 };
    }

    // ---------------------------------------------------------------- update
    update(t) {
      const o = this.o;
      const on = t >= o.start && t <= o.end;
      this.group.visible = on;
      this.layer.style.display = this.under.style.display = on ? 'block' : 'none';
      if (!on) return;
      const rig = global.__rig;
      const cam = (this.cam = rig && rig.camera);
      if (!cam) return;

      // camera (eased segments), then re-centre the starfield on it
      if (o.camera) {
        const k = seg(o.camera, t);
        cam.position.fromArray(k[1]);
        cam.lookAt(this._a.fromArray(k[2]));
        if (k[3] && Math.abs(cam.fov - k[3]) > 1e-4) { cam.fov = k[3]; cam.updateProjectionMatrix(); }
        cam.updateMatrixWorld(true);
        if (rig.starfield) rig.starfield.update(t);
      }

      // satellites
      for (const st of this.sats) {
        this.satPos(st, t, st.pos);
        st.body.position.copy(st.pos);
        st.body.lookAt(0, 0, 0);
        st.body.rotateZ(0.25 * Math.sin(t * 0.3 + st.i));
        st.glow.position.copy(st.pos);
        let g = 0;
        for (const p of o.pulses || []) if (p.sat === st.i) g = Math.max(g, env(t, p.at, p.at + 0.9, 0.12, 0.7));
        for (const h of o.highlight || []) if (h.sat === st.i) g = Math.max(g, 0.75 * env(t, h.at, h.end, 0.25, 0.4));
        for (const sp of o.spheres || []) if (sp.sat === st.i) g = Math.max(g, env(t, sp.at, sp.at + 0.7, 0.08, 0.6));
        st.glow.material.opacity = g;
        const sc = (o.satScale || 0.5) * (5 + 3 * g);
        st.glow.scale.set(sc, sc, 1);
      }

      // signal spheres: radius grows to |sat - P| (the phone is always on it)
      for (const { sp, m } of this.spheres) {
        const st = this.sats[sp.sat];
        const a = env(t, sp.at, sp.end, 0.05, 0.6);
        m.visible = a > 0;
        if (!m.visible) continue;
        const dist = st.pos.distanceTo(this.Pw);
        const k = easeOut((t - sp.at) / sp.dur);
        const r = Math.max(0.05, dist * k);
        m.position.copy(st.pos);
        m.scale.set(r, r, r);
        const settled = clamp01((t - sp.at - sp.dur) / 0.6);
        m.material.uniforms.uRim.value = lerp(1, sp.rest != null ? sp.rest : 0.35, settled);
        m.material.uniforms.uOpacity.value = a * pw(sp.fade, t, 1);
      }

      // rings: circle through P with axis = sat direction, ribbon on the surface
      for (const { rg, m } of this.rings) {
        const a = env(t, rg.at, rg.end, 0.05, 0.5);
        m.visible = a > 0;
        if (!m.visible) continue;
        m.material.opacity = 0.95 * a * pw(rg.fade, t, 1);
        const n = this._a.copy(this.sats[rg.sat].pos).normalize();
        const R = this.R, h = this.Pw.dot(n);
        const rho = Math.sqrt(Math.max(1e-6, R * R - h * h));
        const c = n.clone().multiplyScalar(h);
        const u = this.Pw.clone().sub(c).divideScalar(rho);
        const v = new THREE.Vector3().crossVectors(n, u);
        const span = Math.PI * easeIO((t - rg.at) / rg.dur);
        const pos = m.geometry.attributes.position.array;
        const half = (rg.width || 0.09) / 2, lift = R * 1.003;
        const X = new THREE.Vector3(), rd = new THREE.Vector3();
        for (let k = 0; k <= this.RN; k++) {
          const th = (k / this.RN * 2 - 1) * span;
          rd.copy(u).multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th));
          for (let s = 0; s < 2; s++) {
            X.copy(c).addScaledVector(rd, rho + (s ? half : -half)).normalize().multiplyScalar(lift);
            pos.set([X.x, X.y, X.z], (2 * k + s) * 3);
          }
        }
        m.geometry.attributes.position.needsUpdate = true;
      }

      // converge -> one point; fix flash
      const cv = o.converge;
      if (cv) {
        const k = easeIO((t - cv.at) / cv.dur);
        const a = env(t, cv.at, cv.at + cv.dur + 0.4, 0.1, 0.4);
        this.conv.material.opacity = 0.9 * a;
        const s = lerp(cv.from || 3.2, 0.2, k);
        this.conv.scale.set(s, s, s);
      }
      let pa = cv ? env(t, cv.at + cv.dur * 0.85, cv.end, 0.1, 0.5) : 0;
      if (o.flash) pa = Math.max(pa, 1.6 * env(t, o.flash.at, o.flash.at + 0.9, 0.06, 0.8));
      this.point.material.opacity = Math.min(1, pa * 0.85);
      this.pointTint.material.opacity = Math.min(1, pa);
      const ps = 1.1 + 0.9 * Math.max(0, pa - 1) + 0.12 * Math.sin(t * 6);
      this.point.scale.set(ps * 0.7, ps * 0.7, 1);
      this.pointTint.scale.set(ps * 2.2, ps * 2.2, 1);

      // phone screen (canvas -> inset + 3D screen)
      this.drawScreen(t);

      // ---------------- projected DOM ----------------
      this.scrim.style.opacity = String(pw(o.scrim, t, 0));
      const pp = this.proj(this.phone.position);
      // satellite labels
      const satP = this.sats.map((st) => this.proj(st.pos));
      const la = o.satLabels ? env(t, o.satLabels.start, o.satLabels.end, 0.3, 0.3) : 0;
      const placed = [];   // label boxes already placed this frame (overlap -> push down)
      this.sats.forEach((st, i) => {
        const el = this.satLabelEls[i];
        let hi = 0;
        for (const h of o.highlight || []) if (h.sat === i) hi = Math.max(hi, env(t, h.at, h.end, 0.2, 0.3));
        const inFrame = satP[i].x > 30 && satP[i].x < 1050 && satP[i].y > 230 && satP[i].y < 1450;
        el.style.opacity = String(inFrame ? la : 0);
        el.style.color = hi > 0.5 ? this.P.accent : '#c9d4de';
        if (la <= 0 || !inFrame) return;
        const w = el.offsetWidth || 90;
        const x = Math.max(60, Math.min(883 - w, satP[i].x - w / 2));
        let y = Math.max(240, Math.min(1290, satP[i].y + 38));
        for (const b of placed) if (x < b.x + b.w + 12 && b.x < x + w + 12 && Math.abs(y - b.y) < 36) y = b.y + 36;
        placed.push({ x, y, w });
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
      // downward-only chevrons
      const ar = o.arrows;
      const aa = ar ? env(t, ar.start, ar.end, 0.4, 0.4) : 0;
      this.chev.forEach((list, i) => list.forEach((el, j) => {
        if (aa <= 0 || (ar.sats && ar.sats.indexOf(i) < 0)) { el.setAttribute('opacity', '0'); return; }
        const f = ((t * 0.55 + j / 3 + i * 0.13) % 1 + 1) % 1;
        const a = satP[i], b = pp;
        const x = lerp(a.x, b.x, lerp(0.18, 0.86, f)), y = lerp(a.y, b.y, lerp(0.18, 0.86, f));
        const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI - 90;
        el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
        el.setAttribute('opacity', (aa * 0.7 * Math.sin(Math.PI * f)).toFixed(3));
      }));
      // message tag ("I'M HERE · 12:00:00.000000000", digits ticking)
      const tg = o.tag;
      const ta = tg ? env(t, tg.at, tg.end, 0.25, 0.35) : 0;
      this.tag.style.opacity = String(ta);
      if (ta > 0) {
        const e = Math.max(0, t - tg.at);
        const ss = Math.floor(e), ns = Math.floor((e - ss) * 1e9);
        this.tagTime.textContent = `12:00:${String(ss).padStart(2, '0')}.${String(ns).padStart(9, '0')}`;
        const sp = satP[tg.sat], w = this.tag.offsetWidth || 520;
        const rise = 60 * easeOut((t - tg.at) / 0.8);
        const x = Math.max(60, Math.min(883 - w, sp.x + (tg.dx || 0)));
        const y = Math.max(240, Math.min(1240, sp.y + (tg.dy || -90) - rise));
        this.tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
      // dimension line sat -> ground
      const dl = o.dimLine;
      const da = dl ? env(t, dl.at, dl.end, 0.2, 0.35) : 0;
      this.dim.setAttribute('opacity', da.toFixed(3));
      this.dimLabel.style.opacity = String(dl ? env(t, dl.at + dl.dur * 0.5, dl.end, 0.25, 0.35) : 0);
      if (da > 0) {
        const st = this.sats[dl.sat];
        const a = satP[dl.sat], g = this.proj(this._b.copy(st.pos).normalize().multiplyScalar(this.R));
        const k = easeIO((t - dl.at) / dl.dur);
        const bx = lerp(a.x, g.x, k), by = lerp(a.y, g.y, k);
        const L = Math.hypot(g.x - a.x, g.y - a.y) || 1, nx = -(g.y - a.y) / L * 16, ny = (g.x - a.x) / L * 16;
        const set = (el, x1, y1, x2, y2) => { el.setAttribute('x1', x1.toFixed(1)); el.setAttribute('y1', y1.toFixed(1)); el.setAttribute('x2', x2.toFixed(1)); el.setAttribute('y2', y2.toFixed(1)); };
        set(this.dimLine, a.x, a.y + 30, bx, by);
        set(this.dimT1, a.x - nx, a.y + 30 - ny, a.x + nx, a.y + 30 + ny);
        set(this.dimT2, bx - nx, by - ny, bx + nx, by + ny);
        this.dimT2.setAttribute('opacity', k > 0.98 ? '1' : '0');
        const w = this.dimLabel.offsetWidth || 220;
        const mx = (a.x + g.x) / 2 + (dl.side === 'left' ? -w - 26 : 26), my = (a.y + g.y) / 2 - 24;
        this.dimLabel.style.transform = `translate(${Math.max(60, Math.min(883 - w, mx)).toFixed(1)}px, ${my.toFixed(1)}px)`;
      }
      // SAT4 link + CLOCK FIX chip
      const cf = o.clockFix;
      const ca = cf ? env(t, cf.at, cf.end, 0.25, 0.35) : 0;
      this.link.setAttribute('opacity', (ca * 0.8).toFixed(3));
      this.fix.style.opacity = String(ca);
      if (ca > 0) {
        const a = satP[cf.sat];
        this.link.setAttribute('x1', a.x.toFixed(1)); this.link.setAttribute('y1', a.y.toFixed(1));
        this.link.setAttribute('x2', pp.x.toFixed(1)); this.link.setAttribute('y2', pp.y.toFixed(1));
        const w = this.fix.offsetWidth || 240;
        const x = Math.max(60, Math.min(883 - w, pp.x + (cf.dx != null ? cf.dx : 50))), y = pp.y + (cf.dy != null ? cf.dy : -30);
        this.fix.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(0.85 + 0.15 * backOut((t - cf.at) / 0.35)).toFixed(3)})`;
      }
      // inset: magnified phone card + leader to the 3D phone
      const ik = o.inset ? seg(o.inset, t) : null;
      const ia = ik ? clamp01(ik[4]) : 0;
      this.inset.style.opacity = String(ia);
      const lda = ia * pw(o.insetLeader, t, 1);
      this.leader.setAttribute('opacity', lda.toFixed(3));
      if (ia > 0) {
        const hpx = ik[3], s = hpx / 840, wpx = 400 * s;
        const x = ik[1] - wpx / 2, y = ik[2] - hpx / 2;
        this.inset.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
        if (lda > 0) {
          const ex = Math.max(x + 20, Math.min(x + wpx - 20, pp.x)), ey = pp.y < y ? y : y + hpx;
          this.leaderLine.setAttribute('x1', ex.toFixed(1)); this.leaderLine.setAttribute('y1', ey.toFixed(1));
          const dx = pp.x - ex, dy = pp.y - ey, L = Math.hypot(dx, dy) || 1;
          this.leaderLine.setAttribute('x2', (pp.x - dx / L * 30).toFixed(1)); this.leaderLine.setAttribute('y2', (pp.y - dy / L * 30).toFixed(1));
          this.leaderRing.setAttribute('cx', pp.x.toFixed(1)); this.leaderRing.setAttribute('cy', pp.y.toFixed(1));
        }
      }
    }

    get position() { return this.group.position; }
  }

  SR.OrbitShell = OrbitShell;
})(window);
