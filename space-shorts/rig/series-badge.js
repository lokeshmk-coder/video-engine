/*
 * Series badge overlay — "LEFTOVER #N" pill, top-left, static.
 * All styling comes from SR.Series[<series>].badge (rig/leftovers-series.js),
 * so every episode's badge is identical except for its number.
 *
 * overlay: { type: 'seriesBadge', series: 'leftovers', episode: 1,
 *            start, end }
 * No motion at all — it sits on screen for the whole video, including over
 * the test card, where nothing may move.
 */
(function (global) {
  const SR = global.SR;

  class SeriesBadge {
    constructor(mountEl, o) {
      this.o = o;
      const S = SR.Series[o.series || 'leftovers'];
      const b = S.badge;
      this.el = document.createElement('div');
      this.el.textContent = b.text(o.episode);
      Object.assign(this.el.style, {
        position: 'absolute', left: b.left + 'px', top: b.top + 'px',
        padding: `${b.padY}px ${b.padX}px`,
        borderRadius: '999px',
        background: b.fill,
        border: `2px solid ${S.palette.accent}`,
        color: b.textColor,
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900',
        fontSize: b.fontSize + 'px', lineHeight: '1', letterSpacing: '1.5px',
        zIndex: '30', pointerEvents: 'none', opacity: '0',
      });
      SR.Series.frameLayer(mountEl, 30).appendChild(this.el);
    }

    update(t) {
      const on = t >= (this.o.start || 0) && t <= (this.o.end == null ? 1e9 : this.o.end);
      this.el.style.opacity = on ? '1' : '0';
    }
  }

  SR.SeriesBadge = SeriesBadge;
})(window);
