/*
 * LOOK STACK (rig v2). One pipeline for every shot of the series:
 *
 *   per SUB-FRAME k of N (motion blur; N = 1 on static shots)
 *     1  bloom mask   scene re-rendered with every non-bloom object swapped
 *                     to black (transparent / sprite / point / line non-bloom
 *                     objects hidden) -> UnrealBloomPass. Only objects with
 *                     userData.bloom glow ("gold / light" elements); an object
 *                     may supply userData.bloomMat to glow dimmer than it draws.
 *     2  beauty       RenderPass into a 4x MSAA half-float target (linear HDR,
 *                     scene fog applies) -> + bloom -> BokehPass (DOF; depth pass
 *                     skips userData.noDepth objects such as steam; the 41-tap
 *                     kernel is rotated per sub-frame so accumulated sub-frames
 *                     smooth the bokeh)
 *     3  accumulate   additive into a half-float accumulator with weight 1/N
 *   once per frame
 *     4  grade        the series colour grade, in linear light (exposure,
 *                     shadow tint toward navy, highlight tint toward gold, sat)
 *     5  OutputPass   ACESFilmic tone mapping + sRGB transfer
 *     6  finish       vignette + film grain (seeded by frame index -> deterministic)
 *
 * Supersampling is the renderer pixel ratio (rig2 ?ss=2): every target here is
 * sized at W*ss x H*ss; the capture script downsamples the final PNG (lanczos).
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const MixShader = {
  uniforms: { tDiffuse: { value: null }, tBloom: { value: null }, gain: { value: 1 } },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse, tBloom; uniform float gain; varying vec2 vUv;
    void main(){ vec4 b = texture2D(tDiffuse, vUv); gl_FragColor = vec4(b.rgb + gain * texture2D(tBloom, vUv).rgb, 1.0); }`,
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, exposure: { value: 1 }, saturation: { value: 1 },
    shadowTint: { value: new THREE.Color() }, highlightTint: { value: new THREE.Color() },
    shadowAmt: { value: 0 }, highlightAmt: { value: 0 }, lift: { value: 0 },
  },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float exposure, saturation, shadowAmt, highlightAmt, lift;
    uniform vec3 shadowTint, highlightTint; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb * exposure;
      float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(L), c, saturation);
      // split tone in log-ish space: shadows toward navy, highlights toward warm gold
      float s = 1.0 - smoothstep(0.0, 0.18, L);
      float h = smoothstep(0.35, 2.0, L);
      c = mix(c, c * shadowTint * 2.0, shadowAmt * s);
      c = mix(c, c * highlightTint * 1.6, highlightAmt * h);
      c += shadowTint * lift;            // raised, tinted black floor (never pure #000)
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
};

const FinishShader = {
  uniforms: {
    tDiffuse: { value: null }, seed: { value: 0 }, grain: { value: 0.03 }, grainCell: { value: 1 },
    vignette: { value: 0.3 }, aspect: { value: 9 / 16 },
  },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float seed, grain, grainCell, vignette, aspect; varying vec2 vUv;
    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;                      // display-referred (sRGB)
      vec2 q = (vUv - 0.5) * vec2(aspect, 1.0) * 2.0;
      float v = 1.0 - vignette * smoothstep(0.35, 1.25, length(q));
      c *= v;
      vec2 cell = floor(gl_FragCoord.xy / grainCell);
      float n = (hash(cell + seed * 17.13) + hash(cell * 1.7 + seed * 3.71) - 1.0);   // triangular, -1..1
      float L = dot(c, vec3(0.299, 0.587, 0.114));
      c += n * grain * (0.35 + 0.65 * (1.0 - abs(L * 2.0 - 1.0)));   // most in the mids
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

// GPU supersampling resolve: Lanczos-2 (a = 2) from the ss x internal image to
// the 1x canvas, separable weights evaluated in a full 4*ss x 4*ss footprint
// (64 taps at ss = 2), then film grain at output-pixel scale.
const DownscaleShader = {
  uniforms: { tDiffuse: { value: null }, srcSize: { value: new THREE.Vector2() }, scale: { value: 2 }, seed: { value: 0 }, grain: { value: 0.03 } },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 srcSize; uniform float scale, seed, grain; varying vec2 vUv;
    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float lanczos(float x){ x = abs(x); if (x < 1e-4) return 1.0; if (x >= 2.0) return 0.0; float px = 3.14159265 * x; return 2.0 * sin(px) * sin(px * 0.5) / (px * px); }
    void main(){
      vec2 src = vUv * srcSize - 0.5;                 // output pixel centre in source texel space
      vec2 base = floor(src);
      vec3 acc = vec3(0.0); float wsum = 0.0;
      for (int j = -3; j <= 4; j++) for (int i = -3; i <= 4; i++) {
        vec2 tap = base + vec2(float(i), float(j));
        vec2 d = (tap - src) / scale;
        float w = lanczos(d.x) * lanczos(d.y);
        if (w == 0.0) continue;
        acc += w * texture2D(tDiffuse, (tap + 0.5) / srcSize).rgb; wsum += w;
      }
      vec3 c = acc / wsum;
      float n = (hash(gl_FragCoord.xy + seed * 17.13) + hash(gl_FragCoord.xy * 1.7 + seed * 3.71) - 1.0);
      float L = dot(c, vec3(0.299, 0.587, 0.114));
      c += n * grain * (0.35 + 0.65 * (1.0 - abs(L * 2.0 - 1.0)));
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

const AccumShader = {
  uniforms: { tDiffuse: { value: null }, weight: { value: 1 } },
  vertexShader: VS,
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float weight; varying vec2 vUv;
    void main(){ gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb * weight, weight); }`,
};

export class PostStack {
  /**
   * pixelRatio = internal supersampling factor. opts.gpuDownscale: the canvas is
   * 1x and the final image is resolved on the GPU (Lanczos-2); otherwise the
   * canvas itself is pixelRatio x and the capture script downsamples (legacy).
   */
  constructor(renderer, scene, camera, W, H, pixelRatio, grade, opts = {}) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.grade = grade;
    this.gpuDownscale = !!opts.gpuDownscale && pixelRatio > 1;
    const pw = Math.round(W * pixelRatio), ph = Math.round(H * pixelRatio);
    this.pw = pw; this.ph = ph;
    const hf = { type: THREE.HalfFloatType };

    // 1 bloom mask composer
    // GPU cost levers: MSAA only without supersampling (ss already anti-aliases), and
    // the bloom mask at half the internal resolution (it is blurred anyway)
    const msaa = pixelRatio > 1 ? 0 : 4;
    const bw = Math.round(pw / 2), bh = Math.round(ph / 2);
    this.bloomComposer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(bw, bh, { ...hf, samples: msaa }));
    this.bloomComposer.renderToScreen = false;
    this.bloomComposer.setPixelRatio(1); this.bloomComposer.setSize(bw, bh);
    this.bloomComposer.addPass(new RenderPass(scene, camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(bw, bh), 1.0, 0.55, 0.0);
    this.bloomComposer.addPass(this.bloomPass);

    // 2 beauty composer
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(pw, ph, { ...hf, samples: msaa }));
    this.composer.renderToScreen = false;
    this.composer.setPixelRatio(1); this.composer.setSize(pw, ph);
    this.composer.addPass(new RenderPass(scene, camera));
    this.mixPass = new ShaderPass(MixShader);
    this.mixPass.uniforms.tBloom.value = this.bloomPass.renderTargetsHorizontal[0].texture;
    this.composer.addPass(this.mixPass);
    this.bokeh = new BokehPass(scene, camera, { focus: 1, aperture: 0, maxblur: 0.01 });
    this.bokeh.setSize(pw, ph);
    // rotate the 41-tap kernel per sub-frame (wrapper-side shader patch; vendor file untouched)
    const mb = this.bokeh.materialBokeh;
    mb.uniforms.uRot = { value: [1, 0, 0, 1] };
    mb.fragmentShader = mb.fragmentShader
      .replace('uniform float aspect;', 'uniform float aspect;\nuniform mat2 uRot;')
      .replace(/\( vec2\(/g, '( uRot * vec2(');
    mb.needsUpdate = true;
    this._bokehRender = this.bokeh.render.bind(this.bokeh);
    this.bokeh.render = (r, w, rd, d, m) => {
      const hidden = [];
      scene.traverse((o) => { if (o.visible && o.userData.noDepth) { hidden.push(o); o.visible = false; } });
      const bg = scene.background; scene.background = null;
      this._bokehRender(r, w, rd, d, m);
      scene.background = bg;
      for (const o of hidden) o.visible = true;
    };
    this.composer.addPass(this.bokeh);

    // 3 accumulator
    this.accum = new THREE.WebGLRenderTarget(pw, ph, hf);
    this.accumQuad = new FullScreenQuad(new THREE.ShaderMaterial({
      ...AccumShader, uniforms: THREE.UniformsUtils.clone(AccumShader.uniforms),
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      depthTest: false, depthWrite: false, transparent: true,
    }));

    // 4-6 finishing chain
    this.rtA = new THREE.WebGLRenderTarget(pw, ph, hf);
    this.rtB = new THREE.WebGLRenderTarget(pw, ph, hf);
    this.gradeQuad = new FullScreenQuad(new THREE.ShaderMaterial({ ...GradeShader, uniforms: THREE.UniformsUtils.clone(GradeShader.uniforms) }));
    this.output = new OutputPass();
    this.finishQuad = new FullScreenQuad(new THREE.ShaderMaterial({ ...FinishShader, uniforms: THREE.UniformsUtils.clone(FinishShader.uniforms) }));
    this.finishQuad.material.uniforms.aspect.value = W / H;
    this.finishQuad.material.uniforms.grainCell.value = pixelRatio;    // grain cell = 1 output pixel
    if (this.gpuDownscale) {
      this.rtC = new THREE.WebGLRenderTarget(pw, ph, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      this.downQuad = new FullScreenQuad(new THREE.ShaderMaterial({ ...DownscaleShader, uniforms: THREE.UniformsUtils.clone(DownscaleShader.uniforms) }));
      this.downQuad.material.uniforms.srcSize.value.set(pw, ph);
      this.downQuad.material.uniforms.scale.value = pixelRatio;
    }

    this.DARK = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
  }

  // render the bloom mask: non-bloom opaque -> black, non-bloom transparent -> hidden
  _renderBloomMask() {
    const swapped = [], hidden = [];
    this.scene.traverse((o) => {
      if (!o.visible) return;
      if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
      if (o.userData.bloom) {
        if (o.userData.bloomMat) { swapped.push([o, o.material]); o.material = o.userData.bloomMat; }
        return;
      }
      const m = o.material;
      if (o.isPoints || o.isLine || o.isSprite || (m && (m.transparent || m.depthWrite === false))) { hidden.push(o); o.visible = false; }
      else { swapped.push([o, m]); o.material = this.DARK; }
    });
    const bg = this.scene.background; this.scene.background = null;
    const prevClear = this.renderer.getClearColor(new THREE.Color()); const prevAlpha = this.renderer.getClearAlpha();
    this.renderer.setClearColor(0x000000, 1);
    this.bloomComposer.render();
    this.renderer.setClearColor(prevClear, prevAlpha);
    this.scene.background = bg;
    for (const [o, m] of swapped) o.material = m;
    for (const o of hidden) o.visible = true;
  }

  /** one sub-frame. p: { bloom, bloomRadius, focus, aperture, maxblur } */
  renderSample(k, N, p) {
    this.bloomPass.strength = p.bloom; this.bloomPass.radius = p.bloomRadius;
    this._renderBloomMask();
    // the pure bloom composite (half res, pre-blend) — NOT readBuffer, which also
    // holds the mask render and would count every emissive surface twice
    this.mixPass.uniforms.tBloom.value = this.bloomPass.renderTargetsHorizontal[0].texture;
    const u = this.bokeh.uniforms;
    this.bokeh.enabled = p.aperture > 0;
    u.focus.value = p.focus; u.aperture.value = p.aperture; u.maxblur.value = p.maxblur;
    const a = (k / Math.max(1, N)) * (Math.PI / 4) + 0.37 * k;    // spread kernel rotations
    this.bokeh.materialBokeh.uniforms.uRot.value = [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)];
    this.composer.render();
    const r = this.renderer;
    r.setRenderTarget(this.accum);
    if (k === 0) { r.setClearColor(0x000000, 0); r.clear(); }
    this.accumQuad.material.uniforms.tDiffuse.value = this.composer.readBuffer.texture;
    this.accumQuad.material.uniforms.weight.value = 1 / N;
    const ac = r.autoClear; r.autoClear = false;    // renderer.render() would otherwise wipe earlier sub-frames
    this.accumQuad.render(r);
    r.autoClear = ac;
  }

  /** grade -> ACES + sRGB -> vignette + grain, to the canvas */
  finish(frameIndex, look) {
    const r = this.renderer, g = this.grade;
    const gu = this.gradeQuad.material.uniforms;
    gu.tDiffuse.value = this.accum.texture;
    gu.exposure.value = look.exposure; gu.saturation.value = g.saturation;
    gu.shadowTint.value.set(g.shadowTint); gu.highlightTint.value.set(g.highlightTint);
    gu.shadowAmt.value = g.shadowAmt; gu.highlightAmt.value = g.highlightAmt; gu.lift.value = g.lift;
    r.setRenderTarget(this.rtA); this.gradeQuad.render(r);
    this.output.renderToScreen = false;
    this.output.render(r, this.rtB, this.rtA);
    const fu = this.finishQuad.material.uniforms;
    fu.tDiffuse.value = this.rtB.texture; fu.seed.value = (frameIndex % 9973) + 0.5;
    fu.grain.value = this.gpuDownscale ? 0 : look.grain; fu.vignette.value = look.vignette;
    if (!this.gpuDownscale) { r.setRenderTarget(null); this.finishQuad.render(r); return; }
    r.setRenderTarget(this.rtC); this.finishQuad.render(r);           // vignette at ss x
    const du = this.downQuad.material.uniforms;                     // Lanczos resolve + grain at 1x
    du.tDiffuse.value = this.rtC.texture; du.seed.value = fu.seed.value; du.grain.value = look.grain;
    r.setRenderTarget(null); this.downQuad.render(r);
  }
}
