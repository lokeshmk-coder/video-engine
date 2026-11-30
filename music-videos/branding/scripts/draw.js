/*
 * Canvas drawing for every branding asset. Runs in the browser (loaded by
 * render.mjs); takes the parsed config and returns measurements so the
 * Node side can check them. No colours or text are hard-coded here.
 */
(function () {
  const TAU = Math.PI * 2;

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- the ghost mark ------------------------------------------------------
  // One closed line: dome head, flared skirt, and a hem that is a 1.5-period
  // sine (down–up–down), the "melody". Unit box 0…1, mapped to (cx, cy, s).
  // Bounds: x 0.25…0.75, y 0.18…0.81.
  function ghostPath(ctx, cx, cy, s) {
    const P = (u, v) => [cx + (u - 0.5) * s, cy + (v - 0.5) * s];
    ctx.beginPath();
    ctx.moveTo(...P(0.25, 0.76));
    ctx.bezierCurveTo(...P(0.265, 0.62), ...P(0.28, 0.5), ...P(0.28, 0.40));
    ctx.arc(...P(0.5, 0.40), 0.22 * s, Math.PI, TAU);
    ctx.bezierCurveTo(...P(0.72, 0.5), ...P(0.735, 0.62), ...P(0.75, 0.76));
    const N = 90;
    for (let i = 1; i <= N; i++) {
      const t = i / N;
      ctx.lineTo(...P(0.75 - 0.5 * t, 0.76 + 0.05 * Math.sin(3 * Math.PI * t)));
    }
    ctx.closePath();
  }

  function eyes(ctx, cx, cy, s, eye) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * eye.dx * s, cy + (eye.y - 0.5) * s, eye.rx * s, eye.ry * s,
        (eye.tilt * Math.PI) / 180, 0, TAU);
      ctx.fill();
    }
  }

  function profile(ctx, cfg) {
    const C = cfg.colors, p = cfg.profile, S = p.size;
    const cx = S / 2, cy = S / 2 - 0.005 * S;      // optical centre of the mark (bounds centre is 0.495)

    // background: navy with a lifted centre, deepening to the corners
    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 0.72 * S);
    bg.addColorStop(0, C.navyLift);
    bg.addColorStop(0.55, C.navy);
    bg.addColorStop(1, C.night);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, S, S);

    // dawn rising behind the hem
    const dawn = ctx.createRadialGradient(cx, 0.98 * S, 0, cx, 0.98 * S, 0.62 * S);
    dawn.addColorStop(0, rgba(C.dawn, p.dawnGlow));
    dawn.addColorStop(0.45, rgba(C.ember, p.dawnGlow * 0.35));
    dawn.addColorStop(1, rgba(C.ember, 0));
    ctx.fillStyle = dawn; ctx.fillRect(0, 0, S, S);

    // faint body
    ghostPath(ctx, cx, cy, S);
    const body = ctx.createLinearGradient(0, 0.18 * S, 0, 0.82 * S);
    body.addColorStop(0, rgba(C.lineTop, p.fillAlpha));
    body.addColorStop(1, rgba(C.lineBottom, p.fillAlpha * 1.3));
    ctx.fillStyle = body; ctx.fill();

    // the line: wide soft halo, glow, then the core
    const line = ctx.createLinearGradient(0, 0.18 * S, 0, 0.82 * S);
    line.addColorStop(0, C.lineTop);
    line.addColorStop(1, C.lineBottom);
    const w = p.stroke * S;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    ctx.save();
    ctx.globalAlpha = 0.16; ctx.lineWidth = w * 3; ctx.strokeStyle = line;
    ctx.filter = `blur(${w * 0.9}px)`; ghostPath(ctx, cx, cy, S); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = rgba(C.glow, 0.75); ctx.shadowBlur = w * 1.4;
    ctx.lineWidth = w; ctx.strokeStyle = line;
    ghostPath(ctx, cx, cy, S); ctx.stroke();
    ctx.fillStyle = C.glow;
    eyes(ctx, cx, cy, S, p.eye);
    ctx.restore();
    return {};
  }

  function watermark(ctx, cfg) {
    const C = cfg.colors, m = cfg.watermark, p = cfg.profile, S = m.size;
    // the mark's bounds are 0.5 × 0.63 of its box; scale it to fill the tile
    const s = S * 1.3, cx = S / 2, cy = S / 2 + (0.5 - 0.495) * s;
    const w = m.stroke * S;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha = m.opacity;

    ctx.save();                                       // dark halo for bright frames
    ctx.shadowColor = rgba(C.night, m.shadow); ctx.shadowBlur = w * 1.6;
    ctx.strokeStyle = m.color; ctx.fillStyle = m.color; ctx.lineWidth = w;
    ghostPath(ctx, cx, cy, s); ctx.stroke();
    eyes(ctx, cx, cy, s, p.eye);
    ctx.restore();
    return {};
  }

  // ---- text helpers --------------------------------------------------------
  function setFont(ctx, cfg, t, size) {
    ctx.font = `${t.weight} ${size}px ${cfg.font}`;
    ctx.letterSpacing = `${t.tracking * size}px`;
  }

  // Centred text with letter-spacing (canvas adds the spacing after the last
  // glyph too, so shift by half of it). Returns the ink box.
  function centredText(ctx, text, x, y, size, tracking) {
    const m = ctx.measureText(text);
    const xs = x + (tracking * size) / 2;
    ctx.fillText(text, xs, y);
    return {
      left: xs - m.actualBoundingBoxLeft, right: xs + m.actualBoundingBoxRight - tracking * size,
      top: y - m.actualBoundingBoxAscent, bottom: y + m.actualBoundingBoxDescent,
    };
  }

  function fitSize(ctx, cfg, t, text, maxW) {
    let size = t.size;
    for (; size > 8; size -= 1) {
      setFont(ctx, cfg, t, size);
      if (ctx.measureText(text).width - t.tracking * size <= maxW) break;
    }
    return size;
  }

  // ---- banner ---------------------------------------------------------------
  function banner(ctx, cfg) {
    const C = cfg.colors, b = cfg.banner, W = b.width, H = b.height;
    const hy = b.horizon * H;
    const safe = { x: (W - b.safe.width) / 2, y: (H - b.safe.height) / 2, w: b.safe.width, h: b.safe.height };

    // sky: night → blue hour → mauve → rose → dawn at the horizon
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, C.night);
    sky.addColorStop(0.32, C.navy);
    sky.addColorStop(0.66, '#1b2c5e');
    sky.addColorStop(0.84, C.mauve);
    sky.addColorStop(0.94, C.rose);
    sky.addColorStop(1, C.dawn);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hy + 40);   // past the ridge's lowest dip (~hy+20): no hard edge where the ridge dips below hy

    // stars, thinning toward the light
    const rnd = mulberry32(b.stars.seed);
    for (let i = 0; i < b.stars.count; i++) {
      const x = rnd() * W, v = Math.pow(rnd(), 1.4), y = v * b.stars.maxY * H;
      const r = 0.6 + rnd() * 1.3, a = (0.25 + 0.6 * rnd()) * (1 - v * 0.85);
      ctx.fillStyle = rgba(C.glow, a);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }

    // dawn glow on the horizon (an ellipse, wider than tall)
    ctx.save();
    ctx.translate(W / 2, hy); ctx.scale(1, 0.42);
    const sun = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.55);
    sun.addColorStop(0, rgba(C.glow, 0.85));
    sun.addColorStop(0.12, rgba(C.dawn, 0.65));
    sun.addColorStop(0.45, rgba(C.ember, 0.22));
    sun.addColorStop(1, rgba(C.ember, 0));
    ctx.fillStyle = sun; ctx.fillRect(-W, -H * 3, W * 2, H * 6);
    ctx.restore();

    // ground: a low ridge silhouette, then dark
    const ridge = (x) => hy - 10 - 16 * Math.sin(x / 210 + 1.3) - 9 * Math.sin(x / 77 + 0.4) - 5 * Math.sin(x / 31);
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, ridge(x));
    ctx.lineTo(W, H); ctx.closePath();
    const gnd = ctx.createLinearGradient(0, hy - 40, 0, H);
    gnd.addColorStop(0, '#24151f'); gnd.addColorStop(0.3, C.ground); gnd.addColorStop(1, '#05040a');
    ctx.fillStyle = gnd; ctx.fill();

    // below the ridge (the full 2048×1152 shows on TVs): a faint reflection of
    // the horizon glow + low mist bands, warm near the light, cooler and
    // darker toward the bottom. Clipped to the ground so the sky is untouched.
    const mi = b.mist;
    if (mi) {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) ctx.lineTo(x, ridge(x));
      ctx.lineTo(W, H); ctx.closePath(); ctx.clip();
      // reflected glow: the horizon ellipse, mirrored and squashed downward
      ctx.save();
      ctx.translate(W / 2, hy); ctx.scale(1, mi.glowSquash);
      const refl = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.5);
      refl.addColorStop(0, rgba(C.dawn, mi.glow));
      refl.addColorStop(0.25, rgba(C.ember, mi.glow * 0.45));
      refl.addColorStop(1, rgba(C.ember, 0));
      ctx.fillStyle = refl; ctx.fillRect(-W, -80 / mi.glowSquash, W * 2, (H - hy + 80) / mi.glowSquash + 10);   // from above the ridge's highest point: no straight edge at hy
      ctx.restore();
      // mist bands: soft, wide, brighter under the light, thinning with depth
      const rnd = mulberry32(mi.seed);
      ctx.filter = `blur(${mi.blur}px)`;
      for (let i = 0; i < mi.bands; i++) {
        const u = i / (mi.bands - 1);                       // 0 = just below the ridge, 1 = bottom edge
        const y = hy + 18 + (H - hy - 40) * u ** 0.85 + (rnd() - 0.5) * 14;
        const h = 22 + 26 * rnd();
        const a = mi.alpha * (1 - 0.75 * u);
        const cx = W * (0.5 + (rnd() - 0.5) * 0.3);
        const band = ctx.createLinearGradient(0, 0, W, 0);
        const col = u < 0.4 ? C.rose : C.mauve;
        band.addColorStop(0, rgba(col, 0));
        band.addColorStop(Math.max(0.05, cx / W - 0.32), rgba(col, a * 0.45));
        band.addColorStop(cx / W, rgba(C.gold, a));
        band.addColorStop(Math.min(0.95, cx / W + 0.32), rgba(col, a * 0.45));
        band.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = band;
        ctx.beginPath(); ctx.ellipse(cx, y, W * 0.62, h / 2, 0, 0, TAU); ctx.fill();
      }
      ctx.filter = 'none';
      ctx.restore();
    }
    // thin bright rim where the light meets the ridge, fading to the sides
    const rim = ctx.createLinearGradient(0, 0, W, 0);
    rim.addColorStop(0, rgba(C.gold, 0)); rim.addColorStop(0.5, rgba(C.glow, 0.7)); rim.addColorStop(1, rgba(C.gold, 0));
    ctx.save();
    ctx.strokeStyle = rim; ctx.lineWidth = 1.6; ctx.shadowColor = rgba(C.dawn, 0.9); ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 4) x ? ctx.lineTo(x, ridge(x)) : ctx.moveTo(x, ridge(x));
    ctx.stroke();
    ctx.restore();

    // faint glowing score staves + a melody riding each
    for (const st of b.staves) {
      const yc = (x) => {
        const t = x / W - 0.5, c = Math.cos(Math.PI * t);
        return st.yEdge + (st.yMid - st.yEdge) * c * c + 6 * Math.sin(x / 260);
      };
      ctx.save();
      ctx.shadowColor = rgba(C.glow, 0.6); ctx.shadowBlur = 6;
      ctx.strokeStyle = rgba(C.glow, st.alpha); ctx.lineWidth = 1.4;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 8) {
          const y = yc(x) + k * st.spacing;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      // melody: note p = 0 (bottom line) … 8 (top line), half a spacing per step
      const n = st.melody.length, x0 = W * 0.03, dx = (W * 0.94) / (n - 1);
      const pts = st.melody.map((p, i) => {
        const x = x0 + i * dx;
        return [x, yc(x) + 2 * st.spacing - (p * st.spacing) / 2];
      });
      ctx.strokeStyle = rgba(C.glow, st.melodyAlpha); ctx.lineWidth = 2.2; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.moveTo(...pts[0]);
      for (let i = 0; i < n - 1; i++) {                 // Catmull-Rom → Bézier
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
        ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
          p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
      }
      ctx.stroke();
      ctx.fillStyle = rgba(C.glow, Math.min(1, st.melodyAlpha * 1.3));
      for (const [x, y] of pts) {
        ctx.beginPath(); ctx.ellipse(x, y, 6, 4.4, -0.35, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }

    // type, inside the safe area
    const nm = b.name, tg = b.tagline;
    const nameSize = fitSize(ctx, cfg, nm, cfg.channel.name, safe.w * nm.maxWidth);
    setFont(ctx, cfg, nm, nameSize);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.save();
    ctx.shadowColor = rgba(C.glow, 0.45); ctx.shadowBlur = 28;
    ctx.fillStyle = C.text;
    const nameBox = centredText(ctx, cfg.channel.name, W / 2, safe.y + nm.y * safe.h, nameSize, nm.tracking);
    ctx.restore();

    const tagSize = fitSize(ctx, cfg, tg, cfg.channel.tagline, safe.w * nm.maxWidth);
    setFont(ctx, cfg, tg, tagSize);
    ctx.save();
    ctx.shadowColor = rgba(C.night, 0.6); ctx.shadowBlur = 12;
    ctx.fillStyle = rgba(C.glow, tg.opacity);
    const tagBox = centredText(ctx, cfg.channel.tagline, W / 2, safe.y + tg.y * safe.h, tagSize, tg.tracking);
    ctx.restore();

    // how bright is everything below the horizon? (must stay well under the text)
    const gy = Math.ceil(hy + 30), px = ctx.getImageData(0, gy, W, H - gy).data;
    const lum = []; for (let i = 0; i < px.length; i += 4 * 7) lum.push(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]);
    lum.sort((p, q) => p - q);
    const ground = { mean: lum.reduce((s, v) => s + v, 0) / lum.length, p99: lum[Math.floor(lum.length * 0.99)], from: gy };
    return { safe, nameBox, tagBox, nameSize, tagSize, ground };
  }

  // ---- thumbnail -----------------------------------------------------------
  function thumbnail(ctx, cfg, img) {
    const C = cfg.colors, t = cfg.thumbnail, W = t.width, H = t.height;
    const cw = t.crop.width, ch = (cw * H) / W;
    ctx.drawImage(img, t.crop.x, t.crop.y, cw, ch, 0, 0, W, H);

    const scrim = ctx.createLinearGradient(0, t.scrim.from * H, 0, H);
    scrim.addColorStop(0, rgba(C.night, 0));
    scrim.addColorStop(0.45, rgba(C.night, t.scrim.alpha * 0.55));
    scrim.addColorStop(1, rgba(C.night, t.scrim.alpha));
    ctx.fillStyle = scrim; ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const ti = t.title, sub = t.subtitle;
    const size = fitSize(ctx, cfg, ti, ti.text, W * ti.maxWidth);
    setFont(ctx, cfg, ti, size);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 4;
    ctx.fillStyle = C.text;
    const titleBox = centredText(ctx, ti.text, W / 2, ti.baseline * H, size, ti.tracking);
    ctx.restore();

    setFont(ctx, cfg, sub, sub.size);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 2;
    ctx.fillStyle = rgba(C.glow, sub.opacity);
    const subBox = centredText(ctx, sub.text, W / 2, sub.baseline * H, sub.size, sub.tracking);
    ctx.restore();
    return { titleBox, subBox, titleSize: size };
  }

  window.BR = { profile, watermark, banner, thumbnail, rgba };
})();
