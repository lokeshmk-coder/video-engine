/*
 * Illustrated skin SURFACE where goosebumps visibly rise (Leftovers #2 hook).
 *
 * Takes over from the real skin plate (Pexels 7477915) by a dissolve, with
 * the same framing and the plate's own sampled tones (bright band
 * ~rgb(220,148,113) through the upper-middle, falling to ~rgb(98,55,32) at
 * the bottom), so the cut reads as the same skin becoming a drawing. It is
 * clearly an illustration — no bumps are ever composited onto the footage.
 *
 * Bumps: seeded jittered grid; each rises (radius + highlight/shadow
 * strength) on its own short stagger inside [riseAt, riseAt + riseDur],
 * and its fine backlit hair swings from lying (~15° off the skin) to
 * standing (~65°). Pure function of t; seeded jitter only.
 *
 * overlay: { type: 'goosebumpSurface', series, start, end, fadeIn,
 *            riseAt, riseDur, push: [1.03, 1.12], exitAt, exitDur, seed }
 */
(function (global) {
  const SR = global.SR;
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const backOut = (x) => { x = clamp01(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

  class GoosebumpSurface {
    constructor(mountEl, o) {
      this.o = o;
      this.layer = SR.Series.frameLayer(mountEl, 9);
      this.canvas = document.createElement('canvas');
      this.canvas.width = 1080; this.canvas.height = 1920;
      Object.assign(this.canvas.style, { position: 'absolute', left: '0', top: '0', opacity: '0', transformOrigin: '540px 900px' });
      this.layer.appendChild(this.canvas);
      this.ctx = this.canvas.getContext('2d');

      const rng = SR.makeRng(o.seed || 21);
      this.bumps = [];
      const step = 92;
      for (let gy = -1; gy < 1920 / step + 1; gy++) {
        for (let gx = -1; gx < 1080 / step + 1; gx++) {
          const x = gx * step + (gy % 2 ? step / 2 : 0) + rng.range(-26, 26);
          const y = gy * step + rng.range(-26, 26);
          this.bumps.push({
            x, y, r: rng.range(15, 24), delay: rng.next(),
            hairAng: rng.range(-0.5, 0.5) + 0.35, hairLen: rng.range(70, 120), curl: rng.range(-0.35, 0.35),
          });
        }
      }
    }

    draw(t) {
      const o = this.o, g = this.ctx;
      // base skin: the plate's sampled light falloff
      const bg = g.createLinearGradient(0, 300, 260, 1920);
      bg.addColorStop(0.00, 'rgb(172,98,64)');
      bg.addColorStop(0.22, 'rgb(220,148,113)');
      bg.addColorStop(0.45, 'rgb(197,129,97)');
      bg.addColorStop(0.75, 'rgb(140,80,52)');
      bg.addColorStop(1.00, 'rgb(98,55,32)');
      g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
      // soft backlight from the upper left, like the plate
      const rim = g.createRadialGradient(180, 650, 40, 180, 650, 900);
      rim.addColorStop(0, 'rgba(255,214,180,0.35)'); rim.addColorStop(1, 'rgba(255,214,180,0)');
      g.fillStyle = rim; g.fillRect(0, 0, 1080, 1920);

      for (const b of this.bumps) {
        const local = (t - o.riseAt - b.delay * (o.riseDur * 0.55)) / (o.riseDur * 0.45);
        const k = Math.max(0, backOut(local));                    // 0 -> 1 (slight overshoot)
        const lum = clamp01((b.y - 300) / 1500);                  // darker skin lower down
        if (k > 0.01) {
          const R = b.r * (0.55 + 0.45 * k);
          // shadow below-right, highlight upper-left -> a raised bump
          const sh = g.createRadialGradient(b.x + R * 0.35, b.y + R * 0.4, 0, b.x + R * 0.35, b.y + R * 0.4, R * 1.25);
          sh.addColorStop(0, `rgba(60,28,14,${(0.42 * k).toFixed(3)})`); sh.addColorStop(1, 'rgba(60,28,14,0)');
          g.fillStyle = sh; g.beginPath(); g.arc(b.x + R * 0.35, b.y + R * 0.4, R * 1.25, 0, Math.PI * 2); g.fill();
          const hi = g.createRadialGradient(b.x - R * 0.3, b.y - R * 0.35, 0, b.x, b.y, R);
          hi.addColorStop(0, `rgba(255,220,195,${((0.55 - 0.25 * lum) * k).toFixed(3)})`);
          hi.addColorStop(0.7, `rgba(230,160,125,${(0.25 * k).toFixed(3)})`);
          hi.addColorStop(1, 'rgba(230,160,125,0)');
          g.fillStyle = hi; g.beginPath(); g.arc(b.x, b.y, R, 0, Math.PI * 2); g.fill();
        }
        // fine backlit hair from the bump's crest: lying -> standing
        const stand = smooth(local);
        const lift = 0.26 + (1.13 - 0.26) * stand;               // radians off the skin plane (~15° -> ~65°)
        const len = b.hairLen * (0.55 + 0.45 * Math.cos(lift));   // foreshortened as it stands up toward camera
        const a = -Math.PI / 2 + b.hairAng;
        const ex = b.x + Math.cos(a) * len * Math.cos(lift) * 1.0, ey = b.y + Math.sin(a) * len;
        const cx = (b.x + ex) / 2 + b.curl * 30, cy = (b.y + ey) / 2 - 8;
        g.strokeStyle = `rgba(255,228,205,${(0.55 - 0.3 * lum).toFixed(3)})`;
        g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(b.x, b.y - 2); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke();
      }
    }

    update(t) {
      const o = this.o;
      if (t < o.start || t > o.end) { this.canvas.style.opacity = '0'; return; }
      this.draw(t);
      const fin = clamp01((t - o.start) / (o.fadeIn || 0.5));
      const fout = o.exitAt == null ? 1 : 1 - clamp01((t - o.exitAt) / (o.exitDur || 0.6));
      this.canvas.style.opacity = String(Math.min(fin, fout));
      const p = clamp01((t - o.start) / (o.end - o.start));
      const push = o.push || [1.03, 1.12];
      let s = push[0] + (push[1] - push[0]) * p;
      if (o.exitAt != null && t > o.exitAt) s *= 1 + 0.6 * smooth((t - o.exitAt) / (o.exitDur || 0.6));
      this.canvas.style.transform = `scale(${s.toFixed(5)})`;
    }
  }

  SR.GoosebumpSurface = GoosebumpSurface;
})(window);
