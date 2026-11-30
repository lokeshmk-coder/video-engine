/*
 * BRAIN SCENE — the "Why Can't You Tickle Yourself?" Short's ONE new 3D
 * body for beats 2 and 4 (rig/robotic-tickle-scene.js is the other, for
 * beat 3). Same contract as rig/atpSynthase.js: dispatched by rig/rig.js
 * for a `bodies[]` entry with kind:'brainScene'; .group, .ready, .tw, get
 * position(), update(t) — pure function of t, no Math.random() inside
 * update(t).
 *
 * COMPOSITION (v2 — a review pass found "just a floating brain" didn't
 * read as a mechanism): brain occupies the UPPER half of frame, a static
 * stylized hand/palm (the "other palm" being touched) sits in the LOWER
 * half, `sourcePoint` (at the palm) to `touchPoint` (on the brain's lower
 * surface) is the signal-travel path between them.
 *
 * MESH: NIH 3D entry 3DPX-021161 "Detailed Human Brain Model" (CC BY 4.0
 * — see assets/tickle/LICENSES.md), decimated 377,701 -> 97,544 triangles,
 * loaded via THREE.GLTFLoader. MESH_CENTER is the decimated file's own
 * measured bounding-box center (NIH scan meshes aren't pre-centered).
 *
 * MATERIAL — translucent + glowing edge, NO CUSTOM SHADER: each loaded
 * sub-mesh's geometry is drawn TWICE (fillMat: normal semi-transparent
 * fill; rimMat: same geometry slightly scaled up, unlit, additive,
 * BackSide-only — a cheap fake-fresnel rim the bloom pass turns into a glow).
 *
 * TWO SIGNAL VISUALS, per window's `mode` (a review pass asked for
 * different legibility fixes in each beat, not one shared look):
 *
 *   mode:'lines' (beat 2, synced): PREDICTED and ACTUAL are THICK GLOWING
 *   LINES (cylinders stretched between two points, same "orient a
 *   primitive between two computed endpoints" idiom as
 *   rig/robotic-tickle-scene.js's arms) growing from `sourcePoint` (the
 *   palm) toward `touchPoint` (the brain) — not traveling dots. Both
 *   reach `touchPoint` at the SAME instant (their own predictedDelay/
 *   actualDelay + transit sum to the same arrival second — see the
 *   ARRIVAL note below), at which point they fade into a single glow
 *   blob ("merge"), and a glow sprite AT THE PALM (not the brain) that
 *   was bright while the signals traveled DIMS — the mute effect now
 *   visibly happens at the touch's own source, not just the brain end.
 *
 *   mode:'ringdot' (beat 4, desynced): the ORIGINAL mechanism, enlarged
 *   ~4x with glow textures instead of flat fills, plus a thin connecting
 *   line drawn between the ring and the dot for as long as they're apart —
 *   a `ghostRing` sprite fades in the instant PREDICTED arrives and
 *   PERSISTS at `touchPoint`; an `actualDot` travels the same path,
 *   arriving LATE (a genuinely later actualDelay, not just a bigger
 *   number than beat 2's) — the connecting line's length IS the visible
 *   desync gap, shrinking to zero as ACTUAL catches up.
 *
 *   PREDICTION/TOUCH labels (mode:'ringdot' only, v3): two LARGE text
 *   sprites, independent of the ring/dot's own travel-time animation —
 *   they start ALIGNED (same position, overlapping) the instant the
 *   window opens, then at `labelSplitAt` (an ABSOLUTE timeline second —
 *   the real word-start of "disrupted") slide apart horizontally over
 *   ~0.5s, and an "OUT OF SYNC" tag fades in centered between them once
 *   they've mostly separated. This is a separate, purely textual emphasis
 *   layer requested after a review pass — it does not change what the
 *   ring/dot/gap-line themselves show, just labels the two things "in
 *   sync" at first glance and visibly pulled apart once the word landed.
 *
 * ARRIVAL, NOT JUST DEPARTURE: each window picks its own predictedDelay/
 * actualDelay so mode:'lines' windows land both arrivals together
 * (`delay + transit` equal) — the actual neuroscience point: prediction
 * and real touch arrive in sync, so the brain can cancel it.
 * predictedTransit/actualTransit are a genuine REUSED CONSTANT across
 * beat 2 and beat 4 — the signals' fixed "travel speeds," a property of
 * the mechanism, not of which line is playing.
 *
 * FLICKER (beat 4 "brain flickers once on 'couldn't tell'"): a closed-
 * form double-dip in emissive/opacity centered on `flickerAt` (an
 * ABSOLUTE timeline second from a real word-level timestamp) — not a
 * timer/state-machine, so it's frame-seek-safe like everything else here.
 *
 * opts (one entry of SR_CONFIG.bodies):
 *   id, kind:'brainScene', position:[x,y,z], rotationDeg:[x,y,z]?, scale? (default 1)
 *   color                 fill/rim/signal glow color        (default 0x6fd8ff)
 *   sourcePoint/touchPoint  [x,y,z] in this body's OWN group-local units (NOT
 *                         multiplied by `scale` — only the brain mesh itself
 *                         is scaled, via an inner brainGroup, so the hand and
 *                         signal graphics keep a legible fixed size regardless
 *                         of how big/small the brain mesh is drawn). touchPoint
 *                         should land on the brain's (post-scale) surface;
 *                         sourcePoint is the palm, placed with real vertical
 *                         separation below it so it reads as a distinct object
 *                         in the frame's lower half, not fused to the brain.
 *   transit               seconds for a signal to travel source->touch (default 0.8)
 *   windows: [{ start, end, mode:'lines'|'ringdot', predictedDelay, actualDelay,
 *               predictedTransit?, actualTransit?, (default opts.transit)
 *               glow:'dim'|'bright', flicker?, flickerAt?, labelSplitAt? }]
 *               delay/transit seconds are LOCAL to each window's own `start`, except
 *               flickerAt/labelSplitAt which are ABSOLUTE timeline seconds.
 *               labelSplitAt (mode:'ringdot' only) is when the PREDICTION/
 *               TOUCH labels slide apart — see the header note above.
 *
 * tw (CONFIG.tweens target:'body.<id>'): emissiveMul, opacityMul, dx, dy, dz
 * — same idiom as every other body's tween proxy in this rig.
 */
(function (global) {
  const SR = global.SR;

  const GLB_PATH = 'assets/tickle/models/brain-decimated.glb';
  // measured bounding-box center of assets/tickle/models/brain-decimated.glb
  // (see assets/tickle/LICENSES.md for the decimation record) — native mesh units.
  const MESH_CENTER = [0.4685707092285156, -16.731853485107422, 23.44268226623535];

  const _loader = new THREE.GLTFLoader();
  let _brainPromise = null;
  function loadBrainScene() {
    if (!_brainPromise) {
      _brainPromise = new Promise((resolve, reject) => {
        _loader.load(GLB_PATH, (gltf) => resolve(gltf.scene), undefined,
          () => reject(new Error('brain GLB load failed: ' + GLB_PATH)));
      });
    }
    return _brainPromise;
  }

  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function smoothstep(x) { const t = clamp01(x); return t * t * (3 - 2 * t); }
  function deg2rad3(a) {
    return [(a[0] || 0) * Math.PI / 180, (a[1] || 0) * Math.PI / 180, (a[2] || 0) * Math.PI / 180];
  }

  // point a cylinder's midpoint/length/orientation to span base->tip — same
  // idiom rig/robotic-tickle-scene.js uses for its arms; reused here for
  // the thick "traveling line" signals and the beat-4 gap connector.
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

  // small radial-gradient sprite texture — same local-helper idiom every
  // other body module in this rig uses for its own glow sprites (no shared
  // export; see rig/black-hole.js / rig/celestial-body.js / rig/particle-burst.js).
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

  // thin-ring GLOW texture (donut, soft blurred edge via shadowBlur — a
  // review pass found the plain 1px stroke ring illegible at 360x640;
  // this bakes real glow into the texture instead of relying on bloom
  // alone to pick up a hairline stroke).
  function makeRingGlowTexture(colorCss) {
    const s = 160, c = s / 2;
    const cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const ctx = cv.getContext('2d');
    ctx.strokeStyle = colorCss;
    ctx.lineWidth = 10;
    ctx.shadowColor = colorCss;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(c, c, c - 22, 0, Math.PI * 2);
    ctx.stroke();
    return new THREE.CanvasTexture(cv);
  }

  // text-label sprite (canvas-drawn, same idiom as rig/atpSynthase.js's
  // "ATP" billboard). Canvas WIDTH is measured from the actual text first
  // (a review pass found a fixed 320px canvas silently clipped anything
  // longer than ~8 characters, e.g. "PREDICTION"/"OUT OF SYNC", INSIDE the
  // texture itself — not a 3D-positioning bug at all) — the returned
  // texture carries its own `.aspect` (canvas width/height) so the caller
  // can set a Sprite's world-space scale as `[desiredHeight * aspect,
  // desiredHeight, 1]`, keeping every label's text height consistent and
  // never stretched/squished regardless of how long the string is.
  function makeLabelTexture(text, colorCss) {
    const h = 100, fontPx = 52, pad = 40;
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = '900 ' + fontPx + 'px "Arial Black", Arial, sans-serif';
    const w = Math.ceil(probe.measureText(text).width) + pad;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.font = '900 ' + fontPx + 'px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(5,8,16,0.95)';
    ctx.strokeText(text, w / 2, h / 2);
    ctx.fillStyle = colorCss;
    ctx.fillText(text, w / 2, h / 2);
    const tex = new THREE.CanvasTexture(cv);
    // plain custom property, not .userData — r128's Texture doesn't
    // initialize .userData in its constructor (unlike Object3D), so
    // `tex.userData.aspect = ...` throws on undefined.
    tex.aspect = w / h;
    return tex;
  }

  function makeHand(color) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: 0.6, metalness: 0.05, emissive: color, emissiveIntensity: 0.32,
    });
    const palm = new THREE.Mesh(new THREE.BoxGeometry(34, 9, 40), mat);
    g.add(palm);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 4.3, 27, 8), mat);
      f.position.set(-13 + i * 8.5, 0, 28);
      f.rotation.x = Math.PI / 2 * 0.9;
      g.add(f);
    }
    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.6, 21, 8), mat);
    thumb.position.set(-20, 0, 3);
    thumb.rotation.z = Math.PI / 2 * 0.5;
    g.add(thumb);
    return { group: g, mat };
  }

  class BrainScene {
    constructor(scene, opts) {
      this.opts = Object.assign({
        position: [0, 0, 0], rotationDeg: [0, 0, 0], scale: 1,
        color: 0x6fd8ff,
        sourcePoint: [5, -140, 25],
        touchPoint: [5, -13, 24],
        transit: 0.8,
        windows: [],
      }, opts);
      const o = this.opts;

      // NOTE: o.scale applies ONLY to the brain mesh (via brainGroup below),
      // not to this.group itself. A review pass found the hand/signal
      // graphics shrinking along with the brain (both were children of a
      // single o.scale'd group) made the hand read as a tiny thumb glued
      // to the brain's own silhouette instead of a separate object in the
      // frame's lower half. sourcePoint/touchPoint are therefore in this
      // group's OWN (unscaled) local units, not brain-mesh-native units —
      // touchPoint values already bake in *o.scale so the brain-surface
      // contact point stays put; see the opts doc above the class.
      this.group = new THREE.Group();
      this.group.position.fromArray(o.position);
      const rot = deg2rad3(o.rotationDeg);
      this.group.rotation.set(rot[0], rot[1], rot[2]);
      scene.add(this.group);

      this.brainGroup = new THREE.Group();
      this.brainGroup.scale.setScalar(o.scale);
      this.group.add(this.brainGroup);

      // sub-group so MESH_CENTER re-centering is independent of the
      // config's own position/rotation/scale opts above.
      this.inner = new THREE.Group();
      this.inner.position.set(-MESH_CENTER[0], -MESH_CENTER[1], -MESH_CENTER[2]);
      this.brainGroup.add(this.inner);

      // tween proxy — animated by CONFIG.tweens target:'body.<id>', applied
      // inside update(t); same idiom as CelestialBody.tw / AtpSynthase.tw.
      this.tw = { emissiveMul: 1, opacityMul: 1, dx: 0, dy: 0, dz: 0 };

      // kept deliberately low — see the config's own bloom-pitfall note
      // (PRODUCTION_STANDARDS.md): a lit near-white DoubleSide material at
      // these values blooms into a shapeless glowing blob, losing all
      // surface detail. These numbers are tuned to read as translucent
      // glass with a glowing rim, not a solid glowing egg.
      this._baseOpacity = 0.12;
      this._baseEmissive = 0.06;
      this._baseRimOpacity = 0.16;

      this.fillMat = new THREE.MeshStandardMaterial({
        color: o.color, transparent: true, opacity: this._baseOpacity,
        roughness: 0.55, metalness: 0.05,
        emissive: o.color, emissiveIntensity: this._baseEmissive,
        side: THREE.DoubleSide, depthWrite: false,
      });
      this.rimMat = new THREE.MeshBasicMaterial({
        color: o.color, transparent: true, opacity: this._baseRimOpacity,
        side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
      });

      this.ready = loadBrainScene().then((root) => {
        root.traverse((child) => {
          if (!child.isMesh) return;
          const fillMesh = new THREE.Mesh(child.geometry, this.fillMat);
          this.inner.add(fillMesh);
          const rimMesh = new THREE.Mesh(child.geometry, this.rimMat);
          rimMesh.scale.setScalar(1.035);
          this.inner.add(rimMesh);
        });
      }).catch((e) => {
        console.warn('[brainScene:' + (o.id || '?') + '] ' + (e && e.message || e));
      });

      this._source = new THREE.Vector3().fromArray(o.sourcePoint);
      this._touch = new THREE.Vector3().fromArray(o.touchPoint);

      // ---- static hand/palm in the lower half — "the other palm" being
      // touched. Faces UP toward the brain (rotated so its back sits
      // toward the camera's default view, palm-surface toward touchPoint). ----
      const hand = makeHand(0xe8c9a0);
      hand.group.position.copy(this._source);
      hand.group.rotation.x = -0.35;
      this.group.add(hand.group);
      this.handMat = hand.mat;

      // ---- mode:'lines' (beat 2) — thick glowing traveling lines ----
      const lineUnit = 40;
      this.predictedLine = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.6, lineUnit, 10),
        new THREE.MeshBasicMaterial({ color: 0x8fd6ff, transparent: true, opacity: 0, depthWrite: false })
      );
      this.actualLine = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.4, lineUnit, 10),
        new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      this._lineUnit = lineUnit;
      this.group.add(this.predictedLine, this.actualLine);

      // merge blob at touchPoint (mode:'lines' arrival) + palm glow (dims
      // once merged, per the header's "the palm glow dims" note).
      this.mergeGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeGlowTexture(), color: 0xffffff, transparent: true, opacity: 0,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      this.mergeGlow.scale.set(30, 30, 1);
      this.mergeGlow.position.copy(this._touch);
      this.group.add(this.mergeGlow);

      this.palmGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeGlowTexture(), color: 0xffe27a, transparent: true, opacity: 0,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      this.palmGlow.scale.set(26, 26, 1);
      this.palmGlow.position.copy(this._source);
      this.group.add(this.palmGlow);

      // opts.flow: OPTIONAL, NON-BREAKING (undefined for the tickle Short ->
      // nothing below is created and mode:'lines' draws exactly as before).
      // Replaces the two solid cylinders (blue + additive yellow, which read
      // as one cream-white bar when they share a path) with a soft "comet":
      // a short trail of glow sprites in ONE colour, travelling from
      // flow.start (default sourcePoint) to touchPoint over the window's
      // predicted transit, fading in at the start and out on arrival. Lets a
      // config start the flow above its caption band.
      //   flow: { color, start:[x,y,z], dots(6), spacing(0.06), size(9), maxOpacity(0.55) }
      if (o.flow) {
        const f = Object.assign({ color: o.color, dots: 6, spacing: 0.06, size: 9, maxOpacity: 0.55 }, o.flow);
        this._flow = f;
        this._flowStart = new THREE.Vector3().fromArray(f.start || o.sourcePoint);
        this.flowDots = [];
        for (let i = 0; i < f.dots; i++) {
          const s = new THREE.Sprite(new THREE.SpriteMaterial({
            map: makeGlowTexture(), color: f.color, transparent: true, opacity: 0,
            // normal blending: overlapping additive dots summed to white
            depthWrite: false, blending: THREE.NormalBlending,
          }));
          const k = 1 - i / f.dots; // head largest, tail tapering
          s.scale.set(f.size * (0.55 + 0.45 * k), f.size * (0.55 + 0.45 * k), 1);
          this.group.add(s);
          this.flowDots.push(s);
        }
      }
      // opts.mergeGlow: OPTIONAL, NON-BREAKING — { color(0xffffff), max(1) }.
      // Tints and caps the arrival glow so it can't clip to white.
      this._mergeMax = (o.mergeGlow && o.mergeGlow.max != null) ? o.mergeGlow.max : 1;
      if (o.mergeGlow && o.mergeGlow.color != null) this.mergeGlow.material.color.set(o.mergeGlow.color);
      // normal (not additive) blending when tinted: additive over the lit
      // brain still summed to white; normal blending can't exceed the tint.
      if (o.mergeGlow) this.mergeGlow.material.blending = THREE.NormalBlending;

      // ---- mode:'ringdot' (beat 4) — enlarged ~4x, glow textures, labels,
      // and a connecting gap-line ----
      this.actualDot = new THREE.Mesh(
        new THREE.SphereGeometry(8.5, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0, depthWrite: false })
      );
      this.group.add(this.actualDot);

      this.ghostRing = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeRingGlowTexture('#9ad7ff'), color: 0xffffff, transparent: true, opacity: 0,
        depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      this.ghostRing.scale.set(52, 52, 1);
      this.ghostRing.position.copy(this._touch);
      this.group.add(this.ghostRing);

      this.gapLine = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, lineUnit, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
      );
      this.group.add(this.gapLine);

      // ---- PREDICTION/TOUCH (mode:'ringdot', v3) — large, independent of
      // the ring/dot's own travel timing; see the header's v3 note. Anchor
      // sits clear of the ghostRing's own top edge (ring sprite is 52
      // units tall, so its top sits 26 above touchPoint — a v2 pass found
      // a smaller +14 offset put a label INSIDE the ring, overlapping its
      // stroke).
      //
      // v4 (this pass): a review caught PREDICTION and TOUCH rendering
      // literally on top of each other at the aligned (pre-split) instant
      // — "reads as PREDICTIOH." Two sprites centered on the SAME point
      // will always do that regardless of text length, so "aligned" is now
      // a VERTICAL stack instead: both sprites get `.center.set(0, 0.5)`
      // (left-middle anchor, not the Sprite default center-anchor) so
      // positioning them at the same X left-aligns them regardless of
      // their own (very different) text widths, and TOUCH sits a fixed
      // gap below PREDICTION at all times pre-split — never the same
      // position, so there is no frame where either label's glyphs can
      // overlap the other. PREDICTION stays fixed for the whole beat;
      // only TOUCH moves (right AND further down) once `labelSplitAt`
      // fires, per the review's own "slide TOUCH right/down" instruction.
      this._labelAnchor = this._touch.clone().add(new THREE.Vector3(0, 44, 0));
      // half of each label's own height (scale.y=11 -> half 5.5) plus a
      // 5-unit gap — the vertical clearance between PREDICTION's baseline
      // row and TOUCH's stacked row below it.
      this._stackGap = 16;
      // slide-apart offset (+16 right / -10 further down at full split) —
      // sized against this beat's own camera framing (the config's beat-4
      // orbit, R~202-232, half-visible-width ~53-61 units) so TOUCH stays
      // inside frame with margin at the tightest (closest) end of the
      // dolly — a first pass (58x18 units, +-42 offset, BOTH labels
      // moving) badly overran both frame edges (confirmed via render:
      // letters clipped at t=21.5).
      this._splitOffsetX = 16;
      this._splitOffsetY = 10;
      const predTex = makeLabelTexture('PREDICTION', '#9ad7ff');
      this.predictionLabel = new THREE.Sprite(new THREE.SpriteMaterial({
        map: predTex, transparent: true, opacity: 0, depthWrite: false,
      }));
      this.predictionLabel.center.set(0, 0.5);
      this.predictionLabel.scale.set(11 * predTex.aspect, 11, 1);
      this.predictionLabel.position.copy(this._labelAnchor);
      this.group.add(this.predictionLabel);

      const touchTex = makeLabelTexture('TOUCH', '#ffe27a');
      this.touchLabel = new THREE.Sprite(new THREE.SpriteMaterial({
        map: touchTex, transparent: true, opacity: 0, depthWrite: false,
      }));
      this.touchLabel.center.set(0, 0.5);
      this.touchLabel.scale.set(11 * touchTex.aspect, 11, 1);
      this.touchLabel.position.copy(this._labelAnchor).add(new THREE.Vector3(0, -this._stackGap, 0));
      this.group.add(this.touchLabel);

      const oosTex = makeLabelTexture('OUT OF SYNC', '#ffffff');
      this.outOfSyncLabel = new THREE.Sprite(new THREE.SpriteMaterial({
        map: oosTex, transparent: true, opacity: 0, depthWrite: false,
      }));
      this.outOfSyncLabel.scale.set(8 * oosTex.aspect, 8, 1);
      // clear of the ghostRing too, not just the two labels — a first pass
      // placed this at anchor-38 (touchPoint+6), INSIDE the ring's own 52-
      // unit-tall circle, so its stroke visibly cut through "SYNC" once
      // the tag faded in (confirmed via render at t=23/24). touchPoint is
      // anchor-44; the ring's bottom edge is touchPoint-26 = anchor-70, so
      // anchor-78 clears it with an 8-unit margin.
      this.outOfSyncLabel.position.copy(this._labelAnchor).add(new THREE.Vector3(this._splitOffsetX * 0.5, -78, 0));
      this.group.add(this.outOfSyncLabel);
    }

    get position() { return this.group.position; }

    _activeWindow(t) {
      for (const w of this.opts.windows) {
        if (t >= w.start && t <= w.end) return w;
      }
      return null;
    }

    update(t) {
      const w = this._activeWindow(t);
      const visible = !!w;
      this.group.visible = visible;
      if (!visible) return;

      const local = t - w.start;
      const pTransit = w.predictedTransit || this.opts.transit;
      const aTransit = w.actualTransit || this.opts.transit;
      const pDelay = w.predictedDelay || 0;
      const aDelay = w.actualDelay || 0;
      const pProg = smoothstep((local - pDelay) / pTransit);
      const aProg = smoothstep((local - aDelay) / aTransit);
      const pArrival = pDelay + pTransit;
      const aArrival = aDelay + aTransit;
      const linesMode = w.mode !== 'ringdot';

      // ---- mode:'lines' (beat 2) ----
      const setLine = (mesh, delay, prog, active) => {
        if (!active) { mesh.material.opacity = 0; return; }
        const tip = new THREE.Vector3().lerpVectors(this._source, this._touch, prog);
        pointCylinderBetween(mesh, this._source, tip, this._lineUnit);
        mesh.material.opacity = 0.85;
      };
      if (linesMode) {
        const pActive = local >= pDelay && pProg < 1;
        const aActive = local >= aDelay && aProg < 1;
        if (this.flowDots) {
          // soft comet (opts.flow) in place of the two cylinders
          this.predictedLine.material.opacity = 0;
          this.actualLine.material.opacity = 0;
          const f = this._flow;
          const raw = (local - pDelay) / pTransit;
          const env = Math.min(smoothstep(raw / 0.2), 1 - smoothstep((raw - 0.75) / 0.25));
          this.flowDots.forEach((dot, i) => {
            const u = pProg - i * f.spacing;
            if (raw < 0 || raw > 1 || u < 0) { dot.material.opacity = 0; return; }
            dot.position.lerpVectors(this._flowStart, this._touch, u);
            dot.material.opacity = f.maxOpacity * env * (1 - i / f.dots);
          });
        } else {
          setLine(this.predictedLine, pDelay, pProg, pActive);
          setLine(this.actualLine, aDelay, aProg, aActive);
        }

        // merge blob: brightens once ACTUAL arrives, then dims (glow:'dim')
        // or stays lit (glow:'bright') — reused from the original mechanism.
        const sinceArrival = local - aArrival;
        let glowOpacity = 0;
        if (sinceArrival >= 0) {
          if (w.glow === 'bright') {
            glowOpacity = smoothstep(sinceArrival / 0.15);
          } else {
            const rise = smoothstep(sinceArrival / 0.12);
            const fall = 1 - smoothstep((sinceArrival - 0.12) / 0.5);
            glowOpacity = rise * Math.max(0.12, fall);
          }
        }
        this.mergeGlow.material.opacity = glowOpacity * this._mergeMax;

        // palm glow: bright while either signal is traveling, DIMS once
        // merged (the mute effect, visible at its own source now).
        const traveling = (local >= pDelay && pProg < 1) || (local >= aDelay && local < aArrival);
        const palmTarget = sinceArrival >= 0
          ? Math.max(0.08, 0.7 * (1 - smoothstep(sinceArrival / 0.4)))
          : (traveling || local >= pDelay ? 0.7 : 0);
        this.palmGlow.material.opacity = this.flowDots ? 0 : palmTarget;

        this.actualDot.material.opacity = 0;
        this.ghostRing.material.opacity = 0;
        this.gapLine.material.opacity = 0;
        this.predictionLabel.material.opacity = 0;
        this.touchLabel.material.opacity = 0;
        this.outOfSyncLabel.material.opacity = 0;
      } else {
        // ---- mode:'ringdot' (beat 4) ----
        this.predictedLine.material.opacity = 0;
        this.actualLine.material.opacity = 0;
        this.mergeGlow.material.opacity = 0;
        this.palmGlow.material.opacity = 0;
        if (this.flowDots) this.flowDots.forEach((d) => { d.material.opacity = 0; });

        const aActive = local >= aDelay && aProg < 1;
        const actualPos = new THREE.Vector3().lerpVectors(this._source, this._touch, aProg);
        this.actualDot.position.copy(actualPos);
        this.actualDot.material.opacity = aActive ? 0.95 : 0;

        const sincePredicted = local - pArrival;
        const ringOn = sincePredicted >= 0;
        this.ghostRing.material.opacity = ringOn ? smoothstep(sincePredicted / 0.15) : 0;

        // gap connector: visible only while a real gap remains (ring
        // already there, actual still short of touchPoint).
        const sinceActualArrival = local - aArrival;
        const gapOpen = ringOn && sinceActualArrival < 0;
        if (gapOpen) {
          pointCylinderBetween(this.gapLine, actualPos, this._touch, this._lineUnit);
          this.gapLine.material.opacity = 0.5;
        } else {
          this.gapLine.material.opacity = 0;
        }

        // PREDICTION/TOUCH labels — independent of the ring/dot's own
        // travel timing (v3, see header). Aligned/overlapping at window
        // start; slide apart on `labelSplitAt` (an ABSOLUTE second — the
        // real word-start of "disrupted"); "OUT OF SYNC" fades in once
        // mostly separated. No labelSplitAt -> labels just stay aligned
        // (harmless default; every window in this config sets one).
        const splitAt = w.labelSplitAt != null ? w.labelSplitAt : Infinity;
        const sinceSplit = t - splitAt;
        const splitProg = smoothstep(sinceSplit / 0.5);
        // PREDICTION never moves; TOUCH starts stacked directly below it
        // (left-aligned, same X — see the constructor's v4 note) and
        // slides right + further down as splitProg goes 0->1, so the two
        // are never at the same position at any frame.
        this.predictionLabel.position.copy(this._labelAnchor);
        this.touchLabel.position.copy(this._labelAnchor).add(new THREE.Vector3(
          this._splitOffsetX * splitProg,
          -this._stackGap - this._splitOffsetY * splitProg,
          0
        ));
        this.predictionLabel.material.opacity = 1;
        this.touchLabel.material.opacity = 1;
        this.outOfSyncLabel.material.opacity = smoothstep((sinceSplit - 0.32) / 0.25);
      }

      // brain flicker: one closed-form double-dip in emissive/opacity
      // centered on the ABSOLUTE-timeline `flickerAt`.
      let flickerMul = 1;
      if (w.flicker && w.flickerAt != null) {
        const dip = (center) => Math.max(0, 1 - Math.abs(t - center) / 0.05);
        flickerMul = 1 - 0.75 * Math.max(dip(w.flickerAt), dip(w.flickerAt + 0.09));
      }

      const emissiveMul = this.tw.emissiveMul * flickerMul;
      const opacityMul = this.tw.opacityMul * flickerMul;
      this.fillMat.emissiveIntensity = this._baseEmissive * emissiveMul;
      this.fillMat.opacity = this._baseOpacity * opacityMul;
      this.rimMat.opacity = this._baseRimOpacity * flickerMul;

      this.group.position.set(
        this.opts.position[0] + this.tw.dx,
        this.opts.position[1] + this.tw.dy,
        this.opts.position[2] + this.tw.dz
      );
    }
  }

  global.SR.BrainScene = BrainScene;
})(window);
