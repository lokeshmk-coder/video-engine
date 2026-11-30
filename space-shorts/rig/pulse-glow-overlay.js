/*
 * PULSE GLOW — a subtle radial glow that pulses ONCE over whatever's
 * beneath it. Same overlay contract as every diagram panel in this rig
 * (rig/gps-disruption-diagram.js etc.): a plain DOM layer in `#ui`,
 * deterministic `update(t)`, no timers — NOT a 3D/WebGL effect, so this
 * needs no change to rig/photo-panel.js or the Three.js scene. It just
 * stacks above whatever overlay comes before it in CONFIG.overlays[] via
 * the same z-index layering every overlay already uses (see rig/rig.js's
 * `overlays` array — later entries paint over earlier ones).
 *
 * Built for the tickle Short's beat 5 (a brain-glow pulsing once over the
 * closing real-footage shot, on "...It's predicting you"), but generic —
 * any config needing a one-shot glow pulse over an existing overlay/scene
 * can reuse this unchanged.
 *
 * opts:
 *   start, end       window the glow layer exists in (screen fully clear
 *                    outside this — no fade envelope needed beyond it)
 *   peakAt           absolute second the pulse is brightest
 *   fade?(0.5)       envelope fade in/out at start/end, seconds
 *   peakWidth?(0.6)  half-width (seconds) of the pulse bump around peakAt
 *   color?('#6fd8ff') CSS color for the radial gradient's center
 *   maxOpacity?(0.35) peak opacity at the very brightest instant
 *
 * v2 (item 9 fix): a review pass found this INVISIBLE over the beat-5
 * footage — `mixBlendMode:'screen'` against a bright/light-toned shot is
 * a near no-op (screen-blending any color over near-white pixels barely
 * changes them), and the glow was centered mid-frame, easy to miss even
 * where it did show. Fixed with plain alpha compositing (no blend mode,
 * so it tints regardless of what's underneath) and moved to the TOP of
 * frame (a "glow from above," reading as the brain-glow beat this Short's
 * beats 2/4 already established) with a darker vignette ring around the
 * bright core for contrast against light backgrounds too.
 */
(function (global) {
  class PulseGlow {
    constructor(mountEl, opts) {
      this.opts = Object.assign({ fade: 0.5, peakWidth: 0.6, color: '#6fd8ff', maxOpacity: 0.55 }, opts);
      const o = this.opts;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', inset: '0', zIndex: '10',
        pointerEvents: 'none', opacity: '0',
        background: `radial-gradient(ellipse 90% 40% at 50% 8%, ${o.color} 0%, rgba(10,14,26,0.55) 46%, transparent 72%)`,
      });
      mountEl.appendChild(this.root);

      this.ready = Promise.resolve();
      this.update(0);
    }

    update(t) {
      const { start, end, peakAt, fade, peakWidth, maxOpacity } = this.opts;
      if (t < start || t > end) { this.root.style.opacity = '0'; return; }
      const envIn = Math.min(1, (t - start) / fade);
      const envOut = Math.min(1, (end - t) / fade);
      const env = Math.max(0, Math.min(envIn, envOut));
      const pulse = Math.max(0, 1 - Math.abs(t - peakAt) / peakWidth);
      this.root.style.opacity = String(env * maxOpacity * (0.35 + 0.65 * pulse));
    }
  }

  global.SR.PulseGlow = PulseGlow;
})(window);
