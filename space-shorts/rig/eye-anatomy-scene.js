/*
 * EYE ANATOMY SCENE — a 3D eyeball that starts as a plain front-on eye (its
 * pupil takes over from the test card's dot) and opens into a cutaway of
 * the retina: light rays enter through the pupil and cross a layer of
 * glowing NERVE FIBRES before reaching the dense SENSOR layer (rods/cones)
 * behind them; the fibres run across the retina to one point and leave
 * through the back as the optic nerve — where there are no sensors at all
 * (the blind spot).
 *
 * Same body contract as every rig body: constructor(scene, opts) -> .group,
 * .ready, .tw, get position(), update(t). Pure function of t; seeded jitter
 * only (SR.makeRng), drawn once at construction.
 *
 * LOCAL FRAME: eye centre at origin, radius R = 10, front (pupil) on +z.
 * The cut plane is x = 0; the x <= 0 half stays, the x > 0 half fades away
 * at `openAt`. Everything drawn ON the cut plane uses polar coords in yz:
 *   P(a, r) = (x, r sin a, -r cos a)   a = angle from the back pole (-z)
 * The group's tilt (rotation.x 0 -> -90°, `tiltAt`..`tiltAt+tiltDur`)
 * swings the optical axis from "towards camera" to "up", so the cutaway
 * reads top-to-bottom in a portrait frame: light from above, retina below,
 * optic nerve exiting downward.
 *
 * DOM LABELS (projected): `labels: [{ text, sub?, at, end, local:[x,y,z],
 * dx, dy, color? }]` — 3D anchor projected through the live rig camera
 * (window.__rig.camera), drawn in a 1080x1920 frame layer, clamped to the
 * Shorts-safe area (x 60..900, y 230..1380).
 *
 * opts: { id, kind:'eyeAnatomy', series, seed, start, end,
 *         openAt, tiltAt, tiltDur, fibresAt, raysAt, pulseAt, spotAt,
 *         discDeg (default 20), labels }
 */
(function (global) {
  const SR = global.SR;
  const R = 10;
  const D2R = Math.PI / 180;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);

  function P(a, r, x) { return new THREE.Vector3(x || 0, r * Math.sin(a), -r * Math.cos(a)); }

  // flat ring sector on the cut plane (normal +x), a0..a1 (radians), r0..r1
  function sector(r0, r1, a0, a1, n, x) {
    const pos = [];
    for (let i = 0; i < n; i++) {
      const s = a0 + (a1 - a0) * (i / n), e = a0 + (a1 - a0) * ((i + 1) / n);
      const A = P(s, r0, x), B = P(s, r1, x), C = P(e, r1, x), D = P(e, r0, x);
      pos.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z, A.x, A.y, A.z, C.x, C.y, C.z, D.x, D.y, D.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }
  // sector around the full ring except a gap [g0, g1] (radians)
  function sectorWithGap(r0, r1, a0, a1, g0, g1, x) {
    const merged = [];
    [[a0, g0], [g1, a1]].forEach(([s, e]) => {
      if (e <= s) return;
      const g = sector(r0, r1, s, e, Math.max(4, Math.round((e - s) / (2 * D2R))), x);
      merged.push(...g.attributes.position.array);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(merged, 3));
    return g;
  }
  const basic = (color, extra) => new THREE.MeshBasicMaterial(Object.assign({ color, side: THREE.DoubleSide }, extra || {}));

  function glowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function irisTexture(rng) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#5a3a1f'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) {
      const a = rng.next() * Math.PI * 2, l = 0.35 + 0.65 * rng.next();
      g.strokeStyle = `rgba(${150 + rng.int(0, 70)},${95 + rng.int(0, 50)},${40 + rng.int(0, 30)},${0.25 + 0.35 * rng.next()})`;
      g.lineWidth = 1 + rng.next() * 2.5;
      g.beginPath(); g.moveTo(256 + Math.cos(a) * 80, 256 + Math.sin(a) * 80);
      g.lineTo(256 + Math.cos(a) * 256 * l, 256 + Math.sin(a) * 256 * l); g.stroke();
    }
    const rim = g.createRadialGradient(256, 256, 180, 256, 256, 256);
    rim.addColorStop(0, 'rgba(20,12,6,0)'); rim.addColorStop(1, 'rgba(20,12,6,0.85)');
    g.fillStyle = rim; g.fillRect(0, 0, 512, 512);
    return new THREE.CanvasTexture(c);
  }

  class EyeAnatomyScene {
    constructor(scene, o) {
      this.o = o;
      const S = SR.Series[o.series || 'leftovers'];
      const ACC = new THREE.Color(S.palette.accent);
      const rng = SR.makeRng(o.seed || 11);
      const aD = (o.discDeg != null ? o.discDeg : 20) * D2R;   // optic disc angle
      const GAP = 8 * D2R;                                     // no-sensor window half-width
      this.aD = aD;

      this.group = new THREE.Group();
      this.group.position.fromArray(o.position || [0, 0, 0]);
      scene.add(this.group);
      this.tw = {};
      const G = this.group;

      // ---- lights (local to the body) ----
      const key = new THREE.DirectionalLight(0xffffff, 0.75); key.position.set(20, 30, 40); G.add(key);
      const fill = new THREE.DirectionalLight(0x8fb0ff, 0.25); fill.position.set(-30, -10, 10); G.add(fill);
      G.add(new THREE.AmbientLight(0xffffff, 0.22));

      // ---- shells: rear (x<=0) stays, front (x>0) fades at openAt ----
      const sclera = new THREE.MeshStandardMaterial({ color: 0xd9d2c8, roughness: 0.55, metalness: 0 });
      const inner = new THREE.MeshStandardMaterial({ color: 0x4a1a20, roughness: 0.9, side: THREE.BackSide });
      // pole rotated onto +z, cornea cap (theta < 23°) left open for the iris;
      // SphereGeometry: x = -cos(phi) sin(theta) -> phi in [-90°, 90°] is the x <= 0 half
      const CAP = Math.asin(3.9 / R);
      const half = (phiStart) => new THREE.SphereGeometry(R, 72, 48, phiStart, Math.PI, CAP, Math.PI - CAP).rotateX(Math.PI / 2);
      const rearGeo = half(-Math.PI / 2);
      G.add(new THREE.Mesh(rearGeo, sclera));
      G.add(new THREE.Mesh(rearGeo, inner));
      this.frontMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c8, roughness: 0.55, transparent: true });
      this.front = new THREE.Mesh(half(Math.PI / 2), this.frontMat);
      G.add(this.front);

      // ---- iris + pupil (front face) ----
      const irisMat = new THREE.MeshStandardMaterial({ map: irisTexture(rng), roughness: 0.6, side: THREE.DoubleSide, transparent: true });
      const irisZ = Math.sqrt(R * R - 3.9 * 3.9) + 0.02;
      const irisL = new THREE.Mesh(new THREE.RingGeometry(1.6, 3.9, 64, 1, Math.PI / 2, Math.PI), irisMat);
      irisL.position.z = irisZ; G.add(irisL);
      this.irisRMat = irisMat.clone(); this.irisRMat.transparent = true;
      this.irisR = new THREE.Mesh(new THREE.RingGeometry(1.6, 3.9, 64, 1, -Math.PI / 2, Math.PI), this.irisRMat);
      this.irisR.position.z = irisZ; G.add(this.irisR);
      // the planar ring's UVs span the full disc, so remap to the texture centre
      [irisL, this.irisR].forEach((m) => {
        const uv = m.geometry.attributes.uv, p = m.geometry.attributes.position;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 7.8, 0.5 + p.getY(i) / 7.8);
      });
      this.pupilMat = basic(0x000000, { transparent: true });
      this.pupil = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), this.pupilMat);
      this.pupil.position.z = irisZ + 0.01; G.add(this.pupil);
      // cornea: a faint clear cap
      const cornea = new THREE.Mesh(new THREE.SphereGeometry(4.6, 48, 24, 0, Math.PI * 2, 0, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false }));
      cornea.rotation.x = Math.PI / 2; cornea.position.z = irisZ - 3.1; G.add(cornea);

      // ---- cut face (plane x = 0), back to front ----
      const cut = new THREE.Group(); G.add(cut); this.cut = cut;
      const disc = (r, color, x, op) => {
        const m = new THREE.Mesh(new THREE.CircleGeometry(r, 96), basic(color, op ? { transparent: true, opacity: op } : {}));
        m.rotation.y = Math.PI / 2; m.position.x = x; return m;
      };
      cut.add(disc(9.05, 0x0f1724, 0.0));                                   // vitreous
      cut.add(new THREE.Mesh(sectorWithGap(9.4, R, -157 * D2R, 157 * D2R, aD - GAP, aD + GAP, 0.02), basic(0xd9d2c8)));        // sclera
      cut.add(new THREE.Mesh(sectorWithGap(9.0, 9.4, -150 * D2R, 150 * D2R, aD - GAP, aD + GAP, 0.03), basic(0x7a2a2e)));  // choroid
      // lens + iris in section
      const lens = new THREE.Mesh(new THREE.CircleGeometry(1, 64), basic(0xcfe3f0, { transparent: true, opacity: 0.38 }));
      lens.rotation.y = Math.PI / 2; lens.scale.set(1.7, 3.2, 1); lens.position.set(0.04, 0, 7.4); cut.add(lens);
      [[1.6, 3.9], [-3.9, -1.6]].forEach(([y0, y1]) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.45, y1 - y0), basic(0x5a3a1f));
        m.rotation.y = Math.PI / 2; m.position.set(0.05, (y0 + y1) / 2, irisZ - 0.2); cut.add(m);
      });

      // ---- SENSORS: dense rods/cones, r 8.3..8.95, none in the disc window ----
      {
        const pos = [], col = [];
        const rodC = new THREE.Color(0x9b8cf0), coneC = new THREE.Color(0xc7b8ff);
        for (let a = -145 * D2R; a <= 145 * D2R; a += 0.55 * D2R) {
          if (Math.abs(a - aD) < GAP) continue;
          const cone = rng.next() < 0.3;
          const r0 = 8.3, r1 = cone ? 8.78 : 8.95, w = cone ? 0.05 : 0.032;
          const c = cone ? coneC : rodC;
          const n = new THREE.Vector3(0, Math.cos(a), Math.sin(a)); // tangential
          const A = P(a, r0, 0.08).addScaledVector(n, -w), B = P(a, r1, 0.08).addScaledVector(n, -w);
          const C = P(a, r1, 0.08).addScaledVector(n, w), Dd = P(a, r0, 0.08).addScaledVector(n, w);
          [A, B, C, A, C, Dd].forEach((v) => { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); });
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        cut.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
      }

      // ---- OPTIC NERVE: half-cylinder (x <= 0) out of the back at aD ----
      const nDir = new THREE.Vector3(0, Math.sin(aD), -Math.cos(aD));
      const tDir = new THREE.Vector3(0, Math.cos(aD), Math.sin(aD));
      {
        const L = 7.5, r = 1.35;
        const geo = new THREE.CylinderGeometry(r, r * 1.08, L, 40, 1, true, Math.PI, Math.PI);
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xd8c9ad, roughness: 0.7, side: THREE.DoubleSide }));
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nDir);
        m.position.copy(nDir.clone().multiplyScalar(9.2 + L / 2));
        G.add(m);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(L, 2 * r), basic(0x2b2620));
        face.position.copy(nDir.clone().multiplyScalar(9.2 + L / 2)).setX(0.02);
        // plane: long axis -> nDir, short axis -> tDir, normal -> +x (nDir x tDir = +x)
        face.rotation.set(0, 0, 0);
        face.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(nDir, tDir, new THREE.Vector3(1, 0, 0)));
        cut.add(face);
      }

      // ---- NERVE FIBRES: glowing strands in FRONT of the sensors (r 7.65..8.1),
      // running along the retina to the disc, then out through the nerve ----
      this.strands = [];
      const fibreMat = basic(0xe6f6ff);
      const starts = [-132, -118, -104, -90, -76, -62, -50, -38, -26, -14, -4, 46, 58, 72, 86, 100, 114, 128];
      starts.forEach((deg, i) => {
        const a0 = deg * D2R;
        const r = 7.68 + 0.4 * rng.next();
        const side = a0 < aD ? -1 : 1;
        const lat = side * (0.15 + 0.85 * (Math.abs(a0 - aD) / (150 * D2R))) * 1.0;
        const pts = [];
        const steps = Math.max(3, Math.round(Math.abs(aD - a0) / (7 * D2R)));
        for (let k = 0; k <= steps; k++) {
          const u = k / steps;
          const a = a0 + (aD + side * GAP * 0.8 * (1 - u * 0.6) - a0) * u;
          pts.push(P(a, r - 0.25 * u * u, 0.22));
        }
        // dive out through the gap and along the nerve, bundling as it goes
        [9.0, 10.6, 13.0, 16.2].forEach((rr, k) => {
          const squeeze = [0.85, 0.6, 0.5, 0.45][k];
          pts.push(nDir.clone().multiplyScalar(rr).addScaledVector(tDir, lat * squeeze).setX(0.22));
        });
        const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
        const geo = new THREE.TubeGeometry(curve, 220, 0.045, 5, false);
        const mesh = new THREE.Mesh(geo, fibreMat);
        cut.add(mesh);
        this.strands.push({ curve, mesh, count: geo.index.count, delay: (i % 6) * 0.07 + rng.next() * 0.1 });
      });

      // ---- LIGHT RAYS (accent): enter the pupil, bend at the lens, cross the
      // fibre layer, land in the sensor layer at aT ----
      this.rays = [];
      const aT = -28 * D2R;
      const target = P(aT, 8.6, 0.32);
      const rayMat = basic(ACC.getHex());
      const haloMat = basic(ACC.getHex(), { transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
      [-1.05, 0, 1.05].forEach((y) => {
        const path = new THREE.CurvePath();
        const a = new THREE.Vector3(0.32, y, 34), b = new THREE.Vector3(0.32, y * 0.92, 7.4);
        path.add(new THREE.LineCurve3(a, b));
        path.add(new THREE.LineCurve3(b, target));
        const core = new THREE.TubeGeometry(path, 160, 0.075, 6, false);
        const halo = new THREE.TubeGeometry(path, 160, 0.22, 6, false);
        const m1 = new THREE.Mesh(core, rayMat), m2 = new THREE.Mesh(halo, haloMat);
        cut.add(m1); cut.add(m2);
        this.rays.push({ m1, m2, count: core.index.count, countH: halo.index.count });
      });
      const glowTex = glowTexture();
      this.hit = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: ACC, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.hit.position.copy(target).setX(0.4); this.hit.scale.set(2.2, 2.2, 1); cut.add(this.hit);

      // ---- signal pulses along the fibres ("punch out through the back") ----
      this.pulses = this.strands.map(() => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        s.scale.set(0.9, 0.9, 1); cut.add(s); return s;
      });

      // ---- BLIND SPOT ring at the disc ----
      const discPt = P(aD, 8.6, 0.4);
      this.discLocal = discPt.clone();
      this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 12, 96), basic(ACC.getHex()));
      this.ring.rotation.y = Math.PI / 2; this.ring.position.copy(discPt); cut.add(this.ring);
      this.ringGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: ACC, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.ringGlow.position.copy(discPt).setX(0.3); this.ringGlow.scale.set(5, 5, 1); cut.add(this.ringGlow);

      // ---- projected DOM labels ----
      this.layer = null;
      this.labels = (o.labels || []).map((L) => {
        const el = document.createElement('div');
        Object.assign(el.style, {
          position: 'absolute', left: '0', top: '0', opacity: '0', whiteSpace: 'nowrap',
          fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', lineHeight: '1.05',
          textShadow: '0 0 10px rgba(0,0,0,0.95), 0 3px 14px rgba(0,0,0,0.9)',
        });
        const main = document.createElement('div');
        main.textContent = L.text;
        Object.assign(main.style, { fontSize: (L.size || 40) + 'px', color: L.color || S.palette.white, letterSpacing: '1px' });
        el.appendChild(main);
        if (L.sub) {
          const sub = document.createElement('div');
          sub.textContent = L.sub;
          Object.assign(sub.style, { fontSize: Math.round((L.size || 40) * 0.7) + 'px', color: S.palette.white, marginTop: '4px' });
          el.appendChild(sub);
        }
        return { L, el, anchor: L.anchor === 'disc' ? discPt.clone() : new THREE.Vector3().fromArray(L.local || [0, 0, 0]) };
      });
      const ui = document.getElementById('ui');
      if (ui && this.labels.length) {
        this.layer = SR.Series.frameLayer(ui, 12);
        this.labels.forEach((l) => this.layer.appendChild(l.el));
      }

      this.ready = Promise.resolve();
      this._v = new THREE.Vector3();
    }

    get position() { return this.group.position; }

    update(t) {
      const o = this.o;
      const on = t >= o.start && t <= o.end;
      this.group.visible = on;
      if (this.layer) this.layer.style.display = on ? 'block' : 'none';
      if (!on) return;

      // tilt: optical axis from "towards camera" to "up"
      this.group.rotation.x = -Math.PI / 2 * smooth((t - o.tiltAt) / (o.tiltDur || 1.6));

      // cutaway opens: front half, right iris, pupil disc fade out
      const open = smooth((t - o.openAt) / 0.8);
      this.frontMat.opacity = 1 - open; this.front.visible = open < 0.999;
      this.irisRMat.opacity = 1 - open; this.irisR.visible = open < 0.999;
      this.pupilMat.opacity = 1 - open; this.pupil.visible = open < 0.999;
      this.cut.visible = open > 0.001;

      // fibres draw in from their retinal ends toward the nerve
      for (const s of this.strands) {
        const p = easeOut((t - o.fibresAt - s.delay) / 1.0);
        const n = Math.floor((s.count / 30) * p) * 30;
        s.mesh.geometry.setDrawRange(0, n);
        s.mesh.visible = n > 0;
      }
      // rays draw from the front through the pupil to the sensors
      const rp = easeOut((t - o.raysAt) / 0.9);
      for (const r of this.rays) {
        const n1 = Math.floor((r.count / 36) * rp) * 36, n2 = Math.floor((r.countH / 36) * rp) * 36;
        r.m1.geometry.setDrawRange(0, n1); r.m2.geometry.setDrawRange(0, n2);
        r.m1.visible = n1 > 0; r.m2.visible = n2 > 0;
      }
      const hp = clamp01((t - o.raysAt - 0.85) / 0.25);
      this.hit.material.opacity = hp * (0.75 + 0.25 * Math.sin((t - o.raysAt) * 6));
      this.hit.visible = hp > 0;

      // pulses: one bright bead per fibre, travelling to the nerve
      this.strands.forEach((s, i) => {
        const u = (t - o.pulseAt - s.delay) / 1.15;
        const sp = this.pulses[i];
        if (u <= 0 || u >= 1) { sp.visible = false; return; }
        sp.visible = true;
        s.curve.getPointAt(easeOut(u) * 0.999, sp.position);
        sp.position.x = 0.35;
        sp.material.opacity = Math.min(1, u * 6, (1 - u) * 5);
      });

      // blind-spot ring: pops on `spotAt`, then breathes gently
      const sp = easeOut((t - o.spotAt) / 0.35);
      this.ring.visible = sp > 0; this.ringGlow.visible = sp > 0;
      const breathe = 1 + 0.06 * Math.sin((t - o.spotAt) * 4.2);
      this.ring.scale.setScalar(Math.max(0.001, (0.5 + 0.5 * sp) * breathe));
      this.ringGlow.material.opacity = 0.65 * sp;

      // projected labels
      const cam = global.__rig && global.__rig.camera;
      if (cam && this.layer) {
        this.group.updateMatrixWorld(true);
        cam.updateMatrixWorld(true);
        for (const l of this.labels) {
          const L = l.L;
          const a = clamp01((t - L.at) / 0.3) * clamp01((L.end - t) / 0.25);
          l.el.style.opacity = String(a);
          if (a <= 0) continue;
          const v = this._v.copy(l.anchor);
          this.cut.localToWorld(v);
          v.project(cam);
          let x = (v.x + 1) / 2 * 1080 + (L.dx || 0), y = (1 - v.y) / 2 * 1920 + (L.dy || 0);
          const w = l.el.offsetWidth || 300, h = l.el.offsetHeight || 60;
          const ax = L.align === 'right' ? w : L.align === 'center' ? w / 2 : 0;
          x = Math.max(60, Math.min(900 - w, x - ax));
          y = Math.max(230, Math.min(1380 - h, y - h / 2));
          l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        }
      }
    }
  }

  SR.EyeAnatomyScene = EyeAnatomyScene;
})(window);
