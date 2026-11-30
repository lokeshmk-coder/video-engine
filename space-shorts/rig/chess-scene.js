/*
 * CHESS SCENE — "The Day a Computer Beat the World Chess Champion" Short's
 * ONE new 3D body: a procedural chessboard + procedural piece set on a dark
 * stage, driving two real historical games (Kasparov–Deep Blue, 1997, Game
 * 1 and Game 6) from data pre-validated with chess.js (see
 * config/the-day-a-computer-beat-the-world-chess-champion.js — the config
 * embeds the exact from/to/captured ply data chess.js produced; this module
 * has no chess RULES logic of its own, only playback).
 *
 * Same contract as every other body: dispatched by rig/rig.js for a
 * `bodies[]` entry with kind:'chessScene'; .group, .ready (resolves once
 * every piece geometry + photo-panel texture is built/loaded), .tw,
 * get position(), update(t) — a PURE function of t (rig.js's core
 * invariant — frames can be requested out of order / non-sequentially,
 * see capture.mjs's `--times`), no Math.random() inside update().
 *
 * GEOMETRY: every piece body is a THREE.LatheGeometry profile (revolved
 * radius-vs-height curve) — pawn/rook/bishop/queen/king differ only in
 * their profile + a small distinguishing cap accessory (rook's four
 * merlons, bishop/pawn's ball, queen's flared crown + ball, king's cross).
 * The knight is the one non-lathe piece: an extruded 2D horse-head
 * silhouette (THREE.ExtrudeGeometry), per the brief. No downloaded models.
 *
 * MOVE PLAYBACK MODEL (per "game" entry in opts.games):
 *   Each game owns its own persistent piece pool, built ONCE from
 *   `initialBoard` (a 64-entry array of {type,color,square}|null exactly
 *   as chess.js's `.board()` returns it — a8..h1 row-major). A piece's
 *   identity is its STARTING square (stable id even after it moves).
 *   `moves`: [{ at, dur, from, to, captured?, glitch?, highlightColor?,
 *   highlightUntil? }] — absolute timeline seconds, applied in order.
 *   update(t) REPLAYS the move list from scratch every call (cheap — at
 *   most a few dozen entries) to derive, purely from t:
 *     - which square each surviving piece rests on (or its in-flight
 *       lerp position, for the one move whose [at, at+dur) contains t)
 *     - which pieces are captured-and-hidden as of t
 *   This replay-from-scratch approach (not incremental state carried
 *   frame-to-frame) is what makes it safe for capture.mjs's non-sequential
 *   `--times` sampling and for scrubbing in preview.
 *   `flourishes`: [{ id, at, dur }] — an independent one-shot "tip over"
 *   rotation applied on top of a piece's resolved position (used for the
 *   Game 6 Black king at resignation). Holds at its end rotation for
 *   t > at+dur (doesn't reset).
 *   A game is visible only inside its `windows` ([{start,end},...]) — lets
 *   Game 1's board return for the RESOLUTION/CLOSE beats without rebuilding
 *   anything (its own move list already leaves it resting at the final
 *   position by then).
 *
 * GLITCH EFFECT (the bug move, 44...Rd1): a deterministic (seeded by t, NOT
 * Math.random) "RGB-split" look — two extra unlit ghost copies of the
 * moving piece's geometry, cyan/red tinted and offset a few units in +x/-x,
 * opacity flickering — plus small jitter on the real piece, all confined to
 * the move's [at, at+dur) window. Cheaper than a custom post-process pass
 * and keeps rig.js/the shared EffectComposer untouched.
 *
 * PHOTO PANELS: opts.photoPanels — floating framed 3D planes (real photos,
 * TextureLoader-loaded) beside the board, each with its own [start,end]
 * fade window and a slow push-in (z creeps toward camera). NOT the DOM
 * rig/photo-panel.js overlay (that one takes over the full 2D frame) —
 * these live IN the 3D scene beside the board per the brief's "framed
 * panels INSIDE the 3D scene". Text identifying each panel is handled by
 * the config's own CONFIG.labels (a second rig/captions.js instance),
 * timed to the VO naming each side — not drawn by this module.
 *
 * opts:
 *   id, position, rotationDeg, scale (defaults [0,0,0], [0,0,0], 1)
 *   unit                 world units per board square (default 7)
 *   boardY               world y of the board's playing surface (default 0)
 *   woodColor/darkSquareColor/lightSquareColor
 *   whiteColor/blackColor   piece material base colors
 *   games: [{ windows:[{start,end}], initialBoard, moves, flourishes? }]
 *   photoPanels: [{ src, side:'left'|'right', start, end, width, height,
 *                   pushIn? (default 3) }]
 *
 * tw (CONFIG.tweens target:'body.<id>'): dx, dy, dz, emissiveMul — same
 * idiom as every other body's tween proxy in this rig.
 */
(function (global) {
  const SR = global.SR;

  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function smoothstep(x) { const t = clamp01(x); return t * t * (3 - 2 * t); }
  function lerp(a, b, x) { return a + (b - a) * x; }
  function deg2rad3(a) {
    return [(a[0] || 0) * Math.PI / 180, (a[1] || 0) * Math.PI / 180, (a[2] || 0) * Math.PI / 180];
  }
  // deterministic per-frame pseudo-noise: a pure hash of (t, salt), NOT a
  // stateful Math.random() sequence — required so any frame can be rendered
  // in isolation (out-of-order --times sampling) and still glitch identically.
  function hashNoise(t, salt) {
    const seed = ((Math.floor(t * 997) * 2654435761) ^ (salt * 40503)) >>> 0;
    return SR.mulberry32(seed)();
  }

  function squareToXZ(square, unit) {
    const file = square.charCodeAt(0) - 97; // 'a'..'h' -> 0..7
    const rank = parseInt(square[1], 10) - 1; // '1'..'8' -> 0..7
    return { x: (file - 3.5) * unit, z: (3.5 - rank) * unit };
  }

  // ---- procedural piece geometry -------------------------------------------
  const _geoCache = {};
  function latheGeo(profile, radialSegments) {
    const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(pts, radialSegments || 20);
  }

  // profiles in unit space (r, y) with y in [0,1]; scaled per-type below.
  const PAWN_PROFILE = [
    [0, 0], [2.3, 0], [2.3, 0.05], [1.5, 0.11], [0.95, 0.16], [0.85, 0.2],
    [0.85, 0.5], [1.0, 0.55], [1.3, 0.62], [1.5, 0.7], [1.15, 0.78],
    [1.35, 0.84], [1.0, 0.9], [0, 0.96],
  ];
  const ROOK_PROFILE = [
    [0, 0], [2.4, 0], [2.4, 0.05], [1.6, 0.1], [1.5, 0.13], [1.5, 0.8],
    [1.9, 0.83], [1.9, 0.94], [1.6, 0.96], [1.6, 1.0], [0.01, 1.0],
  ];
  const BISHOP_PROFILE = [
    [0, 0], [2.2, 0], [2.2, 0.05], [1.4, 0.1], [0.9, 0.16], [0.8, 0.22],
    [0.8, 0.56], [1.1, 0.62], [1.35, 0.7], [0.95, 0.8], [0.7, 0.86],
    [0.85, 0.9], [0.4, 0.94], [0, 0.98],
  ];
  const QUEEN_PROFILE = [
    [0, 0], [2.5, 0], [2.5, 0.05], [1.6, 0.1], [1.0, 0.16], [0.85, 0.22],
    [0.85, 0.62], [1.15, 0.68], [1.7, 0.76], [2.0, 0.82], [1.5, 0.86],
    [1.75, 0.9], [1.1, 0.94], [0, 0.98],
  ];
  const KING_PROFILE = [
    [0, 0], [2.5, 0], [2.5, 0.05], [1.6, 0.1], [1.0, 0.16], [0.85, 0.22],
    [0.85, 0.66], [1.2, 0.72], [1.6, 0.78], [1.3, 0.84], [1.5, 0.88],
    [0.9, 0.92], [0.55, 0.95],
  ];

  const TYPE_HEIGHT = { p: 8.0, n: 8.6, b: 9.4, r: 8.8, q: 10.4, k: 11.2 };
  const TYPE_RADIUS = { p: 1.0, n: 1.05, b: 1.0, r: 1.05, q: 1.05, k: 1.05 };
  // fraction of the knight's total height that's the lathe-turned base
  // (matching every other piece's base/collar), the rest is the extruded
  // horse-head silhouette sitting on top of it.
  const KNIGHT_BASE_FRAC = 0.22;

  // ---- simple-polygon guard (required before ANY shape reaches
  // ExtrudeGeometry) --------------------------------------------------------
  // Two earlier hand-drawn knight silhouettes both self-intersected (a
  // "mouth notch" and an "ear" each doubled back across a different edge)
  // and ExtrudeGeometry triangulated the result into garbled shards —
  // visible, undetected, in the CP3 stills. This checks EVERY pair of
  // non-adjacent edges for a proper crossing and throws (loudly, at scene-
  // build time, not silently at render time) if any pair crosses, so a bad
  // profile can never reach the renderer again.
  function segCross(a1, a2, b1, b2) {
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const d1 = cross(b1, b2, a1), d2 = cross(b1, b2, a2);
    const d3 = cross(a1, a2, b1), d4 = cross(a1, a2, b2);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }
  function assertSimplePolygon(points, label) {
    const n = points.length;
    for (let i = 0; i < n; i++) {
      const a1 = points[i], a2 = points[(i + 1) % n];
      for (let j = i + 1; j < n; j++) {
        if (j === i || j === (i + 1) % n || (j + 1) % n === i) continue; // adjacent — shares a vertex
        const b1 = points[j], b2 = points[(j + 1) % n];
        if (segCross(a1, a2, b1, b2)) {
          throw new Error(`[chess-scene] "${label}" polygon self-intersects: edge ${i}->${(i + 1) % n} crosses edge ${j}->${(j + 1) % n}`);
        }
      }
    }
  }

  // Proper horse-head profile, side-on: chest -> jaw -> muzzle tip -> a
  // small mouth/nostril notch -> forehead -> single ear -> poll -> mane
  // flowing back down to the chest. Validated below (assertSimplePolygon)
  // before it's ever handed to ExtrudeGeometry, per the guard above.
  const KNIGHT_HEAD_POINTS = [
    [-1.1, 0], [1.3, 0], [1.5, 1.6], [1.15, 2.6], [1.55, 3.6],
    [2.0, 4.3], [1.5, 4.5], [1.2, 4.25], [0.85, 4.9], [0.4, 5.6],
    [0.6, 6.3], [-0.1, 6.0], [-0.6, 5.3], [-1.35, 4.4], [-0.95, 3.2], [-1.45, 2.0],
  ];
  assertSimplePolygon(KNIGHT_HEAD_POINTS, 'knight head');

  function knightShape() {
    const s = new THREE.Shape();
    KNIGHT_HEAD_POINTS.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
    s.closePath();
    return s;
  }

  function makePieceGeometry(type) {
    if (_geoCache[type]) return _geoCache[type];
    let geo;
    if (type === 'n') {
      // KNIGHT_HEAD_POINTS is already authored with y=height (0=base,
      // ~6.3=ear tip) — ExtrudeGeometry extrudes a Shape's XY plane along
      // LOCAL Z (a small "depth", here 1.5 units = the head's left-right
      // thickness), so shape-Y is ALREADY world-Y (up); no rotation is
      // needed. An earlier version rotateX(-90deg)'d this, on the mistaken
      // assumption that was required to stand the profile upright — it
      // actually maps shape-Y to world-Z (depth) instead, laying the whole
      // head down nearly flat with only its thin depth axis pointing up
      // (confirmed with a cropped close-up: a tall lathe base topped by a
      // tiny flat nub, not a horse head). Bevelled lightly now that the
      // profile is both verified simple AND correctly oriented.
      const extrude = new THREE.ExtrudeGeometry(knightShape(), {
        depth: 2.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 1,
      });
      extrude.translate(0, 0, -1.15); // center the depth axis on 0
      const headGeo = extrude;

      const H = TYPE_HEIGHT.n, R = TYPE_RADIUS.n;
      const baseH = H * KNIGHT_BASE_FRAC;
      const baseGeo = latheGeo([
        [0, 0], [2.3 * R, 0], [2.3 * R, 0.05 * H], [1.5 * R, 0.11 * H],
        [0.95 * R, 0.16 * H], [0.85 * R, baseH],
      ], 18);
      headGeo.computeVertexNormals();
      baseGeo.computeVertexNormals();
      geo = { headGeo, baseGeo, baseH };
    } else {
      const profile = { p: PAWN_PROFILE, r: ROOK_PROFILE, b: BISHOP_PROFILE, q: QUEEN_PROFILE, k: KING_PROFILE }[type];
      const H = TYPE_HEIGHT[type], R = TYPE_RADIUS[type];
      const scaled = profile.map(([r, y]) => [r * R, y * H]);
      geo = latheGeo(scaled, 18);
      geo.computeVertexNormals();
    }
    _geoCache[type] = geo;
    return geo;
  }

  // small accessory caps that make the silhouette read at a glance —
  // added as children, never the primary body volume (that's the lathe).
  function addAccessories(group, type, mat, baseColor) {
    if (type === 'p') {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 10), mat);
      ball.position.y = TYPE_HEIGHT.p * 0.97;
      group.add(ball);
    } else if (type === 'r') {
      const y = TYPE_HEIGHT.r * 0.98;
      const rr = TYPE_RADIUS.r * 1.55;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.85), mat);
        m.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
        group.add(m);
      }
    } else if (type === 'b') {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), mat);
      ball.position.y = TYPE_HEIGHT.b * 1.0;
      group.add(ball);
    } else if (type === 'q') {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), mat);
      ball.position.y = TYPE_HEIGHT.q * 1.0;
      group.add(ball);
      const crownY = TYPE_HEIGHT.q * 0.9;
      const rr = TYPE_RADIUS.q * 1.9;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.1, 6), mat);
        spike.position.set(Math.cos(a) * rr, crownY, Math.sin(a) * rr);
        group.add(spike);
      }
    } else if (type === 'k') {
      const y = TYPE_HEIGHT.k * 0.98;
      const vert = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 0.55), mat);
      vert.position.y = y + 1.0;
      group.add(vert);
      const horiz = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 0.55), mat);
      horiz.position.y = y + 1.55;
      group.add(horiz);
    }
  }

  function makePieceMesh(type, color, opts) {
    const baseColor = color === 'w' ? opts.whiteColor : opts.blackColor;
    const mat = new THREE.MeshStandardMaterial({
      // roughness raised from 0.32 (CP3 review): the knight head's flat,
      // straight-edged facets (no curves in the profile, so no normal
      // smoothing across them) threw a jagged, "shattered glass" specular
      // sparkle under the key light at glossier values — confirmed by
      // isolating the head geometry itself (healthy vertices/normals, no
      // NaNs) while every other material/bloom/light change left the
      // sparkle untouched. A softer surface calms the facets everywhere,
      // not just the knight, without hiding the profile.
      color: baseColor, roughness: 0.5, metalness: 0.05,
      emissive: 0x000000, emissiveIntensity: 0,
    });
    const group = new THREE.Group();
    const geo = makePieceGeometry(type);
    let bodyMesh; // the single mesh glitch-ghost copies clone from (see Game constructor)
    if (type === 'n') {
      const base = new THREE.Mesh(geo.baseGeo, mat);
      const head = new THREE.Mesh(geo.headGeo, mat);
      head.position.y = geo.baseH;
      group.add(base, head);
      bodyMesh = head; // the recognizable silhouette, not the plain base
    } else {
      bodyMesh = new THREE.Mesh(geo, mat);
      group.add(bodyMesh);
    }
    addAccessories(group, type, mat, baseColor);
    return { group, mat, baseColor, type, bodyMesh };
  }

  // ---- board -----------------------------------------------------------
  function makeCheckerTexture(light, dark) {
    const s = 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const ctx = cv.getContext('2d');
    const cell = s / 8;
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        ctx.fillStyle = (r + f) % 2 === 0 ? light : dark;
        ctx.fillRect(f * cell, r * cell, cell, cell);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    // NO mipmaps: under the headless SwiftShader software GL backend
    // capture.mjs uses, a mipmapped checker texture sampled a hair off a
    // power-of-two-perfect UV span rendered as a fully blurred, uniform
    // brown (verified by direct pixel readback — the canvas itself has
    // correct alternating colors; only the ON-SCREEN board lost the
    // pattern). LinearFilter/no-mipmap avoids that entirely; at this
    // board's screen size the extra minification aliasing is not visible.
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function buildBoard(scene, opts) {
    const unit = opts.unit;
    const span = unit * 8;
    const board = new THREE.Group();

    const slabMat = new THREE.MeshStandardMaterial({ color: opts.woodColor, roughness: 0.55, metalness: 0.05 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(span + 10, 4, span + 10), slabMat);
    slab.position.y = -2;
    board.add(slab);

    const surfaceMat = new THREE.MeshStandardMaterial({
      map: makeCheckerTexture(opts.lightSquareColor, opts.darkSquareColor),
      // roughness raised from 0.28 (CP3 review: a glossy board surface put
      // a mirror-bright specular hotspot from the key light directly
      // behind the 8.Nxe6 knight — bloom/emissive changes didn't touch it
      // because it's the BOARD's reflection, not the piece).
      roughness: 0.5, metalness: 0.03,
    });
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(span, span), surfaceMat);
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = 0.02;
    board.add(surface);

    // NOTE: an earlier version also added a full-footprint "rim" box here,
    // same width/depth as the slab, meant as a decorative border — but at
    // its chosen height its TOP FACE (y=0.4) sat above the checker surface
    // (y=0.02) and fully occluded it across the whole board (confirmed via
    // a pixel readback of the canvas texture itself, which was correct —
    // only the on-screen board had lost the pattern). The slab's own top
    // face already reads as the board's edge/lip, so the rim was both the
    // bug and redundant; removed rather than re-heighted.

    scene.add(board);
    return board;
  }

  // ---- one game's piece pool + move playback ----------------------------
  class Game {
    constructor(parent, opts) {
      this.opts = opts; // { windows, initialBoard, moves, flourishes, unit, whiteColor, blackColor }
      this.group = new THREE.Group();
      parent.add(this.group);
      this.moves = (opts.moves || []).slice().sort((a, b) => a.at - b.at);
      this.flourishes = opts.flourishes || [];

      this.pieces = {}; // id (home square) -> { group, mat, type, color }
      (opts.initialBoard || []).forEach((cell) => {
        if (!cell) return;
        const p = makePieceMesh(cell.type, cell.color, opts);
        this.group.add(p.group);
        this.pieces[cell.square] = Object.assign(p, { id: cell.square });
      });

      // ghost "glitch" copies for whichever piece is involved in a
      // glitch-flagged move — created lazily, only for pieces that need it.
      this._ghosts = {}; // id -> { cyan, red }
      this.moves.forEach((mv) => {
        if (!mv.glitch) return;
        const id = this._resolveIdAt(mv.from, mv.at - 0.001);
        if (!id || this._ghosts[id]) return;
        const piece = this.pieces[id];
        const cyan = new THREE.Mesh(piece.bodyMesh.geometry, new THREE.MeshBasicMaterial({ color: 0x35e6ff, transparent: true, opacity: 0 }));
        const red = new THREE.Mesh(piece.bodyMesh.geometry, new THREE.MeshBasicMaterial({ color: 0xff3a5e, transparent: true, opacity: 0 }));
        piece.group.add(cyan, red);
        this._ghosts[id] = { cyan, red };
      });
    }

    // resting-state id currently occupying `square`, evaluated at time `t`
    // (used only at construction to identify the glitching piece — a cheap
    // one-off, not the per-frame hot path).
    _resolveIdAt(square, t) {
      const occ = {};
      Object.keys(this.pieces).forEach((id) => { occ[id] = id; });
      for (const mv of this.moves) {
        if (t < mv.at) break;
        if (t >= mv.at + mv.dur) {
          const id = occ[mv.from];
          if (id == null) continue;
          delete occ[mv.from];
          occ[mv.to] = id;
        }
      }
      // occ is keyed by CURRENT square -> resting piece id (see update()'s
      // own occ for the full explanation) — so the id sitting on `square`
      // right now is just a direct lookup, not a reverse search.
      return occ[square] || null;
    }

    visible(t) {
      return (this.opts.windows || []).some((w) => t >= w.start && t <= w.end);
    }

    update(t, unit, boardY, tw) {
      const on = this.visible(t);
      this.group.visible = on;
      if (!on) return;

      const occ = {}; // current square -> resting piece id (in-flight pieces absent)
      Object.keys(this.pieces).forEach((id) => { occ[id] = id; });
      const hidden = new Set();
      // MULTIPLE moves can share the same `at` (e.g. the rewind's rook +
      // pawn undo together) — every one of them can be simultaneously
      // in-flight, so this collects ALL of them, not just the first found.
      const animatingById = {}; // id -> { from, to, frac, mv }

      for (const mv of this.moves) {
        if (t < mv.at) break;
        const localT = t - mv.at;
        const id = occ[mv.from];
        if (id == null) continue; // already accounted for (in-flight or hidden)
        if (localT >= mv.dur) {
          if (mv.captured) {
            const capId = occ[mv.to];
            if (capId != null) hidden.add(capId);
          }
          delete occ[mv.from];
          occ[mv.to] = id;
        } else {
          animatingById[id] = { from: mv.from, to: mv.to, frac: smoothstep(clamp01(localT / mv.dur)), mv };
          delete occ[mv.from]; // vacate immediately so no later move miscounts this square
        }
      }

      const squareOf = {};
      Object.keys(occ).forEach((id) => { squareOf[occ[id]] = id; });

      for (const id of Object.keys(this.pieces)) {
        const piece = this.pieces[id];
        if (hidden.has(id)) { piece.group.visible = false; continue; }
        piece.group.visible = true;

        const animating = animatingById[id];
        let x, z, lift = 0;
        if (animating) {
          const a = squareToXZ(animating.from, unit);
          const b = squareToXZ(animating.to, unit);
          x = lerp(a.x, b.x, animating.frac);
          z = lerp(a.z, b.z, animating.frac);
          lift = Math.sin(Math.PI * animating.frac) * (unit * 0.55);
        } else {
          const sq = squareOf[id];
          if (!sq) { piece.group.visible = false; continue; }
          const p = squareToXZ(sq, unit);
          x = p.x; z = p.z;
        }
        piece.group.position.set(x + (tw ? tw.dx : 0), boardY + lift + (tw ? tw.dy : 0), z + (tw ? tw.dz : 0));

        // highlight (e.g. amber on the bug-move rook)
        let hl = null;
        for (const hw of (this.opts.highlights || [])) {
          if (hw.id === id && t >= hw.start && t <= hw.end) { hl = hw; break; }
        }
        if (hl) {
          const c = new THREE.Color(hl.color);
          piece.mat.emissive.copy(c);
          // REVISION (CP3 review): traced the "white flame" artifact at
          // 8.Nxe6 to THIS value, not lighting/bloom/board material (all
          // ruled out — the shape was pixel-identical whether those were
          // changed or not, and it vanished entirely just before the
          // highlight window started). The old #ffb340 amber's own R
          // channel was already ~1.0 before any multiplier; combined with
          // the lit diffuse/specular underneath, even a modest emissive
          // multiplier pushed it past 1.0 and clipped to white — an
          // emissive clip, not a lit-material one, which is why material/
          // light/bloom tuning never touched it. The highlight color
          // itself is now a duller amber (#c9821f, config-side) AND this
          // multiplier dropped further, so there's headroom on both sides
          // of the multiply, not just one.
          piece.mat.emissiveIntensity = 0.4 * ((tw && tw.emissiveMul != null) ? tw.emissiveMul : 1);
        } else {
          piece.mat.emissiveIntensity = 0;
        }

        // glitch ghosts (only exist on the piece(s) that need them)
        const ghosts = this._ghosts[id];
        if (ghosts) {
          const glitchMv = animating && animating.mv.glitch ? animating.mv : null;
          if (glitchMv) {
            const n1 = hashNoise(t, 1), n2 = hashNoise(t, 2), n3 = hashNoise(t, 3);
            const jitter = (n1 - 0.5) * unit * 0.12;
            piece.group.position.x += jitter;
            piece.group.position.z += (n2 - 0.5) * unit * 0.08;
            ghosts.cyan.visible = true; ghosts.red.visible = true;
            ghosts.cyan.position.set(-unit * 0.14, lift, 0);
            ghosts.red.position.set(unit * 0.14, lift, 0);
            ghosts.cyan.material.opacity = 0.35 + 0.35 * n2;
            ghosts.red.material.opacity = 0.35 + 0.35 * n3;
          } else {
            ghosts.cyan.visible = false; ghosts.red.visible = false;
          }
        }

        // flourish (king tip-over) — one-shot, holds at end
        const fl = this.flourishes.find((f) => f.id === id);
        if (fl) {
          const p2 = smoothstep(clamp01((t - fl.at) / fl.dur));
          piece.group.rotation.z = p2 * (Math.PI / 2 * 0.82);
          piece.group.position.y += Math.sin(p2 * Math.PI * 0.5) * 0.1; // tiny settle, no clipping through the board
          // pivot the tip around the piece's own base rather than its center
          piece.group.position.x += Math.sin(p2 * (Math.PI / 2 * 0.82)) * (TYPE_HEIGHT.k * 0.32);
        }
      }
    }
  }

  // ---- floating 3D photo panels -------------------------------------------
  const _texLoader = new THREE.TextureLoader();
  function buildPhotoPanel(scene, opts, unit) {
    const w = opts.width || unit * 5.6;
    const h = opts.height || w * 1.25;
    const group = new THREE.Group();

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1712, roughness: 0.5, metalness: 0.2 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, h + 1.4, 0.8), frameMat);
    group.add(frame);

    const planeMat = new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), planeMat);
    plane.position.z = 0.45;
    group.add(plane);

    const side = opts.side === 'right' ? 1 : -1;
    group.position.set(side * (unit * 5.2), unit * 2.1, unit * 1.5);
    group.rotation.y = -side * 0.35;
    scene.add(group);

    const ready = new Promise((resolve) => {
      _texLoader.load(opts.src, (tex) => {
        tex.encoding = THREE.LinearEncoding;
        planeMat.map = tex;
        planeMat.color.set(0xffffff);
        planeMat.needsUpdate = true;
        resolve();
      }, undefined, () => resolve()); // never block SR_ready on a missing photo
    });

    return { group, plane, frame, ready, opts };
  }

  class ChessScene {
    constructor(scene, opts) {
      this.opts = Object.assign({
        position: [0, 0, 0], rotationDeg: [0, 0, 0], scale: 1,
        unit: 7, boardY: 0,
        woodColor: 0x2a1a10, darkSquareColor: '#241209', lightSquareColor: '#8a6a45',
        whiteColor: 0xe9e2d2, blackColor: 0x1c1a1e,
        games: [], photoPanels: [],
      }, opts);
      const o = this.opts;

      this.group = new THREE.Group();
      this.group.position.fromArray(o.position);
      const rot = deg2rad3(o.rotationDeg);
      this.group.rotation.set(rot[0], rot[1], rot[2]);
      this.group.scale.setScalar(o.scale);
      scene.add(this.group);

      this.tw = { dx: 0, dy: 0, dz: 0, emissiveMul: 1 };

      this.board = buildBoard(this.group, o);
      this.games = o.games.map((g) => new Game(this.group, Object.assign({}, g, { unit: o.unit, whiteColor: o.whiteColor, blackColor: o.blackColor })));
      this.panels = o.photoPanels.map((p) => buildPhotoPanel(this.group, p, o.unit));

      this.ready = Promise.all(this.panels.map((p) => p.ready));
    }

    get position() { return this.group.position; }

    update(t) {
      const o = this.opts;
      for (const g of this.games) g.update(t, o.unit, o.boardY, this.tw);

      for (const p of this.panels) {
        const { start, end, fade, pushIn } = Object.assign({ fade: 0.5, pushIn: 3 }, p.opts);
        const fin = clamp01((t - start) / fade);
        const fout = clamp01((end - t) / fade);
        const op = Math.max(0, Math.min(fin, fout));
        p.plane.material.opacity = op;
        p.frame.material.opacity = 1;
        const visible = t >= start - fade && t <= end + fade;
        p.group.visible = visible;
        if (visible) {
          const prog = clamp01((t - start) / Math.max(0.001, end - start));
          const side = p.opts.side === 'right' ? 1 : -1;
          p.group.position.z = o.unit * 1.5 + prog * pushIn;
          p.frame.material.opacity = op;
        }
      }
    }
  }

  global.SR.ChessScene = ChessScene;
})(window);
