/*
 * S1 / S13 — NIGHT CHAI STALL (generic Chennai street stall, no brands).
 * Built from primitives + CC0 Poly Haven asphalt (assets/phone-02/CREDITS.md).
 *
 * Local frame: origin on the ground under the counter's front edge, +z toward
 * the customer (camera side), counter top at y = 1.0. Named anchors (local)
 * are exposed in `this.anchors` for camera / token paths in the config.
 *
 * Contents: steel-topped counter with a painted tin front, steel tumbler on a
 * davara with steam, a big steel tea urn with steam, glass jars, a hanging
 * banana bunch, a QR standee (fictional ID, non-decodable pattern), a small
 * generic soundbox speaker, a warm hanging bulb (the key light, shadows),
 * blue tarp awning and wet asphalt. The street beyond is rig-v2/world/city.js.
 * The customer's phone is held by a stylized hand (no face).
 */
import * as THREE from 'three';
import { Module, materials, canvasTex, glowTex, smokeTex, roundedBox, grimeTex, emissiveBasic, GOLD } from './kit.js';
import { makeRng, clamp01, noise1 } from '../core/util.js';
import { model } from './models.js';

const WARM = new THREE.Color('#ffb066');

export class ChaiStall extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'chaiStall');
    this.cull = o.cull || 120;
    const M = materials(ctx);
    const G = this.group;
    const rng = makeRng(2026);
    this.anchors = {
      token: [0.0, 1.045, -0.12], qr: [0.17, 1.0, -0.66], soundbox: [0.185, 1.0, -0.27],
      tumbler: [-0.135, 1.0, -0.44], urn: [-0.5, 1.0, -0.66], phone: [0.42, 1.15, 0.3], bulb: [0.05, 1.43, -0.55],
    };

    // ---------------- ground: wet asphalt (CC0 Poly Haven asphalt_01, 1k) ----------------
    const pending = [];
    const T = (f) => {
      let done, fail; pending.push(new Promise((r, j) => { done = r; fail = j; }));
      const x = ctx.tex.load(f, () => done(), undefined, () => fail(new Error('texture failed: ' + f)));
      x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(10, 10); x.anisotropy = ctx.maxAniso;
      return x;
    };
    const diff = T('../assets/phone-02/tex/asphalt_01_diff_1k.jpg'); diff.colorSpace = THREE.SRGBColorSpace;
    const rough = T('../assets/phone-02/tex/asphalt_01_rough_1k.jpg');
    const nor = T('../assets/phone-02/tex/asphalt_01_nor_gl_1k.jpg');
    const groundMat = new THREE.MeshStandardMaterial({ map: diff, roughnessMap: rough, normalMap: nor, color: 0x4a5266, roughness: 0.55, metalness: 0.0, envMapIntensity: 0.9, normalScale: new THREE.Vector2(0.6, 0.6) });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMat);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    G.add(ground);

    // ---------------- counter ----------------
    const tinTex = canvasTex(1024, 512, (g, w, h) => {
      g.fillStyle = '#0e1d3c'; g.fillRect(0, 0, w, h);          // painted teal tin, Chennai-stall style
      g.fillStyle = 'rgba(0,0,0,0.25)';
      for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 6, h);   // corrugation shadow lines
      g.fillStyle = '#5a5134'; g.fillRect(0, 34, w, 14); g.fillRect(0, h - 70, w, 10);   // painted trim stripes
      const r = makeRng(9);
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(20,14,8,${r.range(0.03, 0.12).toFixed(3)})`; g.fillRect(r.range(0, w), r.range(0, h), r.range(2, 30), r.range(2, 60)); }
    });
    const tinMat = new THREE.MeshStandardMaterial({ map: tinTex, metalness: 0.45, roughness: 0.55, envMapIntensity: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.96, 0.7), [tinMat, tinMat, M.black, M.black, tinMat, tinMat]);
    body.position.set(0, 0.48, -0.35); body.castShadow = body.receiveShadow = true;
    G.add(body);
    const top = new THREE.Mesh(roundedBox(2.28, 0.76, 0.04, 0.02), M.steel);
    top.rotation.x = -Math.PI / 2; top.position.set(0, 0.98, -0.35);
    top.receiveShadow = true; top.castShadow = true;
    G.add(top);

    // ---------------- back wall + shelves ----------------
    const wallMat = new THREE.MeshStandardMaterial({ map: grimeTex(11, [14, 24, 46], 8, [2, 1], false), roughness: 0.9, metalness: 0.0 });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), wallMat);
    wall.position.set(0, 1.3, -1.3); wall.receiveShadow = true;
    G.add(wall);
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x22170e, roughness: 0.8 });
    for (const y of [1.45, 1.85]) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 0.22), shelfMat);
      sh.position.set(0, y, -1.18); sh.castShadow = sh.receiveShadow = true; G.add(sh);
      // generic snack packets (no brands): plain coloured pouches with a band
      for (let i = 0; i < 9; i++) {
        const col = new THREE.Color(rng.pick(['#c0392b', '#e1a32a', '#2e7d4f', '#b8432f', '#d9822b', '#3d5a99'])).multiplyScalar(0.08);
        const pk = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.19, 0.05), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.2 }));
        pk.position.set(-0.95 + i * 0.235 + rng.range(-0.02, 0.02), y + 0.11, -1.17); pk.rotation.y = rng.range(-0.15, 0.15);
        pk.castShadow = true; G.add(pk);
      }
    }

    // ---------------- string of warm fairy lights along the back wall (-> gold bokeh) ----------------
    const fairyMat = emissiveBasic('#ffc566', 3.2);
    const fairyGeo = new THREE.SphereGeometry(0.009, 10, 8);
    for (let i = 0; i < 46; i++) {
      const u = i / 45, x = -1.05 + 2.1 * u;
      const y = 1.4 - 0.08 * Math.abs(Math.sin(u * Math.PI * 5));      // drooping swags
      const b = new THREE.Mesh(fairyGeo, i % 5 === 2 ? emissiveBasic('#fff0d0', 4) : fairyMat);
      b.position.set(x, y, -1.2); b.userData.bloom = true; G.add(b);
    }
    // ---------------- glass jars of biscuits on the counter back edge ----------------
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xdfe8ef, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.22, envMapIntensity: 1.4, depthWrite: false });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0xc23b22, roughness: 0.4 });
    for (const [x, c] of [[-0.62, '#d89a4a'], [-0.42, '#b4602c'], [0.42, '#e2c27a'], [0.62, '#a5512a']]) {
      const jar = new THREE.Group();
      const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 40, 1, true), glass);
      g1.position.y = 0.12; g1.userData.noDepth = true; jar.add(g1);
      const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.17, 24), new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.45), roughness: 0.8 }));
      fill.position.y = 0.09; fill.castShadow = true; jar.add(fill);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 32), lidMat); lid.position.y = 0.255; jar.add(lid);
      jar.position.set(x, 1.0, -0.64); G.add(jar);
    }

    // ---------------- steel tea urn (left back) ----------------
    const urnPts = [[0, 0], [0.16, 0], [0.17, 0.02], [0.17, 0.36], [0.155, 0.4], [0.1, 0.43], [0.1, 0.47], [0.04, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
    const urn = new THREE.Mesh(new THREE.LatheGeometry(urnPts, 64), M.steel);
    urn.position.set(this.anchors.urn[0], 1.0, this.anchors.urn[2]); urn.castShadow = true; G.add(urn);
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 12), M.steelDark);
    tap.rotation.x = Math.PI / 2; tap.position.set(this.anchors.urn[0], 1.08, this.anchors.urn[2] + 0.19); G.add(tap);

    // ---------------- steel tumbler + davara ----------------
    const tumPts = [[0, 0], [0.028, 0], [0.03, 0.004], [0.036, 0.11], [0.038, 0.112], [0.037, 0.116], [0.034, 0.116], [0.031, 0.01], [0, 0.01]].map(([x, y]) => new THREE.Vector2(x, y));
    const tumbler = new THREE.Mesh(new THREE.LatheGeometry(tumPts, 64), M.steel);
    const davPts = [[0, 0], [0.04, 0], [0.06, 0.012], [0.068, 0.034], [0.066, 0.036], [0.057, 0.016], [0.035, 0.006], [0, 0.006]].map(([x, y]) => new THREE.Vector2(x, y));
    const davara = new THREE.Mesh(new THREE.LatheGeometry(davPts, 64), M.steel);
    const [tx, , tz] = this.anchors.tumbler;
    davara.position.set(tx, 1.0, tz); tumbler.position.set(tx, 1.006, tz);
    davara.castShadow = tumbler.castShadow = true; davara.receiveShadow = true;
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.0335, 40), new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.15 }));
    tea.rotation.x = -Math.PI / 2; tea.position.set(tx, 1.006 + 0.1, tz);
    G.add(davara, tumbler, tea);

    // ---------------- QR standee (fictional ID; pattern is decorative, not decodable) ----------------
    const qrTex = canvasTex(640, 900, (g, w, h) => {
      g.fillStyle = '#fbfbf7'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#0b1530'; g.fillRect(0, 0, w, 120);
      g.fillStyle = '#ffb627'; g.font = '700 64px "Barlow Condensed"'; g.textAlign = 'center';
      g.fillText('SCAN & PAY', w / 2, 82);
      // module grid with 3 finder patterns
      const N = 29, q = 18, x0 = (w - N * q) / 2, y0 = 165;
      const r = makeRng(4242);
      g.fillStyle = '#0b0f18';
      const finder = (cx, cy) => { g.fillRect(x0 + cx * q, y0 + cy * q, 7 * q, 7 * q); g.fillStyle = '#fbfbf7'; g.fillRect(x0 + (cx + 1) * q, y0 + (cy + 1) * q, 5 * q, 5 * q); g.fillStyle = '#0b0f18'; g.fillRect(x0 + (cx + 2) * q, y0 + (cy + 2) * q, 3 * q, 3 * q); };
      const inF = (i, j) => (i < 8 && j < 8) || (i > N - 9 && j < 8) || (i < 8 && j > N - 9);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!inF(i, j) && r.next() < 0.47) g.fillRect(x0 + i * q, y0 + j * q, q, q);
      finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
      g.fillStyle = '#0b1530'; g.font = '700 50px "Barlow Condensed"';
      g.fillText('MURUGAN TEA STALL', w / 2, y0 + N * q + 70);
      g.font = '600 38px "JetBrains Mono"'; g.fillStyle = '#3a4560';
      g.fillText('murugan.tea@bank', w / 2, y0 + N * q + 122);
    }, { aniso: ctx.maxAniso });
    this.qrTex = qrTex;
    const qr = new THREE.Group();
    const acrylic = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.18, envMapIntensity: 1.5, depthWrite: false });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.225), new THREE.MeshStandardMaterial({ map: qrTex, roughness: 0.45, color: 0x8c93a3 }));
    card.position.set(0, 0.125, 0.004); card.castShadow = true; qr.add(card);
    const plate = new THREE.Mesh(roundedBox(0.175, 0.245, 0.006, 0.012), acrylic);
    plate.position.set(0, 0.125, 0.008); plate.userData.noDepth = true; qr.add(plate);
    const back = new THREE.Mesh(roundedBox(0.175, 0.245, 0.004, 0.012), M.black); back.position.set(0, 0.125, -0.002); qr.add(back);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.07), M.black); foot.position.set(0, 0.006, -0.01); qr.add(foot);
    qr.rotation.x = -0.18;
    qr.position.set(this.anchors.qr[0], 1.0, this.anchors.qr[2]); qr.rotation.y = -0.12;
    G.add(qr);
    this.qr = qr;

    // ---------------- soundbox (generic small speaker, no brand) ----------------
    const sb = new THREE.Group();
    const grille = canvasTex(256, 256, (g, w) => {
      g.fillStyle = '#1b2230'; g.fillRect(0, 0, w, w);
      g.fillStyle = '#05070b';
      for (let y = 22; y < w - 10; y += 16) for (let x = 22; x < w - 10; x += 16) { if (Math.hypot(x - w / 2, y - w / 2) < w * 0.42) { g.beginPath(); g.arc(x, y, 4.2, 0, Math.PI * 2); g.fill(); } }
    });
    // body: CC0 Kenney 'Radio' (restyled dark plastic + steel handle), grille + LED on its face
    pending.push(model('ShNRjTDU3i', { width: 0.12, style: 'speaker', seed: 5 }).then((m) => {
      sb.add(m);
      const s = m.userData.size;                          // ~0.12 x 0.08 x 0.04 m
      const face = new THREE.Mesh(new THREE.CircleGeometry(s.y * 0.32, 48), new THREE.MeshStandardMaterial({ map: grille, roughness: 0.7 }));
      face.position.set(-s.x * 0.18, s.y * 0.42, s.z / 2 + 0.0015); sb.add(face);
      this.sbLed.position.set(s.x * 0.28, s.y * 0.62, s.z / 2 + 0.0015);
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(s.x * 0.22, 0.004), emissiveBasic('#ffb627', 0.9));
      strip.position.set(s.x * 0.28, s.y * 0.3, s.z / 2 + 0.0015); strip.userData.bloom = true; sb.add(strip);
      this.soundboxSize = s;
    }));
    this.sbLed = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 12, 8), emissiveBasic('#ffb627', 3));
    this.sbLed.userData.bloom = true; sb.add(this.sbLed);
    sb.position.set(this.anchors.soundbox[0], 1.0, this.anchors.soundbox[2]); sb.rotation.y = -0.55;
    G.add(sb); this.soundbox = sb;
    // S10: sound rings from the soundbox when the payment lands (opts.soundAt)
    this.soundAt = o.soundAt;
    this.sbRings = [0, 1, 2].map(() => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 64), new THREE.MeshBasicMaterial({ color: GOLD.clone().multiplyScalar(3.4), transparent: true, opacity: 0, depthWrite: false }));
      r.userData.bloom = true; r.userData.noDepth = true; sb.add(r); return r;
    });
    // S9: the soundbox's own little antenna on the awning (CC0 Quaternius 'Roof Antenna')
    // the soundbox's own small tower: a short mast on the counter right beside it
    this.anchors.antenna = [0.34, 1.53, -0.3];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.32, 10), M.steelDark); pole.position.set(0.34, 1.16, -0.3); G.add(pole);
    pending.push(model('Fbdg52kqJ6', { height: 0.2, style: 'tower' }).then((m) => { m.position.set(0.34, 1.32, -0.3); G.add(m); }));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 8), emissiveBasic('#ffb627', 2.5)); tip.position.set(0.34, 1.53, -0.3); tip.userData.bloom = true; G.add(tip);

    // ---------------- banana bunch (hanging, left) ----------------
    const bunch = new THREE.Group();
    const banMat = new THREE.MeshStandardMaterial({ color: 0xd8b02a, roughness: 0.55 });
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.42, 10), new THREE.MeshStandardMaterial({ color: 0x5c4a22, roughness: 0.9 }));
    bunch.add(stalk);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, yy = -0.16 + (i / 26) * 0.3;
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, -0.02, 0), new THREE.Vector3(0.11, 0.06, 0));
      const b = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.013, 8), banMat);
      b.position.y = yy; b.rotation.y = a; b.rotation.z = 0.5; b.castShadow = true;
      bunch.add(b);
    }
    bunch.position.set(-0.62, 1.72, -0.45); G.add(bunch);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.4, 6), M.black); string.position.set(-0.62, 2.08, -0.45); G.add(string);

    // ---------------- awning + posts ----------------
    const tarp = new THREE.PlaneGeometry(2.8, 2.2, 40, 30);
    const tp = tarp.attributes.position;
    for (let i = 0; i < tp.count; i++) tp.setZ(i, 0.04 * Math.sin(tp.getX(i) * 5) + 0.03 * Math.sin(tp.getY(i) * 7 + 1));
    tarp.computeVertexNormals();
    const tarpMesh = new THREE.Mesh(tarp, new THREE.MeshStandardMaterial({ color: 0x1f3f8f, roughness: 0.6, side: THREE.DoubleSide }));
    tarpMesh.rotation.x = -Math.PI / 2 + 0.16; tarpMesh.position.set(0, 2.38, -0.35); tarpMesh.receiveShadow = true; G.add(tarpMesh);
    for (const x of [-1.12, 1.12]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.4, 16), M.steelDark);
      post.position.set(x, 1.2, 0.05); post.castShadow = true; G.add(post);
    }

    // ---------------- the bulb: key light ----------------
    const [bx, by, bz] = this.anchors.bulb;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 2.38 - by, 6), M.black);
    cord.position.set(bx, (2.38 + by) / 2 + 0.05, bz); G.add(cord);
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.05, 16), M.black); holder.position.set(bx, by + 0.065, bz); G.add(holder);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 32, 24), emissiveBasic('#ffd6a0', 7));
    bulb.position.set(bx, by, bz); bulb.userData.bloom = true;
    bulb.userData.bloomMat = emissiveBasic('#ffb066', 2.2);
    G.add(bulb);
    const bulbLight = new THREE.PointLight(WARM, 0.85, 0, 2); bulbLight.position.set(bx, by, bz); G.add(bulbLight);
    const spot = new THREE.SpotLight(WARM, 1.9, 0, 1.15, 0.85, 2);
    spot.position.set(bx, by - 0.01, bz); spot.target.position.set(bx, 0.9, bz + 0.25);
    spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.radius = 4; spot.shadow.camera.near = 0.05; spot.shadow.camera.far = 6;
    G.add(spot, spot.target);
    // navy night fill + cool street rim
    G.add(new THREE.HemisphereLight(0x2a3d7a, 0x05070c, 0.14));
    const rim = new THREE.DirectionalLight(0x7f9cff, 0.7); rim.position.set(-3, 3, -4); G.add(rim);

    // (far street: rig-v2/world/city.js — CC0 buildings, street lights, palms)

    // ---------------- steam (tumbler + urn): billboards, pure fn of t ----------------
    this.steam = [];
    const smokeMat = () => new THREE.MeshBasicMaterial({ map: smokeTex(), color: 0xfff1e0, transparent: true, depthWrite: false, opacity: 0 });
    const addSteam = (origin, count, height, width, seed) => {
      const r = makeRng(seed);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), smokeMat());
        m.userData.noDepth = true; m.renderOrder = 5;
        G.add(m);
        this.steam.push({ m, o: origin, ph: r.next(), per: r.range(2.6, 3.6), h: height, w: width, sw: r.range(0.6, 1.4), seed: r.int(1, 999) });
      }
    };
    addSteam([tx, 1.115, tz], 24, 0.24, 0.09, 31);
    addSteam([this.anchors.urn[0], 1.5, this.anchors.urn[2]], 14, 0.55, 0.2, 32);

    // (the customer's phone + hand is its own module: rig-v2/world/phone.js)
    this.ready = Promise.all(pending);
  }

  update(t, ctx) {
    const q = ctx.camera.quaternion;
    // soundbox: rings + LED flash when the payment lands
    const sbS = this.soundboxSize ? this.soundboxSize.y : 0.08;
    this.sbRings.forEach((r, i) => {
      const u = (t - (this.soundAt || 1e9) - i * 0.22) / 1.1;
      r.visible = u >= 0 && u <= 1;
      r.position.set(-0.02, sbS * 0.45, 0.03);
      r.scale.setScalar(0.04 + 0.24 * Math.pow(clamp01(u), 0.7));
      r.material.opacity = Math.pow(1 - clamp01(u), 1.1);
    });
    const led = this.soundAt != null && t >= this.soundAt ? 3 + 6 * Math.max(0, Math.sin((t - this.soundAt) * 12)) * Math.exp(-(t - this.soundAt)) : 3;
    this.sbLed.material.color.copy(GOLD).multiplyScalar(led);
    // the journey happens inside a frozen instant: ambient motion (steam) holds
    // still between the L2 freeze and the clock stopping (ctx.worldTime)
    t = ctx.worldTime ? ctx.worldTime(t) : t;
    for (const s of this.steam) {
      const u = ((t / s.per + s.ph) % 1 + 1) % 1;
      const k = s.seed;
      const y = s.o[1] + u * s.h;
      const x = s.o[0] + s.w * 0.35 * noise1(t * 0.5 + k, 1) * u + 0.04 * Math.sin(u * 6 + k) * u;
      const z = s.o[2] + s.w * 0.25 * noise1(t * 0.45 + k, 2) * u;
      s.m.position.set(x, y, z);
      s.m.quaternion.copy(q);
      s.m.rotateZ(k + u * s.sw * 2);
      const sc = s.w * (0.35 + 1.4 * u);
      s.m.scale.set(sc, sc * 1.3, 1);
      s.m.material.opacity = 0.9 * Math.pow(1 - u, 1.3) * clamp01(u * 7);
    }
  }
}
