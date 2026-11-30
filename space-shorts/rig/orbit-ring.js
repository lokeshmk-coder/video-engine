/*
 * 3D orbital-path ring — a thin glowing ellipse in the ACTUAL scene (not
 * a 2D overlay panel like ring-diagram / cannonball-diagram). Marks the
 * Moon's orbit around Earth and ties visually to the cannonballDiagram's
 * "orbit" arc (same cyan).
 *
 * Built once, at rig-construction: centred on one body, passing EXACTLY
 * through another body's current position, lying in the most-horizontal
 * plane that still contains both — so it reads as a foreshortened orbit
 * from the payoff-section camera rather than a flat disc or an edge-on
 * line. (Both bodies are static in this config; if a future config moved
 * them, the ring would need rebuilding — out of scope here.)
 *
 * Opacity is driven by a tween proxy (tweens `target: 'orbitRing'` ->
 * this.tw.opacity), same as the bloom / scene fades. update() is a pure
 * function of tw.opacity — no accumulated state — so it stays seekable
 * for SR_renderFrame(i).
 *
 * config (SR_CONFIG.orbitRing):
 *   aroundBody   body id the ring is centred on        (e.g. 'earth')
 *   throughBody  body id the ring passes through       (e.g. 'moon')
 *   center / through   [x,y,z] fallbacks if not using body ids
 *   color        default 0x5ec6ff (matches cannonballDiagram 'orbit')
 *   baseOpacity  starting opacity multiplier (default 0.18 — a faint hint)
 *   dashed       default true (matches the cannonball diagram's language)
 */
(function (global) {
  const SR = global.SR;

  class OrbitRing {
    constructor(scene, opts, bodies) {
      opts = opts || {};
      this.opts = opts;
      const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
      const bodyPos = (id) =>
        bodies && bodies[id] ? bodies[id].group.position.clone() : null;

      const center = bodyPos(opts.aroundBody) || V(opts.center || [0, 0, 0]);
      const through = bodyPos(opts.throughBody) || V(opts.through || [1, 0, 0]);

      const d = through.clone().sub(center);
      const R = d.length() || 1;
      const u = d.clone().normalize();                     // theta = 0 -> through point
      // in-plane axis = world-up projected perpendicular to u => the
      // most-horizontal plane still containing the centre->through line
      const up = new THREE.Vector3(0, 1, 0);
      let n = up.clone().sub(u.clone().multiplyScalar(up.dot(u)));
      if (n.lengthSq() < 1e-6) n.set(0, 0, 1);             // u nearly vertical: fall back
      n.normalize();
      const v = n.clone().cross(u).normalize();

      this.group = new THREE.Group();
      this.group.position.copy(center);

      const SEG = 256;
      const pts = [];
      for (let i = 0; i <= SEG; i++) {
        const a = (i / SEG) * Math.PI * 2;
        pts.push(
          u.clone().multiplyScalar(Math.cos(a) * R)
            .add(v.clone().multiplyScalar(Math.sin(a) * R))
        );
      }

      const color = opts.color != null ? opts.color : 0x5ec6ff;
      const dashed = opts.dashed !== false;

      // crisp path line
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = dashed
        ? new THREE.LineDashedMaterial({
            color, transparent: true, depthWrite: false,
            blending: THREE.AdditiveBlending, dashSize: 3.4, gapSize: 2.8,
          })
        : new THREE.LineBasicMaterial({
            color, transparent: true, depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
      this.line = new THREE.Line(geo, lineMat);
      if (dashed) this.line.computeLineDistances();
      this.line.frustumCulled = false;
      this.group.add(this.line);

      // soft additive halo — a thin tube along the same ellipse
      const curve = new THREE.CatmullRomCurve3(pts.slice(0, SEG), true);
      const tubeGeo = new THREE.TubeGeometry(curve, SEG, 0.9, 6, true);
      const tubeMat = new THREE.MeshBasicMaterial({
        color, transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.halo = new THREE.Mesh(tubeGeo, tubeMat);
      this.halo.frustumCulled = false;
      this.group.add(this.halo);

      scene.add(this.group);

      this._baseLineOp = 0.9;
      this._baseHaloOp = 0.2;
      this.tw = { opacity: opts.baseOpacity != null ? opts.baseOpacity : 0.18 };
      this.update(0);
    }

    // pure function of this.tw.opacity (t is accepted for call-site parity, unused)
    update() {
      const k = Math.max(0, this.tw.opacity);
      this.line.material.opacity = this._baseLineOp * k;
      this.halo.material.opacity = this._baseHaloOp * k;
      this.group.visible = k > 0.002;
    }
  }

  SR.OrbitRing = OrbitRing;
})(window);
