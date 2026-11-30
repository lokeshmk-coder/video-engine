/*
 * HYBRID OVERLAYS (rig v2) — DOM layers for footage + 3D shots. Each update(t)
 * is a pure function of t. Constructed as new C(mountEl, o, ctx) by rig2, where
 * ctx = { W, H, fps, mode, layers (footage layers by id), projectAt(t, [x,y,z]),
 * sceneEl, footageBase } (core/rig2.js).
 *
 *   footage / kenBurns   core/footage.js FootageLayer (plates, masks, tracks, push-in,
 *                        x-ray wipe, match cut)
 *   goldLabel  { start, end, text, sub?, anchor, offset = [140, -120], size = 44, dot = true, fade = 0.25 }
 *              A gold dot + glow on an anchor, a gold leader line drawn out to a label.
 *              anchor: { layer, track }  follows a footage layer's 2D track (plate px keys)
 *                      { world: [x, y, z] } follows a 3D point (projected with the camera at t)
 *                      { x, y }            fixed frame px
 *              The label box is kept in the safe area (x 56..939, y 220..1497 at 1080x1920).
 *   lightLeak  { at, dur = 0.8, peak = 0.95, flash = 0.9, color = gold }
 *              LIGHT-LEAK / FLASH CUT: warm leaks sweep across (screen blend), peaking
 *              in a white flash exactly at `at` — put the hard cut on `at`.
 */
import { PHONE2 } from './series-v2.js';
import { clamp01, easeOut, env } from '../core/util.js';
import { FootageLayer } from '../core/footage.js';

const P = PHONE2.palette, F = PHONE2.fonts;
const SHADOW = '0 2px 4px rgba(5,9,20,0.9), 0 0 16px rgba(5,9,20,0.7)';
const SVGNS = 'http://www.w3.org/2000/svg';

function layer(mountEl, z) {
  const d = document.createElement('div');
  Object.assign(d.style, { position: 'absolute', inset: '0', zIndex: String(z), pointerEvents: 'none' });
  mountEl.appendChild(d);
  return d;
}

export class GoldLabel {
  constructor(mountEl, o, ctx) {
    this.o = { offset: [140, -120], size: 44, dot: true, fade: 0.25, ...o };
    this.ctx = ctx;
    const root = layer(mountEl, o.z || 13);
    this.svg = document.createElementNS(SVGNS, 'svg');
    this.svg.setAttribute('width', ctx.W); this.svg.setAttribute('height', ctx.H);
    Object.assign(this.svg.style, { position: 'absolute', left: '0', top: '0', overflow: 'visible', opacity: '0' });
    const defs = document.createElementNS(SVGNS, 'defs');
    defs.innerHTML = '<filter id="glgl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>';
    this.svg.appendChild(defs);
    this.halo = document.createElementNS(SVGNS, 'circle');
    this.halo.setAttribute('r', '20'); this.halo.setAttribute('fill', P.gold); this.halo.setAttribute('filter', 'url(#glgl)');
    this.dotEl = document.createElementNS(SVGNS, 'circle');
    this.dotEl.setAttribute('r', '9'); this.dotEl.setAttribute('fill', P.gold);
    this.ring = document.createElementNS(SVGNS, 'circle');
    this.ring.setAttribute('fill', 'none'); this.ring.setAttribute('stroke', P.gold); this.ring.setAttribute('stroke-width', '3');
    this.lineGlow = document.createElementNS(SVGNS, 'line');
    this.lineGlow.setAttribute('stroke', 'rgba(255,182,39,0.55)'); this.lineGlow.setAttribute('stroke-width', '9'); this.lineGlow.setAttribute('filter', 'url(#glgl)');
    this.line = document.createElementNS(SVGNS, 'line');
    this.line.setAttribute('stroke', P.gold); this.line.setAttribute('stroke-width', '3.5'); this.line.setAttribute('stroke-linecap', 'round');
    if (!this.o.dot) { this.halo.style.display = 'none'; this.dotEl.style.display = 'none'; this.ring.style.display = 'none'; }
    this.svg.append(this.lineGlow, this.line, this.halo, this.ring, this.dotEl);
    root.appendChild(this.svg);
    this.box = document.createElement('div');
    Object.assign(this.box.style, {
      position: 'absolute', left: '0', top: '0', opacity: '0', whiteSpace: 'nowrap',
      padding: '8px 18px 7px', borderLeft: `4px solid ${P.gold}`, background: 'rgba(5,9,20,0.62)',
    });
    this.t1 = document.createElement('div');
    this.t1.textContent = o.text;
    Object.assign(this.t1.style, { fontFamily: F.caption, fontWeight: '700', fontSize: this.o.size + 'px', lineHeight: '1.0', letterSpacing: '1.5px', color: this.o.color || P.gold, textTransform: 'uppercase', textShadow: SHADOW });
    this.box.appendChild(this.t1);
    if (o.sub) {
      this.t2 = document.createElement('div');
      this.t2.textContent = o.sub;
      Object.assign(this.t2.style, { fontFamily: F.caption, fontWeight: '600', fontSize: Math.max(28, Math.round(this.o.size * 0.66)) + 'px', lineHeight: '1.1', letterSpacing: '0.8px', color: P.white, marginTop: '4px', textShadow: SHADOW });
      this.box.appendChild(this.t2);
    }
    root.appendChild(this.box);
  }
  anchorAt(t) {
    const a = this.o.anchor;
    if (a.layer) {
      const L = this.ctx.layers[a.layer];
      if (!L) throw new Error(`goldLabel: no footage layer ${a.layer}`);
      return L.pointAt(a.track, t);
    }
    if (a.world) { const [x, y, vis] = this.ctx.projectAt(t, a.world); return { x, y, visible: vis }; }
    return { x: a.x, y: a.y, visible: true };
  }
  update(t) {
    const o = this.o;
    if (t < o.start || t > o.end) { this.svg.style.opacity = '0'; this.box.style.opacity = '0'; return; }
    const A = this.anchorAt(t);
    const vis = A.visible ? env(t, o.start, o.end, o.fade, o.fade) : 0;
    const lt = t - o.start;
    const draw = easeOut(clamp01((lt - 0.08) / 0.35));        // line draws out after the dot lands
    const pop = easeOut(clamp01(lt / 0.22));
    // label position: anchor + offset, kept inside the safe area (right rail / bottom UI)
    const bw = this.box.offsetWidth || 300, bh = this.box.offsetHeight || 60;
    const sx = this.ctx.W / 1080, sy = this.ctx.H / 1920;
    let lx = A.x + o.offset[0], ly = A.y + o.offset[1];
    const right = o.offset[0] < 0;
    let bx = right ? lx - bw : lx;
    bx = Math.max(56 * sx, Math.min(939 * sx - bw, bx));
    let by = Math.max(220 * sy, Math.min(1497 * sy - bh, ly - bh / 2));
    const ex = right ? bx + bw : bx, ey = by + bh / 2;           // line ends at the box's near edge
    const lx2 = A.x + (ex - A.x) * draw, ly2 = A.y + (ey - A.y) * draw;
    for (const l of [this.line, this.lineGlow]) { l.setAttribute('x1', A.x.toFixed(2)); l.setAttribute('y1', A.y.toFixed(2)); l.setAttribute('x2', lx2.toFixed(2)); l.setAttribute('y2', ly2.toFixed(2)); }
    const pulse = 0.5 + 0.5 * Math.sin(lt * 4.2);
    this.dotEl.setAttribute('cx', A.x.toFixed(2)); this.dotEl.setAttribute('cy', A.y.toFixed(2)); this.dotEl.setAttribute('r', (9 * pop).toFixed(2));
    this.halo.setAttribute('cx', A.x.toFixed(2)); this.halo.setAttribute('cy', A.y.toFixed(2)); this.halo.setAttribute('opacity', (0.45 + 0.35 * pulse).toFixed(3));
    const rr = (lt % 1.4) / 1.4;
    this.ring.setAttribute('cx', A.x.toFixed(2)); this.ring.setAttribute('cy', A.y.toFixed(2));
    this.ring.setAttribute('r', (12 + 34 * easeOut(rr)).toFixed(2)); this.ring.setAttribute('opacity', (0.8 * (1 - rr)).toFixed(3));
    this.svg.style.opacity = String(vis.toFixed(4));
    const bp = easeOut(clamp01((lt - 0.3) / 0.3));
    this.box.style.opacity = String((vis * bp).toFixed(4));
    this.box.style.transform = `translate(${(bx + (right ? 1 : -1) * 16 * (1 - bp)).toFixed(2)}px, ${by.toFixed(2)}px)`;
  }
}

export class LightLeak {
  constructor(mountEl, o) {
    this.o = { dur: 0.8, peak: 0.95, flash: 0.9, color: P.gold, ...o };
    this.root = layer(mountEl, o.z || 12);
    Object.assign(this.root.style, { opacity: '0', mixBlendMode: 'screen' });
    const col = this.o.color;
    this.blobs = [
      { w: 1400, h: 1100, y: 260, c: col, a: 0.95, dx: 1.0 },
      { w: 1000, h: 1500, y: 900, c: '#ff7a2f', a: 0.7, dx: -0.8 },
      { w: 1700, h: 700, y: 1450, c: '#ffe2a0', a: 0.6, dx: 1.3 },
    ].map((b) => {
      const d = document.createElement('div');
      Object.assign(d.style, { position: 'absolute', left: '0', top: '0', width: b.w + 'px', height: b.h + 'px',
        background: `radial-gradient(ellipse at 50% 50%, ${b.c} 0%, ${b.c}99 22%, ${b.c}00 70%)`, opacity: String(b.a) });
      this.root.appendChild(d);
      return { ...b, el: d };
    });
    this.white = document.createElement('div');
    Object.assign(this.white.style, { position: 'absolute', inset: '0', background: '#fff8ea', opacity: '0' });
    this.root.appendChild(this.white);
  }
  update(t) {
    const o = this.o, h = o.dur / 2;
    const x = (t - (o.at - h)) / o.dur;                           // 0..1 across the leak, 0.5 = cut
    if (x < 0 || x > 1) { this.root.style.opacity = '0'; return; }
    const shape = Math.sin(Math.PI * x);
    this.root.style.opacity = String((o.peak * Math.pow(shape, 0.8)).toFixed(4));
    for (const b of this.blobs) {
      const px = 540 - b.w / 2 + b.dx * (x - 0.5) * 900;
      b.el.style.transform = `translate(${px.toFixed(2)}px, ${(b.y - b.h / 2).toFixed(2)}px)`;
    }
    const f = t < o.at ? Math.pow(clamp01(1 - (o.at - t) / (h * 0.5)), 2) : Math.pow(clamp01(1 - (t - o.at) / (h * 0.9)), 1.6);
    this.white.style.opacity = String((o.flash * f).toFixed(4));
  }
}

export const HYBRID_OVERLAYS = { footage: FootageLayer, kenBurns: FootageLayer, goldLabel: GoldLabel, lightLeak: LightLeak };
