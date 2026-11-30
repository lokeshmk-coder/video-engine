/*
 * Black hole — event horizon + accretion disk. ONE new visual variable
 * for video 4; everything else in the build reuses already-validated rig.
 *
 * Same contract as rig/celestial-body.js:
 *   - constructed by rig/rig.js for a `bodies[]` entry with kind:'blackHole'
 *   - exposes .group (THREE.Group at opts.position), a `position` getter,
 *     .ready (Promise — resolved immediately, no textures), a .tw tween
 *     proxy, and update(t) that is a PURE FUNCTION of t + this.tw so it
 *     stays seek-safe for SR_renderFrame(i). No Date.now(), no frame
 *     counters, no Math.random().
 *   - lives in the same `bodies` map, so `target:'body.blackHole'` tweens
 *     and rig/orbit-ring.js (aroundBody:'blackHole') resolve against it
 *     with no engine change.
 *
 * PARTS (all children of this.group):
 *   horizon   plain SphereGeometry, MeshBasicMaterial, unlit PURE BLACK
 *             (0x000000). Writes depth like any opaque mesh, so the far
 *             half of the disk behind it is occluded and the near rim
 *             draws over it — that occlusion is what reads as a 3D form on
 *             the orbit-pass, no lensing needed. NOTHING additive is
 *             allowed to sit on top of it (an earlier version put an
 *             oversized additive glow sprite here and the "black" hole
 *             came out glowing brown).
 *   tiltGroup rotation.x = disk.tilt°, so the disk is seen as an ellipse
 *             ring around the void, not an edge-on line.
 *     disk    flat annulus BufferGeometry, N concentric vertex loops with
 *             per-vertex RGBA colour: warm-bright inner -> orange -> deep
 *             red -> transparent outer, RADIALLY, and an ANGULAR profile
 *             baked in per segment (see buildAnnulus `angMod`): Doppler-
 *             style beaming makes one limb bright and the opposite limb
 *             dim, and 2-3 low-frequency density waves ripple the
 *             brightness/alpha — so it reads as an asymmetric spinning
 *             surface (like the NASA/SVS Schnittman stills), not a uniform
 *             ring. NORMAL blend (not additive) + per-vertex alpha, so it
 *             does not bloom into a glow cloud. Spins about its own normal
 *             (rotation.z = t*spin) — time-driven, not frame-driven, so
 *             seeking is exact, and the baked angular pattern visibly
 *             sweeps as it turns.
 *     innerRim thin ADDITIVE loop hugging the disk's inner edge — this is
 *             the only bloom-catching "white-hot" element, kept small and
 *             bounded so it lifts the inner edge without flaring the frame.
 *   halo      slightly larger BackSide additive shell, VERY faint — a hint
 *             of a rim on the void from any angle. NOT a physical photon
 *             ring / lensing artefact; the star-rim idiom from
 *             celestial-body.js _buildStar, dialled right down.
 *
 * // TODO(v5+): lensing pass — real gravitational lensing / photon-sphere
 * // warp needs a postprocessing composer this r128 build does not wire up
 * // for bodies, and adding one would be a second new variable in this
 * // build. Deliberately out of scope; revisit for a dedicated black-hole
 * // video.
 *
 * opts (one entry of SR_CONFIG.bodies):
 *   id, kind:'blackHole', position:[x,y,z]
 *   horizonRadius        event-horizon sphere radius        (default 10)
 *   disk: {
 *     innerRadius        (default horizonRadius * 1.7)
 *     outerRadius        (default horizonRadius * 3.4)
 *     tilt              degrees off face-on toward edge-on  (default 32)
 *     spin              rad/sec, disk rotation about normal (default 0.2)
 *     colorInner/colorMid/colorOuter                        (hot -> red)
 *     alphaOuter        disk alpha at colorOuter loop        (default 0.55)
 *     midStop           0..1 radial position of colorMid     (default 0.4)
 *     opacity           base multiplier on the whole disk    (default 1)
 *     segments          angular subdivisions                 (default 220)
 *     doppler           limb-beaming amp; brightness ~ 1 +- this  (default 0.5)
 *     dopplerPhase      rad; angle of the bright limb        (default 0)
 *     waves             [{k,amp,phase},...] density waves     (default 2)
 *     rim: { color (default 0xffe4c2), opacity (default 0.55), width (0.1) }
 *          width = fraction of (outer-inner) the additive inner rim spans.
 *   }
 *   halo:  { color (default 0xff9a4a), opacity (default 0.16), scale (1.035) }
 *          set halo:false to omit it.
 *
 * tween proxy (this.tw — animated by `target:'body.blackHole'` tweens):
 *   diskOpacity   multiplier on disk + rim + halo opacity    (default 1)
 *   diskSpinMul   multiplier on the disk spin rate           (default 1)
 *   dx,dy,dz      world-space offset added to opts.position   (default 0)
 */
(function (global) {
  const SR = global.SR;

  // Flat annulus in the local XY plane (normal = +Z). `loops` is an ordered
  // inner->outer list of { r, color:THREE.Color, a:alpha }; adjacent loops
  // are bridged with two triangles per angular segment and the GPU
  // interpolates the RGBA vertex colours radially.
  //
  // `angMod` (optional) bakes ANGULAR structure into the vertex colours so
  // the disk reads as a spinning physical surface, not a uniform ring:
  //   { doppler, dopplerPhase, waves:[{k,amp,phase},...] }
  // The per-segment multiplier is  (1 + doppler*cos(theta - dopplerPhase))
  // times product of (1 + amp*sin(k*theta + phase)) for each wave, clamped.
  // It scales vertex RGB (brightness) and gently thins the outer loops'
  // alpha in the wave troughs. Purely a function of the segment angle, so
  // spinning the mesh (disk.rotation.z = t*spin) sweeps the pattern and the
  // frame stays a pure function of t (seek-safe). No new material, texture
  // or blend mode.
  function buildAnnulus(loops, seg, angMod) {
    const rings = loops.length;
    const vcount = rings * (seg + 1);
    const pos = new Float32Array(vcount * 3);
    const col = new Float32Array(vcount * 4); // RGBA — per-vertex alpha
    const waves = (angMod && angMod.waves) || [];
    for (let i = 0; i <= seg; i++) {
      const ang = (i / seg) * Math.PI * 2;
      const cx = Math.cos(ang);
      const sx = Math.sin(ang);
      let m = 1;
      if (angMod) {
        m = 1 + (angMod.doppler || 0) * Math.cos(ang - (angMod.dopplerPhase || 0));
        for (let w = 0; w < waves.length; w++) {
          m *= 1 + (waves[w].amp || 0) * Math.sin((waves[w].k || 1) * ang + (waves[w].phase || 0));
        }
        m = Math.max(0.3, Math.min(1.55, m));
      }
      for (let k = 0; k < rings; k++) {
        const { r, color, a } = loops[k];
        const vi = k * (seg + 1) + i;
        pos[vi * 3 + 0] = cx * r;
        pos[vi * 3 + 1] = sx * r;
        pos[vi * 3 + 2] = 0;
        col[vi * 4 + 0] = color.r * m;
        col[vi * 4 + 1] = color.g * m;
        col[vi * 4 + 2] = color.b * m;
        // inner two loops stay solid; outer loops thin slightly where the
        // angular profile dips, so wave troughs read as sparser disk
        const av = a == null ? 1 : a;
        col[vi * 4 + 3] = k < 2 ? av : av * (0.6 + 0.4 * Math.min(1, m));
      }
    }
    const idx = [];
    for (let k = 0; k < rings - 1; k++) {
      for (let i = 0; i < seg; i++) {
        const a0 = k * (seg + 1) + i;
        const a1 = a0 + 1;
        const b0 = (k + 1) * (seg + 1) + i;
        const b1 = b0 + 1;
        idx.push(a0, b0, a1, a1, b0, b1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); // itemSize 4 -> vColor is vec4 in r128
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    return geo;
  }

  class BlackHole {
    constructor(scene, opts) {
      this.opts = opts || {};
      const o = this.opts;

      this.group = new THREE.Group();
      this.group.position.fromArray(o.position || [0, 0, 0]);

      const hr = o.horizonRadius != null ? o.horizonRadius : 10;
      const d = o.disk || {};
      const rIn = d.innerRadius != null ? d.innerRadius : hr * 1.7;
      const rOut = d.outerRadius != null ? d.outerRadius : hr * 3.4;
      const midStop = d.midStop != null ? d.midStop : 0.4;
      const seg = d.segments != null ? d.segments : 220;
      const alphaOuter = d.alphaOuter != null ? d.alphaOuter : 0.55;
      this.diskSpin = d.spin != null ? d.spin : 0.2;

      // ---- event horizon: true void, unlit, nothing additive on top ----
      const horizon = new THREE.Mesh(
        new THREE.SphereGeometry(hr, 48, 48),
        new THREE.MeshBasicMaterial({ color: 0x000000, fog: false })
      );
      horizon.renderOrder = 0;
      this.horizon = horizon;
      this.group.add(horizon);

      // ---- accretion disk (tilted so it reads as an ellipse ring) ----
      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.x = ((d.tilt != null ? d.tilt : 32) * Math.PI) / 180;
      this.tiltGroup = tiltGroup;
      this.group.add(tiltGroup);

      const cInner = new THREE.Color(d.colorInner != null ? d.colorInner : 0xf2c79c);
      const cMid = new THREE.Color(d.colorMid != null ? d.colorMid : 0xff7a1e);
      const cOuter = new THREE.Color(d.colorOuter != null ? d.colorOuter : 0x6e1403);
      const rMid = rIn + (rOut - rIn) * midStop;
      const angMod = {
        doppler: d.doppler != null ? d.doppler : 0.5,
        dopplerPhase: d.dopplerPhase != null ? d.dopplerPhase : 0.0,
        waves: d.waves != null ? d.waves : [
          { k: 2, amp: 0.13, phase: 0.7 },
          { k: 3, amp: 0.09, phase: 2.1 },
        ],
      };
      const diskGeo = buildAnnulus(
        [
          { r: rIn, color: cInner, a: 1.0 },
          { r: rMid, color: cMid, a: 1.0 },
          { r: rOut, color: cOuter, a: alphaOuter },
          { r: rOut * 1.16, color: cOuter.clone().multiplyScalar(0.15), a: 0.0 },
        ],
        seg,
        angMod
      );
      const diskMat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this._baseDiskOp = d.opacity != null ? d.opacity : 1;
      diskMat.opacity = this._baseDiskOp;
      const disk = new THREE.Mesh(diskGeo, diskMat);
      disk.frustumCulled = false;
      disk.renderOrder = 1;
      this.disk = disk;
      tiltGroup.add(disk);

      // ---- additive white-hot inner rim (the ONLY bloom-catching bit) ----
      const rim = d.rim || {};
      const rimWidth = (rim.width != null ? rim.width : 0.1) * (rOut - rIn);
      const rimGeo = buildAnnulus(
        [
          { r: rIn * 0.985, color: new THREE.Color(rim.color != null ? rim.color : 0xffe4c2), a: 1.0 },
          { r: rIn + rimWidth, color: new THREE.Color(rim.color != null ? rim.color : 0xffe4c2).multiplyScalar(0.2), a: 0.0 },
        ],
        seg
      );
      const rimMat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this._baseRimOp = rim.opacity != null ? rim.opacity : 0.55;
      rimMat.opacity = this._baseRimOp;
      const innerRim = new THREE.Mesh(rimGeo, rimMat);
      innerRim.frustumCulled = false;
      innerRim.renderOrder = 2;
      this.innerRim = innerRim;
      tiltGroup.add(innerRim);

      // ---- very faint silhouette halo (star-rim idiom, dialled right down) ----
      if (o.halo !== false) {
        const h = o.halo || {};
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(hr * (h.scale != null ? h.scale : 1.035), 48, 48),
          new THREE.MeshBasicMaterial({
            color: h.color != null ? h.color : 0xff9a4a,
            transparent: true,
            opacity: h.opacity != null ? h.opacity : 0.16,
            side: THREE.BackSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        halo.renderOrder = 3;
        this._baseHaloOp = halo.material.opacity;
        this.halo = halo;
        this.group.add(halo);
      }

      scene.add(this.group);

      // ---- tween proxy ----
      this.tw = { diskOpacity: 1, diskSpinMul: 1, dx: 0, dy: 0, dz: 0 };
      this.basePos = this.group.position.clone();

      // no textures to await — parity with CelestialBody.ready so rig.js's
      // Promise.all(bodies[*].ready) gate is satisfied.
      this.ready = Promise.resolve();

      this.update(0);
    }

    // PURE function of t + this.tw — no accumulated state.
    update(t) {
      const tw = this.tw;
      const k = Math.max(0, tw.diskOpacity);

      this.disk.rotation.z = t * this.diskSpin * tw.diskSpinMul;
      this.innerRim.rotation.z = this.disk.rotation.z;
      this.disk.material.opacity = this._baseDiskOp * k;
      this.innerRim.material.opacity = this._baseRimOp * k;
      if (this.halo) this.halo.material.opacity = this._baseHaloOp * k;

      this.group.position.set(
        this.basePos.x + tw.dx,
        this.basePos.y + tw.dy,
        this.basePos.z + tw.dz
      );
    }

    get position() {
      return this.group.position;
    }
  }

  SR.BlackHole = BlackHole;
})(window);
