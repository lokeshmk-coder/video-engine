/*
 * DOUBLE SHADOW — a self-contained Three.js scene in its own full-bleed
 * overlay: a figure standing on sand under two low suns, two directional
 * lights with real shadow maps, so two shadows fall naturally and fork
 * away from the feet. Built for config/two-suns.js (B5).
 *
 * The camera looks TOWARD the suns (both discs in the sky, figure
 * back-lit), so the two long shadows run toward the viewer and split into
 * a V. Where only one sun is blocked the ground is still lit by the other
 * (a half shadow); where both are blocked it is darkest — what two equal
 * suns actually do.
 *
 * SEPARATION: default 8° between the suns. For two Sun-like stars a
 * stable circumbinary orbit at ~1.41 AU needs the pair close (a_bin
 * ≲ 0.2 AU), so seen from the planet they never sit more than
 * ~atan(0.2 / 1.41) ≈ 8° apart. Wider looks more dramatic but isn't true.
 *
 * Built from primitives only: the figure is cylinders + spheres (r128 has
 * no CapsuleGeometry), rocks are low-poly dodecahedra, the sand is a seeded
 * canvas texture (SR.makeRng), the sky is a gradient shader with both sun
 * discs + glow drawn analytically from the same directions the lights use,
 * so discs, lights and shadows always agree. Daylight bloom per
 * PRODUCTION_STANDARDS.md: high threshold, only the discs cross it.
 *
 * Deterministic: camera, lights, everything is a pure function of t.
 *
 * opts:
 *   start, end, fade?(0.06)
 *   suns?: [{ az, el, color, intensity }]  degrees; az 0 = straight ahead
 *                        (default two suns 8° apart, 9° / 6.5° up, warm tints)
 *   sunRadius?(0.5)      disc angular radius, degrees (glow extends it)
 *   camera?: { dist, height, lookY, lookZ, az0, az1, push? }  orbit about the
 *                        figure from az0 to az1 (degrees) across [start,end]
 *   shadowMap?(2048)
 *   titles?: [{ at, text, color? }]
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, x) => a + (b - a) * x;
  const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
  const D2R = Math.PI / 180;
  const HEAD = '"Arial Black", Arial, "Segoe UI", sans-serif';

  // direction toward a sun at azimuth/elevation (az 0 = -z, the view axis)
  const sunDir = (az, el) => new THREE.Vector3(
    Math.sin(az * D2R) * Math.cos(el * D2R), Math.sin(el * D2R), -Math.cos(az * D2R) * Math.cos(el * D2R)
  );

  function sandTexture(seed) {
    const S = 512;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const x = cv.getContext('2d');
    const rng = SR.makeRng(seed);
    x.fillStyle = '#a8743f';
    x.fillRect(0, 0, S, S);
    // wind ripples: wavy bands
    for (let i = 0; i < 70; i++) {
      const y0 = rng.next() * S, amp = 4 + rng.next() * 6, ph = rng.next() * 6.28;
      x.strokeStyle = `rgba(${rng.next() < 0.5 ? '90,58,30' : '235,200,150'},${0.10 + rng.next() * 0.12})`;
      x.lineWidth = 2 + rng.next() * 3;
      x.beginPath();
      for (let px = 0; px <= S; px += 8) {
        const py = y0 + Math.sin(px / S * 6.28 * 2 + ph) * amp;
        if (px === 0) x.moveTo(px, py); else x.lineTo(px, py);
      }
      x.stroke();
    }
    // grain
    const img = x.getImageData(0, 0, S, S);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (rng.next() - 0.5) * 26;
      img.data[i] += n; img.data[i + 1] += n * 0.85; img.data[i + 2] += n * 0.7;
    }
    x.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(280, 280); // ~2.9 m per tile: fine grain near the camera
    tex.anisotropy = 4;
    return tex;
  }

  class DoubleShadow {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.06, sunRadius: 0.5, shadowMap: 2048, titles: [] }, opts);
      const o = this.opts;
      o.suns = o.suns || [
        { az: -4, el: 9, color: 0xffd2a0, intensity: 1.5 },
        { az: 4, el: 6.5, color: 0xffa86c, intensity: 1.35 },
      ];
      o.camera = Object.assign({ dist: 6.4, height: 3.3, lookY: 0.9, lookZ: -4, az0: -12, az1: 10, push: 0.06 }, o.camera);
      const R = (global.SR_CONFIG && global.SR_CONFIG.render) || { width: 1080, height: 1920 };
      const W = this.W = R.width, H = this.H = R.height;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%',
        opacity: '0', zIndex: '9', pointerEvents: 'none', background: '#000', overflow: 'hidden',
      });
      mountEl.appendChild(this.root);

      const renderer = this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1);
      renderer.setSize(W, H, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.82;
      Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
      this.root.appendChild(renderer.domElement);

      const scene = this.scene = new THREE.Scene();
      const camera = this.camera = new THREE.PerspectiveCamera(58, W / H, 0.1, 2000);
      const horizonCol = new THREE.Color(0xd9894a);
      scene.fog = new THREE.Fog(0xb8784a, 60, 420);

      this.composer = new THREE.EffectComposer(renderer);
      this.composer.setSize(W, H);
      this.composer.addPass(new THREE.RenderPass(scene, camera));
      this.composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(W, H), 0.4, 0.35, 0.92));

      // ---- sky: gradient + both suns, analytically ----
      const dirs = o.suns.map((s) => sunDir(s.az, s.el));
      const cols = o.suns.map((s) => new THREE.Color(s.color));
      this.skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: {
          uD0: { value: dirs[0] }, uD1: { value: dirs[1] },
          uC0: { value: cols[0] }, uC1: { value: cols[1] },
          uCosR: { value: Math.cos(o.sunRadius * D2R) },
          uHorizon: { value: horizonCol }, uZenith: { value: new THREE.Color(0x2a3560) },
        },
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'uniform vec3 uD0; uniform vec3 uD1; uniform vec3 uC0; uniform vec3 uC1;',
          'uniform float uCosR; uniform vec3 uHorizon; uniform vec3 uZenith; varying vec3 vDir;',
          'vec3 sun(vec3 d, vec3 sd, vec3 c){',
          '  float k = dot(d, sd);',
          '  float disc = smoothstep(uCosR - 0.00004, uCosR + 0.00002, k);',
          '  float a = acos(clamp(k, -1.0, 1.0));',
          '  float glow = exp(-a * 160.0) * 0.9 + exp(-a * 14.0) * 0.22;',
          '  return disc * vec3(2.6, 2.45, 2.2) + glow * c;',
          '}',
          'void main(){',
          '  vec3 d = normalize(vDir);',
          '  float h = clamp(d.y, -0.2, 1.0);',
          '  vec3 sky = mix(uHorizon, uZenith, pow(max(h, 0.0), 0.55));',
          '  sky = mix(sky, uHorizon * 0.9, smoothstep(0.0, -0.2, h));',
          '  sky += sun(d, uD0, uC0) + sun(d, uD1, uC1);',
          '  gl_FragColor = vec4(sky, 1.0);',
          '}',
        ].join('\n'),
      });
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), this.skyMat));

      // ---- lights ----
      scene.add(new THREE.HemisphereLight(0x8fa6d6, 0x6b4a2c, 0.32));
      this.lights = o.suns.map((s, i) => {
        const L = new THREE.DirectionalLight(s.color, s.intensity);
        L.castShadow = true;
        L.shadow.mapSize.set(o.shadowMap, o.shadowMap);
        const sc = L.shadow.camera;
        sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 120;
        L.shadow.bias = -0.0004;
        L.shadow.normalBias = 0.02;
        L.shadow.radius = 2.5;
        L.target.position.set(0, 0, 3.5);
        L.position.copy(L.target.position).addScaledVector(dirs[i], 50);
        scene.add(L); scene.add(L.target);
        return L;
      });

      // ---- ground ----
      const sand = sandTexture(1611);
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(800, 800),
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: sand, bumpMap: sand, bumpScale: 0.035, roughness: 1, metalness: 0 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      // rocks (seeded)
      const rng = SR.makeRng(4242);
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a6446, roughness: 0.95, flatShading: true });
      for (let i = 0; i < 14; i++) {
        const r = 0.12 + rng.next() * 0.5;
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
        const ang = (rng.next() - 0.5) * 2.2, dd = 4 + rng.next() * 30;
        m.position.set(Math.sin(ang) * dd, r * 0.35, -Math.cos(ang) * dd + 2);
        if (Math.abs(m.position.x) < 1.6 && m.position.z > -3) m.position.x += 3; // keep the shadow lane clear
        m.rotation.set(rng.next() * 3, rng.next() * 3, rng.next() * 3);
        m.scale.y = 0.6 + rng.next() * 0.3;
        m.castShadow = true; m.receiveShadow = true;
        scene.add(m);
      }

      // ---- figure: cylinders + spheres, ~1.78 m ----
      const fig = this.figure = new THREE.Group();
      const cloth = new THREE.MeshStandardMaterial({ color: 0x2c303a, roughness: 0.95 });
      const skin = new THREE.MeshStandardMaterial({ color: 0x3e3029, roughness: 0.95 });
      const part = (geo, mat, x, y, z, rx, rz) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        if (rz) m.rotation.z = rz;
        m.castShadow = true; m.receiveShadow = true;
        fig.add(m);
        return m;
      };
      const limb = (r0, r1, h) => new THREE.CylinderGeometry(r0, r1, h, 14);
      const ball = (r) => new THREE.SphereGeometry(r, 18, 14);
      for (const sx of [-1, 1]) {
        part(limb(0.075, 0.06, 0.86), cloth, sx * 0.1, 0.45, 0, 0, sx * 0.03);   // leg
        part(ball(0.065), cloth, sx * 0.105, 0.04, 0.03);                          // foot
        part(limb(0.055, 0.045, 0.66), cloth, sx * 0.25, 1.12, 0, 0, sx * 0.12);  // arm
        part(ball(0.05), skin, sx * 0.29, 0.78, 0);                                 // hand
        part(ball(0.07), cloth, sx * 0.21, 1.43, 0);                                // shoulder
      }
      part(limb(0.2, 0.16, 0.62), cloth, 0, 1.17, 0);   // torso
      part(ball(0.16), cloth, 0, 0.88, 0);              // hips
      part(limb(0.05, 0.055, 0.1), skin, 0, 1.52, 0);   // neck
      part(ball(0.115), skin, 0, 1.66, 0);              // head
      scene.add(fig);

      this.title = document.createElement('div');
      Object.assign(this.title.style, {
        position: 'absolute', left: '5%', right: '15%', top: '9%', textAlign: 'center',
        fontFamily: HEAD, fontWeight: '900', fontSize: '50px', lineHeight: '1.08', letterSpacing: '2px',
        color: '#fff', textShadow: '0 0 14px rgba(0,0,0,0.9), 0 4px 18px rgba(0,0,0,0.85)', opacity: '0',
      });
      this.root.appendChild(this.title);

      this.ready = Promise.resolve().then(() => renderer.compile(scene, camera));
    }

    update(t) {
      const o = this.opts;
      if (t < o.start - o.fade || t > o.end + o.fade) { this.root.style.opacity = '0'; return; }
      const fin = Math.min(1, (t - o.start + o.fade) / o.fade);
      const fout = Math.min(1, Math.max(0, (o.end + o.fade - t) / o.fade));
      this.root.style.opacity = String(Math.max(0, Math.min(fin, fout)));

      // slow orbit about the figure + a gentle push-in, eased at both ends
      const c = o.camera;
      const u = smooth((t - o.start) / Math.max(0.001, o.end - o.start));
      const az = lerp(c.az0, c.az1, u) * D2R;
      const dist = c.dist * (1 - c.push * u);
      // camera sits on the shadow side (+z), looking back toward the suns
      this.camera.position.set(Math.sin(az) * dist, c.height, Math.cos(az) * dist);
      this.camera.lookAt(0, c.lookY, c.lookZ);
      this.composer.render();

      let cur = null;
      for (const ti of o.titles) if (t >= ti.at) cur = ti;
      if (cur) {
        if (this.title.textContent !== cur.text) this.title.textContent = cur.text;
        this.title.style.color = cur.color || '#fff';
        this.title.style.opacity = String(clamp01((t - cur.at) / 0.3 + (cur.at <= o.start ? 1 : 0)));
      } else this.title.style.opacity = '0';
    }
  }

  global.SR.DoubleShadow = DoubleShadow;
})(window);
