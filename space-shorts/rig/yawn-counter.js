/*
 * YAWN COUNTER — a small "YAWNS: N" pill in the top-left safe area that
 * increments with a pop at cue times from the config. Built for the
 * "Try not to yawn" Short (config/yawn.js), but generic: any running
 * tally (label + count) can reuse it.
 *
 * Same overlay contract as every DOM panel in this rig (see
 * rig/pulse-glow-overlay.js's header): a plain layer in `#ui`, keyed in
 * SR_CONFIG.overlays[] by `type: 'yawnCounter'`, deterministic update(t).
 * The pop is NOT a free-running GSAP/CSS tween — capture seeks frame by
 * frame, so the scale is a closed-form function of (t - latest increment):
 * 1 -> peakScale -> 1 over popDuration, a half-sine bump.
 *
 * Placement: top-left only. The Shorts player's own UI rail sits on the
 * RIGHT edge (see BACKLOG.md), and the bottom band is the captions', so
 * the top-left corner is the one area nothing else claims.
 *
 * Style matches rig/captions.js (Arial Black, uppercase, white with a
 * heavy black outline) on a dark translucent pill so it reads over bright
 * or dark footage.
 *
 * opts:
 *   start, end          window the pill is visible in
 *   fade?(0.25)         in/out envelope seconds at start/end
 *   label?('YAWNS')     text before the count
 *   increments: [sec]   absolute seconds; the count is the number of
 *                       increments <= t (so it starts at 0)
 *   popDuration?(0.25)  seconds for the 1 -> peak -> 1 pop
 *   peakScale?(1.25)
 *   accent?('#F2994A')  colour of the number and the pill border (brand orange)
 *   size?(46)           font px at the render resolution
 *   top?('6.5%'), left?('6%')
 */
(function (global) {
  class YawnCounter {
    constructor(mountEl, opts) {
      this.opts = Object.assign({
        fade: 0.25, label: 'YAWNS', increments: [], popDuration: 0.25, peakScale: 1.25,
        accent: '#F2994A', size: 46, top: '6.5%', left: '6%',
      }, opts);
      const o = this.opts;
      this.increments = o.increments.slice().sort((a, b) => a - b);

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', top: o.top, left: o.left, zIndex: '11',
        pointerEvents: 'none', opacity: '0',
        transformOrigin: 'left center', willChange: 'transform, opacity',
        padding: `${Math.round(o.size * 0.22)}px ${Math.round(o.size * 0.5)}px`,
        borderRadius: `${o.size}px`,
        background: 'rgba(8,10,18,0.62)',
        border: `3px solid ${o.accent}`,
        boxShadow: '0 4px 18px rgba(0,0,0,0.55)',
        fontFamily: '"Arial Black", Arial, -apple-system, "Segoe UI", sans-serif',
        fontWeight: '900', fontSize: o.size + 'px', lineHeight: '1.1',
        letterSpacing: '0.5px', textTransform: 'uppercase', whiteSpace: 'nowrap',
        color: '#ffffff',
        WebkitTextStroke: '2px rgba(0,0,0,0.92)',
        textShadow: '0 0 10px rgba(0,0,0,0.9), 0 3px 12px rgba(0,0,0,0.8)',
      });
      this.labelEl = document.createElement('span');
      this.labelEl.textContent = o.label + ': ';
      this.numEl = document.createElement('span');
      this.numEl.style.color = o.accent;
      this.root.appendChild(this.labelEl);
      this.root.appendChild(this.numEl);
      mountEl.appendChild(this.root);

      this._shown = null;
      this.ready = Promise.resolve();
      this.update(0);
    }

    update(t) {
      const o = this.opts;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      const env = Math.min(1, (t - o.start) / o.fade, (o.end - t) / o.fade);
      this.root.style.opacity = String(Math.max(0, env));

      let count = 0;
      let last = -Infinity;
      for (const at of this.increments) {
        if (at <= t) { count++; last = at; } else break;
      }
      if (count !== this._shown) { this.numEl.textContent = String(count); this._shown = count; }

      const since = t - last;
      const scale = since >= 0 && since < o.popDuration
        ? 1 + (o.peakScale - 1) * Math.sin(Math.PI * since / o.popDuration)
        : 1;
      this.root.style.transform = `scale(${scale})`;
    }
  }

  global.SR.YawnCounter = YawnCounter;
})(window);
