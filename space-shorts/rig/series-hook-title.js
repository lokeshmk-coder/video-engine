/*
 * Series HOOK TITLE — the big two-line episode title on frame 0, in the
 * same position, size and typeface as Ep1's test-card title (top 270 px,
 * 92 px Arial Black, centred), so every Leftovers episode opens with the
 * same title block. Accent words take SR.Series[<series>].palette.accent.
 * On footage/dark scenes it is white with the caption-style outline.
 *
 * overlay: { type: 'seriesHookTitle', series, start, end, lines: ['L1', 'L2'],
 *            accentWords: ['GHOST', 'FUR'], fadeOut: 0.3 }
 * SERIES RULE: give exactly 2 lines (no orphan word on a line). Each line is
 * kept on one screen line; if the widest is too wide at 92 px the whole
 * title shrinks just enough to fit (auto-fit), so every episode inherits it.
 * Static from frame 0 (no pop-in: the title must be readable on frame 0).
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  class SeriesHookTitle {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.layer = SR.Series.frameLayer(mountEl, 13);
      this.el = document.createElement('div');
      Object.assign(this.el.style, {
        position: 'absolute', left: '60px', right: '60px', top: (o.top || 270) + 'px', textAlign: 'center',
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: (o.size || 92) + 'px',
        lineHeight: '1.04', letterSpacing: '0.5px', color: P.white, opacity: '0',
        WebkitTextStroke: '2px rgba(0,0,0,0.9)',
        textShadow: '0 0 14px rgba(0,0,0,0.85), 0 5px 22px rgba(0,0,0,0.8)',
      });
      Object.assign(this.el.style, { display: 'flex', flexDirection: 'column', alignItems: 'center' });
      const acc = new Set((o.accentWords || []).map((w) => w.toUpperCase()));
      const lineEls = [];
      (o.lines || []).forEach((line) => {
        const d = document.createElement('div');
        d.style.whiteSpace = 'nowrap';   // one config line = one screen line, never re-wrapped
        lineEls.push(d);
        line.split(/(\s+)/).forEach((w) => {
          const s = document.createElement('span');
          s.textContent = w;
          if (acc.has(w.toUpperCase())) s.style.color = P.accent;
          d.appendChild(s);
        });
        this.el.appendChild(d);
      });
      this.layer.appendChild(this.el);
      // AUTO-FIT: if any line is wider than the title box (960 px), shrink the
      // WHOLE title just enough that it fits — the line breaks stay as given.
      const box = 1080 - 2 * 60;
      const widest = Math.max(1, ...lineEls.map((d) => d.offsetWidth));
      if (widest > box) {
        this.fontSize = Math.floor((o.size || 92) * box / widest);
        this.el.style.fontSize = this.fontSize + 'px';
      } else this.fontSize = o.size || 92;
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.el.style.opacity = '0'; return; }
      this.el.style.opacity = String(clamp01((o.end - t) / (o.fadeOut || 0.3)));
    }
  }

  SR.SeriesHookTitle = SeriesHookTitle;
})(window);
