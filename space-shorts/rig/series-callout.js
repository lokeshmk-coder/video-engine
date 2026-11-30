/*
 * Series callout — a short on-screen text beat in the series accent colour
 * (e.g. "500,000,000+ YEARS" over footage). Pops in, holds, fades out.
 * Styling from SR.Series[<series>].palette; frame-px layout.
 *
 * overlay: { type: 'seriesCallout', series, start, end, text, sub?,
 *            top: 520, size: 96 }
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const backOut = (x) => { x = clamp01(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

  class SeriesCallout {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.layer = SR.Series.frameLayer(mountEl, 14);
      this.el = document.createElement('div');
      Object.assign(this.el.style, {
        position: 'absolute', left: '60px', width: '840px', top: (o.top || 520) + 'px', textAlign: 'center',
        transformOrigin: '50% 50%', opacity: '0',
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', lineHeight: '1.02',
      });
      const main = document.createElement('div');
      main.textContent = o.text;
      Object.assign(main.style, {
        fontSize: (o.size || 96) + 'px', color: P.accent, letterSpacing: '1px',
        WebkitTextStroke: '2px rgba(0,0,0,0.85)',
        textShadow: '0 0 16px rgba(0,0,0,0.9), 0 6px 26px rgba(0,0,0,0.8)',
      });
      this.el.appendChild(main);
      if (o.sub) {
        const sub = document.createElement('div');
        sub.textContent = o.sub;
        Object.assign(sub.style, { fontSize: Math.round((o.size || 96) * 0.48) + 'px', color: P.white, marginTop: '8px', textShadow: '0 0 12px rgba(0,0,0,0.95)' });
        this.el.appendChild(sub);
      }
      this.layer.appendChild(this.el);
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.el.style.opacity = '0'; return; }
      const k = backOut((t - o.start) / 0.3);
      this.el.style.opacity = String(Math.min(clamp01((t - o.start) / 0.12), clamp01((o.end - t) / 0.3)));
      this.el.style.transform = `scale(${(0.8 + 0.2 * k).toFixed(4)})`;
    }
  }

  SR.SeriesCallout = SeriesCallout;
})(window);
