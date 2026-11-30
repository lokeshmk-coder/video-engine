/*
 * MIDDLE EAR cutaway (Leftovers #4, Shot 2) — 3D.
 * Ear canal -> eardrum -> HAMMER -> ANVIL -> STIRRUP -> cochlea, laid out
 * left -> right along +x. Hammer + anvil in the series accent from the start
 * (they are the story); the stirrup is neutral bone. On each `pulses[]` time
 * a glowing pulse travels eardrum -> hammer -> anvil -> stirrup -> cochlea and
 * each bone nudges as it passes: the chain CARRIES vibration inward (it does
 * not make or hear sound). Labels pop on their spoken names (projected DOM,
 * clamped to the safe area).
 *
 * Body contract: constructor(scene, opts) -> .group, .ready, .tw,
 * get position(), update(t). Pure function of t.
 *
 * opts: { id, kind:'middleEar', series, start, end, pulses: [t, ...],
 *         pulseDur: 1.4, labels: [{ text, at, part, dx, dy, color }] }
 *   part: 'eardrum' | 'hammer' | 'anvil' | 'stirrup' | 'cochlea' | 'canal'
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

  function glowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  class MiddleEar {
    constructor(scene, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      const ACC = new THREE.Color(P.accent);
      this.group = new THREE.Group();
      this.group.position.fromArray(o.position || [0, 0, 0]);
      scene.add(this.group);
      this.tw = {};
      const G = this.group;
      G.add(new THREE.AmbientLight(0xffffff, 0.4));
      const key = new THREE.DirectionalLight(0xffffff, 0.75); key.position.set(10, 25, 30); G.add(key);
      const rim = new THREE.DirectionalLight(0x8fb0ff, 0.3); rim.position.set(-20, -5, -20); G.add(rim);

      const bone = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.55 });
      const accent = new THREE.MeshStandardMaterial({ color: ACC, roughness: 0.45, emissive: ACC, emissiveIntensity: 0.25 });
      const tissue = new THREE.MeshStandardMaterial({ color: 0xc98a7a, roughness: 0.7, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });

      // ear canal: open half-tube coming in from the left
      const canal = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 8, 40, 1, true, 0, Math.PI), tissue);
      canal.rotation.z = Math.PI / 2; canal.rotation.y = Math.PI; canal.position.set(-4.4, 0, 0);
      G.add(canal);
      // eardrum: thin shallow cone at x = 0
      this.drum = new THREE.Mesh(new THREE.ConeGeometry(2.3, 0.6, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2d6c8, roughness: 0.4, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
      this.drum.rotation.z = -Math.PI / 2; this.drum.position.set(0, 0, 0);
      G.add(this.drum);

      // HAMMER (malleus): handle on the eardrum + rounded head up-right
      this.hammer = new THREE.Group();
      const hHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.6, 16), accent); hHandle.position.set(0.25, -0.2, 0); hHandle.rotation.z = -0.25;
      const hNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.0, 16), accent); hNeck.position.set(0.6, 1.25, 0); hNeck.rotation.z = -0.5;
      const hHead = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 16), accent); hHead.position.set(1.0, 1.9, 0);
      [hHandle, hNeck, hHead].forEach((m) => this.hammer.add(m));
      G.add(this.hammer);
      // ANVIL (incus): body against the hammer head + long process down-right
      this.anvil = new THREE.Group();
      const aBody = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 16), accent); aBody.scale.set(1.1, 1.0, 0.9); aBody.position.set(2.1, 1.85, 0);
      const aShort = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.0, 12), accent); aShort.position.set(2.8, 2.25, 0); aShort.rotation.z = Math.PI / 2.4;
      const aLong = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.9, 12), accent); aLong.position.set(2.5, 0.85, 0); aLong.rotation.z = -0.35;
      [aBody, aShort, aLong].forEach((m) => this.anvil.add(m));
      G.add(this.anvil);
      // STIRRUP (stapes): arch + footplate, neutral bone
      this.stirrup = new THREE.Group();
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.13, 10, 32, Math.PI), bone); arch.rotation.z = -Math.PI / 2; arch.position.set(3.6, 0.15, 0);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), bone); head.position.set(2.9, 0.15, 0);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.7, 0.7), bone); foot.position.set(4.35, 0.15, 0);
      [arch, head, foot].forEach((m) => this.stirrup.add(m));
      G.add(this.stirrup);

      // cochlea: coiled tube + vestibule, to the right
      const coil = [];
      for (let k = 0; k <= 160; k++) {
        const u = k / 160, a = u * Math.PI * 2 * 2.6, r = 1.9 * (1 - u * 0.75);
        coil.push(new THREE.Vector3(7.2 + Math.cos(a) * r, 0.2 + Math.sin(a) * r, u * 1.2));
      }
      const cochMat = new THREE.MeshStandardMaterial({ color: 0xdcb7c4, roughness: 0.6 });
      G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 240, 0.5, 12, false), cochMat));
      const vest = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 16), cochMat); vest.position.set(5.2, 0.15, 0); vest.scale.set(1.0, 0.8, 0.8);
      G.add(vest);

      // pulse path + sprite
      this.path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4, 0, 0.4), new THREE.Vector3(0, 0, 0.5), new THREE.Vector3(0.35, -0.6, 0.6),
        new THREE.Vector3(1.0, 1.9, 0.9), new THREE.Vector3(2.1, 1.85, 0.9), new THREE.Vector3(2.6, 0.5, 0.6),
        new THREE.Vector3(3.6, 0.15, 0.6), new THREE.Vector3(4.4, 0.15, 0.6), new THREE.Vector3(5.2, 0.15, 0.6), new THREE.Vector3(7.2, 0.2, 0.9),
      ]);
      this.pulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xfff1d6, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.pulse.scale.set(1.8, 1.8, 1);
      G.add(this.pulse);
      // where each part is along the path (u) — used for the nudges
      this.partU = { eardrum: 0.12, hammer: 0.33, anvil: 0.5, stirrup: 0.7 };
      this.anchors = { canal: new THREE.Vector3(-7, 1.6, 0), eardrum: new THREE.Vector3(0, -1.9, 0), hammer: new THREE.Vector3(1.0, 2.6, 0), anvil: new THREE.Vector3(2.4, 2.6, 0), stirrup: new THREE.Vector3(3.8, -0.7, 0), cochlea: new THREE.Vector3(7.2, -1.8, 0) };

      // projected labels
      const ui = document.getElementById('ui');
      this.layer = SR.Series.frameLayer(ui, 12);
      this.labels = (o.labels || []).map((L) => {
        const el = document.createElement('div');
        el.textContent = L.text;
        Object.assign(el.style, {
          position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', opacity: '0',
          fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: (L.size || 44) + 'px',
          color: L.color || P.white, letterSpacing: '1px',
          textShadow: '0 0 12px rgba(0,0,0,0.95), 0 4px 16px rgba(0,0,0,0.9)',
        });
        this.layer.appendChild(el);
        return { L, el };
      });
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

      // active pulse (latest started, still running)
      const dur = o.pulseDur || 1.4;
      let u = -1;
      for (const p of o.pulses || []) if (t >= p && t <= p + dur) u = (t - p) / dur;
      this.pulse.visible = u >= 0;
      if (u >= 0) {
        this.path.getPointAt(smooth(u), this.pulse.position);
        this.pulse.material.opacity = Math.min(1, u * 8, (1 - u) * 6);
      }
      // nudges: each part moves a little inward (+x) as the pulse passes it
      const nudge = (pu) => (u < 0 ? 0 : Math.max(0, 1 - Math.abs(smooth(u) - pu) / 0.08)) * 0.22;
      this.drum.position.x = nudge(this.partU.eardrum);
      this.hammer.position.x = nudge(this.partU.hammer);
      this.anvil.position.x = nudge(this.partU.anvil);
      this.stirrup.position.x = nudge(this.partU.stirrup);

      const cam = global.__rig && global.__rig.camera;
      if (cam) {
        this.group.updateMatrixWorld(true); cam.updateMatrixWorld(true);
        for (const l of this.labels) {
          const L = l.L;
          const a = clamp01((t - L.at) / 0.25) * clamp01(((L.end != null ? L.end : o.end) - t) / 0.25);
          l.el.style.opacity = String(a);
          if (a <= 0) continue;
          const v = this._v.copy(this.anchors[L.part] || this.anchors.hammer);
          this.group.localToWorld(v); v.project(cam);
          const w = l.el.offsetWidth || 200, h = l.el.offsetHeight || 50;
          let x = (v.x + 1) / 2 * 1080 - w / 2 + (L.dx || 0), y = (1 - v.y) / 2 * 1920 - h / 2 + (L.dy || 0);
          x = Math.max(60, Math.min(880 - w, x)); y = Math.max(240, Math.min(1290 - h, y));
          const pop = 0.8 + 0.2 * smooth((t - L.at) / 0.25);
          l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${pop.toFixed(3)})`;
        }
      }
    }
  }

  SR.MiddleEar = MiddleEar;
})(window);
