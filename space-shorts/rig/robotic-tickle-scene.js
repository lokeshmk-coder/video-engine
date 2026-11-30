/*
 * ROBOTIC TICKLE SCENE — the "Why Can't You Tickle Yourself?" Short's
 * SECOND new 3D body (rig/brain-scene.js is the other, for beats 2/4).
 * Same contract as every other body: dispatched by rig/rig.js for a
 * `bodies[]` entry with kind:'roboticTickleScene'; .group, .ready
 * (Promise.resolve() — procedural geometry, no async loads), .tw,
 * get position(), update(t) — pure function of t, no Math.random()
 * inside update(t).
 *
 * THE STUDY (Blakemore et al., 1999): a participant moves a joystick/
 * lever with one hand; that input drives a separate robotic arm that
 * strokes the participant's OTHER palm, with a programmable delay between
 * the participant's own movement and the robot's stroke. This module
 * models that directly, not a generic "two arms" scene:
 *   ARM A  (left) a jointed lever arm — its tip is a HANDLE the driving
 *          hand grips (rigidly attached, so hand-drives-lever reads as
 *          one connected unit). Follows a closed-form stroke path.
 *   ARM B  (right) the actual tickling arm — its tip is a rounded BRUSH
 *          pad that strokes a SECOND, STATIC open palm (the participant's
 *          other hand) on the exact SAME stroke path as arm A, time-
 *          shifted by `lag(t)` seconds — literally "the same motion,
 *          delayed," not a re-implementation.
 *
 * v2 REBUILD (a review pass found the v1 arms read as "grey sticks,
 * clipped at frame edges" and the mechanism unclear in under a second):
 *   - Each arm is now a real 2-JOINT arm (base mount -> upper segment ->
 *     elbow joint -> lower segment -> tip), solved each frame with a
 *     closed-form 2-bone IK (`solveElbow`) — not a single straight
 *     cylinder — so it reads as an actual robot arm.
 *   - Side-by-side, symmetric layout: arm A (handle + gripping hand) on
 *     the LEFT, arm B (brush + static open palm) on the RIGHT, both
 *     mounted from base plates above and reaching down — camera framed
 *     with >=8% margin on all sides (see the config's own camera notes).
 *   - A visible CABLE (static tube) runs base-to-base, with a glowing
 *     PULSE traveling A->B once per second of screen time, taking
 *     `lag(t)` seconds to cross — the same EXAGGERATED lag value already
 *     driving arm B's playback delay, so the pulse's own travel time IS
 *     the visible "0 / 100ms / 200ms" condition (labels drawn by the
 *     config's own CONFIG.labels stay the true numbers; this module only
 *     ever exaggerates the SECONDS a viewer can actually perceive).
 *
 * GEOMETRY — plain primitives only (cylinders/spheres/boxes/a tube), same
 * idiom as rig/atpSynthase.js. The static target palm and the driving
 * hand are a flattened box palm + 4 thin cylinder fingers (same idiom as
 * rig/brain-scene.js's makeHand).
 *
 * opts (one entry of SR_CONFIG.bodies):
 *   id, kind:'roboticTickleScene', position, rotationDeg, scale (default 1)
 *   window: { start, end }             single visibility window (ABSOLUTE seconds)
 *   armABase/handCenter [x,y,z]        lever base mount / hand+handle idle center
 *   armBBase/palmB [x,y,z]             tickling-arm base mount / static target-palm center
 *   stroke: { amp:[ax,ay,az], freqHz, phase }   shared closed-form stroke path
 *   lagKeyframes: [{ at, lag }]        ABSOLUTE-second keyframes, linearly
 *                                      interpolated — arm B's delay in seconds,
 *                                      ALSO the cable pulse's travel time
 *   armColor/handColor/palmColor/cableColor
 *
 * tw (CONFIG.tweens target:'body.<id>'): emissiveMul, dx, dy, dz — same
 * idiom as every other body's tween proxy in this rig.
 */
(function (global) {
  const SR = global.SR;

  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function smoothstep(x) { const t = clamp01(x); return t * t * (3 - 2 * t); }
  function deg2rad3(a) {
    return [(a[0] || 0) * Math.PI / 180, (a[1] || 0) * Math.PI / 180, (a[2] || 0) * Math.PI / 180];
  }

  // shared closed-form stroke path — a gentle side-to-side + slight
  // depth sway, the same formula ARM A and ARM B's tip both sample (B
  // just samples it at an earlier local time, per LAG above).
  function strokeOffset(tl, s) {
    const w = 2 * Math.PI * s.freqHz;
    return [
      s.amp[0] * Math.sin(w * tl),
      s.amp[1] * Math.sin(w * tl * 0.6 + s.phase),
      s.amp[2] * Math.sin(w * tl * 0.85 + s.phase),
    ];
  }

  // point a cylinder's midpoint/length/orientation to span base->tip —
  // same "orient a primitive between two computed endpoints" idiom used
  // for rig/atpSynthase.js's proton streams / rig/brain-scene.js's lines.
  function pointCylinderBetween(mesh, base, tip, unitLength) {
    const mid = base.clone().add(tip).multiplyScalar(0.5);
    const len = base.distanceTo(tip);
    mesh.position.copy(mid);
    mesh.scale.y = Math.max(0.001, len) / unitLength;
    const dir = tip.clone().sub(base).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    if (Math.abs(dir.dot(up)) > 0.9999) {
      mesh.quaternion.identity();
      if (dir.y < 0) mesh.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
    } else {
      mesh.quaternion.setFromUnitVectors(up, dir);
    }
  }

  // closed-form 2-bone IK: base->elbow(len L1)->tip(len L2). `d` (base-tip
  // distance) is CLAMPED into the arm's reachable range before solving —
  // the stroke path can otherwise ask for a distance a hair past full
  // extension (sqrt of a negative), which a straight cylinder-orientation
  // approach doesn't need but a jointed arm does. The elbow is placed
  // using the clamped distance; the LOWER segment still renders to the
  // real (unclamped) tip via pointCylinderBetween's own length-scaling, so
  // at the rare extreme the lower segment just stretches slightly rather
  // than producing NaN — invisible at the amplitudes this config uses.
  function solveElbow(base, tip, L1, L2, bendSign) {
    const dir = tip.clone().sub(base);
    let d = dir.length();
    if (d < 0.0001) return base.clone().add(new THREE.Vector3(0, -L1, 0));
    dir.normalize();
    const maxD = L1 + L2 - 0.01;
    const minD = Math.abs(L1 - L2) + 0.01;
    d = Math.max(minD, Math.min(maxD, d));
    const a = Math.max(-L1, Math.min(L1, (L1 * L1 - L2 * L2 + d * d) / (2 * d)));
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    let perp = dir.clone().cross(new THREE.Vector3(0, 0, 1));
    if (perp.lengthSq() < 0.0001) perp = dir.clone().cross(new THREE.Vector3(1, 0, 0));
    perp.normalize().multiplyScalar(bendSign);
    return base.clone().add(dir.multiplyScalar(a)).add(perp.multiplyScalar(h));
  }

  function makeSegment(color, unitLength, radius) {
    const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.32, emissive: color, emissiveIntensity: 0.5 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius, unitLength, 12), mat);
    mesh.userData.unitLength = unitLength;
    return { mesh, mat };
  }

  // ARM A tip: a bright horizontal grip-bar (the "handle") a hand wraps
  // around — visually distinct from arm B's rounded brush tip so the two
  // roles ("driving" vs "tickling") read apart even in a single still.
  function makeHandleTip(color) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.4, emissive: color, emissiveIntensity: 0.7 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 9, 12), mat);
    bar.rotation.z = Math.PI / 2;
    g.add(bar);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x3a4552, metalness: 0.6, roughness: 0.3 });
    [-4.6, 4.6].forEach((x) => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 8), capMat);
      cap.position.set(x, 0, 0);
      g.add(cap);
    });
    return g;
  }

  // ARM B tip: a soft, rounded brush/pad — the part that actually
  // touches the static palm.
  function makeBrushTip(color) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.1, roughness: 0.7, emissive: color, emissiveIntensity: 0.35 });
    const pad = new THREE.Mesh(new THREE.SphereGeometry(3.1, 14, 12), mat);
    pad.scale.set(1, 0.55, 1);
    g.add(pad);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x8fa3b8, metalness: 0.55, roughness: 0.32 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 4, 10), stemMat);
    stem.position.y = 2.4;
    g.add(stem);
    return g;
  }

  function makeHand(color, size) {
    const s = size || 1;
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, emissive: color, emissiveIntensity: 0.35 });
    const palm = new THREE.Mesh(new THREE.BoxGeometry(7.5 * s, 2.4 * s, 8.5 * s), mat);
    g.add(palm);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.85 * s, 0.95 * s, 6 * s, 8), mat);
      f.position.set((-2.9 + i * 1.9) * s, 0, 6 * s);
      f.rotation.x = Math.PI / 2 * 0.92;
      g.add(f);
    }
    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * s, 1 * s, 4.8 * s, 8), mat);
    thumb.position.set(-4.3 * s, 0, 0.6 * s);
    thumb.rotation.z = Math.PI / 2 * 0.55;
    g.add(thumb);
    return { group: g, mat };
  }

  function makeBaseMount(color) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x33404d, metalness: 0.6, roughness: 0.4 });
    const g = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(9, 3, 9), mat);
    g.add(plate);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(3.4, 14, 12), new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.32, emissive: color, emissiveIntensity: 0.4 }));
    hub.position.y = -1.5;
    g.add(hub);
    return g;
  }

  class RoboticTickleScene {
    constructor(scene, opts) {
      this.opts = Object.assign({
        position: [0, 0, 0], rotationDeg: [0, 0, 0], scale: 1,
        window: { start: 0, end: 0 },
        // side-by-side, symmetric — see the header's v2 REBUILD note.
        // handCenter/palmB sit close enough to their own base (d~31 of a
        // max reach 36 with the L1=L2=18 segments below) that the arm
        // reads as a natural, mostly-extended reach-down pose.
        armABase: [-26, 23, 2], handCenter: [-26, -7, 10],
        armBBase: [26, 23, 2], palmB: [26, -7, 10],
        stroke: { amp: [7, 1.5, 3.5], freqHz: 0.5, phase: 1.1 },
        lagKeyframes: [{ at: 0, lag: 0 }],
        armColor: 0x7fa8c9, handColor: 0xe8c9a0, palmColor: 0xdcb98e, cableColor: 0x2c3742,
      }, opts);
      const o = this.opts;

      this.group = new THREE.Group();
      this.group.position.fromArray(o.position);
      const rot = deg2rad3(o.rotationDeg);
      this.group.rotation.set(rot[0], rot[1], rot[2]);
      this.group.scale.setScalar(o.scale);
      scene.add(this.group);

      this.tw = { emissiveMul: 1, dx: 0, dy: 0, dz: 0 };
      this.ready = Promise.resolve();

      this._L1 = 18; this._L2 = 18;

      // ---- ARM A (left, driving lever + handle) ----
      this.upperA = makeSegment(o.armColor, this._L1, 1.9);
      this.lowerA = makeSegment(o.armColor, this._L2, 1.5);
      this.elbowA = new THREE.Mesh(new THREE.SphereGeometry(2.3, 14, 12), this.upperA.mat);
      this.mountA = makeBaseMount(o.armColor);
      this.mountA.position.fromArray(o.armABase);
      this.handleA = makeHandleTip(0xffcf6b);
      this.hand = makeHand(o.handColor);
      this.group.add(this.mountA, this.upperA.mesh, this.elbowA, this.lowerA.mesh, this.handleA, this.hand.group);

      // ---- ARM B (right, tickling arm + brush) ----
      this.upperB = makeSegment(o.armColor, this._L1, 1.9);
      this.lowerB = makeSegment(o.armColor, this._L2, 1.5);
      this.elbowB = new THREE.Mesh(new THREE.SphereGeometry(2.3, 14, 12), this.upperB.mat);
      this.mountB = makeBaseMount(o.armColor);
      this.mountB.position.fromArray(o.armBBase);
      this.brushB = makeBrushTip(0xf0f0f0);
      this.targetPalm = makeHand(o.palmColor, 1.15);
      this.targetPalm.group.position.fromArray(o.palmB);
      this.targetPalm.group.rotation.x = -0.25;
      this.group.add(this.mountB, this.upperB.mesh, this.elbowB, this.lowerB.mesh, this.brushB, this.targetPalm.group);

      // ---- CABLE (static, base-to-base) + traveling pulse ----
      const baseA = new THREE.Vector3().fromArray(o.armABase);
      const baseB = new THREE.Vector3().fromArray(o.armBBase);
      const mid = baseA.clone().add(baseB).multiplyScalar(0.5).add(new THREE.Vector3(0, 8, -4));
      this._cableCurve = new THREE.QuadraticBezierCurve3(baseA, mid, baseB);
      const cableGeo = new THREE.TubeGeometry(this._cableCurve, 24, 0.6, 8, false);
      const cableMat = new THREE.MeshBasicMaterial({ color: o.cableColor });
      this.cable = new THREE.Mesh(cableGeo, cableMat);
      this.group.add(this.cable);

      this.pulse = new THREE.Mesh(
        new THREE.SphereGeometry(1.7, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0, depthWrite: false })
      );
      this.group.add(this.pulse);
      this.pulseGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeGlowTexture(), color: 0xffe27a, transparent: true, opacity: 0,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      this.pulseGlow.scale.set(11, 11, 1);
      this.group.add(this.pulseGlow);
    }

    get position() { return this.group.position; }

    _lagAt(t) {
      const kfs = this.opts.lagKeyframes;
      if (t <= kfs[0].at) return kfs[0].lag;
      const last = kfs[kfs.length - 1];
      if (t >= last.at) return last.lag;
      let i = 0;
      while (i < kfs.length - 1 && kfs[i + 1].at < t) i++;
      const a = kfs[i], b = kfs[i + 1];
      const x = (t - a.at) / Math.max(0.0001, b.at - a.at);
      return a.lag + (b.lag - a.lag) * x;
    }

    update(t) {
      const o = this.opts;
      const visible = t >= o.window.start && t <= o.window.end;
      this.group.visible = visible;
      if (!visible) return;

      const tLocal = t - o.window.start;
      const lag = this._lagAt(t);
      const baseA = new THREE.Vector3().fromArray(o.armABase);
      const baseB = new THREE.Vector3().fromArray(o.armBBase);

      // ARM A: tip == the handle's position (the hand IS driving the lever).
      const offA = strokeOffset(tLocal, o.stroke);
      const tipA = new THREE.Vector3(o.handCenter[0] + offA[0], o.handCenter[1] + offA[1], o.handCenter[2] + offA[2]);
      const elbowA = solveElbow(baseA, tipA, this._L1, this._L2, -1);
      pointCylinderBetween(this.upperA.mesh, baseA, elbowA, this._L1);
      this.elbowA.position.copy(elbowA);
      pointCylinderBetween(this.lowerA.mesh, elbowA, tipA, this._L2);
      this.handleA.position.copy(tipA);
      this.hand.group.position.set(tipA.x, tipA.y + 2.6, tipA.z);
      this.hand.group.rotation.set(1.2, 0, 0);

      // ARM B: SAME stroke path, sampled `lag` seconds earlier, centered
      // on the static target palm instead of the hand.
      const offB = strokeOffset(tLocal - lag, o.stroke);
      const tipB = new THREE.Vector3(o.palmB[0] + offB[0], o.palmB[1] + offB[1] + 3, o.palmB[2] + offB[2]);
      const elbowB = solveElbow(baseB, tipB, this._L1, this._L2, 1);
      pointCylinderBetween(this.upperB.mesh, baseB, elbowB, this._L1);
      this.elbowB.position.copy(elbowB);
      pointCylinderBetween(this.lowerB.mesh, elbowB, tipB, this._L2);
      this.brushB.position.copy(tipB);

      // CABLE PULSE: a fresh pulse launches every 1s of window time,
      // taking `lag` seconds (floored so 0-lag still reads as a fast but
      // visible zip, not a single-frame flash) to cross from A to B — the
      // pulse's own travel time IS the visible delay condition.
      const pulseInterval = 1.0;
      const transitDur = Math.max(0.14, Math.min(0.9, lag));
      const cyclePos = tLocal - Math.floor(tLocal / pulseInterval) * pulseInterval;
      if (cyclePos < transitDur) {
        const prog = smoothstep(cyclePos / transitDur);
        const p = this._cableCurve.getPointAt(clamp01(prog));
        this.pulse.position.copy(p);
        this.pulseGlow.position.copy(p);
        const fade = Math.min(1, (transitDur - cyclePos) / (transitDur * 0.25 + 0.001));
        this.pulse.material.opacity = 0.95;
        this.pulseGlow.material.opacity = 0.8 * Math.min(1, fade + 0.3);
      } else {
        this.pulse.material.opacity = 0;
        this.pulseGlow.material.opacity = 0;
      }

      const em = this.tw.emissiveMul;
      this.upperA.mat.emissiveIntensity = 0.5 * em;
      this.upperB.mat.emissiveIntensity = 0.5 * em;

      this.group.position.set(o.position[0] + this.tw.dx, o.position[1] + this.tw.dy, o.position[2] + this.tw.dz);
    }
  }

  // small radial-gradient sprite texture — same local-helper idiom every
  // other body module in this rig uses for its own glow sprites.
  function makeGlowTexture() {
    const s = 128;
    const cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    return new THREE.CanvasTexture(cv);
  }

  global.SR.RoboticTickleScene = RoboticTickleScene;
})(window);
