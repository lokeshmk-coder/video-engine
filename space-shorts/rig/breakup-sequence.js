/*
 * Challenger breakup sequence — external tank rupture -> orbiter aerodynamic
 * breakup -> crew cabin separating INTACT and falling on its own ballistic
 * arc, with an ocean plane far below for the pull-out/impact-point shot.
 *
 * THE POINT OF THIS MODULE: there is no true "explosion" that vaporizes the
 * vehicle. What actually happened (Rogers Commission / Kerwin Report):
 *   - the External Tank (ET) ruptures and its propellants ignite/burn —
 *     a fireball, not a blast wave
 *   - the orbiter is torn apart by AERODYNAMIC/structural loads once it is
 *     no longer attached to the tank, not by that fireball
 *   - the crew cabin separates as a relatively coherent unit and is never
 *     inside/behind the fireball
 * So the animation grammar here is intentional: fragments drift apart along
 * divergent-but-forward-biased vectors (continuing momentum + tumbling from
 * aero forces), NOT a radial particle burst from a point. The vapor/fire
 * sprite sits near the tank and is kept clear of the cabin's path the whole
 * time. Per PRODUCTION_STANDARDS.md's toolkit table, particle/fracture
 * systems are deferred-by-default; this uses the same scale/position/
 * opacity-tween technique as the astronaut spaghettification effect and
 * rig/black-hole.js, not a physics sim.
 *
 * Same contract as rig/celestial-body.js and rig/black-hole.js:
 *   - constructed by rig/rig.js for a `bodies[]` entry with
 *     kind:'breakupSequence'
 *   - exposes .group (THREE.Group), a `position` getter, .ready (resolved
 *     immediately — no textures), a .tw tween proxy ({dx,dy,dz}), and
 *     update(t) that is a PURE FUNCTION of t (+ this.tw) — analytic
 *     position/rotation/opacity formulas only, no accumulated state, no
 *     Date.now(), no Math.random() — so it stays seek-safe for
 *     SR_renderFrame(i).
 *
 * opts (one entry of SR_CONFIG.bodies):
 *   id, kind:'breakupSequence', position:[x,y,z]  start world position
 *   start, end        absolute seconds this module is active
 *   heading:[x,y,z]   direction of travel pre-rupture (default up + slightly
 *                      away from camera)               (default [0.05,0.55,-0.15])
 *   speed             units/sec along heading            (default 6)
 *   rupture           0..1, fraction of (end-start) at which the ET ruptures
 *                      and the breakup begins            (default 0.16)
 *   scale             uniform scale of the whole stack    (default 1)
 *   ocean: { distanceBelow, radius, color } | false       (default on)
 */
(function (global) {
  const SR = global.SR;

  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function smooth01(x) { x = clamp01(x); return x * x * (3 - 2 * x); }

  // Small additive radial-gradient sprite texture for the propellant
  // fire/vapor cloud — same canvas-texture idiom as celestial-body.js's
  // corona, kept local since it isn't shared elsewhere yet.
  function makeGlowTexture(innerHex, outerHex) {
    const s = 256;
    const cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    const ci = new THREE.Color(innerHex);
    const co = new THREE.Color(outerHex);
    const rgb = (c) => `${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0}`;
    g.addColorStop(0.0, `rgba(${rgb(ci)},1)`);
    g.addColorStop(0.35, `rgba(${rgb(ci)},0.75)`);
    g.addColorStop(0.65, `rgba(${rgb(co)},0.3)`);
    g.addColorStop(1.0, `rgba(${rgb(co)},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    return tex;
  }

  // One debris fragment: a THREE.Group (1+ meshes) that sits at an
  // "assembled" local offset pre-rupture, then drifts+tumbles+fades along an
  // analytic (non-radial, forward-biased) vector post-rupture. Added as a
  // child of the sequence's main group, so it inherits the stack's shared
  // forward drift on top of its own divergence.
  function makeFragment(mesh, assembledPos, driftDir, driftSpeed, tumble) {
    const g = new THREE.Group();
    g.add(mesh);
    g.position.fromArray(assembledPos);
    return {
      group: g,
      mesh,
      assembled: new THREE.Vector3().fromArray(assembledPos),
      drift: new THREE.Vector3().fromArray(driftDir).normalize().multiplyScalar(driftSpeed),
      tumble: new THREE.Vector3().fromArray(tumble),
    };
  }

  class BreakupSequence {
    constructor(scene, opts) {
      this.opts = opts || {};
      const o = this.opts;
      const scale = o.scale != null ? o.scale : 1;

      this.group = new THREE.Group();
      this.group.position.fromArray(o.position || [0, 0, 0]);
      this.group.scale.setScalar(scale);
      scene.add(this.group);

      this.heading = new THREE.Vector3().fromArray(o.heading || [0.05, 0.55, -0.15]).normalize();
      this.speed = o.speed != null ? o.speed : 6;
      this.ruptureFrac = o.rupture != null ? o.rupture : 0.16;
      this.start = o.start;
      this.end = o.end;
      this.basePos0 = this.group.position.clone();

      // ---- materials — kept below ~0.85 lit luminance on purpose so the
      // daylight bloom pass (threshold 0.92) doesn't clamp these to a
      // shapeless glowing bar; only the intentional rupture flash should
      // cross the threshold. ----
      const orangeMat = () => new THREE.MeshStandardMaterial({ color: 0xb85f2e, emissive: 0x1c0d05, emissiveIntensity: 0.12, roughness: 0.85, metalness: 0.05 });
      const whiteMat = () => new THREE.MeshStandardMaterial({ color: 0xc7cad0, emissive: 0x08090b, emissiveIntensity: 0.06, roughness: 0.8, metalness: 0.05 });

      // ---- assembled stack geometry (rough, recognizable silhouettes — not
      // a CAD-accurate model; this is a 10s vertical-video shot, not a
      // documentary close-up) ----
      const etMat = orangeMat();
      this._etMat = etMat;
      this._etBaseEmissive = etMat.emissive.clone();
      this._etFlashEmissive = new THREE.Color(0xffd9a0);
      const et1Geo = new THREE.CylinderGeometry(3.1, 3.1, 17, 20, 1, false);
      const et2Geo = new THREE.CylinderGeometry(3.1, 2.6, 18, 20, 1, false);
      const et1Mesh = new THREE.Mesh(et1Geo, etMat);
      const et2Mesh = new THREE.Mesh(et2Geo, etMat);

      const srbGeo = new THREE.CylinderGeometry(1.6, 1.6, 34, 16);
      const srbLMesh = new THREE.Mesh(srbGeo, whiteMat());
      const srbRMesh = new THREE.Mesh(srbGeo.clone(), whiteMat());

      // three r128 has no CapsuleGeometry — a plain cylinder reads fine as
      // a fuselage silhouette at this shot size.
      const fuseGeo = new THREE.CylinderGeometry(2.1, 2.1, 20, 16);
      const fuseMesh = new THREE.Mesh(fuseGeo, whiteMat());

      const wingGeo = new THREE.BoxGeometry(9, 0.5, 5);
      const wingLMesh = new THREE.Mesh(wingGeo, whiteMat());
      const wingRMesh = new THREE.Mesh(wingGeo.clone(), whiteMat());

      // assembled (pre-rupture) local offsets, roughly matching the real
      // stack layout: ET on the centerline, SRBs flanking it, orbiter
      // mounted to one side.
      this.fragments = [
        makeFragment(et1Mesh, [0, 9, 0], [0.15, -0.05, 0.25], 3.2, [0.4, 0.2, 0.1]),
        makeFragment(et2Mesh, [0, -8.5, 0], [-0.1, -0.25, 0.15], 3.6, [0.3, 0.5, 0.2]),
        makeFragment(srbLMesh, [-5.2, -1, 0], [-0.7, 0.05, 0.1], 4.2, [0.2, 0.6, 0.1]),
        makeFragment(srbRMesh, [5.2, -1, 0], [0.75, 0.08, -0.05], 4.0, [0.25, 0.5, 0.15]),
        makeFragment(fuseMesh, [8.6, 3, -1.5], [0.2, -0.3, -0.4], 3.0, [0.5, 0.3, 0.4]),
        makeFragment(wingLMesh, [8.6, -2.5, -1.5], [-0.35, -0.15, -0.3], 3.4, [0.6, 0.4, 0.3]),
        makeFragment(wingRMesh, [8.6, 1.5, -1.5], [0.4, -0.1, -0.25], 3.3, [0.55, 0.35, 0.25]),
      ];
      srbLMesh.rotation.z = 0; srbRMesh.rotation.z = 0;
      fuseMesh.rotation.z = Math.PI / 2;
      this.fragments.forEach((f) => this.group.add(f.group));

      // fade timing (seconds after rupture) — shared by all fragments
      this.fragFadeStart = 0.9;
      this.fragFadeDur = 1.1;

      // ---- crew cabin — separate, stays fully intact and opaque, its own
      // analytic ballistic path (added directly to the scene, not as a
      // child of this.group, so its post-separation arc is a clean
      // position+velocity+gravity formula rather than inherited-drift math).
      const cabinGroup = new THREE.Group();
      const cabinMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 1.9, 4.6, 12),
        new THREE.MeshStandardMaterial({ color: 0xd8dae0, emissive: 0x0a0b0d, emissiveIntensity: 0.1, roughness: 0.6, metalness: 0.05 })
      );
      cabinMesh.rotation.z = Math.PI / 2;
      cabinGroup.add(cabinMesh);
      // two small emissive "windows" so the cabin still reads at a distance
      const winMat = new THREE.MeshBasicMaterial({ color: 0xbfe0ff });
      const win1 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), winMat);
      win1.position.set(1.5, 0.6, 0.9);
      const win2 = win1.clone();
      win2.position.set(1.5, -0.6, 0.9);
      cabinGroup.add(win1, win2);
      this.cabinGroup = cabinGroup;
      this.cabinNoseOffset = new THREE.Vector3().fromArray(o.noseOffset || [8.6, 6.5, -1.5]).multiplyScalar(scale);
      scene.add(cabinGroup);

      // gravity/fall-velocity are visual-scale constants tuned to this
      // scene's units (tens of units ~= the black-hole scenes' scale), not
      // real-world m/s^2 — the point is a believable arcing fall that
      // reaches roughly the ocean plane's depth (opts.ocean.distanceBelow)
      // by the time this module's active window ends, not a physically
      // simulated one. (v1 hardcoded these and had to keep a second,
      // manually-synced copy of the same numbers in the config for camera
      // tracking; overridable via opts now so the config is the single
      // source of truth — see the-real-reason-challenger-exploded.js's
      // BREAKUP/CABIN_* constants, passed straight into this body's opts
      // and reused by its cabinPosAt.)
      this.cabinFallVel = new THREE.Vector3().fromArray(o.cabinFallVel || [0.8, this.speed * 0.55, -0.6]);
      this.cabinGravity = new THREE.Vector3().fromArray(o.cabinGravity || [0, -1.06, 0.15]);
      this.cabinTumble = new THREE.Vector3(0.09, 0.05, 0.03);

      // ---- propellant vapor/fire cloud — near the tank, kept clear of the
      // cabin's path; additive sprites, NOT enveloping the whole stack ----
      const glowTex = makeGlowTexture(0xfff2c9, 0xff6a1e);
      this.vaporSprites = [0, 1].map((i) => {
        const spr = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTex, color: 0xffffff, transparent: true, opacity: 0,
          blending: THREE.AdditiveBlending, depthWrite: false,
        }));
        spr.position.set(i === 0 ? -2 : 2.5, 2, i === 0 ? 1 : -1);
        this.group.add(spr);
        return spr;
      });

      // ---- ocean plane for the pull-out / impact-point close ----
      if (o.ocean !== false) {
        const oc = o.ocean || {};
        const oceanMesh = new THREE.Mesh(
          new THREE.CircleGeometry(oc.radius != null ? oc.radius : 420, 48),
          new THREE.MeshBasicMaterial({ color: oc.color != null ? oc.color : 0x1c3a52 })
        );
        oceanMesh.rotation.x = -Math.PI / 2;
        oceanMesh.position.set(
          this.basePos0.x,
          this.basePos0.y - (oc.distanceBelow != null ? oc.distanceBelow : 260),
          this.basePos0.z
        );
        this.ocean = oceanMesh;
        scene.add(oceanMesh);
      }

      this.tw = { dx: 0, dy: 0, dz: 0 };
      this.ready = Promise.resolve();
      this.update(o.start != null ? o.start : 0);
    }

    // basePos(t): analytic linear drift along `heading` from the stack's
    // starting position — shared by the group itself and (pre-separation)
    // by the cabin, so the two line up exactly at the handoff instant.
    _basePos(t) {
      const dt = Math.max(0, t - this.start);
      return this.basePos0.clone().addScaledVector(this.heading, this.speed * dt);
    }

    update(t) {
      const o = this.opts;
      const dur = Math.max(0.001, this.end - this.start);
      const tSep = this.start + this.ruptureFrac * dur;
      const active = t >= this.start - 0.05 && t <= this.end + 0.8;

      this.group.visible = active;
      this.cabinGroup.visible = active;
      if (this.ocean) this.ocean.visible = active;
      if (!active) return;

      const tw = this.tw;
      const base = this._basePos(t);
      this.group.position.set(base.x + tw.dx, base.y + tw.dy, base.z + tw.dz);

      const dtSep = Math.max(0, t - tSep);
      const past = t >= tSep;

      // ---- fragments: assembled formation -> drift + tumble + fade ----
      const fadeK = 1 - smooth01((dtSep - this.fragFadeStart) / this.fragFadeDur);
      for (const f of this.fragments) {
        if (past) {
          f.group.position.copy(f.assembled).addScaledVector(f.drift, dtSep);
          f.group.rotation.set(f.tumble.x * dtSep, f.tumble.y * dtSep, f.tumble.z * dtSep);
        } else {
          f.group.position.copy(f.assembled);
          f.group.rotation.set(0, 0, 0);
        }
        const mat = f.mesh.material;
        if (!mat.transparent) { mat.transparent = true; }
        mat.opacity = past ? Math.max(0, fadeK) : 1;
      }

      // ---- ET rupture flash + vapor cloud (analytic envelope around tSep) ----
      const flash = smooth01(1 - Math.abs(dtSep - 0.05) / 0.35) * (past && dtSep < 1.2 ? 1 : 0);
      this._etMat.emissive.copy(this._etBaseEmissive).lerp(this._etFlashEmissive, flash);
      this._etMat.emissiveIntensity = 0.12 + flash * 2.6;
      const vaporEnv = past
        ? smooth01(dtSep / 0.4) * (1 - smooth01((dtSep - 1.0) / 0.9))
        : 0;
      this.vaporSprites.forEach((spr, i) => {
        spr.material.opacity = vaporEnv * 0.9;
        const sc = 6 + dtSep * (i === 0 ? 9 : 7);
        spr.scale.set(sc, sc, 1);
      });

      // ---- crew cabin: tracks the stack pre-separation, then an
      // independent analytic ballistic arc — stays fully opaque throughout,
      // never fades, never enters the vapor cloud's footprint ----
      if (!past) {
        const cabinPos = base.clone().add(this.cabinNoseOffset);
        this.cabinGroup.position.copy(cabinPos);
        this.cabinGroup.rotation.set(0, 0, 0);
      } else {
        const sepBase = this._basePos(tSep).add(this.cabinNoseOffset);
        const pos = sepBase
          .addScaledVector(this.cabinFallVel, dtSep)
          .addScaledVector(this.cabinGravity, 0.5 * dtSep * dtSep);
        this.cabinGroup.position.copy(pos);
        this.cabinGroup.rotation.set(
          this.cabinTumble.x * dtSep,
          this.cabinTumble.y * dtSep,
          this.cabinTumble.z * dtSep
        );
      }
    }

    get position() {
      return this.group.position;
    }
  }

  SR.BreakupSequence = BreakupSequence;
})(window);
