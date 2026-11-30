/*
 * Reusable silent explosion.
 *
 * CLOSED-FORM & SEEKABLE. Every particle's position is a pure function of
 * (t - startTime); nothing is integrated frame-to-frame. So update(t)
 * gives the identical result whether you step forward one frame at a time
 * or jump straight to t — which is exactly what frame-accurate capture
 * needs (requirement #5).
 *
 * Motion model: each particle leaves the origin with velocity v0 along a
 * fixed unit direction, and that velocity decays exponentially (a stand-in
 * for "it just keeps drifting, slowing a touch"):
 *     v(τ)   = v0 * exp(-k τ)
 *     d(τ)   = (v0 / k) * (1 - exp(-k τ))            [displacement, closed form]
 * With k small the cloud keeps expanding for the whole shot.
 *
 * Also drives a one-shot central FLASH quad (additive, bloomed) that pops
 * at τ=0 and fades over flashDuration.
 *
 * opts (one entry of SR_CONFIG.bursts):
 *   id, origin:[x,y,z], startTime (sec, absolute on the master timeline)
 *   count, seed
 *   speedMin, speedMax        (v0 range, units/sec)
 *   drag (k)                  (default 0.18)
 *   size                      (point size)
 *   color, colorCore          (outer / inner tint; lerped by particle)
 *   life                      (sec) fade-out span after startTime
 *   flashColor, flashSize, flashDuration
 */
(function (global) {
  const SR = global.SR;

  class ParticleBurst {
    constructor(scene, opts) {
      this.opts = Object.assign(
        { count: 500, drag: 0.18, size: 2.2, life: 9, speedMin: 8, speedMax: 60, seed: 7 },
        opts
      );
      const o = this.opts;
      const rng = SR.makeRng(o.seed);

      this.origin = new THREE.Vector3().fromArray(o.origin || [0, 0, 0]);

      // per-particle fixed data
      this.dir = new Float32Array(o.count * 3);
      this.v0 = new Float32Array(o.count);
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(o.count * 3);
      const col = new Float32Array(o.count * 3);
      const cOuter = new THREE.Color(o.color != null ? o.color : 0xffb347);
      const cInner = new THREE.Color(o.colorCore != null ? o.colorCore : 0xffffff);

      for (let i = 0; i < o.count; i++) {
        const d = rng.onSphere();
        // bias slightly toward a flattened shell so it reads as a blast, not a fuzzball
        const sy = 0.75 + rng.next() * 0.25;
        const len = Math.hypot(d.x, d.y * sy, d.z) || 1;
        this.dir[i * 3 + 0] = d.x / len;
        this.dir[i * 3 + 1] = (d.y * sy) / len;
        this.dir[i * 3 + 2] = d.z / len;
        this.v0[i] = o.speedMin + (o.speedMax - o.speedMin) * Math.pow(rng.next(), 0.6);

        pos[i * 3 + 0] = this.origin.x;
        pos[i * 3 + 1] = this.origin.y;
        pos[i * 3 + 2] = this.origin.z;

        const mix = rng.next();
        const c = cInner.clone().lerp(cOuter, mix);
        col[i * 3 + 0] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

      const mat = new THREE.PointsMaterial({
        size: o.size,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.points = new THREE.Points(geo, mat);
      this.points.frustumCulled = false;
      scene.add(this.points);

      // central flash
      const fTex = this._flashTex(o.flashColor != null ? o.flashColor : 0xfff2cc);
      this.flash = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: fTex,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.flash.position.copy(this.origin);
      const fs = o.flashSize != null ? o.flashSize : 90;
      this.flash.scale.set(fs, fs, 1);
      scene.add(this.flash);
    }

    _flashTex(colorHex) {
      const s = 256;
      const cv = document.createElement('canvas');
      cv.width = cv.height = s;
      const ctx = cv.getContext('2d');
      const c = new THREE.Color(colorHex);
      const rgb = `${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0}`;
      const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, `rgba(255,255,255,1)`);
      g.addColorStop(0.15, `rgba(${rgb},0.95)`);
      g.addColorStop(0.45, `rgba(${rgb},0.25)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      const tex = new THREE.CanvasTexture(cv);
      tex.minFilter = THREE.LinearFilter;
      return tex;
    }

    update(t) {
      const o = this.opts;
      const tau = t - o.startTime;
      const posAttr = this.points.geometry.attributes.position;
      const arr = posAttr.array;

      if (tau <= 0) {
        this.points.material.opacity = 0;
        this.flash.material.opacity = 0;
        // park particles at origin so a pre-roll frame is clean
        for (let i = 0; i < o.count; i++) {
          arr[i * 3 + 0] = this.origin.x;
          arr[i * 3 + 1] = this.origin.y;
          arr[i * 3 + 2] = this.origin.z;
        }
        posAttr.needsUpdate = true;
        return;
      }

      const k = o.drag;
      const decay = (1 - Math.exp(-k * tau)) / k; // ∫ exp(-k s) ds  from 0..tau
      for (let i = 0; i < o.count; i++) {
        const disp = this.v0[i] * decay;
        arr[i * 3 + 0] = this.origin.x + this.dir[i * 3 + 0] * disp;
        arr[i * 3 + 1] = this.origin.y + this.dir[i * 3 + 1] * disp;
        arr[i * 3 + 2] = this.origin.z + this.dir[i * 3 + 2] * disp;
      }
      posAttr.needsUpdate = true;

      // particle opacity: quick bloom-in, long ease-out over `life`
      const inK = Math.min(1, tau / 0.12);
      const outK = Math.max(0, 1 - tau / o.life);
      this.points.material.opacity = inK * Math.pow(outK, 1.4);

      // flash: instant pop, fade over flashDuration
      const fd = o.flashDuration != null ? o.flashDuration : 0.55;
      const fIn = Math.min(1, tau / 0.04);
      const fOut = Math.max(0, 1 - tau / fd);
      this.flash.material.opacity = fIn * Math.pow(fOut, 2.0);
      const grow = 1 + Math.min(tau / fd, 1) * 0.6;
      const fs = o.flashSize != null ? o.flashSize : 90;
      this.flash.scale.set(fs * grow, fs * grow, 1);
    }
  }

  SR.ParticleBurst = ParticleBurst;
})(window);
