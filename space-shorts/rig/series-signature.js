/*
 * Series END SIGNATURE — identical in every Evolution's Leftovers episode.
 * Night card; "Your body is full of leftovers." rises in word by word,
 * then an accent underline sweeps under "leftovers." left -> right and the
 * line settles with a slow push. Text comes from SR.Series[<series>].signature.
 *
 * SERIES RULE: the card starts ON the VO signature line — resolved from
 * `beats[signature.beat].start` — and runs to the end of the video.
 *
 * overlay: { type: 'seriesSignature', series, beats: B }   (start/end: optional overrides)
 * Motion timeline (seconds after start): words 0.00-0.55 (0.08 stagger),
 * underline 0.55-1.05, push 1.00 -> 1.04 over the whole card.
 * Optional per series (absent for Leftovers -> card unchanged):
 * `signature.underline` (regex for the accent word, default /^leftovers/)
 * and `signature.sub` (a second, smaller line; rises 1.00-1.40).
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);

  class SeriesSignature {
    constructor(mountEl, o) {
      const S = SR.Series[o.series || 'leftovers'];
      // series rule: start on the VO signature line (explicit `start` still wins)
      const start = o.start != null ? o.start : o.beats[S.signature.beat].start;
      this.o = o = Object.assign({}, o, { start, end: o.end != null ? o.end : 1e9 });
      const P = S.palette;
      this.layer = SR.Series.frameLayer(mountEl, 9); // under the caption layer (z 10)
      this.root = document.createElement('div');
      Object.assign(this.root.style, { position: 'absolute', inset: '0', background: P.night, opacity: '0' });
      this.layer.appendChild(this.root);

      this.block = document.createElement('div');
      Object.assign(this.block.style, {
        position: 'absolute', left: '90px', width: '820px', top: '640px', textAlign: 'center',
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: '84px',
        lineHeight: '1.12', color: P.white, transformOrigin: '50% 50%',
      });
      this.root.appendChild(this.block);

      const words = S.signature.text.split(' ');
      this.words = words.map((w, i) => {
        const s = document.createElement('span');
        s.textContent = w;
        Object.assign(s.style, { display: 'inline-block', marginRight: i < words.length - 1 ? '0.26em' : '0', opacity: '0', position: 'relative' });
        if ((S.signature.underline || /^leftovers/i).test(w)) {
          s.style.color = P.accent;
          this.under = document.createElement('div');
          Object.assign(this.under.style, { position: 'absolute', left: '0', bottom: '-10px', height: '10px', width: '100%', background: P.accent, borderRadius: '5px', transformOrigin: '0 50%', transform: 'scaleX(0)' });
          s.appendChild(this.under);
        }
        this.block.appendChild(s);
        return s;
      });
      if (S.signature.sub) {
        this.sub = document.createElement('div');
        this.sub.textContent = S.signature.sub;
        Object.assign(this.sub.style, {
          marginTop: '48px', fontSize: '50px', lineHeight: '1.18', color: P.white, opacity: '0',
          fontFamily: 'Arial, sans-serif', fontWeight: '700',
        });
        this.block.appendChild(this.sub);
      }
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }
      const lt = t - o.start;
      this.root.style.opacity = String(clamp01(lt / 0.2));
      this.words.forEach((w, i) => {
        const p = easeOut((lt - i * 0.08) / 0.3);
        w.style.opacity = String(p);
        w.style.transform = `translateY(${(40 * (1 - p)).toFixed(2)}px)`;
      });
      if (this.under) this.under.style.transform = `scaleX(${easeOut((lt - 0.55) / 0.5).toFixed(4)})`;
      if (this.sub) {
        const q = easeOut((lt - 1.0) / 0.4);
        this.sub.style.opacity = String(q);
        this.sub.style.transform = `translateY(${(24 * (1 - q)).toFixed(2)}px)`;
      }
      const span = Math.max(0.001, o.end - o.start);
      this.block.style.transform = `scale(${(1 + 0.04 * clamp01(lt / span)).toFixed(5)})`;
    }
  }

  SR.SeriesSignature = SeriesSignature;
})(window);
