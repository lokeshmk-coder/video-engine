/*
 * S6 — NPCI CENTRAL SWITCH. A huge glowing hub: a light column with turning
 * rings and platforms; ~160 gold streams pour in from every direction with
 * light pulses racing along them; in front, the UPI ID DIRECTORY — a tall dark
 * screen whose rows scroll fast, decelerate and lock on
 * "murugan.tea@bank -> SHOP'S BANK". All IDs are fictional; no logos.
 *
 * Local frame: hub axis = local y; the directory faces +z at anchors.panel.
 * opts: { scrollStart, lockAt }   (absolute s; config derives them from beats)
 */
import * as THREE from 'three';
import { Module, materials, canvasTex, glowTex, emissiveBasic, signPlane, GOLD } from './kit.js';
import { makeRng, clamp01, easeOut, prog } from '../core/util.js';
import { model } from './models.js';

const STREAMS = 160, PULSES_PER = 4, LUT = 96;
const ROWS = 48, ROW_H = 0.56, PANEL_W = 7.4, PANEL_H = 12.4;
const FIRST = ['anita', 'ravi', 'kavya', 'arjun', 'meena', 'suresh', 'divya', 'karthik', 'priya', 'vijay', 'lakshmi', 'sanjay', 'deepa', 'mohan', 'nisha', 'ganesh', 'revathi', 'arun', 'farida', 'joseph', 'selvi', 'imran', 'geetha', 'balu'];
const SECOND = ['k', 'r', 'shop', 'sweets', 'stores', 'medicals', 'auto', 'tailor', 'flowers', 'mobiles', 'bakery', 'm', 's', 'tiffin', 'fruits'];

export class NpciSwitch extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'npciSwitch');
    this.cull = o.cull || 700;
    const M = materials(ctx), G = this.group, rng = makeRng(606);
    this.scrollStart = o.scrollStart; this.lockAt = o.lockAt;
    this.anchors = { panel: [0, 8, 24], core: [0, 8, 0] };
    const gold = (m) => GOLD.clone().multiplyScalar(m);

    // ---------------- core column + rings + platforms ----------------
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 120, 48, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color('#4f74d8').multiplyScalar(1.1) }));
    col.position.y = 15; col.userData.bloom = true; col.userData.bloomMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#7fa2ff').multiplyScalar(0.6) });
    G.add(col);
    const colHalo = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 120, 48, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color('#3d63c9').multiplyScalar(0.25), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    colHalo.position.y = 15; colHalo.userData.bloom = true; colHalo.userData.noDepth = true; G.add(colHalo);
    this.rings = [];
    for (let i = 0; i < 7; i++) {
      const R = 4 + i * 2.1;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07 + 0.02 * (i % 3), 10, 160), new THREE.MeshBasicMaterial({ color: i % 2 ? gold(1.3) : new THREE.Color('#6f93ff').multiplyScalar(1.1) }));
      ring.userData.bloom = true; ring.userData.bloomMat = new THREE.MeshBasicMaterial({ color: i % 2 ? gold(0.5) : new THREE.Color('#6f93ff').multiplyScalar(0.4) });
      ring.position.y = -1 + i * 3.2; ring.rotation.x = Math.PI / 2 + rng.range(-0.12, 0.12);
      G.add(ring);
      this.rings.push({ m: ring, sp: rng.range(0.08, 0.25) * (i % 2 ? 1 : -1), tilt: rng.range(-0.1, 0.1) });
    }
    const plat = (y, R, flip) => {
      const g = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.92, 1.4, 96), M.navyMetal);
      g.add(disc);
      const edge = new THREE.Mesh(new THREE.TorusGeometry(R, 0.09, 8, 192), new THREE.MeshBasicMaterial({ color: new THREE.Color('#7fa2ff').multiplyScalar(1.4) }));
      edge.rotation.x = Math.PI / 2; edge.position.y = flip ? -0.7 : 0.7; edge.userData.bloom = true; g.add(edge);
      for (let k = 0; k < 24; k++) {          // radial light ribs
        const a = (k / 24) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(R - 3, 0.08, 0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5b7fe0').multiplyScalar(k % 3 === 0 ? 0.9 : 0.3) }));
        rib.position.set(Math.cos(a) * (R / 2 + 1.5), flip ? -0.72 : 0.72, Math.sin(a) * (R / 2 + 1.5)); rib.rotation.y = -a;
        rib.userData.bloom = true; g.add(rib);
      }
      g.position.y = y; G.add(g);
    };
    plat(-4, 21, false); plat(25, 13, true);
    // CC0 structure (Quaternius 'Scifi Pod' pillars + 'Scifi Container' machine blocks), navy/gold restyle
    const jobs = [];
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + 0.31;
      if (Math.cos(a - Math.PI / 2) > 0.85) continue;       // keep the directory's line of sight clear
      jobs.push(model('hedSWVZx9E', { height: 16, style: 'scifi', seed: k }).then((m) => { m.position.set(Math.cos(a) * 17.5, -3.3, Math.sin(a) * 17.5); m.rotation.y = -a; G.add(m); }));
    }
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      if (Math.cos(a - Math.PI / 2) > 0.8) continue;
      jobs.push(model('22FBVK7m9c', { width: 4.2, style: 'scifi', seed: 20 + k }).then((m) => { m.position.set(Math.cos(a) * 9.5, -3.3, Math.sin(a) * 9.5); m.rotation.y = -a + Math.PI / 2; G.add(m); }));
    }
    this.ready = Promise.all(jobs);
    G.add(new THREE.PointLight(0x7f9cff, 120, 0, 2).translateY(10));
    G.add(new THREE.HemisphereLight(0x3a5bc0, 0x05070c, 0.6));

    // ---------------- streams + pulses ----------------
    this.luts = [];
    const tubeMat = new THREE.MeshBasicMaterial({ color: gold(0.32) });
    const tubeBloom = new THREE.MeshBasicMaterial({ color: gold(0.12) });
    // o.avoid: [{ p: [x,y,z] (world), r }] — no stream may pass through these (e.g. the app-bank hall)
    const avoid = (o.avoid || []).map((v) => ({ p: new THREE.Vector3().fromArray(v.p).sub(this.group.position), r: v.r }));
    for (let i = 0, made = 0; made < STREAMS && i < STREAMS * 6; i++) {
      let d = rng.onSphere();
      if (d[2] > 0.55 && Math.abs(d[0]) < 0.35) d = [d[0] + 0.6 * Math.sign(d[0] || 1), d[1], d[2] * 0.4];   // keep the camera lane in front clear
      const len = Math.hypot(...d); d = d.map((x) => x / len);
      const R = rng.range(70, 210);
      const a = new THREE.Vector3(d[0] * R, d[1] * R * 0.7 + 8, d[2] * R);
      const ang = Math.atan2(d[2], d[0]) + rng.range(-0.4, 0.4);
      const b = new THREE.Vector3(Math.cos(ang) * 1.6, rng.range(-1, 22), Math.sin(ang) * 1.6);
      const mid = a.clone().lerp(b, 0.5);
      mid.y = mid.y * 0.4 + 4; mid.x += rng.range(-25, 25); mid.z += rng.range(-25, 25);
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      if (avoid.length && curve.getSpacedPoints(48).some((p) => avoid.some((v) => p.distanceTo(v.p) < v.r))) continue;
      made++;
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, rng.range(0.035, 0.08), 5, false), tubeMat);
      tube.userData.bloom = true; tube.userData.bloomMat = tubeBloom;
      G.add(tube);
      const pts = curve.getSpacedPoints(LUT - 1);
      this.luts.push({ pts, v: rng.range(0.22, 0.42), ph: rng.next() });
    }
    const pulseGeo = new THREE.CapsuleGeometry(0.16, 2.2, 4, 10);
    pulseGeo.rotateX(Math.PI / 2);   // long axis along +z (lookAt aligns it with travel)
    this.pulses = new THREE.InstancedMesh(pulseGeo, new THREE.MeshBasicMaterial({ color: gold(7) }), STREAMS * PULSES_PER);
    this.pulses.userData.bloom = true; this.pulses.frustumCulled = false;
    G.add(this.pulses);
    this._m = new THREE.Object3D();

    // ---------------- motes ----------------
    const mg = new THREE.BufferGeometry(), N = 2200, mp = new Float32Array(N * 3);
    this.moteSeed = [];
    for (let i = 0; i < N; i++) { const r = Math.sqrt(rng.next()) * 60 + 3, a = rng.range(0, 6.283); this.moteSeed.push([Math.cos(a) * r, rng.range(-20, 50), Math.sin(a) * r, rng.range(0.4, 1.4)]); }
    mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
    this.motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: glowTex(), size: 0.35, color: gold(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.motes.userData.bloom = true; this.motes.userData.noDepth = true; this.motes.frustumCulled = false;
    G.add(this.motes);

    // ---------------- the directory ----------------
    const panel = new THREE.Group();
    panel.position.fromArray(this.anchors.panel);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(PANEL_W + 0.6, PANEL_H + 0.6, 0.3), new THREE.MeshStandardMaterial({ color: 0x0b1530, emissive: 0x0b1530, emissiveIntensity: 0.35, metalness: 0.3, roughness: 0.22, envMapIntensity: 0.4 }));
    slab.position.z = -0.16; panel.add(slab);
    const frameMat = new THREE.MeshBasicMaterial({ color: gold(2.6) });
    for (const [w, h, x, y] of [[PANEL_W + 0.6, 0.06, 0, (PANEL_H + 0.6) / 2], [PANEL_W + 0.6, 0.06, 0, -(PANEL_H + 0.6) / 2], [0.06, PANEL_H + 0.6, (PANEL_W + 0.6) / 2, 0], [0.06, PANEL_H + 0.6, -(PANEL_W + 0.6) / 2, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), frameMat); bar.position.set(x, y, 0.02); bar.userData.bloom = true; panel.add(bar);
    }
    const header = signPlane(PANEL_W, 0.9, 260, (g, w, h) => {
      g.fillStyle = 'rgba(255,182,39,0.14)'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffb627'; g.font = `700 ${Math.round(h * 0.52)}px "Barlow Condensed"`; g.textBaseline = 'middle';
      g.fillText('UPI ID DIRECTORY', 40, h / 2);
      g.textAlign = 'right'; g.fillStyle = 'rgba(214,224,240,0.7)'; g.fillText('BANK', w - 40, h / 2);
    });
    header.position.set(0, PANEL_H / 2 - 0.45, 0.02); panel.add(header);
    const title = signPlane(14, 1.7, 160, (g, w, h) => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${Math.round(h * 0.62)}px "Barlow Condensed"`;
      const tw = g.measureText('NPCI · CENTRAL SWITCH').width + h * 0.7;
      g.fillStyle = 'rgba(7,13,31,0.82)'; g.fillRect((w - tw) / 2, h * 0.08, tw, h * 0.84);    // dark plate: reads over the light column
      g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(h * 0.62)}px "Barlow Condensed"`;
      g.fillText('NPCI · CENTRAL SWITCH', w / 2, h / 2);
    });
    title.position.set(0, PANEL_H / 2 + 1.25, 0); title.userData.bloom = true;
    title.userData.bloomMat = new THREE.MeshBasicMaterial({ map: title.material.map, transparent: true, color: new THREE.Color(0.25, 0.22, 0.16) });
    panel.add(title);

    this.rowsTop = PANEL_H / 2 - 1.05;
    this.rowsBottom = -PANEL_H / 2 + 0.25;
    const ids = [];
    for (let i = 0; i < ROWS; i++) ids.push(`${rng.pick(FIRST)}${rng.next() < 0.6 ? '.' + rng.pick(SECOND) : rng.int(1, 99)}@bank`);
    this.target = 17;
    ids[this.target] = 'murugan.tea@bank';
    const rowTex = (id, bank, hot) => canvasTex(2048, 150, (g, w, h) => {
      g.textBaseline = 'middle';
      g.font = '700 86px "JetBrains Mono"';
      g.fillStyle = hot ? '#ffb627' : 'rgba(214,226,246,0.82)';
      g.fillText(id, 40, h / 2 + 4);
      g.font = '700 84px "Barlow Condensed"'; g.textAlign = 'right';
      g.fillStyle = hot ? '#ffb627' : 'rgba(150,170,210,0.55)';
      g.fillText(bank, w - 40, h / 2 + 4);
    }, { aniso: ctx.maxAniso });
    this.rows = [];
    for (let i = 0; i < ROWS; i++) {
      const bank = `→ BANK ${String(rng.int(1, 40)).padStart(2, '0')}`;
      const mat = new THREE.MeshBasicMaterial({ map: rowTex(ids[i], i === this.target ? '' : bank, false), transparent: true, depthWrite: false });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W - 0.3, (PANEL_W - 0.3) * 150 / 2048), mat);
      mesh.userData.bloom = true;
      mesh.userData.bloomMat = new THREE.MeshBasicMaterial({ map: mat.map, transparent: true, color: new THREE.Color(0.12, 0.12, 0.14) });
      mesh.position.z = 0.03;
      panel.add(mesh);
      this.rows.push(mesh);
    }
    this.hotMap = rowTex('murugan.tea@bank', "→ SHOP'S BANK", true);
    this.coldMap = this.rows[this.target].material.map;
    // lock-on bracket
    this.bracket = new THREE.Group();
    const bm = new THREE.MeshBasicMaterial({ color: gold(1.8), transparent: true });
    const bw = PANEL_W - 0.1, bh = ROW_H + 0.12;
    for (const [w, h, x, y] of [[bw, 0.05, 0, bh / 2], [bw, 0.05, 0, -bh / 2], [0.05, bh, bw / 2, 0], [0.05, bh, -bw / 2, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), bm); bar.position.set(x, y, 0.05); bar.userData.bloom = true; this.bracket.add(bar);
    }
    this.hotFill = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ color: 0x070d1f, transparent: true, opacity: 0, depthWrite: false }));
    this.hotFill.position.z = 0.015; this.bracket.add(this.hotFill);
    this.bracketMat = bm;
    panel.add(this.bracket);
    this.panel = panel;
    G.add(panel);
  }

  /** directory scroll position (rows) — fast, decelerating, exactly on target at lockAt */
  scroll(t) {
    const D = 300;   // rows travelled during the search
    const u = prog(t, this.scrollStart, this.lockAt);
    const e = 1 - Math.pow(1 - u, 4);
    return this.target - D * (1 - e) + (t < this.scrollStart ? -(this.scrollStart - t) * 0.6 : 0);
  }

  update(t) {
    // rings + pulses + motes
    for (const r of this.rings) r.m.rotation.z = t * r.sp;
    let n = 0;
    const m = this._m, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const s of this.luts) {
      for (let k = 0; k < PULSES_PER; k++) {
        const u = ((t * s.v + s.ph + k / PULSES_PER) % 1 + 1) % 1;
        const f = u * (LUT - 1), i = Math.min(LUT - 2, Math.floor(f));
        a.copy(s.pts[i]).lerp(s.pts[i + 1], f - i);
        b.copy(s.pts[i + 1]);
        m.position.copy(a); m.lookAt(b);
        const sc = 0.55 + 0.9 * Math.sin(Math.PI * u);
        m.scale.set(sc, sc, sc);
        m.updateMatrix();
        this.pulses.setMatrixAt(n++, m.matrix);
      }
    }
    this.pulses.instanceMatrix.needsUpdate = true;
    const mp = this.motes.geometry.attributes.position;
    this.moteSeed.forEach((s, i) => {
      const y = ((s[1] + t * 1.6 * s[3] + 20) % 70) - 20;
      mp.setXYZ(i, s[0] + Math.sin(t * 0.3 + i) * 0.4, y, s[2] + Math.cos(t * 0.27 + i) * 0.4);
    });
    mp.needsUpdate = true;

    // directory rows
    const pos = this.scroll(t);
    const span = this.rowsTop - this.rowsBottom;
    const locked = t >= this.lockAt;
    for (let i = 0; i < ROWS; i++) {
      let d = ((pos - i) % ROWS + ROWS) % ROWS;      // rows below the centre line
      if (d > ROWS / 2) d -= ROWS;
      const y = 0 + d * ROW_H;                         // centre line = y 0 (panel local)
      const row = this.rows[i];
      row.position.y = -y + 0.0;
      const vis = row.position.y < this.rowsTop && row.position.y > this.rowsBottom;
      row.visible = vis;
      const edge = Math.min(clamp01((this.rowsTop - row.position.y) / 1.2), clamp01((row.position.y - this.rowsBottom) / 1.2));
      const near = Math.abs(d) < 1.6 && i !== this.target ? 0.0 : 0.45;   // rows the found row lifts over fade out
      const dim = locked && i !== this.target ? near + (1 - near) * (1 - clamp01((t - this.lockAt) / 0.4)) : 1;
      row.material.opacity = edge * dim;
    }
    const tr = this.rows[this.target];
    tr.material.map = locked ? this.hotMap : this.coldMap;
    tr.userData.bloomMat.map = tr.material.map;
    tr.userData.bloomMat.color.setScalar(locked ? 0.45 : 0.12);
    const lp = clamp01((t - this.lockAt) / 0.28);
    this.bracket.visible = t >= this.lockAt - 0.05;
    // the found row lifts out of the list toward the camera and grows
    const pop = easeOut(clamp01((t - this.lockAt) / 0.35));
    const grow = 1 + 0.75 * pop;
    tr.scale.setScalar(locked ? grow : 1);
    tr.position.z = 0.03 + (locked ? 1.4 * pop : 0);
    tr.renderOrder = 3;
    this.bracket.position.set(0, 0, 1.4 * pop);
    const sc = 1 + 0.35 * (1 - easeOut(lp));
    this.bracket.scale.set(grow * (1 + 0.08 * (1 - easeOut(lp))), grow * sc, 1);
    this.bracketMat.opacity = easeOut(lp);
    this.hotFill.material.opacity = 0.88 * easeOut(lp);
    this.hotFill.renderOrder = 2;
  }
}
