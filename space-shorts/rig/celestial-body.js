/*
 * Reusable glowing planet / star.
 *
 * PLANET (kind:'planet'):
 *   - core : MeshStandardMaterial (real scene lighting → curved terminator)
 *            with a seeded fBm noise injected via onBeforeCompile that
 *            gives cloud-band albedo variation. The noise is sampled in
 *            object space, so it rotates with the planet's own
 *            rotation.y = t*spin — there is NO time term in the shader and
 *            NO Math.random, so a given frame always renders identically
 *            (seek-safe for SR_renderFrame(i)).
 *   - atmo : a slightly larger shell with a Fresnel ShaderMaterial,
 *            additively blended — glow concentrated at the limb and
 *            falling off toward the disc centre, i.e. view-angle
 *            dependent, so it reads as atmosphere rather than a flat halo.
 *
 * STAR (kind:'star'): unchanged — lit emissive sphere + flat rim shell +
 *   additive corona sprite (bloomed) + optional PointLight.
 *
 * update(t): sets spin from absolute t only.
 *
 * opts (one entry of SR_CONFIG.bodies):
 *   id, kind, radius, position:[x,y,z]
 *   color, emissive, emissiveIntensity, roughness, metalness
 *   rimColor, rimOpacity, rimScale (default 1.05)
 *   spin (rad/sec)
 *   -- planet surface (all optional; sensible defaults) --
 *   seed          int, drives the noise pattern (default 1)
 *   surface: { strength, freq, warp, accent }
 *   fresnelPower  (default 3.0)   atmoIntensity (default rimOpacity*3.0)
 *   -- star only --
 *   coronaColor, coronaScale, coronaOpacity ; light:{color,intensity,distance}
 */
(function (global) {
  const SR = global.SR;

  function makeCoronaTexture(colorHex) {
    const s = 256;
    const cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    const c = new THREE.Color(colorHex);
    const rgb = `${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0}`;
    g.addColorStop(0.0, `rgba(${rgb},1)`);
    g.addColorStop(0.25, `rgba(${rgb},0.65)`);
    g.addColorStop(0.55, `rgba(${rgb},0.18)`);
    g.addColorStop(1.0, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    return tex;
  }

  // GLSL: seeded hash → value noise → 4-octave fBm. No textures, no time.
  const NOISE_GLSL = `
    uniform float uSeed;
    uniform float uFreq;
    uniform float uWarp;
    uniform float uStrength;
    uniform vec3  uAccent;
    varying vec3  vObjPos;
    float srHash(vec3 p){
      p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3) + uSeed);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float srVN(vec3 x){
      vec3 i = floor(x); vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      float n000 = srHash(i + vec3(0.0,0.0,0.0)), n100 = srHash(i + vec3(1.0,0.0,0.0));
      float n010 = srHash(i + vec3(0.0,1.0,0.0)), n110 = srHash(i + vec3(1.0,1.0,0.0));
      float n001 = srHash(i + vec3(0.0,0.0,1.0)), n101 = srHash(i + vec3(1.0,0.0,1.0));
      float n011 = srHash(i + vec3(0.0,1.0,1.0)), n111 = srHash(i + vec3(1.0,1.0,1.0));
      return mix(mix(mix(n000,n100,f.x), mix(n010,n110,f.x), f.y),
                 mix(mix(n001,n101,f.x), mix(n011,n111,f.x), f.y), f.z);
    }
    float srFBM(vec3 p){
      float a = 0.5, s = 0.0;
      for (int k = 0; k < 4; k++){ s += a * srVN(p); p *= 2.03; a *= 0.5; }
      return s;
    }
  `;

  // ---- shared texture loader -----------------------------------------------
  // Real Solar System Scope maps (CC BY 4.0) live in assets/textures/. Loads
  // are cached by name and return a Promise, so the rig can gate SR_ready on
  // "all textures in" before it draws frame 0 (the capture pipeline is
  // frame-locked and would otherwise screenshot un-textured early frames).
  // NOTE: encoding is deliberately left at three's r128 default (linear in,
  // linear out) to match the rest of the rig — flipping sRGB here would be a
  // global tone shift, which is out of scope for a materials-only change.
  const TEX_BASE = 'assets/textures/';
  const _texCache = {};
  const _texLoader = new THREE.TextureLoader();
  function loadTex(name) {
    if (_texCache[name]) return _texCache[name];
    const p = new Promise((resolve, reject) => {
      _texLoader.load(
        TEX_BASE + name,
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;      // cloud shell spins via .offset.x
          tex.wrapT = THREE.ClampToEdgeWrapping; // poles: no vertical wrap
          tex.anisotropy = 4;
          resolve(tex);
        },
        undefined,
        () => reject(new Error('texture load failed: ' + name))
      );
    });
    _texCache[name] = p;
    return p;
  }

  class CelestialBody {
    constructor(scene, opts) {
      this.opts = opts;
      this.group = new THREE.Group();
      this.group.position.fromArray(opts.position || [0, 0, 0]);

      // texture-load promises collected by _buildPlanet / _buildStar; rig.js
      // awaits Promise.all(bodies[*].ready) before resolving SR_ready.
      this._texP = [];

      if (opts.kind === 'star') this._buildStar(scene);
      else this._buildPlanet(scene);

      // resolves once every map for this body has loaded and been attached
      this.ready = Promise.all(this._texP).catch((e) => {
        console.warn('[body:' + opts.id + '] ' + (e && e.message || e));
      });

      scene.add(this.group);

      // ---- tween proxy ----------------------------------------------------
      // Config `tweens` with `target: 'body.<id>'` animate these; update(t)
      // applies them every frame as a pure function of the proxy values, so
      // it stays seekable. Identity by default → no effect for bodies that
      // aren't tweened.
      //   emissiveMul : multiplier on the core's emissiveIntensity (+ star
      //                 corona/rim opacity, so a star can "go dark")
      //   lightMul    : multiplier on the star PointLight intensity
      //   albedoMul   : multiplier on the core (+ cloud shell) reflected-light
      //                 brightness — dims the daymap WITHOUT touching the
      //                 emissive city-lights map, so a lit planet can fall to a
      //                 silhouette while its lights keep carrying the frame.
      //                 Decoupled from the scene ambient tween on purpose.
      //   frost       : 0..1 colour lerp of the core toward frostColor
      //   dx,dy,dz    : world-space offset added to the body's start position
      this.tw = { emissiveMul: 1, lightMul: 1, albedoMul: 1, frost: 0, dx: 0, dy: 0, dz: 0 };
      this.basePos = this.group.position.clone();
      this._baseEmissive = this.core.material.emissiveIntensity;
      this._baseColor = this.core.material.color.clone();
      this._baseMatEmissive = this.core.material.emissive.clone();
      this._baseLight = this.light ? this.light.intensity : 0;
      this._baseCoronaOp = this.corona ? this.corona.material.opacity : 0;
      this._baseRimOp = this._starRim ? this._starRim.material.opacity : 0;
      const isStar = opts.kind === 'star';
      this._frostColor = new THREE.Color(
        opts.frostColor != null ? opts.frostColor : isStar ? 0x2b3038 : 0xbcd8ec
      );
      this._frostEmissive = new THREE.Color(
        opts.frostEmissive != null ? opts.frostEmissive : isStar ? 0x05070a : 0x18384f
      );
      // On a textured Earth the emissive channel IS the city-lights map, so the
      // frost tween must NOT drag it toward frostEmissive — the lights stay on
      // as the surface freezes and drifts. (A star still darkens: dead sun.)
      this._keepEmissiveOnFrost = !isStar && opts.textures !== false;
    }

    // ---------------------------------------------------------------- planet
    // Earth: real Solar System Scope maps — daymap (albedo) + normal map, and
    // the night-lights map as a LOW-intensity emissiveMap, so city lights are
    // barely visible in daylight but become the dominant feature once the
    // light-out tween drops the key light (post-blackout Earth = dark disc
    // with faint scattered city lights, not a flat dark sphere). A separate
    // ~1.008x cloud shell rides on top with its own slow spin.
    // Set opts.textures === false to fall back to the seeded-fBm procedural
    // surface (kept for any future non-Earth planet).
    _buildPlanet(scene) {
      const o = this.opts;
      const seg = 64;
      const surf = o.surface || {};

      if (o.textures === false) {
        const mat = new THREE.MeshStandardMaterial({
          color: o.color != null ? o.color : 0x2e5a86,
          emissive: o.emissive != null ? o.emissive : 0x0a1626,
          emissiveIntensity: o.emissiveIntensity != null ? o.emissiveIntensity : 0.35,
          roughness: o.roughness != null ? o.roughness : 0.85,
          metalness: o.metalness != null ? o.metalness : 0.1,
        });
        const accent = new THREE.Color(surf.accent != null ? surf.accent : (o.rimColor != null ? o.rimColor : 0x6bb3ff));
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uSeed = { value: ((o.seed != null ? o.seed : 1) % 1000) * 0.001 + 0.137 };
          shader.uniforms.uFreq = { value: surf.freq != null ? surf.freq : 0.09 };
          shader.uniforms.uWarp = { value: surf.warp != null ? surf.warp : 0.35 };
          shader.uniforms.uStrength = { value: surf.strength != null ? surf.strength : 0.85 };
          shader.uniforms.uAccent = { value: accent };
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\n varying vec3 vObjPos;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n vObjPos = position;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\n' + NOISE_GLSL)
            .replace(
              '#include <color_fragment>',
              `#include <color_fragment>
              {
                vec3 sp = vObjPos * vec3(uFreq, uFreq * 3.6, uFreq);
                sp.x += uWarp * srFBM(vObjPos * (uFreq * 0.7));
                float n = srFBM(sp);
                vec3 base = diffuseColor.rgb;
                vec3 banded = mix(base * 0.58, base * 1.28, smoothstep(0.30, 0.80, n));
                banded = mix(banded, uAccent, 0.16 * smoothstep(0.62, 0.92, n));
                diffuseColor.rgb = mix(base, banded, uStrength);
              }`
            );
        };
        mat.customProgramCacheKey = () => 'sr-planet-' + (o.seed != null ? o.seed : 1);
        const core = new THREE.Mesh(new THREE.SphereGeometry(o.radius, seg, seg), mat);
        this.core = core;
        this.group.add(core);
      } else {
        // nightMap/normalMap default ON (Earth's usual look) but either can be
        // set to `false` for a body that has neither (e.g. the airless Moon —
        // no city lights, and its bump map isn't part of this texture set).
        const hasNight = o.nightMap !== false;
        const mat = new THREE.MeshStandardMaterial({
          color: 0xffffff,            // daymap carries all surface colour
          emissive: 0xffffff,         // modulated by the night-lights map (if any)
          emissiveIntensity: o.nightIntensity != null ? o.nightIntensity : (hasNight ? 0.42 : 0),
          // force fully-rough / non-metal: the tuned 0.85/0.1 was for the flat
          // procedural sphere and blows a specular hotspot on the daymap
          roughness: 1.0,
          metalness: 0.0,
        });
        const core = new THREE.Mesh(new THREE.SphereGeometry(o.radius, seg, seg), mat);
        this.core = core;
        this.group.add(core);

        this._texP.push(
          loadTex(o.dayMap || '2k_earth_daymap.jpg').then((t) => { mat.map = t; mat.needsUpdate = true; })
        );
        if (hasNight) {
          this._texP.push(
            loadTex(o.nightMap || '2k_earth_nightmap.jpg').then((t) => { mat.emissiveMap = t; mat.needsUpdate = true; })
          );
        }
        if (o.normalMap !== false) {
          this._texP.push(
            loadTex(o.normalMap || '2k_earth_normal_map.png').then((t) => {
              mat.normalMap = t;
              const ns = o.normalScale != null ? o.normalScale : 0.6;
              mat.normalScale = new THREE.Vector2(ns, ns);
              mat.needsUpdate = true;
            })
          );
        }

        // cloud shell — separate mesh, own slow spin, inherits group drift
        if (o.clouds !== false) {
          const cloudMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            transparent: true,
            depthWrite: false,
            opacity: o.cloudOpacity != null ? o.cloudOpacity : 0.85,
            roughness: 1.0,
            metalness: 0.0,
          });
          const clouds = new THREE.Mesh(
            new THREE.SphereGeometry(o.radius * (o.cloudScale != null ? o.cloudScale : 1.008), seg, seg),
            cloudMat
          );
          this.clouds = clouds;
          this._cloudSpin = o.cloudSpin != null ? o.cloudSpin
            : (o.spin != null ? o.spin : 0.05) * 1.3;
          this.group.add(clouds);
          this._texP.push(
            loadTex(o.cloudMap || '2k_earth_clouds.jpg').then((t) => {
              cloudMat.map = t;
              cloudMat.alphaMap = t;   // luminance → alpha: the black sky drops out
              cloudMat.needsUpdate = true;
            })
          );
        }
      }

      // ---- Fresnel atmosphere shell ----
      const atmoColor = new THREE.Color(o.rimColor != null ? o.rimColor : 0x6bb3ff);
      const atmoIntensity = o.atmoIntensity != null ? o.atmoIntensity : (o.rimOpacity != null ? o.rimOpacity : 0.28) * 3.0;
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(o.radius * (o.rimScale != null ? o.rimScale : 1.05), seg, seg),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.FrontSide,
          uniforms: {
            uColor: { value: atmoColor },
            uPower: { value: o.fresnelPower != null ? o.fresnelPower : 3.0 },
            uIntensity: { value: atmoIntensity },
            uBias: { value: 1.0 },
          },
          vertexShader: `
            varying vec3 vNormalW;
            varying vec3 vViewW;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vNormalW = mat3(modelMatrix) * normal;
              vViewW = cameraPosition - wp.xyz;
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `,
          fragmentShader: `
            uniform vec3 uColor;
            uniform float uPower;
            uniform float uIntensity;
            uniform float uBias;
            varying vec3 vNormalW;
            varying vec3 vViewW;
            void main() {
              float d = dot(normalize(vNormalW), normalize(vViewW));
              float rim = pow(clamp(uBias - d, 0.0, 1.0), uPower);
              float a = rim * uIntensity;
              gl_FragColor = vec4(uColor * a, a);
            }
          `,
        })
      );
      this.atmo = atmo;
      this.group.add(atmo);
    }

    // ------------------------------------------------------------------ star
    _buildStar(scene) {
      const o = this.opts;
      const seg = 40;
      // Sun: real Solar System Scope 2k_sun.jpg as the emissive map. emissive
      // stays white so the map's own colour comes through at emissiveIntensity;
      // the corona sprite + bloom pass below are unchanged. opts.textures ===
      // false keeps the old flat emissive colour.
      // In textured mode force color:black / emissive:white so the SSS sun map
      // reads true (o.color / o.emissive were tuning for the old flat look) and
      // the frost tween still has a sane black->frostColor base to lerp from.
      const textured = o.textures !== false;
      const starMat = new THREE.MeshStandardMaterial({
        color: textured ? 0x000000 : (o.color != null ? o.color : 0x1d3557),
        emissive: textured ? 0xffffff : (o.emissive != null ? o.emissive : 0x0b1c33),
        emissiveIntensity: o.emissiveIntensity != null ? o.emissiveIntensity : 1,
        roughness: o.roughness != null ? o.roughness : 0.6,
        metalness: o.metalness != null ? o.metalness : 0.2,
      });
      const core = new THREE.Mesh(new THREE.SphereGeometry(o.radius, seg, seg), starMat);
      this.core = core;
      this.group.add(core);
      if (textured) {
        this._texP.push(
          loadTex(o.sunMap || '2k_sun.jpg').then((t) => { starMat.emissiveMap = t; starMat.needsUpdate = true; })
        );
      }

      const rim = new THREE.Mesh(
        new THREE.SphereGeometry(o.radius * (o.rimScale != null ? o.rimScale : 1.06), seg, seg),
        new THREE.MeshBasicMaterial({
          color: o.rimColor != null ? o.rimColor : 0x4fa3ff,
          transparent: true,
          opacity: o.rimOpacity != null ? o.rimOpacity : 0.15,
          side: THREE.BackSide,
          depthWrite: false,
        })
      );
      this._starRim = rim;
      this.group.add(rim);

      const tex = makeCoronaTexture(o.coronaColor != null ? o.coronaColor : 0xffd27f);
      const spr = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          color: 0xffffff,
          transparent: true,
          opacity: o.coronaOpacity != null ? o.coronaOpacity : 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const cs = o.radius * (o.coronaScale != null ? o.coronaScale : 6);
      spr.scale.set(cs, cs, 1);
      this.corona = spr;
      this.group.add(spr);

      if (o.light) {
        const pl = new THREE.PointLight(
          o.light.color != null ? o.light.color : 0xfff2d6,
          o.light.intensity != null ? o.light.intensity : 2,
          o.light.distance != null ? o.light.distance : 900
        );
        this.light = pl;
        this.group.add(pl);
      }
    }

    update(t) {
      const spin = this.opts.spin != null ? this.opts.spin : 0.05;
      this.core.rotation.y = t * spin;
      // cloud shell drifts a touch faster than the surface (pure fn of t → seekable)
      if (this.clouds) {
        this.clouds.rotation.y = t * (this._cloudSpin != null ? this._cloudSpin : spin * 1.3);
      }
      if (this.corona) {
        const b = 1 + Math.sin(t * 1.6) * 0.04;
        const cs = this.opts.radius * (this.opts.coronaScale != null ? this.opts.coronaScale : 6);
        this.corona.scale.set(cs * b, cs * b, 1);
      }

      // ---- apply tween proxy (pure function of this.tw) ----
      const tw = this.tw;
      this.core.material.emissiveIntensity = this._baseEmissive * tw.emissiveMul;
      if (this.light) this.light.intensity = this._baseLight * tw.lightMul;
      if (this._starRim) this._starRim.material.opacity = this._baseRimOp * tw.emissiveMul;
      if (this.corona) this.corona.material.opacity = this._baseCoronaOp * tw.emissiveMul;

      if (tw.frost > 0) {
        this.core.material.color.copy(this._baseColor).lerp(this._frostColor, tw.frost);
        if (!this._keepEmissiveOnFrost) {
          this.core.material.emissive.copy(this._baseMatEmissive).lerp(this._frostEmissive, tw.frost);
        }
      } else {
        this.core.material.color.copy(this._baseColor);
        if (!this._keepEmissiveOnFrost) this.core.material.emissive.copy(this._baseMatEmissive);
      }
      // albedoMul: scale reflected-light brightness only (emissive untouched).
      // Re-applied from base every frame above, so this stays idempotent/seekable.
      if (tw.albedoMul !== 1) {
        this.core.material.color.multiplyScalar(tw.albedoMul);
        if (this.clouds) this.clouds.material.color.setScalar(tw.albedoMul);
      } else if (this.clouds) {
        this.clouds.material.color.setScalar(1);
      }

      this.group.position.set(
        this.basePos.x + tw.dx,
        this.basePos.y + tw.dy,
        this.basePos.z + tw.dz
      );
    }

    get position() {
      return this.group.position;
    }
  }

  SR.CelestialBody = CelestialBody;
})(window);
