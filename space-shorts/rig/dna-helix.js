/*
 * DNA HELIX with a highlighted gene that breaks (Leftovers #3, Shot 2).
 *
 * A vertical double helix (axis = +y). Base-pair rungs along it; a run of
 * rungs is the highlighted GENE (accent). On `breakAt` chunks of that gene
 * (groups of consecutive rungs, seeded) flicker and drop out — drifting
 * away and fading — leaving visible GAPS while the backbones stay: the gene
 * is still there, just missing pieces (it is never shown disappearing).
 *
 * Same body contract as every rig body: constructor(scene, opts) -> .group,
 * .ready, .tw, get position(), update(t). Pure function of t; seeded jitter.
 *
 * DOM (frame layer): a projected gene label (text swaps to `brokenLabel` on
 * breakAt) and an optional pathway strip ("glucose → … → vitamin C") whose
 * last arrow gets an accent ✕ on breakAt. Label clamped to the safe area.
 *
 * opts: { id, kind:'dnaHelix', series, seed, start, end,
 *         length: 220, radius: 6, rise: 3.4, perTurn: 10,
 *         gene: [y0, y1], geneAt, breakAt, dropFrac: 0.45,
 *         label: 'GULO', brokenLabel: 'GULO — broken', labelDx,
 *         pathway: { at, steps: ['glucose', '…', 'vitamin C'], top: 300 } }
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);

  class DnaHelix {
    constructor(scene, o) {
      this.o = o;
      const S = SR.Series[o.series || 'leftovers'];
      const P = S.palette;
      const ACC = new THREE.Color(P.accent);
      const rng = SR.makeRng(o.seed || 3);
      const L = o.length || 220, R = o.radius || 6, rise = o.rise || 3.4, perTurn = o.perTurn || 10;
      const gene = o.gene || [140, 172];
      this.group = new THREE.Group();
      this.group.position.fromArray(o.position || [0, 0, 0]);
      scene.add(this.group);
      this.tw = {};
      const G = this.group;

      G.add(new THREE.AmbientLight(0xffffff, 0.35));
      const key = new THREE.DirectionalLight(0xffffff, 0.8); key.position.set(30, 40, 50); G.add(key);
      const rim = new THREE.DirectionalLight(0x88aaff, 0.35); rim.position.set(-40, -10, -30); G.add(rim);

      // backbones
      const strand = (phase) => {
        const pts = [];
        for (let y = 0; y <= L; y += 0.8) {
          const a = (y / rise) * (2 * Math.PI / perTurn) + phase;
          pts.push(new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R));
        }
        return new THREE.CatmullRomCurve3(pts);
      };
      const bbMat = new THREE.MeshStandardMaterial({ color: 0xcfd6e6, roughness: 0.45, metalness: 0.1 });
      [0, Math.PI * 0.8].forEach((ph) => G.add(new THREE.Mesh(new THREE.TubeGeometry(strand(ph), 900, 0.55, 10, false), bbMat)));

      // rungs: two half-cylinders per base pair (two colours = the pair)
      const baseCols = [0x6f8fd8, 0x8f76d1, 0x5aa6b8, 0x7a86c8];
      const geneCols = [ACC.getHex(), 0xffa36b];
      this.rungs = [];
      const up = new THREE.Vector3(0, 1, 0);
      let idx = 0;
      for (let y = 1.5; y < L - 1; y += rise, idx++) {
        const a = (y / rise) * (2 * Math.PI / perTurn);
        const p1 = new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R);
        const p2 = new THREE.Vector3(Math.cos(a + Math.PI * 0.8) * R, y, Math.sin(a + Math.PI * 0.8) * R);
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        const inGene = y >= gene[0] && y <= gene[1];
        const halves = [[p1, mid], [mid, p2]].map(([s, e], h) => {
          const len = s.distanceTo(e);
          const col = inGene ? geneCols[h] : baseCols[(idx * 2 + h) % baseCols.length];
          const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, emissive: inGene ? new THREE.Color(col) : new THREE.Color(0), emissiveIntensity: inGene ? 0 : 0, transparent: true });
          const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, len, 10), mat);
          m.position.copy(s.clone().add(e).multiplyScalar(0.5));
          m.quaternion.setFromUnitVectors(up, e.clone().sub(s).normalize());
          G.add(m);
          return { m, mat, base: m.position.clone(), q: m.quaternion.clone() };
        });
        this.rungs.push({ y, inGene, halves, drop: false, dir: new THREE.Vector3(Math.cos(a + 0.4 * Math.PI), rng.range(-0.3, 0.3), Math.sin(a + 0.4 * Math.PI)), spin: rng.range(-2, 2), delay: 0 });
      }
      // choose dropped chunks inside the gene: groups of 2-3 consecutive rungs
      const geneR = this.rungs.filter((r) => r.inGene);
      const want = Math.round(geneR.length * (o.dropFrac || 0.45));
      let dropped = 0, guard = 0;
      while (dropped < want && guard++ < 200) {
        const i0 = rng.int(1, Math.max(1, geneR.length - 3));
        const n = rng.int(2, 3);
        for (let k = i0; k < Math.min(geneR.length - 1, i0 + n); k++) if (!geneR[k].drop) { geneR[k].drop = true; geneR[k].delay = rng.range(0, 0.35); dropped++; }
      }
      this.geneMid = new THREE.Vector3(0, (gene[0] + gene[1]) / 2, 0);
      this.geneSpan = gene;

      // ---- DOM: projected label + pathway strip ----
      const ui = document.getElementById('ui');
      this.layer = SR.Series.frameLayer(ui, 12);
      this.layer.style.display = 'none';
      this.label = document.createElement('div');
      Object.assign(this.label.style, {
        position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', opacity: '0',
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: '64px', color: P.accent,
        textShadow: '0 0 12px rgba(0,0,0,0.95), 0 4px 16px rgba(0,0,0,0.9)', letterSpacing: '2px',
      });
      this.labelMain = document.createElement('span'); this.labelMain.textContent = o.label || 'GULO';
      this.labelBroken = document.createElement('span'); this.labelBroken.textContent = (o.brokenLabel || 'GULO — broken').replace(o.label || 'GULO', '');
      Object.assign(this.labelBroken.style, { color: P.white, fontSize: '48px', opacity: '0' });
      this.label.appendChild(this.labelMain); this.label.appendChild(this.labelBroken);
      this.layer.appendChild(this.label);

      this.pathway = null;
      if (o.pathway) {
        const pw = document.createElement('div');
        Object.assign(pw.style, {
          position: 'absolute', left: '70px', right: '70px', top: (o.pathway.top || 300) + 'px',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', opacity: '0',
          margin: '0 auto', width: 'fit-content', padding: '12px 28px', borderRadius: '999px', background: 'rgba(11,15,20,0.78)',
          fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: '40px', color: P.white,
          textShadow: '0 0 10px rgba(0,0,0,0.95)',
        });
        const steps = o.pathway.steps || ['glucose', '…', 'vitamin C'];
        this.lastArrow = null;
        steps.forEach((s, i) => {
          if (i > 0) {
            const ar = document.createElement('span');
            ar.textContent = '→';
            Object.assign(ar.style, { position: 'relative', color: P.dim });
            pw.appendChild(ar);
            if (i === steps.length - 1) this.lastArrow = ar;
          }
          const sp = document.createElement('span');
          sp.textContent = s;
          if (i === steps.length - 1) { sp.style.color = P.white; this.lastStep = sp; }
          pw.appendChild(sp);
        });
        this.cross = document.createElement('span');
        this.cross.textContent = '✕';
        Object.assign(this.cross.style, { position: 'absolute', left: '50%', top: '50%', fontSize: '56px', lineHeight: '1', color: P.accent, opacity: '0', transform: 'translate(-50%, -50%) scale(0.4)' });
        this.lastArrow.appendChild(this.cross);
        this.layer.appendChild(pw);
        this.pathway = pw;
      }

      this.ready = Promise.resolve();
      this._v = new THREE.Vector3();
    }

    get position() { return this.group.position; }

    update(t) {
      const o = this.o;
      const on = t >= o.start && t <= o.end;
      this.group.visible = on;
      this.layer.style.display = on ? 'block' : 'none';
      if (!on) return;

      // gene highlight glow ramps in on geneAt; break on breakAt
      const glow = smooth((t - o.geneAt) / 0.5);
      for (const r of this.rungs) {
        for (const h of r.halves) {
          if (r.inGene) h.mat.emissiveIntensity = 0.55 * glow;
          if (!r.drop) { h.m.visible = true; h.mat.opacity = 1; h.m.position.copy(h.base); h.m.quaternion.copy(h.q); continue; }
          const lt = t - o.breakAt - r.delay;
          if (lt < 0) { h.m.visible = true; h.mat.opacity = 1; h.m.position.copy(h.base); h.m.quaternion.copy(h.q); continue; }
          // flicker (0..0.35 s), then drift out + fade (0.35..1.3 s)
          const flick = lt < 0.35 ? (Math.floor(lt * 20) % 2 === 0 ? 0.25 : 1) : 1;
          const go = easeOut((lt - 0.35) / 0.95);
          h.mat.opacity = Math.max(0, flick * (1 - go));
          h.m.visible = h.mat.opacity > 0.01;
          h.m.position.copy(h.base).addScaledVector(r.dir, 9 * go);
          h.m.quaternion.copy(h.q);
          h.m.rotateZ(r.spin * go);
        }
      }

      // projected label beside the gene's middle
      const cam = global.__rig && global.__rig.camera;
      const la = clamp01((t - o.geneAt) / 0.3);
      this.label.style.opacity = String(la);
      if (cam && la > 0) {
        this.group.updateMatrixWorld(true); cam.updateMatrixWorld(true);
        const v = this._v.copy(this.geneMid);
        this.group.localToWorld(v); v.project(cam);
        const w = this.label.offsetWidth || 300, hh = this.label.offsetHeight || 70;
        let x = (v.x + 1) / 2 * 1080 + (o.labelDx != null ? o.labelDx : 150), y = (1 - v.y) / 2 * 1920 - hh / 2;
        x = Math.max(60, Math.min(880 - w, x)); y = Math.max(240, Math.min(1290 - hh, y));
        this.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
      const br = clamp01((t - o.breakAt - 0.3) / 0.3);
      this.labelBroken.style.opacity = String(br);

      if (this.pathway) {
        const pa = clamp01((t - o.pathway.at) / 0.3);
        this.pathway.style.opacity = String(pa);
        const c = easeOut((t - o.breakAt) / 0.3);
        this.cross.style.opacity = String(c);
        this.cross.style.transform = `translate(-50%, -50%) scale(${(0.4 + 0.6 * c).toFixed(3)})`;
        this.lastStep.style.opacity = String(1 - 0.55 * c);
      }
    }
  }

  SR.DnaHelix = DnaHelix;
})(window);
