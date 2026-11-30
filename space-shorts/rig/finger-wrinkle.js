/*
 * FULL REBUILD (v2) — a hand plunging into water, for "Why Do Your Fingers
 * Wrinkle in Water?" (3d variant). REPLACES v1's geometry entirely: v1
 * built a single groove-capable sphere per "finger" (pad+shaft), which a
 * review of the Stage 1 stills read as a row of terracotta pots, not a
 * hand — not salvageable by tweaking material, the SILHOUETTE was wrong.
 * v2 builds an actual tapering multi-segment hand (see buildHand below)
 * plus an animated water surface the hand plunges into. Same contract as
 * every other rig body: constructor(scene, opts) -> .group, .ready, .tw,
 * get position(), update(t) — pure function of t, no Math.random() inside
 * update(t) (all seeded jitter drawn once at construction via
 * SR.makeRng(seed), same discipline as rig/atpSynthase.js).
 *
 * KEPT FROM v1 (proven, not touched): the groove-ring formula is a
 * function of COLATITUDE ONLY (see applyGrooves) — a v1 Stage 1 pass tried
 * a phi-dependent "organic wobble" for a less mechanical ring look and it
 * produced a jagged pole artifact (small phase jitter flips neighboring
 * vertices across sin(ringPhase)'s zero-crossing near the pole). Pure
 * colatitude gives every vertex on a latitude row an IDENTICAL weight —
 * exactly circular by construction, no aliasing possible. Do not
 * reintroduce a phi term without re-testing the pole specifically.
 *
 * SUBSURFACE-SCATTERING FAKE — reused verbatim from rig/brain-scene.js's
 * technique (checked at Step 0, no other rig module does this): draw the
 * skin geometry TWICE. `fillMat` (skin-tone, semi-transparent, DoubleSide,
 * depthWrite:false) for the visible surface; `rimMat` (same geometry
 * scaled ~1.035x, unlit MeshBasicMaterial, BackSide, AdditiveBlending) as
 * a cheap fake-fresnel edge glow the bloom pass turns into a warm rim —
 * reads as translucent living skin, not flat plastic/clay, with NO custom
 * shader. Implemented PER MESH, not as one whole-hand clone: for every
 * fillMat mesh, a sibling rim mesh is added to THAT SAME PARENT, sharing
 * its geometry BY REFERENCE and copying its position/rotation/scale times
 * 1.035 — so each part glows around ITS OWN local centre. A first pass
 * cloned the whole handGroup once and scaled the clone uniformly from the
 * hand's origin; that's fine for parts near the origin but visibly
 * displaced anything far from it (the angled thumb rendered as a
 * corrugated double-thumb — caught on the Stage 1 stills, see
 * buildHand's rim-glow comment for the fix). Sharing geometry by reference
 * means the hero fingertip's per-frame groove-vertex updates still apply
 * to both the fill and rim copies automatically.
 *
 * HAND ANATOMY (silhouette-first — must read as a hand with no caption):
 *   palm     flattened elongated sphere (scaled, not a box — softer
 *            silhouette, same "squash a sphere" idiom as rig/atpSynthase.js
 *            lobes / the old MITO body).
 *   digit    3 tapering cylinder segments (proximal/middle/distal
 *            phalanges, each narrower than the last) + a knuckle sphere at
 *            each joint (bulge slightly larger than the adjoining
 *            cylinder radii) + a rounded fingertip pad (the ONE
 *            groove-capable sphere, much smaller/finger-width now, not a
 *            giant blob) + a small flattened nail-plate sphere on the
 *            dorsal side near the tip. 4 fingers (varying length, a slight
 *            fan splay) + 1 shorter, angled-out thumb.
 *
 * MECHANISM CUTAWAY — vessels BENEATH the surface, branching, never
 * poking through: v1's vessels ran nearly base-to-shell-surface as 3
 * independent straight spokes, which read as piercing the skin. v2 builds
 * one trunk that forks into 3 branches, each forking again into 2 leaves
 * (a real branching tree), ALL confined to <=0.72x the pad radius from
 * centre (comfortably short of the 1.0x shell) and running mostly
 * TANGENTIALLY (parallel-ish to the shell) rather than radiating straight
 * outward — see buildVesselTree.
 *
 * WATER — one PlaneGeometry, vertex-displaced by two decaying travelling
 * sine waves in (radial distance from a fixed impact point, t) — pure
 * closed-form, same idiom as every other per-vertex animation in this
 * rig. Deliberately ALREADY rippling at t=0 (the waves are functions of
 * radius regardless of t, so concentric rings exist from frame 0 with no
 * special-cased pre-roll) — "already in motion", per the spicy-food-test
 * lesson applied as motion instead of a footage cut. A few ring-glow
 * sprites (reusing brain-scene.js's ring-glow-texture idiom) expand/fade
 * on independent closed-form cycles for a cheap splash accent — no
 * particle sim (PRODUCTION_STANDARDS.md defers those by default).
 *
 * opts (one entry of SR_CONFIG.bodies):
 *   id, kind:'fingerWrinkle', position:[x,y,z], rotationDeg:[x,y,z]?, seed
 *   handScale         overall hand size multiplier        (default 1)
 *   waterLevel        world/local Y of the water plane     (default 0)
 *   waterRadius       plane half-size                      (default 140)
 *   padColatMaxDeg/ringCount/grooveDepth   groove params, same meaning as
 *                     v1                    (defaults 68 / 6 / 1.6)
 *   vesselConstrictAmount                                  (default 0.55)
 *   nerveSpeed/nervePulseCount                              (default 0.7 / 4)
 *   initialWrinkle    tw.wrinkleProgress at t=0             (default 0.35)
 *   skinOpacity       tw.skinOpacity at t=0                 (default 0.88)
 *
 * tw: wrinkleProgress, skinOpacity, opacityMul (closing fade, same idiom
 *   as v1), rippleEnergy (water ripple amplitude multiplier, default 1),
 *   dx/dy/dz (hand group offset — the water plunge/rise motion lives here,
 *   driven by CONFIG.tweens, NOT baked into this module — the water plane
 *   itself does not move, only the hand does, so submersion depth is
 *   whatever dy makes it).
 */
(function (global) {
  const SR = global.SR;
  const TAU = Math.PI * 2;
  const UP = new THREE.Vector3(0, 1, 0);

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function smoothstep(a, b, x) {
    const t = clamp((x - a) / Math.max(1e-6, b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function orientAlong(mesh, pos, dir) {
    mesh.position.copy(pos);
    mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
  }

  // soft ring-glow sprite texture — same baked-glow-not-hairline-stroke
  // idiom as rig/brain-scene.js's makeRingGlowTexture (a plain 1px stroke
  // was found illegible at short-form resolution; bake the blur in).
  function makeRingGlowTexture(colorCss) {
    const s = 200, c = s / 2;
    const cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const ctx = cv.getContext('2d');
    ctx.strokeStyle = colorCss;
    ctx.lineWidth = 7;
    ctx.shadowColor = colorCss;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(c, c, c - 20, 0, TAU);
    ctx.stroke();
    return new THREE.CanvasTexture(cv);
  }

  // ---- fingertip pad: the ONE groove-capable sphere, colatitude-only ring
  // math kept verbatim from v1 (see file header). `dynamic:true` keeps the
  // per-vertex arrays needed for update(t); `dynamic:false` bakes the
  // grooves once at `bakedProgress` and never touches the geometry again.
  function buildPad(rng, padRadius, padColatMaxDeg, ringCount, grooveDepth, dynamic, bakedProgress) {
    const geo = new THREE.SphereGeometry(padRadius, 36, 44);
    const padColatMax = (padColatMaxDeg * Math.PI) / 180;
    const posAttr = geo.attributes.position;
    const count = posAttr.count;
    const dirs = new Float32Array(count * 3);
    const colat = new Float32Array(count);
    const ringWeight = new Float32Array(count);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      v.set(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)).normalize();
      dirs[i * 3] = v.x; dirs[i * 3 + 1] = v.y; dirs[i * 3 + 2] = v.z;
      const c = Math.acos(clamp(v.y, -1, 1));
      colat[i] = c;
      const edgeFalloff = 1 - smoothstep(padColatMax - 0.2, padColatMax, c);
      if (c > padColatMax + 0.2) { ringWeight[i] = 0; continue; }
      const ringPhase = (c / padColatMax) * ringCount * TAU;
      ringWeight[i] = Math.max(0, -Math.sin(ringPhase)) * edgeFalloff;
    }
    function applyGrooves(progress) {
      const front = progress * padColatMax * 1.1;
      const feather = 0.16;
      for (let i = 0; i < count; i++) {
        const c = colat[i];
        const activation = clamp((front - c) / feather * 0.5 + 0.5, 0, 1);
        const r = padRadius - ringWeight[i] * activation * grooveDepth;
        posAttr.setXYZ(i, dirs[i * 3] * r, dirs[i * 3 + 1] * r, dirs[i * 3 + 2] * r);
      }
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    }
    applyGrooves(dynamic ? 0 : (bakedProgress != null ? bakedProgress : 0.85));
    return { geo, applyGrooves: dynamic ? applyGrooves : null };
  }

  // ---- one digit: 3 tapering segments + 2 knuckles + tip pad + nail.
  // `fillMat` is shared across the whole hand (one material, cheap). Palm-
  // side faces +Z (objects held against +Z); dorsal/nail side is -Z.
  function buildDigit(rng, fillMat, o) {
    const group = new THREE.Group();
    const segLens = o.segLens; // [proximal, middle, distal]
    const segRadii = o.segRadii; // [r0(base), r1, r2, r3(pre-tip)]
    let y = 0;
    const jointYs = [0];
    for (let i = 0; i < 3; i++) {
      const h = segLens[i];
      const geo = new THREE.CylinderGeometry(segRadii[i + 1], segRadii[i], h, 10);
      const mesh = new THREE.Mesh(geo, fillMat);
      mesh.position.set(0, y + h / 2, 0);
      group.add(mesh);
      y += h;
      jointYs.push(y);
      if (i < 2) {
        // subtle joint bulge — a first pass at 1.12x read as a bead on a
        // string (stacked full-sphere bulges made the whole digit look
        // like a totem pole, not a tapering finger); 1.045x just breaks
        // the straight taper with a joint line.
        const knuckle = new THREE.Mesh(new THREE.SphereGeometry(segRadii[i + 1] * 1.045, 12, 10), fillMat);
        knuckle.position.set(0, y, 0);
        group.add(knuckle);
      }
    }
    const tipY = y;
    // pad radius close to the shaft radius (a rounded CAP, not a ball on a
    // stick) — 1.35x was the same "bowling pin" mistake as the knuckles.
    const padRadius = segRadii[3] * 1.06;
    const pad = buildPad(rng, padRadius, o.padColatMaxDeg, o.ringCount, o.grooveDepth, o.isHero, 0.85);
    const padMesh = new THREE.Mesh(pad.geo, fillMat);
    padMesh.position.set(0, tipY + padRadius * 0.55, 0);
    group.add(padMesh);

    // nail plate — flattened sphere on the dorsal (-Z) side, near the tip
    const nail = new THREE.Mesh(new THREE.SphereGeometry(segRadii[3] * 0.9, 10, 8), fillMat);
    nail.scale.set(0.72, 0.32, 0.55);
    nail.position.set(0, tipY - segLens[2] * 0.12, -segRadii[3] * 0.62);
    group.add(nail);

    return { group, tipY, padRadius, padCenterY: tipY + padRadius * 0.55, padGeo: pad.geo, applyGrooves: pad.applyGrooves };
  }

  // ---- branching vessel tree, entirely inside the pad, tangential not
  // radial (see file header) — trunk -> 3 branches -> 6 leaves.
  function buildVesselTree(rng, padRadius, padCenterY, vesselMat, group) {
    const nodes = []; // for constriction scaling
    const entryY = padCenterY - padRadius * 0.55;
    const trunkTop = new THREE.Vector3(0, padCenterY - padRadius * 0.25, 0);
    const trunkBase = new THREE.Vector3(0, entryY, 0);
    const makeSeg = (a, b, r0, r1) => {
      const dir = b.clone().sub(a);
      const len = Math.max(0.3, dir.length());
      dir.normalize();
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 7), vesselMat);
      orientAlong(mesh, mid, dir);
      group.add(mesh);
      nodes.push(mesh);
      return mesh;
    };
    makeSeg(trunkBase, trunkTop, padRadius * 0.16, padRadius * 0.13);

    const branchR = padRadius * 0.45; // tangential radius for branch midpoints
    const leafR = padRadius * 0.68; // leaf endpoints — comfortably < padRadius
    for (let i = 0; i < 3; i++) {
      const az = (i / 3) * TAU + rng.next() * 0.5;
      const tilt = 0.15 + rng.next() * 0.15; // mostly tangential, slight upward lean
      const branchEnd = new THREE.Vector3(
        Math.cos(az) * branchR, trunkTop.y + branchR * tilt, Math.sin(az) * branchR
      );
      makeSeg(trunkTop, branchEnd, padRadius * 0.12, padRadius * 0.08);
      for (let j = 0; j < 2; j++) {
        const az2 = az + (j === 0 ? -0.55 : 0.55) + (rng.next() - 0.5) * 0.2;
        const leafEnd = new THREE.Vector3(
          Math.cos(az2) * leafR, branchEnd.y + branchR * 0.35 * (0.4 + rng.next() * 0.4), Math.sin(az2) * leafR
        );
        makeSeg(branchEnd, leafEnd, padRadius * 0.07, padRadius * 0.04);
      }
    }
    return { nodes, trunkBase, trunkTop };
  }

  function buildHand(rng, o, rimMat) {
    const handGroup = new THREE.Group();

    const fillMat = new THREE.MeshStandardMaterial({
      color: 0xc78f68, roughness: 0.6, metalness: 0.02,
      emissive: 0x2a120a, emissiveIntensity: 0.08,
      transparent: true, opacity: o.skinOpacity, depthWrite: false, side: THREE.DoubleSide,
    });

    // palm: flattened elongated sphere (squash-a-sphere idiom), flatter and
    // wider than v1's first pass (which read as a plain ball, not a palm)
    const palmR = 15 * o.handScale;
    const palm = new THREE.Mesh(new THREE.SphereGeometry(palmR, 22, 18), fillMat);
    palm.scale.set(1.3, 1.15, 0.48);
    palm.position.set(0, -palmR * 0.95, 0);
    handGroup.add(palm);

    // wrist — a tapered cylinder below the palm. This ONE addition is what
    // separates "hand" from "ball with tentacles" in silhouette: a first
    // pass (palm sphere + fingers, no wrist) read as a starfish/spider even
    // with correct finger proportions (caught on the Stage 1 wide-shot
    // still — silhouette alone did not read as a hand).
    const palmBottomY = palm.position.y - palmR * 1.15; // palm's own scale.y
    const wristLen = palmR * 1.5;
    const wrist = new THREE.Mesh(
      new THREE.CylinderGeometry(palmR * 0.62, palmR * 0.52, wristLen, 16),
      fillMat
    );
    wrist.scale.set(1.15, 1, 0.55);
    // small overlap (0.15*wristLen) into the palm so there's no visible seam
    wrist.position.set(0, palmBottomY - wristLen / 2 + wristLen * 0.15, 0);
    handGroup.add(wrist);

    // 4 fingers, fanned across the palm's top edge, varying length
    const lengthMul = [0.82, 1.0, 0.9, 0.65]; // index, middle, ring, pinky — exaggerated a bit for silhouette legibility
    const spacing = 8.2 * o.handScale;
    const digits = [];
    let hero = null;
    for (let i = 0; i < 4; i++) {
      const lm = lengthMul[i];
      const digOpts = {
        segLens: [13 * lm, 9.5 * lm, 7 * lm].map((x) => x * o.handScale),
        segRadii: [4.6, 4.0, 3.4, 2.7].map((x) => x * o.handScale),
        padColatMaxDeg: o.padColatMaxDeg, ringCount: o.ringCount, grooveDepth: o.grooveDepth,
        isHero: i === 1, // middle finger is the hero (cutaway) finger
      };
      const digRng = SR.makeRng((o.seed >>> 0) + 10 + i);
      const dig = buildDigit(digRng, fillMat, digOpts);
      const x = (i - 1.5) * spacing;
      dig.group.position.set(x, 0, 0);
      dig.group.rotation.z = (i - 1.5) * -0.05;
      handGroup.add(dig.group);
      digits.push(dig);
      if (digOpts.isHero) hero = dig;
    }

    // thumb — shorter, thicker, angled outward from the palm's side
    const thumbRng = SR.makeRng((o.seed >>> 0) + 20);
    const thumb = buildDigit(thumbRng, fillMat, {
      segLens: [10, 7.5, 5.5].map((x) => x * o.handScale),
      segRadii: [5.2, 4.5, 3.8, 3.0].map((x) => x * o.handScale),
      padColatMaxDeg: o.padColatMaxDeg, ringCount: o.ringCount, grooveDepth: o.grooveDepth,
      isHero: false,
    });
    thumb.group.position.set(-spacing * 2.05, -palmR * 0.9, palmR * 0.35);
    thumb.group.rotation.z = 0.95;
    thumb.group.rotation.x = -0.45;
    handGroup.add(thumb.group);
    digits.push(thumb);

    // vessels + nerve, hero finger only, in the HERO's own local frame
    const vesselMats = [0xb3453f, 0x3f5fae, 0xb3453f].map((c) => new THREE.MeshStandardMaterial({
      color: c, roughness: 0.4, metalness: 0.12,
      emissive: (c === 0x3f5fae) ? 0x0f1a3a : 0x3a0f0f, emissiveIntensity: 0.32,
      transparent: true, opacity: 1,
    }));
    const vesselTree = buildVesselTree(rng, hero.padRadius, hero.padCenterY, vesselMats[0], hero.group);
    // recolor alternating leaf vessels for an artery/vein read (cheap: walk
    // the trunk/branch/leaf order back out — trunk=0, branches=1..3, leaves=4..9)
    vesselTree.nodes.forEach((mesh, i) => { if (i >= 4 && i % 2 === 0) mesh.material = vesselMats[1]; });

    const nerveMat = new THREE.MeshStandardMaterial({
      color: 0xf3e6ac, roughness: 0.5, metalness: 0.05,
      emissive: 0x6a5a20, emissiveIntensity: 0.4, transparent: true, opacity: 1,
    });
    const nerveEntry = new THREE.Vector3(0, vesselTree.trunkBase.y, 0);
    const nerveOrigin = new THREE.Vector3(0, -5, 0);
    const trunkDir = nerveEntry.clone().sub(nerveOrigin);
    const trunkLen = trunkDir.length();
    trunkDir.normalize();
    const nerveTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, trunkLen, 6), nerveMat);
    orientAlong(nerveTrunk, nerveOrigin.clone().add(nerveEntry).multiplyScalar(0.5), trunkDir);
    hero.group.add(nerveTrunk);

    const pulseGeo = new THREE.SphereGeometry(1.1, 8, 6);
    const pulses = [];
    for (let i = 0; i < o.nervePulseCount; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffe98a, transparent: true, opacity: 0 });
      const mesh = new THREE.Mesh(pulseGeo, mat);
      hero.group.add(mesh);
      pulses.push({ mesh, phase: i / o.nervePulseCount });
    }

    // rim glow — PER MESH, not a whole-group clone (see file header): each
    // skin mesh gets a sibling rim mesh in its OWN parent, scaled up from
    // ITS OWN local origin. A first pass cloned the whole handGroup and
    // scaled that clone uniformly from the hand's origin — fine for parts
    // near that origin, but the thumb (offset + rotated well away from it)
    // got visibly displaced rather than just glowing at its own edges,
    // rendering as a corrugated double-thumb (caught on the Stage 1
    // stills). Sharing `child.geometry` by reference means the hero pad's
    // per-frame groove updates still apply to its rim copy automatically.
    const rimMeshes = [];
    handGroup.traverse((child) => {
      if (!child.isMesh || child.material !== fillMat) return;
      const rim = new THREE.Mesh(child.geometry, rimMat);
      rim.position.copy(child.position);
      rim.rotation.copy(child.rotation);
      rim.scale.copy(child.scale).multiplyScalar(1.035);
      child.parent.add(rim);
      rimMeshes.push(rim);
    });

    return {
      handGroup, fillMat, digits, hero, palm, vesselTree, vesselMats,
      nerveTrunk, nerveMat, nerveEntry, nerveOrigin, nerveTrunkLen: trunkLen, pulses, rimMeshes,
    };
  }

  function buildWater(o) {
    const geo = new THREE.PlaneGeometry(o.waterRadius * 2, o.waterRadius * 2, 72, 72);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.attributes.position;
    const count = posAttr.count;
    const radius = new Float32Array(count);
    const baseY = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = posAttr.getX(i), z = posAttr.getZ(i);
      radius[i] = Math.sqrt(x * x + z * z);
      baseY[i] = posAttr.getY(i);
    }
    const mat = new THREE.MeshStandardMaterial({
      color: 0x2a5a78, roughness: 0.18, metalness: 0.1,
      transparent: true, opacity: 0.62, emissive: 0x0a1a2a, emissiveIntensity: 0.15,
      side: THREE.DoubleSide, depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    function update(t, energy) {
      for (let i = 0; i < count; i++) {
        const r = radius[i];
        const w1 = 1.6 * Math.exp(-r / 55) * Math.sin(r * 0.55 - t * 2.6);
        const w2 = 0.7 * Math.exp(-r / 90) * Math.sin(r * 0.32 - t * 1.4 + 1.7);
        posAttr.setY(i, baseY[i] + (w1 + w2) * energy);
      }
      posAttr.needsUpdate = true;
      geo.computeVertexNormals();
    }
    return { mesh, mat, update };
  }

  class FingerWrinkle {
    constructor(scene, opts) {
      this.opts = Object.assign(
        {
          position: [0, 0, 0], rotationDeg: [0, 0, 0], seed: 1,
          handScale: 1, waterLevel: 0, waterRadius: 140,
          padColatMaxDeg: 68, ringCount: 6, grooveDepth: 1.6,
          vesselConstrictAmount: 0.55, nerveSpeed: 0.7, nervePulseCount: 4,
          initialWrinkle: 0.35, skinOpacity: 0.88,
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

      this.tw = {
        wrinkleProgress: o.initialWrinkle, skinOpacity: o.skinOpacity,
        opacityMul: 1, rippleEnergy: 1, dx: 0, dy: 0, dz: 0,
      };

      // water — static position, NOT a child of the hand's dynamic offset group
      const water = buildWater(o);
      water.mesh.position.set(0, o.waterLevel, 0);
      this.group.add(water.mesh);
      this.water = water;

      this.rimMat = new THREE.MeshBasicMaterial({
        color: 0xff9d66, transparent: true, opacity: 0.22,
        side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
      });

      // hand — dynamic offset group (tw.dx/dy/dz = the plunge/rise motion)
      this.handOffset = new THREE.Group();
      this.group.add(this.handOffset);
      const hand = buildHand(rng, o, this.rimMat);
      this.handOffset.add(hand.handGroup);
      this.hand = hand;

      // ring-glow splash accents at the water impact point (0,waterLevel,0)
      this.splashRings = [];
      for (let i = 0; i < 3; i++) {
        const tex = makeRingGlowTexture('#8fc4e0');
        const mat = new THREE.SpriteMaterial({ map: tex, color: 0xaaccdd, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
        const spr = new THREE.Sprite(mat);
        spr.position.set(0, o.waterLevel + 0.5, 0);
        this.group.add(spr);
        this.splashRings.push({ spr, phase: i / 3 });
      }

      this.ready = Promise.resolve();
      this.update(0);
    }

    setWrinkleProgress(p) { this.tw.wrinkleProgress = p; }
    get position() { return this.group.position; }

    update(t) {
      const tw = this.tw;
      const o = this.opts;
      const hand = this.hand;

      this.handOffset.position.set(tw.dx, tw.dy, tw.dz);

      const om = clamp(tw.opacityMul, 0, 1);
      hand.fillMat.opacity = tw.skinOpacity * om;
      this.rimMat.opacity = 0.22 * om;
      hand.vesselTree.nodes.forEach((mesh) => { mesh.material.opacity = om; });
      hand.nerveMat.opacity = om;

      // groove formation — hero finger only, pure fn of tw.wrinkleProgress
      const prog = clamp(tw.wrinkleProgress, 0, 1);
      if (hand.hero.applyGrooves) hand.hero.applyGrooves(prog);

      // vessel constriction, same lead-the-wrinkle idiom as v1
      const constrict = clamp(prog * 1.3, 0, 1) * o.vesselConstrictAmount;
      const vesselScale = 1 - constrict;
      hand.vesselTree.nodes.forEach((mesh) => { mesh.scale.x = vesselScale; mesh.scale.z = vesselScale; });

      // nerve pulses — closed-form cyclePos, bell-curve visibility around
      // the transition, same as v1
      const pulseVisibility = Math.max(0, Math.sin(Math.PI * prog));
      for (const p of hand.pulses) {
        const x = t * o.nerveSpeed + p.phase;
        const cyclePos = x - Math.floor(x);
        const pos = hand.nerveOrigin.clone().lerp(hand.nerveEntry, cyclePos);
        p.mesh.position.copy(pos);
        const arrival = Math.pow(Math.max(0, Math.sin(cyclePos * Math.PI)), 3);
        p.mesh.material.opacity = arrival * pulseVisibility * om;
      }

      // water ripple — pure fn of (radius, t), already rippling at t=0.
      // Independent of the hand's opacityMul on purpose — the water stays
      // as-is through the closing fade, only the hand disappears.
      this.water.update(t, tw.rippleEnergy);

      // splash ring sprites — closed-form expanding/fading cycles
      for (const r of this.splashRings) {
        const x = t * 0.6 + r.phase;
        const cyc = x - Math.floor(x);
        const scale = 8 + cyc * 70;
        r.spr.scale.set(scale, scale, 1);
        r.spr.material.opacity = (1 - cyc) * 0.28 * tw.rippleEnergy;
      }
    }
  }

  SR.FingerWrinkle = FingerWrinkle;
})(window);
