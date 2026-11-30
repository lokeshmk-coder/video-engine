/*
 * Config-driven camera rig.
 *
 * The keyframes still say WHERE the camera is and WHAT it looks at at each
 * beat time — that part is unchanged and stays beat-relative. What
 * changed: instead of N independent eased GSAP tweens (which drive
 * velocity to zero at every keyframe → a stop/restart at each one), the
 * keyframe points now feed two THREE.CatmullRomCurve3s (position + look),
 * sampled by a piecewise time→u map. The spline is C1-continuous, so the
 * camera keeps moving through each keyframe instead of stalling on it,
 * while still passing through keyframe i *exactly* at its authored time.
 *
 * keyframe: { t, pos:[x,y,z], look:[x,y,z], fov?, ease? }
 *   t     absolute seconds on the master timeline
 *   pos   camera position
 *   look  world-space point the camera aims at
 *   fov   optional vertical FOV at this keyframe (for a quick "flinch"
 *         kick etc.). Keyframes without `fov` use scene.fov. Interpolated
 *         piecewise-linearly between keyframes, same time→segment map as
 *         pos/look.
 *   ease  IGNORED now (kept so existing configs don't error). Interpolation
 *         is one continuous curve, not per-segment eases.
 *
 * First keyframe should be t:0. If the last keyframe's pos+look equal the
 * first, the curve is treated as closed for a seamless loop.
 *
 * Pure function of t: apply(t) does CatmullRom sampling only — no GSAP, no
 * frame-to-frame state — so it stays seekable for SR_renderFrame(i).
 */
(function (global) {
  const SR = global.SR;
  const EPS = 1e-4;

  const sameVec = (a, b) =>
    Math.abs(a[0] - b[0]) < EPS && Math.abs(a[1] - b[1]) < EPS && Math.abs(a[2] - b[2]) < EPS;

  class CameraRig {
    // `timeline` is accepted for call-site compatibility but no longer used.
    constructor(camera, timeline, keyframes) {
      this.camera = camera;
      const kfs = keyframes.slice().sort((a, b) => a.t - b.t);
      this.kfs = kfs;
      this._look = new THREE.Vector3();

      // seamless loop iff first and last keyframe coincide in pos AND look
      const first = kfs[0];
      const last = kfs[kfs.length - 1];
      this.closed = kfs.length > 2 && sameVec(first.pos, last.pos) && sameVec(first.look, last.look);

      // points that define the curve (drop the duplicate endpoint if closed)
      const src = this.closed ? kfs.slice(0, -1) : kfs;
      const posPts = src.map((k) => new THREE.Vector3(k.pos[0], k.pos[1], k.pos[2]));
      const lookPts = src.map((k) => new THREE.Vector3(k.look[0], k.look[1], k.look[2]));

      const tension = 0.5; // Catmull-Rom default; lower = tighter to the line
      this.posCurve = new THREE.CatmullRomCurve3(posPts, this.closed, 'catmullrom', tension);
      this.lookCurve = new THREE.CatmullRomCurve3(lookPts, this.closed, 'catmullrom', tension);

      // keyframe times, and the segment count the u-map divides [0,1] into
      this.times = kfs.map((k) => k.t);
      this.tEnd = this.times[this.times.length - 1] || EPS;
      this.segs = this.closed ? src.length : src.length - 1; // # of curve spans

      // per-keyframe FOV (null → scene.fov); interpolated the same way
      this.baseFov = camera.fov;
      this.fovs = kfs.map((k) => (typeof k.fov === 'number' ? k.fov : this.baseFov));
      this.hasFov = kfs.some((k) => typeof k.fov === 'number');

      // prime the camera at t=0 so the first rendered frame is correct
      this.apply(0);
    }

    /** locate t: which keyframe segment (i), fraction into it, and curve-u.
     *  Keyframe i is hit exactly at times[i] (curve-u = i/segs). */
    _locate(t) {
      const T = this.times;
      const tc = Math.max(0, Math.min(this.tEnd, t));
      let i = 0;
      while (i < T.length - 2 && tc >= T[i + 1]) i++;
      const span = Math.max(EPS, T[i + 1] - T[i]);
      const localFrac = (tc - T[i]) / span; // 0..1 within keyframe segment i
      let u = (i + localFrac) / this.segs;
      if (this.closed) u = ((u % 1) + 1) % 1; // wrap; last kf (==first) → u 0
      else u = Math.max(0, Math.min(1, u));
      return { i, localFrac, u };
    }

    /** called by the core rig AFTER master.seek(t), with that same t */
    apply(t) {
      const { i, localFrac, u } = this._locate(typeof t === 'number' ? t : 0);
      this.posCurve.getPoint(u, this.camera.position);
      this.lookCurve.getPoint(u, this._look);
      this.lookTarget = this._look; // kept for any external reads
      this.camera.lookAt(this._look);

      if (this.hasFov) {
        const fov = this.fovs[i] + (this.fovs[i + 1] - this.fovs[i]) * localFrac;
        if (Math.abs(this.camera.fov - fov) > 1e-3) {
          this.camera.fov = fov;
          this.camera.updateProjectionMatrix();
        }
      }
    }
  }

  SR.CameraRig = CameraRig;
})(window);
