/*
 * ATP synthase — procedural "molecular turbine" for the "How Your Cells Run
 * a Tiny Turbine" short. Single-video module (this Short's ONE new rig
 * variable), added the same way rig/breakup-sequence.js and rig/black-hole.js
 * were: same contract as rig/celestial-body.js, dispatched by rig/rig.js for
 * a `bodies[]` entry with kind:'atpSynthase'.
 *
 *   .group (THREE.Group), .ready (Promise, resolves immediately — no
 *   textures/async loads, everything is procedural geometry + canvas
 *   sprites built synchronously), .tw (tween proxy, animated by
 *   CONFIG.tweens with target:'body.<id>'), get position(), update(t).
 *
 * DETERMINISM (hard requirement): update(t) is a PURE FUNCTION of t and the
 * per-instance constants captured at construction time. No Math.random()
 * inside update(t) — all per-proton/per-subunit jitter is drawn ONCE at
 * construction from SR.makeRng(seed) (mulberry32, see rig/prng.js) and
 * stored, exactly like rig/particle-burst.js's per-particle fixed arrays.
 * Rotation, proton streaming and ATP-site flashing are all closed-form
 * formulas of t (+ this.tw multipliers) — same idiom as
 * rig/black-hole.js's `disk.rotation.z = t * spin * tw.diskSpinMul`. This
 * means the render is fully seek-safe: SR_renderFrame(i) can jump to any
 * frame in any order and get byte-identical output.
 *
 * BIOLOGY -> GEOMETRY (kept recognizable, not schematic soup):
 *   - membrane slab   thin box, the inner mitochondrial membrane.
 *   - c-ring          `ringSubunits` small cylinders in a circle, embedded
 *                      in the slab. Spins about the membrane normal.
 *   - central stalk   thin cylinder (gamma subunit), rigidly attached to
 *                      the c-ring — spins WITH it (same rotor group).
 *   - F1 head         6 lobes in a ring (alternating alpha/beta), sitting
 *                      on top of the stalk. Biologically the head does NOT
 *                      rotate — only the asymmetric stalk spinning inside
 *                      it does, sequentially straining each of the 3 beta
 *                      lobes (the actual "binding change mechanism"). So
 *                      the head group has ZERO rotation; only `this.rotor`
 *                      (ring+stalk) rotates. Semi-transparent lobes (a
 *                      "cutaway" per the brief) so the stalk and ATP
 *                      formation read through it.
 *   - catalytic sites  3 of the 6 lobes (every other one = the beta
 *                      subunits) carry a small emissive marker ring. One
 *                      flashes, and a small "ATP" label sprite pops out,
 *                      exactly once per full rotor rotation — i.e. 3 ATP
 *                      per turn, matching the script's payoff line.
 *   - protons          two populations, both closed-form in t:
 *                        · a static "crowd" (seeded jitter positions,
 *                          gentle sin() breathing, no travel) on the
 *                          membrane's positive side — "protons build up".
 *                        · a smaller "stream" population that cycles
 *                          crowd -> channel -> far side -> fade, phase-
 *                          spaced by emitProtons(rate) — the visible flow
 *                          that reads as "driving" the rotor.
 *                      Rendered as an InstancedMesh of small spheres
 *                      (literal glowing spheres per the brief, not flat
 *                      sprites) with a bright unlit (MeshBasicMaterial)
 *                      color for the bloom pass to catch;
 *                      "fade" is done by shrinking instance scale toward 0
 *                      (InstancedMesh has no cheap per-instance alpha in
 *                      r128 without a custom shader), which stays fully
 *                      deterministic and cheap.
 *
 * ROTATION SPEED — READABILITY, NOT REALISM: real ATP synthase spins at
 * roughly ~100 rotations/second (see the segment config's fact-flag
 * comment). At 30fps that is >3 rotations PER FRAME — nowhere near
 * representable, and even a much smaller multiple of the c-ring's own
 * rotational symmetry (default ringSubunits:8, the human/mammalian count ->
 * 45° period) would alias into a frozen/stroboscopic "wagon wheel" look.
 * The default rotationSpeed below (2.2 rad/s, ~1 turn per 2.9s) keeps the
 * per-frame angular step (~4.2°@30fps) well under half that 45° period
 * (22.5°) — smooth, non-aliased, continuously-readable spin — at the cost
 * of being a deliberate, ~285x VISUAL slowdown from the real rate. NOTE:
 * changing ringSubunits changes this margin (period = 360°/ringSubunits) —
 * re-check per-frame step stays comfortably under half the new period.
 * The segment config is expected to disclose the slowdown on-screen (a
 * small "ROTATION SLOWED FOR VISIBILITY" label via a second
 * rig/captions.js layer, not baked into this module) rather
 * than let a viewer assume the on-screen speed is the real one.
 *
 * Public API (see rig/rig.js's `resolve(CONFIG.tweens, B)` for how `tw` is
 * driven from a config's GSAP-timeline tweens):
 *   setRotationSpeed(radPerSec)  sets the BASE rotor speed (a constant used
 *     inside update(t)'s formula — call once at setup, not per frame; for
 *     continuous in-timeline speed changes, tween `tw.rotationSpeedMul`
 *     instead via CONFIG.tweens target:'body.<id>', same pattern as
 *     black-hole.js's diskSpinMul).
 *   emitProtons(protonsPerSecond)  sets the BASE stream cycle rate, same
 *     setup-time-constant contract as setRotationSpeed (tween
 *     `tw.protonRateMul` for in-timeline ramps).
 *   triggerATP(siteIndex)  DEBUG/PREVIEW ONLY. Forces site `siteIndex`
 *     (0..2) to render at full ATP-formed intensity regardless of the
 *     current rotor angle — for grabbing a clean single-frame preview
 *     still of ATP formation without having to hunt for the exact t where
 *     the natural rotation phase lines up. Set once, not per frame. NOT
 *     used by the real segment timeline — the automatic angle-driven flash
 *     (one flash per site per rotor turn) is what actually renders in the
 *     shipped Short.
 *
 * opts (one entry of SR_CONFIG.bodies):
 *   id, kind:'atpSynthase', position:[x,y,z], rotationDeg:[x,y,z]?
 *   seed                 (default 1) — all jitter/phase derives from this
 *   ringRadius           c-ring radius                    (default 9)
 *   ringSubunits         subunit count around the ring     (default 8 — human/mammalian)
 *   membraneSize         [width, depth]                    (default [34,34])
 *   membraneThickness                                      (default 3.2)
 *   stalkLength                                            (default 15)
 *   headRadius           lobe-ring radius                  (default 7.5)
 *   headLift              stalk-top -> head-centre gap      (default 3)
 *   rotationSpeed         rad/sec, SLOWED visual default    (default 2.2)
 *   protonRate            stream cycles/sec                 (default 0.6)
 *   crowdCount / streamCount                      (default 50 / 14)
 */
(function (global) {
  const SR = global.SR;

  // small "ATP" billboard label — same canvas-texture idiom as
  // makeGlowTexture above / celestial-body.js's canvas textures.
  function makeAtpSprite() {
    const w = 256, h = 128;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.font = '900 72px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(10,10,10,0.9)';
    ctx.strokeText('ATP', w / 2, h / 2 + 4);
    ctx.fillStyle = '#ffe98a';
    ctx.fillText('ATP', w / 2, h / 2 + 4);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({
      map: tex, transparent: true, depthWrite: false, depthTest: true,
    });
    const spr = new THREE.Sprite(mat);
    spr.scale.set(6, 3, 1);
    return spr;
  }

  const TAU = Math.PI * 2;

  // sharp once-per-turn pulse at angle `siteAngle`, period TAU, width via `k`
  function anglePulse(angle, siteAngle, k) {
    return Math.pow(Math.max(0, Math.cos(angle - siteAngle)), k);
  }

  class AtpSynthase {
    constructor(scene, opts) {
      this.opts = Object.assign(
        {
          position: [0, 0, 0], rotationDeg: [0, 0, 0], seed: 1,
          ringRadius: 9, ringSubunits: 8,
          membraneSize: [34, 34], membraneThickness: 3.2,
          stalkLength: 15, headRadius: 7.5, headLift: 3,
          rotationSpeed: 2.2, protonRate: 0.6,
          crowdCount: 50, streamCount: 14,
        },
        opts
      );
      const o = this.opts;
      const rng = SR.makeRng(o.seed >>> 0);

      this.group = new THREE.Group();
      this.group.position.fromArray(o.position);
      if (o.rotationDeg) {
        this.group.rotation.set(
          (o.rotationDeg[0] || 0) * Math.PI / 180,
          (o.rotationDeg[1] || 0) * Math.PI / 180,
          (o.rotationDeg[2] || 0) * Math.PI / 180
        );
      }
      scene.add(this.group);

      this.rotationSpeed = o.rotationSpeed;
      this.protonRate = o.protonRate;
      this._forcedSite = null;

      // tween proxy — animated by CONFIG.tweens target:'body.<id>', applied
      // inside update(t); same idiom as CelestialBody.tw / BlackHole.tw.
      this.tw = {
        rotationSpeedMul: 1, protonRateMul: 1,
        headOpacity: 0.42, emissiveMul: 1,
        dx: 0, dy: 0, dz: 0,
      };

      // ---- membrane slab --------------------------------------------------
      const [mw, md] = o.membraneSize;
      const membraneMat = new THREE.MeshStandardMaterial({
        color: 0x3a5a78, roughness: 0.55, metalness: 0.15,
        emissive: 0x0b1622, emissiveIntensity: 0.4,
      });
      const membrane = new THREE.Mesh(
        new THREE.BoxGeometry(mw, o.membraneThickness, md), membraneMat
      );
      this.group.add(membrane);
      this.membraneThickness = o.membraneThickness;

      // ---- rotor: c-ring + central stalk (THIS spins; head does not) -----
      this.rotor = new THREE.Group();
      this.group.add(this.rotor);

      const subunitMat = new THREE.MeshStandardMaterial({
        color: 0x7fb3d5, roughness: 0.4, metalness: 0.25,
        emissive: 0x14344a, emissiveIntensity: 0.5,
      });
      const subunitGeo = new THREE.CylinderGeometry(1.7, 1.7, o.membraneThickness + 2.4, 14);
      for (let i = 0; i < o.ringSubunits; i++) {
        const a = (i / o.ringSubunits) * TAU;
        const m = new THREE.Mesh(subunitGeo, subunitMat);
        m.position.set(Math.cos(a) * o.ringRadius, 0, Math.sin(a) * o.ringRadius);
        this.rotor.add(m);
      }

      const stalkMat = new THREE.MeshStandardMaterial({
        color: 0xd7a24a, roughness: 0.35, metalness: 0.3,
        emissive: 0x4a3210, emissiveIntensity: 0.5,
      });
      const stalkTop = o.membraneThickness / 2 + o.stalkLength / 2;
      const stalk = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 1.3, o.stalkLength, 12), stalkMat
      );
      stalk.position.set(0, stalkTop, 0);
      this.rotor.add(stalk);
      this.headCenterY = o.membraneThickness / 2 + o.stalkLength + o.headLift;

      // ---- F1 head: 6 lobes, alternating alpha/beta, STATIONARY ----------
      this.head = new THREE.Group();
      this.head.position.set(0, this.headCenterY, 0);
      this.group.add(this.head);

      // r128 has no CapsuleGeometry — a SphereGeometry elongated along Y
      // (vertical, roughly parallel to the stalk — matching the real
      // alpha/beta subunits' actual proportions) reads as a lobe. No extra
      // per-lobe orientation needed since the elongation axis is already
      // vertical.
      const lobeGeoA = new THREE.SphereGeometry(2.6, 12, 10);
      lobeGeoA.scale(1, 1.8, 1);
      const alphaMat = new THREE.MeshStandardMaterial({
        color: 0x9fb8c9, roughness: 0.45, metalness: 0.1,
        transparent: true, opacity: this.tw.headOpacity, depthWrite: false,
      });
      const betaMat = new THREE.MeshStandardMaterial({
        color: 0xd98a5f, roughness: 0.45, metalness: 0.1,
        transparent: true, opacity: this.tw.headOpacity, depthWrite: false,
      });
      this.headMats = [alphaMat, betaMat];

      const siteMarkerMat = () => new THREE.MeshBasicMaterial({
        color: 0xffe98a, transparent: true, opacity: 0,
      });

      this.lobes = [];
      this.sites = []; // 3 entries: { marker, sprite, baseAngle }
      const lobeR = o.headRadius;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + Math.PI / 6; // offset so a lobe seam, not a lobe, faces +X
        const isBeta = i % 2 === 1;
        const lobe = new THREE.Mesh(lobeGeoA, isBeta ? betaMat : alphaMat);
        lobe.position.set(Math.cos(a) * lobeR, 0, Math.sin(a) * lobeR);
        this.head.add(lobe);
        this.lobes.push(lobe);

        if (isBeta) {
          const marker = new THREE.Mesh(
            new THREE.TorusGeometry(1.5, 0.35, 8, 20), siteMarkerMat()
          );
          marker.position.set(Math.cos(a) * (lobeR - 3.2), 0, Math.sin(a) * (lobeR - 3.2));
          marker.rotation.x = Math.PI / 2; // torus lies flat, facing up
          this.head.add(marker);

          const sprite = makeAtpSprite();
          sprite.position.set(Math.cos(a) * (lobeR - 3.2), 3.2, Math.sin(a) * (lobeR - 3.2));
          sprite.scale.set(0.001, 0.001, 1);
          this.head.add(sprite);

          this.sites.push({ marker, marker0y: marker.position.y, sprite, baseAngle: a });
        }
      }

      // ---- protons: InstancedMesh of small glowing spheres ---------------
      const protonGeo = new THREE.SphereGeometry(0.55, 8, 6);
      const protonMat = new THREE.MeshBasicMaterial({
        color: 0x8fd6ff, transparent: true, opacity: 0.95,
      });
      this.crowdCount = o.crowdCount;
      this.streamCount = o.streamCount;
      const total = o.crowdCount + o.streamCount;
      this.protons = new THREE.InstancedMesh(protonGeo, protonMat, total);
      this.protons.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(this.protons);

      // crowd zone: a loose disk above the membrane's +Y face, seeded once
      const crowdY0 = o.membraneThickness / 2 + 4;
      this.crowd = [];
      for (let i = 0; i < o.crowdCount; i++) {
        const rad = Math.sqrt(rng.next()) * (o.ringRadius * 1.7);
        const ang = rng.next() * TAU;
        this.crowd.push({
          x: Math.cos(ang) * rad,
          z: Math.sin(ang) * rad,
          y: crowdY0 + rng.next() * 6,
          wobbleAmp: 0.35 + rng.next() * 0.4,
          wobbleFreq: 0.5 + rng.next() * 0.6,
          phase: rng.next() * TAU,
          scale: 0.7 + rng.next() * 0.6,
        });
      }

      // channel path: crowd edge (above ring) -> ring centre -> far side
      // (below membrane), used by the streaming population.
      const channelTopY = o.membraneThickness / 2 + 3;
      const channelBottomY = -(o.membraneThickness / 2 + 9);
      this.stream = [];
      for (let i = 0; i < o.streamCount; i++) {
        const ang = rng.next() * TAU;
        const rad = o.ringRadius * (0.7 + rng.next() * 0.5);
        this.stream.push({
          phase: i / o.streamCount + rng.next() * 0.03,
          entryX: Math.cos(ang) * rad, entryZ: Math.sin(ang) * rad,
          jitter: rng.next() * TAU,
        });
      }
      this.channelTopY = channelTopY;
      this.channelBottomY = channelBottomY;

      // no textures/async assets — ready immediately.
      this.ready = Promise.resolve();

      this._mtx = new THREE.Matrix4();
      this._pos = new THREE.Vector3();
      this._quatI = new THREE.Quaternion();
      this._scaleV = new THREE.Vector3();

      this.update(0);
    }

    // ---- public API -------------------------------------------------------
    // Setup-time constants (see file header) — not meant to be called every
    // frame. Continuous in-timeline changes go through `tw` via GSAP tweens.
    setRotationSpeed(radPerSec) { this.rotationSpeed = radPerSec; }
    emitProtons(protonsPerSecond) { this.protonRate = protonsPerSecond; }
    triggerATP(siteIndex) { this._forcedSite = siteIndex; }

    get position() { return this.group.position; }

    update(t) {
      const tw = this.tw;

      // ---- rotor spin: pure function of t ----
      const angle = t * this.rotationSpeed * tw.rotationSpeedMul;
      this.rotor.rotation.y = angle;

      // small config-driven offset (matches CelestialBody.tw's dx/dy/dz)
      const base = this.opts.position;
      this.group.position.set(base[0] + tw.dx, base[1] + tw.dy, base[2] + tw.dz);

      // ---- head opacity (cutaway strength), config/tween-driven ----
      this.headMats[0].opacity = tw.headOpacity;
      this.headMats[1].opacity = tw.headOpacity;

      // ---- catalytic sites: once-per-turn flash, 3 sites -> 3 ATP/turn ----
      for (let i = 0; i < this.sites.length; i++) {
        const s = this.sites[i];
        let intensity = anglePulse(angle, s.baseAngle, 40) * tw.emissiveMul;
        if (this._forcedSite === i) intensity = 1;
        s.marker.material.opacity = 0.15 + 0.85 * intensity;
        s.marker.position.y = s.marker0y + intensity * 0.6;
        const spriteScale = 0.001 + intensity * 5.5;
        s.sprite.scale.set(spriteScale, spriteScale * 0.5, 1);
        s.sprite.material.opacity = intensity;
        s.sprite.position.y = 3.2 + intensity * 2.2;
      }

      // ---- protons: crowd (breathing, static) ----
      let idx = 0;
      for (let i = 0; i < this.crowd.length; i++) {
        const c = this.crowd[i];
        const wobble = Math.sin(t * c.wobbleFreq * TAU * 0.15 + c.phase) * c.wobbleAmp;
        this._pos.set(c.x, c.y + wobble, c.z);
        this._scaleV.setScalar(c.scale);
        this._mtx.compose(this._pos, this._quatI, this._scaleV);
        this.protons.setMatrixAt(idx++, this._mtx);
      }

      // ---- protons: streaming population (crowd -> channel -> fade) ----
      const rate = this.protonRate * tw.protonRateMul;
      for (let i = 0; i < this.stream.length; i++) {
        const s = this.stream[i];
        const cyclePos = (() => {
          const x = t * rate + s.phase;
          return x - Math.floor(x); // 0..1, closed-form, no accumulation
        })();

        let x, y, z, scale;
        if (cyclePos < 0.25) {
          // sitting at the crowd edge, waiting
          const p = cyclePos / 0.25;
          x = s.entryX; z = s.entryZ;
          y = this.channelTopY + (1 - p) * 5;
          scale = 0.9;
        } else if (cyclePos < 0.6) {
          // streaming down through the channel at the ring
          const p = (cyclePos - 0.25) / 0.35;
          x = s.entryX * (1 - p * 0.85);
          z = s.entryZ * (1 - p * 0.85);
          y = this.channelTopY + (this.channelBottomY - this.channelTopY) * p;
          scale = 1.0;
        } else {
          // spent — drifts off on the far side and fades (shrinks) out
          const p = (cyclePos - 0.6) / 0.4;
          x = s.entryX * 0.15 + Math.cos(s.jitter) * 3 * p;
          z = s.entryZ * 0.15 + Math.sin(s.jitter) * 3 * p;
          y = this.channelBottomY - p * 6;
          scale = Math.max(0.001, 1 - p);
        }
        this._pos.set(x, y, z);
        this._scaleV.setScalar(scale);
        this._mtx.compose(this._pos, this._quatI, this._scaleV);
        this.protons.setMatrixAt(idx++, this._mtx);
      }
      this.protons.instanceMatrix.needsUpdate = true;
    }
  }

  SR.AtpSynthase = AtpSynthase;
})(window);
