/*
 * Starfield — N depth layers of THREE.Points, each slowly drifting
 * (rotating) at a different rate. CAMERA-RELATIVE: every frame each layer
 * is recentred on the camera position, so a star always sits at its
 * originally-authored distance from the camera no matter where the camera
 * has travelled in the scene. Without this, `sizeAttenuation` blows a
 * near-passed star point up into a screen-filling sprite square (any
 * camera path that flew close to the fixed origin-centred cloud hit this).
 *
 * Trade-off of camera-relative: translation of the camera no longer
 * produces star parallax (the cloud moves with the camera); the per-layer
 * drift rotation still animates them. For these shorts the stars are a
 * background texture and the drift reads as enough motion.
 *
 * Pure function of the frame: update(t) sets each layer's position from
 * the CURRENT camera.position and its rotation from absolute t — no
 * cross-frame accumulation, so it stays seekable for SR_renderFrame(i).
 * (rig.js calls cameraRig.apply(t) before starfield.update(t), so the
 * camera position read here is already this frame's.)
 *
 * config (SR_CONFIG.scene.starfield):
 *   layers: [ { count, spread, size, opacity, drift } , ... ]
 *   seed:   int
 */
(function (global) {
  const SR = global.SR;

  class Starfield {
    constructor(scene, opts, camera) {
      this.opts = opts;
      this.camera = camera || null;
      this.layers = [];
      const rng = SR.makeRng(opts.seed || 1337);

      opts.layers.forEach((L, li) => {
        const geo = new THREE.BufferGeometry();
        const pos = new Float32Array(L.count * 3);
        for (let i = 0; i < L.count; i++) {
          pos[i * 3 + 0] = (rng.next() - 0.5) * L.spread;
          pos[i * 3 + 1] = (rng.next() - 0.5) * L.spread;
          pos[i * 3 + 2] = (rng.next() - 0.5) * L.spread;
        }
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({
          color: L.color != null ? L.color : 0xffffff,
          size: L.size,
          sizeAttenuation: true,
          transparent: true,
          opacity: L.opacity,
          depthWrite: false,
        });
        const points = new THREE.Points(geo, mat);
        points.frustumCulled = false; // origin moves with the camera each frame
        points.userData.drift = L.drift;
        points.userData.baseOpacity = L.opacity;
        if (camera) points.position.copy(camera.position);
        scene.add(points);
        this.layers.push(points);
      });
      this._opacityScale = 1;
    }

    /** multiplier on every layer's authored opacity (for scene-brightness tweens) */
    setOpacityScale(s) {
      this._opacityScale = s;
      for (const p of this.layers) {
        p.material.opacity = Math.min(1, p.userData.baseOpacity * s);
      }
    }

    update(t) {
      const cam = this.camera;
      for (const p of this.layers) {
        // camera-relative recentre: keeps every star at its authored
        // distance from the camera, so no camera path can balloon a point.
        if (cam) p.position.copy(cam.position);
        p.rotation.y = t * p.userData.drift;
        p.rotation.x = t * p.userData.drift * 0.35;
      }
    }

    dispose() {
      for (const p of this.layers) {
        p.geometry.dispose();
        p.material.dispose();
        p.parent && p.parent.remove(p);
      }
      this.layers = [];
    }
  }

  SR.Starfield = Starfield;
})(window);
