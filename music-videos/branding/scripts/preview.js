/*
 * Preview sheets: how each asset will actually be seen (circle crops at
 * YouTube's sizes, the banner's safe area, the watermark over footage, the
 * thumbnail at phone size). Browser side; called by render.mjs.
 */
(function () {
  const TAU = Math.PI * 2;
  const FONT = (w, px) => `${w} ${px}px Inter`;

  function label(ctx, text, x, y, color, size = 15, align = 'center') {
    ctx.font = FONT(500, size); ctx.letterSpacing = '0px';
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x, y);
  }

  function circle(ctx, img, x, y, d) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d / 2, 0, TAU); ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, d, d);
    ctx.restore();
  }

  function profile(ctx, W, H, img) {
    const panels = [['#0f0f0f', '#aaaaaa', 'dark mode'], ['#ffffff', '#606060', 'light mode']];
    const sizes = [176, 98, 48, 32];
    panels.forEach(([bg, fg, name], i) => {
      const y0 = i * (H / 2);
      ctx.fillStyle = bg; ctx.fillRect(0, y0, W, H / 2);
      let x = 40;
      for (const d of sizes) {
        const cy = y0 + 30 + (176 - d) / 2;
        circle(ctx, img, x, cy, d);
        if (d === 98) {                       // highlight the size that matters
          ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
          ctx.strokeRect(x - 6, cy - 6, d + 12, d + 12); ctx.setLineDash([]);
        }
        label(ctx, `${d} × ${d}`, x + d / 2, y0 + 236, fg);
        x += d + 70;
      }
      label(ctx, name, W - 24, y0 + 30, fg, 14, 'right');
    });
  }

  function banner(ctx, W, H, img, info) {
    ctx.fillStyle = '#0f0f0f'; ctx.fillRect(0, 0, W, H);
    const pad = 40, bw = W - 2 * pad, k = bw / img.width, bh = img.height * k;
    ctx.drawImage(img, pad, 50, bw, bh);
    label(ctx, 'Full banner (TV) · 2048 × 1152 · dashed red = 1235 × 338 safe area · dotted = desktop strip', pad, 34, '#cccccc', 15, 'left');
    const s = info.safe;
    ctx.save();
    ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    ctx.strokeRect(pad + s.x * k, 50 + s.y * k, s.w * k, s.h * k);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; ctx.setLineDash([2, 5]);
    for (const y of [s.y, s.y + s.h]) {
      ctx.beginPath(); ctx.moveTo(pad, 50 + y * k); ctx.lineTo(pad + bw, 50 + y * k); ctx.stroke();
    }
    ctx.restore();

    const y2 = 50 + bh + 60;
    label(ctx, 'Mobile view · the safe area alone', pad, y2 - 16, '#cccccc', 15, 'left');
    const mh = (s.h / s.w) * bw;
    ctx.drawImage(img, s.x, s.y, s.w, s.h, pad, y2, bw, mh);

    const y3 = y2 + mh + 60;
    label(ctx, 'Desktop view · full width, safe-area height', pad, y3 - 16, '#cccccc', 15, 'left');
    const dh = (s.h / img.width) * bw;
    ctx.drawImage(img, 0, s.y, img.width, s.h, pad, y3, bw, dh);
  }

  function watermark(ctx, W, H, wm, bright, dark) {
    ctx.fillStyle = '#0f0f0f'; ctx.fillRect(0, 0, W, H);
    const fw = 600, fh = 338, m = 20, d = 60;          // ~player size; YouTube draws the mark small, bottom-right
    [[bright, 'over the climax (brightest)'], [dark, 'over the intro (blue hour, 10 s)']].forEach(([img, name], i) => {
      const x = 30 + i * (fw + 30), y = 50;
      ctx.drawImage(img, x, y, fw, fh);
      ctx.drawImage(wm, x + fw - d - m, y + fh - d - m, d, d);
      label(ctx, name, x, y - 16, '#cccccc', 15, 'left');
    });
    // 1:1 on a checkerboard (transparency check)
    const cx = 30, cy = 50 + fh + 60, cs = 12;
    label(ctx, '150 × 150 at 1:1 on transparency', cx, cy - 16, '#cccccc', 15, 'left');
    for (let yy = 0; yy < 150; yy += cs) for (let xx = 0; xx < 150; xx += cs) {
      ctx.fillStyle = ((xx + yy) / cs) % 2 ? '#bdbdbd' : '#e6e6e6'; ctx.fillRect(cx + xx, cy + yy, cs, cs);
    }
    ctx.drawImage(wm, cx, cy);
    ctx.fillStyle = '#262626'; ctx.fillRect(cx + 180, cy, 150, 150);
    ctx.drawImage(wm, cx + 180, cy);
  }

  function thumbnail(ctx, W, H, img) {
    ctx.fillStyle = '#0f0f0f'; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingQuality = 'high';
    const items = [[360, 'phone home feed (360 px wide)'], [246, 'phone subscriptions / up next (246)'], [168, 'search / sidebar (168)']];
    let x = 30;
    for (const [w, name] of items) {
      const h = (w * 9) / 16;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x, 60, w, h, 8); ctx.clip();
      ctx.drawImage(img, x, 60, w, h);
      ctx.restore();
      label(ctx, name, x, 44, '#cccccc', 14, 'left');
      // a mock title row, so the size reads in context
      ctx.fillStyle = '#f1f1f1'; ctx.font = FONT(600, 14);
      ctx.fillText('First Light · a sunrise written in code', x, 60 + h + 24);
      ctx.fillStyle = '#aaaaaa'; ctx.font = FONT(400, 12);
      ctx.fillText('The Ghost Composer', x, 60 + h + 42);
      x += w + 40;
    }
  }

  // the Short's cover: Shorts-shelf tiles (the shelf overlays the video title at
  // the bottom, mocked here so the cover's type can be checked against it) + 30 % size
  function shortThumbnail(ctx, W, H, img) {
    ctx.fillStyle = '#0f0f0f'; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingQuality = 'high';
    const items = [[180, 'Shorts shelf (180 px)'], [135, 'small shelf (135)'], [1080 * 0.3, 'cover at 30 %']];
    let x = 30;
    for (const [w, name] of items) {
      const h = (w * 16) / 9, y = 60;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
      ctx.drawImage(img, x, y, w, h);
      if (w < 200) {
        const g = ctx.createLinearGradient(0, y + h * 0.72, 0, y + h);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.75)');
        ctx.fillStyle = g; ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
        ctx.fillStyle = '#ffffff'; ctx.font = FONT(600, w > 150 ? 13 : 11); ctx.textAlign = 'left';
        ctx.fillText('First Light · written in', x + 8, y + h - 30);
        ctx.fillText('code', x + 8, y + h - 14);
      }
      ctx.restore();
      label(ctx, name, x, 44, '#cccccc', 14, 'left');
      x += w + 40;
    }
  }

  window.PV = { profile, banner, watermark, thumbnail, shortThumbnail };
})();
