/*
 * Blind-spot test card — a full-frame, flat light card with a fixation
 * cross (left) and a solid dot (right). The viewer runs the real test on
 * their own phone, so this component is built around ONE rule:
 *
 *   until `ringAt`, NOTHING on the card moves. No camera, no zoom, no
 *   pulsing, no caption pop. The only change allowed is the instruction
 *   phrase BELOW the symbols swapping instantly on a VO line boundary.
 *
 * The dot is never faded or hidden — the viewer's own blind spot makes it
 * vanish. After `ringAt` an accent ring draws around it with a small
 * "it never left" label; after `pushAt` the whole card scales up about the
 * dot (the camera "pushes into the dot") and fades out over `pushDur`,
 * handing off to the 3D eye whose pupil sits under the dot.
 *
 * overlay: {
 *   type: 'blindSpotTestCard', start, end, series: 'leftovers',
 *   title: ['LINE 1', 'LINE 2'], titleAccentWord,
 *   cross: [x, y], dot: [x, y], size: 80,          // frame px, symbol centres
 *   phrases: [{ at, text }],                       // static swaps, below the symbols
 *   phraseTop: 900,
 *   ringAt, ringLabel: 'it never left', ringDraw: 0.35,
 *   pushAt, pushDur, pushScale,
 * }
 * Pure function of t; all timing absolute seconds.
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const SVGNS = 'http://www.w3.org/2000/svg';

  class BlindSpotTestCard {
    constructor(mountEl, o) {
      this.o = o;
      const P = SR.Series[o.series || 'leftovers'].palette;
      this.P = P;
      const size = o.size || 80;
      const [cx, cy] = o.cross;
      const [dx, dy] = o.dot;

      this.root = document.createElement('div');
      Object.assign(this.root.style, {
        position: 'absolute', left: '0', top: '0', width: '100%', height: '100%',
        background: P.paper, zIndex: '8', pointerEvents: 'none', opacity: '0',
        transformOrigin: `${dx}px ${dy}px`,
      });
      SR.Series.frameLayer(mountEl, 8).appendChild(this.root);

      // ---- hook title (top, above the symbols) ----
      const title = document.createElement('div');
      Object.assign(title.style, {
        position: 'absolute', left: '60px', right: '60px', top: (o.titleTop || 270) + 'px',
        textAlign: 'center', color: P.ink,
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900',
        fontSize: (o.titleSize || 92) + 'px', lineHeight: '1.04', letterSpacing: '0.5px',
      });
      (o.title || []).forEach((line) => {
        const d = document.createElement('div');
        line.split(/(\s+)/).forEach((w) => {
          const s = document.createElement('span');
          s.textContent = w;
          if (o.titleAccentWord && w === o.titleAccentWord) s.style.color = P.accent;
          d.appendChild(s);
        });
        title.appendChild(d);
      });
      this.root.appendChild(title);
      this.titleEl = title;

      // ---- symbols: solid black, max contrast ----
      const bar = Math.round(size * 0.2);
      const cross = document.createElement('div');
      Object.assign(cross.style, { position: 'absolute', left: (cx - size / 2) + 'px', top: (cy - size / 2) + 'px', width: size + 'px', height: size + 'px' });
      [[size, bar], [bar, size]].forEach(([w, h]) => {
        const b = document.createElement('div');
        Object.assign(b.style, { position: 'absolute', left: (size - w) / 2 + 'px', top: (size - h) / 2 + 'px', width: w + 'px', height: h + 'px', background: '#000' });
        cross.appendChild(b);
      });
      this.root.appendChild(cross);
      this.crossEl = cross;

      const dot = document.createElement('div');
      Object.assign(dot.style, {
        position: 'absolute', left: (dx - size / 2) + 'px', top: (dy - size / 2) + 'px',
        width: size + 'px', height: size + 'px', borderRadius: '50%', background: '#000',
      });
      this.root.appendChild(dot);

      // ---- instruction phrases: static, swap instantly, below the symbols ----
      this.phrases = (o.phrases || []).slice().sort((a, b) => a.at - b.at);
      this.phraseEls = this.phrases.map((p) => {
        const e = document.createElement('div');
        e.textContent = p.text;
        Object.assign(e.style, {
          position: 'absolute', left: '170px', width: '740px', top: (o.phraseTop || 900) + 'px',
          textAlign: 'center', color: P.ink,
          fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900',
          fontSize: (o.phraseSize || 56) + 'px', lineHeight: '1.12', textTransform: 'uppercase',
          display: 'none',
        });
        this.root.appendChild(e);
        return e;
      });

      // ---- "it never left" ring (only after ringAt) ----
      const R = size * 0.5 + 34;
      this.svg = document.createElementNS(SVGNS, 'svg');
      this.svg.setAttribute('width', '1080');
      this.svg.setAttribute('height', '1920');
      Object.assign(this.svg.style, { position: 'absolute', left: '0', top: '0', overflow: 'visible' });
      this.ring = document.createElementNS(SVGNS, 'circle');
      this.ring.setAttribute('cx', dx);
      this.ring.setAttribute('cy', dy);
      this.ring.setAttribute('r', R);
      this.ring.setAttribute('fill', 'none');
      this.ring.setAttribute('stroke', P.accent);
      this.ring.setAttribute('stroke-width', '6');
      this.ringLen = 2 * Math.PI * R;
      this.ring.setAttribute('stroke-dasharray', String(this.ringLen));
      this.ring.setAttribute('transform', `rotate(-90 ${dx} ${dy})`);
      this.svg.appendChild(this.ring);
      this.root.appendChild(this.svg);

      this.label = document.createElement('div');
      this.label.textContent = o.ringLabel || 'it never left';
      Object.assign(this.label.style, {
        position: 'absolute', left: (dx - 300) + 'px', width: '360px', top: (dy + R + 14) + 'px',
        textAlign: 'right', color: P.accent,
        fontFamily: '"Arial Black", Arial, sans-serif', fontWeight: '900', fontSize: '38px',
        opacity: '0',
      });
      this.root.appendChild(this.label);
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.root.style.opacity = '0'; return; }

      // phrase: the latest one whose `at` has passed (instant swap, no tween)
      let k = -1;
      for (let i = 0; i < this.phrases.length; i++) if (t >= this.phrases[i].at) k = i;
      this.phraseEls.forEach((e, i) => { e.style.display = i === k ? 'block' : 'none'; });

      // ring + label
      const rp = o.ringAt == null ? 0 : clamp01((t - o.ringAt) / (o.ringDraw || 0.35));
      this.ring.setAttribute('stroke-dashoffset', String(this.ringLen * (1 - easeOut(rp))));
      this.ring.style.opacity = rp > 0 ? '1' : '0';
      this.label.style.opacity = String(o.ringAt == null ? 0 : clamp01((t - o.ringAt - 0.15) / 0.25));

      // push into the dot, then hand off
      let scale = 1, alpha = 1;
      if (o.pushAt != null && t > o.pushAt) {
        const p = clamp01((t - o.pushAt) / (o.pushDur || 1.5));
        scale = 1 + ((o.pushScale || 9) - 1) * easeInOut(p);
        alpha = 1 - clamp01((p - 0.55) / 0.45);
      }
      // everything but the dot + its ring clears in the first 0.3 s of the
      // push, so only the dot grows into the pupil
      const keep = o.pushAt != null && t > o.pushAt ? 1 - clamp01((t - o.pushAt) / 0.3) : 1;
      this.titleEl.style.opacity = String(keep);
      this.crossEl.style.opacity = String(keep);
      this.phraseEls.forEach((e) => { e.style.opacity = String(keep); });
      this.label.style.opacity = String(Math.min(+this.label.style.opacity, keep));
      this.root.style.transform = scale === 1 ? '' : `scale(${scale})`;
      this.root.style.opacity = String(alpha);
    }
  }

  SR.BlindSpotTestCard = BlindSpotTestCard;
})(window);
