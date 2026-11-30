/*
 * HONESTY LABEL — small, low-contrast qualifier text ("Not to scale",
 * "Values illustrative", "Uncorrected estimate", ...). Bottom-left, just
 * above the Shorts safe zone; styling from SR.Series[<series>].honesty.
 * (Slot: just above the caption band, see rig/phone-series.js.) Plain fade in/out, no motion — it must never compete with the caption.
 *
 * overlay: { type: 'honestyLabel', series, start, end, text,
 *            source?,          // source-line variant: 2nd line under `text`
 *            left?, bottom?,   // frame px overrides (default series slot)
 *            top?, align?, width? }  // `top` places it from the top instead
 * Source-line variant: text = the value ("+38 µs/day"), source = where it
 * comes from ("relativistic clock offset, standard GPS figure").
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  class HonestyLabel {
    constructor(mountEl, o) {
      this.o = o;
      const H = SR.Series[o.series || 'phone'].honesty;
      this.layer = SR.Series.frameLayer(mountEl, 11);
      this.el = document.createElement('div');
      Object.assign(this.el.style, {
        position: 'absolute', left: (o.left != null ? o.left : H.left) + 'px', maxWidth: '780px',
        fontFamily: 'Arial, sans-serif', fontWeight: '700', color: H.color, opacity: '0',
        textAlign: o.align || 'left', letterSpacing: '0.3px',
        textShadow: '0 0 8px rgba(0,0,0,0.9), 0 2px 6px rgba(0,0,0,0.8)',
      });
      if (o.width) this.el.style.width = o.width + 'px';
      if (o.top != null) this.el.style.top = o.top + 'px';
      else this.el.style.bottom = (o.bottom != null ? o.bottom : H.bottom) + 'px';
      const main = document.createElement('div');
      main.textContent = o.text;
      Object.assign(main.style, { fontSize: H.size + 'px', lineHeight: '1.2' });
      this.el.appendChild(main);
      if (o.source) {
        const src = document.createElement('div');
        src.textContent = o.source;
        Object.assign(src.style, { fontSize: H.subSize + 'px', lineHeight: '1.2', fontWeight: '400', marginTop: '2px' });
        this.el.appendChild(src);
      }
      this.layer.appendChild(this.el);
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.el.style.opacity = '0'; return; }
      const f = o.fade || 0.3;
      this.el.style.opacity = String(Math.min(clamp01((t - o.start) / f), clamp01((o.end - t) / f)));
    }
  }

  SR.HonestyLabel = HonestyLabel;
})(window);
