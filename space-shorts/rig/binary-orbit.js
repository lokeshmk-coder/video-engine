/*
 * BINARY ORBIT — a self-contained Three.js scene in its own full-bleed
 * overlay: two equal suns circling their common centre, Earth circling
 * both (a circumbinary, "P-type" orbit), with faint orbit rings and
 * fading comet trails. Built for config/two-suns.js (B3, B4).
 *
 * Same look as the black-hole / sun shorts: it reuses SR.CelestialBody
 * (textured Sun + Earth, corona sprites, star PointLights, so Earth is lit
 * by BOTH suns) and SR.Starfield, with an UnrealBloom pass and the
 * 0x5ec6ff orbit-line cyan of rig/orbit-ring.js. It owns its WebGL
 * renderer, so it layers like any DOM overlay and needs no rig.js bodies.
 *
 * MODES
 *   'orbit'      the system as described (B3)
 *   'habitable'  adds, on their own clocks (B4):
 *                  hzAt       habitable-zone band fades in around the
 *                             ONE-sun position (Kasting et al. 1993
 *                             conservative 0.95–1.37 AU)
 *                  hzShiftAt  band slides out by √2 (twice the light ->
 *                             same flux at √2 the distance: 1.34–1.94)
 *                  expandAt   Earth's orbit grows 1.0 -> expandTo (1.41);
 *                             a dashed ghost of the old orbit stays at 1.0,
 *                             a measure bar + "~40% FARTHER" label appear
 *                  refFadeAt  ghost ring + its "ONE SUN" tag fade out
 *                Before hzAt it renders exactly like 'orbit', so one
 *                instance can span B3 + B4 with no cut.
 *
 * SCALE (scene units; U = Earth's 1.0 orbit): binary separation 0.3 U —
 * inside the Holman & Wiegert (1999) limit (~2.4 a_bin for equal masses,
 * e = 0), so 1.0 U and 1.41 U are both stable. Body sizes and the speed
 * ratio are exaggerated for legibility: a `footnote` says so.
 *
 * Every animated quantity is a closed-form function of t (angles, radii,
 * camera); trails are rebuilt from those, so any frame renders identically
 * when seeked out of order.
 *
 * opts:
 *   start, end, fade?(0.06)
 *   mode?('orbit')
 *   binaryPeriod?(2.6)   s per binary revolution
 *   earthPeriod?(22)     s per Earth revolution (at 1.0 U)
 *   phase?: { binary, earth }   radians at t = 0
 *   hzAt, hzShiftAt, hzShiftDur?(1.4), expandAt, expandDur?(2.0),
 *   expandTo?(Math.SQRT2), labelAt?, refFadeAt?, refFadeDur?(1.0)
 *   camera?: { dist, distTo?, elev, az, azRate, lookY?, shiftX?(60), shiftY?(0) }
 *                        degrees; distTo is reached as the orbit expands;
 *                        shiftX moves the image left (px) for the right rail,
 *                        shiftY moves it up (px)
 *   measureAngle?        radians for the measure bar (default: camera side)
 *   titles?: [{ at, text, color? }]   top title, latest wins
 *   labels?(true)        EARTH tag; habitable-mode tags
 *   footnote?('SIZES AND SPEEDS NOT TO SCALE')
 *   footnoteTop?         CSS top for the footnote (default: bottom 3.2%)
 *   farLabelAbove?(false) put "~40% FARTHER" above the bar's outer end
 *   bloom?: { strength, radius, threshold }
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
  const lerp = (a, b, x) => a + (b - a) * x;
  const D2R = Math.PI / 180;

  const CYAN = 0x5ec6ff;
  const HEAD = '"Arial Black", Arial, "Segoe UI", sans-serif';
  const U = 60;          // 1.0 orbit radius, scene units
  const A_BIN = 0.3 * U;  // binary separation
  const HZ_IN = 0.95, HZ_OUT = 1.37; // one-Sun conservative HZ, AU

  // flat ribbon arc in the XZ plane; per-vertex colour fades along it
  // (additive blending, so fading the colour to black fades it out)
  function arcGeometry(r, w, a0, len, seg, fade, color) {
    const pos = [], col = [], idx = [];
    const c = new THREE.Color(color);
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, a = a0 + len * u;
      const k = fade ? fade(u) : 1;
      for (const rr of [r - w / 2, r + w / 2]) {
        pos.push(Math.cos(a) * rr, 0, Math.sin(a) * rr);
        col.push(c.r * k, c.g * k, c.b * k);
      }
      if (i < seg) { const b = 2 * i; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }
  const lineMat = () => new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide,
  });

  class BinaryOrbit {
    constructor(mountEl, opts) {
      this.opts = Object.assign({
        fade: 0.06, mode: 'orbit', binaryPeriod: 2.6, earthPeriod: 22,
        hzShiftDur: 1.4, expandDur: 2.0, expandTo: Math.SQRT2, refFadeDur: 1.0,
        titles: [], labels: true, footnote: 'SIZES AND SPEEDS NOT TO SCALE',
      }, opts);
      const o = this.opts;
      o.phase = Object.assign({ binary: 0.6, earth: 2.2 }, o.phase);
      o.camera = Object.assign({ dist: 280, elev: 52, az: 0, azRate: 1.2, lookY: 0, shiftX: 60, shiftY: 0 }, o.camera);
      const R = (global.SR_CONFIG && global.SR_CONFIG.render) || { width: 1080, height: 1920 };
      const W = this.W = R.width, H = this.H = R.height;

      // ---- DOM ----
      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%',
        opacity: '0', zIndex: '9', pointerEvents: 'none', background: '#02030a', overflow: 'hidden',
      });
      mountEl.appendChild(this.root);

      const renderer = this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1);
      renderer.setSize(W, H, false);
      Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
      this.root.appendChild(renderer.domElement);

      const scene = this.scene = new THREE.Scene();
      scene.background = new THREE.Color(0x02030a);
      const camera = this.camera = new THREE.PerspectiveCamera(45, W / H, 0.5, 6000);
      // shift the image left so the widest orbit stays clear of the right rail
      // (shiftY > 0 moves it UP, e.g. to clear a raised caption band)
      if (o.camera.shiftX || o.camera.shiftY) camera.setViewOffset(W, H, o.camera.shiftX, o.camera.shiftY, W, H);
      scene.add(new THREE.AmbientLight(0x1a2233, 0.35));

      const bc = Object.assign({ strength: 1.15, radius: 0.6, threshold: 0.55 }, o.bloom);
      this.composer = new THREE.EffectComposer(renderer);
      this.composer.setSize(W, H);
      this.composer.addPass(new THREE.RenderPass(scene, camera));
      this.composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(W, H), bc.strength, bc.radius, bc.threshold));

      this.stars = new SR.Starfield(scene, {
        seed: 20111015,
        layers: [
          { count: 2600, spread: 2600, size: 1.1, opacity: 0.45, drift: 0.002, color: 0xbcd3ff },
          { count: 1500, spread: 1700, size: 1.8, opacity: 0.7, drift: 0.005, color: 0xffffff },
          { count: 700, spread: 1000, size: 2.7, opacity: 0.92, drift: 0.011, color: 0xfff2df },
        ],
      }, camera);

      // same Sun look as what-if-sun-disappeared.js, scaled to radius 3.6
      const sunOpts = (id) => ({
        id, kind: 'star', radius: 3.6, position: [0, 0, 0],
        emissiveIntensity: 2.4, rimColor: 0xffd27f, rimOpacity: 0.5, rimScale: 1.25, spin: 0.15,
        coronaColor: 0xffcf87, coronaScale: 4.2, coronaOpacity: 0.85,
        light: { color: 0xffe6c4, intensity: 1.5, distance: 1500 },
      });
      this.sunA = new SR.CelestialBody(scene, sunOpts('sunA'));
      this.sunB = new SR.CelestialBody(scene, sunOpts('sunB'));
      this.earth = new SR.CelestialBody(scene, {
        id: 'earth', kind: 'planet', radius: 4.8, position: [U, 0, 0],
        color: 0x26618f, emissive: 0x0a1a2c, emissiveIntensity: 0.34, roughness: 0.85, metalness: 0.1,
        rimColor: 0x8fd0ff, rimOpacity: 0.3, rimScale: 1.05, spin: 0.25, seed: 5,
        surface: { strength: 0.8, freq: 0.1, warp: 0.35, accent: 0x2f7d55 }, fresnelPower: 3.0,
      });

      // ---- orbit lines (rebuilt per frame where radius/angle change) ----
      this.lines = {};
      const addLine = (name) => {
        const m = new THREE.Mesh(new THREE.BufferGeometry(), lineMat());
        m.renderOrder = 2;
        scene.add(m);
        this.lines[name] = m;
      };
      ['binRing', 'sunTrailA', 'sunTrailB', 'earthRing', 'earthTrail', 'refRing', 'measure'].forEach(addLine);

      // habitable-zone band: annulus with soft inner/outer edges (shader)
      this.hzMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { uIn: { value: HZ_IN * U }, uOut: { value: HZ_OUT * U }, uOpacity: { value: 0 } },
        vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'uniform float uIn; uniform float uOut; uniform float uOpacity; varying vec2 vP;',
          'void main(){',
          '  float r = length(vP); float w = uOut - uIn;',
          '  float e = smoothstep(uIn - 0.12*w, uIn + 0.18*w, r) * (1.0 - smoothstep(uOut - 0.18*w, uOut + 0.12*w, r));',
          '  float u = clamp((r - uIn) / w, 0.0, 1.0);',
          '  vec3 c = mix(vec3(0.20, 0.85, 0.55), vec3(0.20, 0.60, 0.95), u);',
          '  gl_FragColor = vec4(c * e * uOpacity, 1.0);',
          '}',
        ].join('\n'),
      });
      const hzGeo = new THREE.RingGeometry(0.5 * U, 3.2 * U, 160, 1);
      hzGeo.rotateX(-Math.PI / 2);
      this.hz = new THREE.Mesh(hzGeo, this.hzMat);
      this.hz.renderOrder = 1;
      scene.add(this.hz);

      // ---- DOM labels ----
      const mkLabel = (size, color) => {
        const n = document.createElement('div');
        Object.assign(n.style, {
          position: 'absolute', left: '0', top: '0', fontFamily: HEAD, fontWeight: '900',
          fontSize: size + 'px', color, letterSpacing: '1.5px', whiteSpace: 'nowrap',
          textShadow: '0 0 10px rgba(0,0,0,0.95), 0 3px 14px rgba(0,0,0,0.9)', opacity: '0',
          willChange: 'transform, opacity',
        });
        this.root.appendChild(n);
        return n;
      };
      this.lblEarth = mkLabel(36, '#cfe6f2'); this.lblEarth.textContent = 'EARTH';
      this.lblRef = mkLabel(32, 'rgba(207,230,242,0.9)'); this.lblRef.textContent = 'ONE SUN';
      this.lblHz = mkLabel(32, '#6ff0b8'); this.lblHz.textContent = 'LIQUID-WATER ZONE';
      this.lblFar = mkLabel(50, '#ffe066'); this.lblFar.textContent = '~40% FARTHER';
      this.title = document.createElement('div');
      Object.assign(this.title.style, {
        position: 'absolute', left: '5%', right: '15%', top: '9%', textAlign: 'center',
        fontFamily: HEAD, fontWeight: '900', fontSize: '50px', lineHeight: '1.08', letterSpacing: '2px',
        color: '#fff', textShadow: '0 0 14px rgba(0,0,0,0.9), 0 4px 18px rgba(0,0,0,0.85)',
      });
      this.root.appendChild(this.title);
      if (o.footnote) {
        const f = document.createElement('div');
        f.textContent = o.footnote;
        Object.assign(f.style, {
          position: 'absolute', left: '0', right: '15%', textAlign: 'center',
          ...(o.footnoteTop ? { top: o.footnoteTop } : { bottom: '3.2%' }),
          fontFamily: '"Arial", sans-serif', fontWeight: '700', fontSize: '19px', letterSpacing: '1.5px',
          color: 'rgba(207,230,242,0.55)',
        });
        this.root.appendChild(f);
      }

      this.ready = Promise.all([this.sunA.ready, this.sunB.ready, this.earth.ready]).then(() => {
        renderer.compile(scene, camera);
      });
    }

    // ---- closed-form state at t ----
    state(t) {
      const o = this.opts, hab = o.mode === 'habitable';
      const thB = o.phase.binary + (2 * Math.PI * t) / o.binaryPeriod;
      const ex = hab && o.expandAt != null ? smooth((t - o.expandAt) / o.expandDur) : 0;
      const rE = lerp(1, o.expandTo, ex);
      // Earth's angular speed follows Kepler's 3rd law as the orbit grows
      // (omega ∝ r^-1.5), blended over the same smoothstep as the radius;
      // the angle is its exact integral (∫ smoothstep = x³ - x⁴/2)
      const w1 = (2 * Math.PI) / o.earthPeriod, w2 = w1 * Math.pow(o.expandTo, -1.5);
      let thE = o.phase.earth + w1 * t;
      if (hab && o.expandAt != null && t > o.expandAt) {
        const D = o.expandDur, x = Math.min(1, (t - o.expandAt) / D);
        const ramp = w1 * x * D + (w2 - w1) * D * (x * x * x - 0.5 * x * x * x * x);
        const tail = Math.max(0, t - o.expandAt - D) * w2;
        thE = o.phase.earth + w1 * o.expandAt + ramp + tail;
      }
      const hzOn = hab && o.hzAt != null ? smooth((t - o.hzAt) / 0.6) : 0;
      const hzK = hab && o.hzShiftAt != null ? lerp(1, Math.SQRT2, smooth((t - o.hzShiftAt) / o.hzShiftDur)) : 1;
      const refOn = hab && o.expandAt != null
        ? smooth((t - (o.hzAt != null ? o.hzAt : o.expandAt)) / 0.5) * (1 - smooth((t - (o.refFadeAt != null ? o.refFadeAt : 1e9)) / o.refFadeDur))
        : 0;
      const farOn = hab && o.labelAt != null ? smooth((t - o.labelAt) / 0.3) : 0;
      return { thB, thE, rE, ex, hzOn, hzK, refOn, farOn };
    }

    update(t) {
      const o = this.opts;
      if (t < o.start - o.fade || t > o.end + o.fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - o.start + o.fade) / o.fade);
      const fout = Math.min(1, Math.max(0, (o.end + o.fade - t) / o.fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      const s = this.state(t);
      const half = A_BIN / 2;
      const pA = new THREE.Vector3(Math.cos(s.thB) * half, 0, Math.sin(s.thB) * half);
      const pB = pA.clone().multiplyScalar(-1);
      const rE = s.rE * U;
      const pE = new THREE.Vector3(Math.cos(s.thE) * rE, 0, Math.sin(s.thE) * rE);
      this.sunA.basePos.copy(pA); this.sunB.basePos.copy(pB); this.earth.basePos.copy(pE);
      this.sunA.update(t); this.sunB.update(t); this.earth.update(t);

      // camera: slow azimuth drift; dolly out as the orbit grows
      const c = o.camera;
      const dist = lerp(c.dist, c.distTo != null ? c.distTo : c.dist, s.ex);
      const az = (c.az + c.azRate * t) * D2R, el = c.elev * D2R;
      this.camera.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist + c.lookY, Math.cos(az) * Math.cos(el) * dist);
      this.camera.lookAt(0, c.lookY, 0);
      this.camera.updateMatrixWorld();
      this.stars.update(t);

      // lines
      const L = this.lines;
      const setGeo = (m, g) => { m.geometry.dispose(); m.geometry = g; };
      const trailFade = (u) => Math.pow(u, 1.6);
      setGeo(L.binRing, arcGeometry(half, 0.35, 0, Math.PI * 2, 96, null, 0x2a4a66));
      // trails trail BEHIND the motion (angles increase with t): arc ends at the body
      setGeo(L.sunTrailA, arcGeometry(half, 0.9, s.thB - 2.4, 2.4, 64, trailFade, 0xffc67a));
      setGeo(L.sunTrailB, arcGeometry(half, 0.9, s.thB + Math.PI - 2.4, 2.4, 64, trailFade, 0xffc67a));
      setGeo(L.earthRing, arcGeometry(rE, 0.55, 0, Math.PI * 2, 256, null, 0x24506e));
      setGeo(L.earthTrail, arcGeometry(rE, 1.3, s.thE - 1.5, 1.5, 96, trailFade, CYAN));
      // note: arcGeometry's angle runs +x -> +z; body positions use the same param

      // habitable extras
      this.hzMat.uniforms.uIn.value = HZ_IN * U * s.hzK;
      this.hzMat.uniforms.uOut.value = HZ_OUT * U * s.hzK;
      this.hzMat.uniforms.uOpacity.value = 0.42 * s.hzOn;
      if (s.refOn > 0.001) {
        // dashed ghost of the one-sun orbit at 1.0
        const g = arcGeometry(U, 0.6, 0, Math.PI * 2, 360, (u) => ((u * 60) % 1 < 0.55 ? s.refOn : 0), 0xcfe6f2);
        setGeo(L.refRing, g);
      } else setGeo(L.refRing, new THREE.BufferGeometry());
      // measure bar along a fixed direction facing the camera-right side
      // default: toward the camera side of the ring (bottom of frame), a
      // little off-centre so it misses the suns' glow
      const camAz = (c.az + c.azRate * t) * D2R;
      const mDir = o.measureAngle != null ? o.measureAngle : Math.atan2(Math.cos(camAz), Math.sin(camAz)) - 0.45;
      if (s.farOn > 0.001 && s.rE > 1.001) {
        const len = (s.rE - 1) * U;
        const g = new THREE.BufferGeometry();
        const ca = Math.cos(mDir), sa = Math.sin(mDir), w = 0.9;
        const p0 = U, p1 = U + len;
        const px = -sa * w, pz = ca * w;
        const k = s.farOn;
        const v = [ca * p0 + px, 0.2, sa * p0 + pz, ca * p0 - px, 0.2, sa * p0 - pz, ca * p1 + px, 0.2, sa * p1 + pz, ca * p1 - px, 0.2, sa * p1 - pz];
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.88, 0.4, 1, 0.88, 0.4, 1, 0.88, 0.4, 1, 0.88, 0.4].map((x) => x * k), 3));
        g.setIndex([0, 1, 2, 1, 3, 2]);
        setGeo(L.measure, g);
      } else setGeo(L.measure, new THREE.BufferGeometry());

      this.composer.render();

      // ---- DOM labels (projected) ----
      const proj = (v) => {
        const p = v.clone().project(this.camera);
        return { x: (p.x * 0.5 + 0.5) * this.W, y: (-p.y * 0.5 + 0.5) * this.H };
      };
      const place = (el, p, op, dx, dy, anchor) => {
        // keep clear of the Shorts right rail (x > ~900) and the edges
        const w = el.offsetWidth || 200;
        let x = anchor === 'center' ? p.x - w / 2 + dx : p.x + dx;
        x = Math.max(30, Math.min(890 - w, x));
        el.style.transform = `translate(${x.toFixed(1)}px, ${(p.y + dy).toFixed(1)}px)`;
        el.style.opacity = String(clamp01(op));
      };
      const lab = o.labels;
      place(this.lblEarth, proj(pE), lab ? 1 : 0, 0, -58, 'center');
      const refA = mDir + 0.45 + Math.PI; // far side of the ring, top of frame
      const refP = proj(new THREE.Vector3(Math.cos(refA) * U, 0, Math.sin(refA) * U));
      place(this.lblRef, refP, lab ? s.refOn : 0, 0, 8, 'center');
      // just outside the band's FAR (upper) edge, stacked above the ONE SUN
      // tag: it rides up as the zone slides outward and never drifts down
      // into the caption band
      const hzR = HZ_OUT * s.hzK * U;
      const hzP = proj(new THREE.Vector3(Math.cos(refA) * hzR, 0, Math.sin(refA) * hzR));
      place(this.lblHz, hzP, lab ? s.hzOn : 0, 0, -44, 'center');
      // under the outer end of the bar
      const outer = s.rE * U + 6;
      const farP = proj(new THREE.Vector3(Math.cos(mDir) * outer, 0, Math.sin(mDir) * outer));
      place(this.lblFar, farP, lab ? s.farOn : 0, 0, o.farLabelAbove ? -78 : 18, 'center');

      // title: latest whose `at` has passed, 0.3 s fade in
      let cur = null;
      for (const ti of o.titles) if (t >= ti.at) cur = ti;
      if (cur) {
        if (this.title.textContent !== cur.text) this.title.textContent = cur.text;
        this.title.style.color = cur.color || '#fff';
        this.title.style.opacity = String(clamp01((t - cur.at) / 0.3 + (cur.at <= o.start ? 1 : 0)));
      } else this.title.style.opacity = '0';
    }
  }

  global.SR.BinaryOrbit = BinaryOrbit;
})(window);
