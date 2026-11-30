/*
 * DOODLE CHARACTERS + PROPS (all original designs; no brand marks anywhere).
 * Origin of every standing character is its bottom centre; (x, y, s, options).
 */
(function () {
  'use strict';
  const D = window.DOODLE, { C, R, withT, sid, brnd, rnd, mix, text, rrect, shadow, clamp } = D;

  // ---- faces: happy | worried | sweating | sleeping | xeyes | neutral | ooh ----
  function face(cx, cy, w, expr, key = '') {
    const c = D.ctx, j = (i) => (brnd('face' + key, i) - 0.5) * Math.min(2, w * 0.02);
    c.save(); c.translate(cx + j(0), cy + j(1));
    c.strokeStyle = C.ink; c.fillStyle = C.ink; c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = Math.max(2.6, w * 0.065);
    const ex = w * 0.27, ey = -w * 0.08, er = w * 0.078;
    const ln = (a, b, d, e) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
    for (const sx of [-1, 1]) {
      const x = sx * ex;
      if (expr === 'xeyes') { const k = er * 1.5; ln(x - k, ey - k, x + k, ey + k); ln(x + k, ey - k, x - k, ey + k); }
      else if (expr === 'sleeping') { c.beginPath(); c.arc(x, ey - er * 0.6, er * 1.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
      else { c.beginPath(); c.arc(x, ey, expr === 'ooh' ? er * 1.25 : er, 0, 7); c.fill(); }
      if (expr === 'worried' || expr === 'sweating') ln(x + sx * er * 2.2, ey - er * 2.3, x - sx * er * 1.4, ey - er * 3.6);
    }
    const my = w * 0.2;
    c.beginPath();
    if (expr === 'happy') { c.arc(0, my - w * 0.1, w * 0.2, 0.14 * Math.PI, 0.86 * Math.PI); c.stroke(); }
    else if (expr === 'worried') { c.arc(0, my + w * 0.17, w * 0.17, 1.22 * Math.PI, 1.78 * Math.PI); c.stroke(); }
    else if (expr === 'sweating' || expr === 'ooh') { c.ellipse(0, my + w * 0.02, w * 0.085, w * 0.11, 0, 0, 7); c.fill(); }
    else if (expr === 'sleeping') { c.arc(0, my, w * 0.05, 0, 7); c.stroke(); }
    else if (expr === 'xeyes') { c.moveTo(-w * 0.19, my); c.lineTo(-w * 0.095, my - w * 0.07); c.lineTo(0, my); c.lineTo(w * 0.095, my - w * 0.07); c.lineTo(w * 0.19, my); c.stroke(); }
    else { c.moveTo(-w * 0.13, my); c.lineTo(w * 0.13, my); c.stroke(); }
    c.restore();
  }
  function drop(x, y, s) {
    const c = D.ctx; c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath(); c.moveTo(0, -20); c.bezierCurveTo(14, -2, 12, 14, 0, 14); c.bezierCurveTo(-12, 14, -14, -2, 0, -20); c.closePath();
    c.fillStyle = C.drop; c.fill(); c.lineWidth = 3; c.strokeStyle = C.ink; c.lineJoin = 'round'; c.stroke(); c.restore();
  }
  // sweat flying off both sides of a head at (x, y); r = head half-width
  function sweat(x, y, r, n = 3, key = 'sw') {
    for (let i = 0; i < n; i++) {
      const ph = (D.t * 1.6 + rnd(key, i)) % 1, side = i % 2 ? 1 : -1;
      const c = D.ctx; c.save(); c.globalAlpha *= clamp(1.2 - ph);
      drop(x + side * (r + 8 + ph * 30), y - 14 + i * 12 + ph * ph * 46, 0.8 + rnd(key + 's', i) * 0.4); c.restore();
    }
  }
  function zzz(x, y, s) { for (let i = 0; i < 3; i++) { const ph = (D.t * 0.5 + i / 3) % 1; D.ctx.save(); D.ctx.globalAlpha *= 1 - ph; text('z', x + ph * 50 * s + i * 4, y - ph * 80 * s, { size: (28 + ph * 22) * Math.max(1, s), deco: true, key: 'z' + i }); D.ctx.restore(); } }

  // ---- SERVER cabinet (turns red when overloaded) ----
  function server(x, y, s, o = {}) {
    const { expr = 'happy', red = 0, key = 'srv', wave = 0 } = o; sid(key);
    withT(x, y, s, s, o.rot || 0, () => {
      shadow(0, 4, 250);
      R.rect(-82, -16, 44, 18, { fill: C.ink, strokeWidth: 3 }); R.rect(38, -16, 44, 18, { fill: C.ink, strokeWidth: 3 });
      if (wave) {
        const a = Math.sin(D.t * 9) * 16;
        R.line(98, -200, 150, -262 + a, { strokeWidth: 6 }); R.circle(152, -268 + a, 22, { fill: C.white, strokeWidth: 4 });
        if (wave > 1) { R.line(-98, -200, -150, -262 - a, { strokeWidth: 6 }); R.circle(-152, -268 - a, 22, { fill: C.white, strokeWidth: 4 }); }
      }
      R.path(rrect(-100, -336, 200, 322, 18), { fill: mix(C.blue, C.red, red), strokeWidth: 6 });
      for (let i = 0; i < 3; i++) {
        const yy = -158 + i * 44;
        R.rect(-78, yy, 156, 30, { fill: mix(C.white, C.pink, red), strokeWidth: 3.5 });
        const c = D.ctx; c.fillStyle = red > 0.5 ? C.redD : C.greenD; c.beginPath(); c.arc(56, yy + 15, 7, 0, 7); c.fill();
        c.strokeStyle = C.ink; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-62, yy + 15); c.lineTo(10, yy + 15); c.stroke();
      }
      face(0, -250, 150, expr, key);
      if (expr === 'sweating') sweat(0, -270, 100, 4, key);
      if (expr === 'sleeping') zzz(70, -340, 1);
    });
  }

  // ---- ENVELOPE character (centred) ----
  function envelope(x, y, s, o = {}) {
    const { expr = 'happy', rot = 0, key = 'env', legs = false, wave = false, fill = C.cream } = o; sid(key);
    withT(x, y, s, s, rot, () => {
      if (legs) { R.line(-26, 44, -30, 72, { strokeWidth: 4.5 }); R.line(26, 44, 30, 72, { strokeWidth: 4.5 }); }
      if (wave) { const a = Math.sin(D.t * 10 + rnd(key) * 6) * 12; R.line(64, -4, 94, -44 + a, { strokeWidth: 4.5 }); R.line(-64, 4, -88, 26, { strokeWidth: 4.5 }); }
      R.rect(-65, -45, 130, 90, { fill, strokeWidth: 4.5 });
      R.line(-63, -43, 0, -12, { strokeWidth: 3.5, roughness: 0.8 }); R.line(63, -43, 0, -12, { strokeWidth: 3.5, roughness: 0.8 });
      if (expr) face(0, 20, 60, expr, key);
    });
  }
  // plain order ticket / tiny envelope for piles (no face, cheap)
  function ticket(x, y, s, rot, kind, key) {
    const c = D.ctx; c.save(); c.translate(x, y); c.rotate(rot + (brnd('tk' + key) - 0.5) * 0.03); c.scale(s, s);
    c.lineWidth = 3.4; c.strokeStyle = C.ink; c.lineJoin = 'round'; c.lineCap = 'round';
    if (kind) {                                   // envelope
      c.fillStyle = C.cream; c.beginPath(); c.rect(-40, -27, 80, 54); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-40, -27); c.lineTo(0, 4); c.lineTo(40, -27); c.stroke();
    } else {                                      // order ticket
      c.fillStyle = C.white; c.beginPath(); c.rect(-27, -38, 54, 76); c.fill(); c.stroke();
      c.lineWidth = 2.6; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-15, -18 + i * 17); c.lineTo(15 - (i === 2 ? 12 : 0), -18 + i * 17); c.stroke(); }
    }
    c.restore();
  }
  function mailIcon(x, y, s) { sid('mailicon'); withT(x, y, s, s, 0, () => { R.rect(-38, -26, 76, 52, { fill: C.cream, strokeWidth: 4 }); R.line(-36, -24, 0, 6, { strokeWidth: 3.5, roughness: 0.7 }); R.line(36, -24, 0, 6, { strokeWidth: 3.5, roughness: 0.7 }); }); }
  function spinner(cx, cy, r, ang) {
    const c = D.ctx; c.save(); c.translate(cx + (brnd('spx') - 0.5) * 1.5, cy + (brnd('spy') - 0.5) * 1.5); c.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = ang + (i / 10) * Math.PI * 2, k = i / 9;
      c.strokeStyle = C.ink; c.globalAlpha = 0.12 + 0.88 * k; c.lineWidth = r * (0.12 + 0.12 * k);
      c.beginPath(); c.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke();
    }
    c.restore();
  }

  // ---- PHONE character with a generic mail app ----
  function phone(x, y, s, o = {}) {
    const { expr = 'worried', spin = 0, key = 'phone', status = '', arms = true } = o; sid(key);
    withT(x, y, s, s, o.rot || 0, () => {
      shadow(0, 6, 350);
      if (arms) { R.curve([[-148, -300], [-205, -330], [-222, -410]], { strokeWidth: 6 }); R.curve([[148, -300], [205, -330], [222, -410]], { strokeWidth: 6 }); R.circle(-224, -418, 24, { fill: C.white, strokeWidth: 4 }); R.circle(224, -418, 24, { fill: C.white, strokeWidth: 4 }); }
      R.path(rrect(-150, -566, 300, 560, 38), { fill: C.blueD, strokeWidth: 6.5 });
      R.path(rrect(-126, -528, 252, 474, 14), { fill: '#F3F6F1', strokeWidth: 4 });
      R.rect(-126, -528, 252, 78, { fill: C.blue, strokeWidth: 3.5 });
      mailIcon(-82, -489, 0.62);
      text('MAIL', -44, -487, { size: 48, align: 'left', key: key + 'mail' });
      sid(key + 'rows');
      for (let i = 0; i < 2; i++) R.rect(-104, -432 + i * 56, 208, 40, { fill: '#E6E3D8', stroke: C.greyD, strokeWidth: 3 });
      spinner(0, -262, 46, spin);
      if (status) text(status, 0, -196, { size: 30, key: key + 'status' });
      face(0, -118, 138, expr, key);
      R.line(-40, -30, 40, -30, { strokeWidth: 5 });
    });
    if (expr === 'sweating' || o.sweat) drop(x + 172 * s, y - 520 * s + ((D.t * 60) % 60) * s, 1.5 * s);
  }

  // ---- stick figures: cook (chef hat), supervisor (clipboard), doorman (cap) ----
  function person(x, y, s, o = {}) {
    const { expr = 'happy', hat = 'chef', prop = null, red = 0, pose = 'idle', walk = null, flip = false, key = 'p', sy = 1, sx = 1, tie = false } = o; sid(key);
    withT(x, y, s * sx * (flip ? -1 : 1), s * sy, o.rot || 0, () => {
      const sw = 5.5;
      let lx = -24, rx = 24, ly = 0, ry = 0;
      if (walk != null) { const a = Math.sin(walk * Math.PI * 2); lx = a * 30; rx = -a * 30; ly = -Math.max(0, -a) * 12; ry = -Math.max(0, a) * 12; }
      R.line(0, -95, lx, ly, { strokeWidth: sw }); R.line(0, -95, rx, ry, { strokeWidth: sw });
      R.line(0, -95, 0, -172, { strokeWidth: sw });
      if (hat === 'chef') R.rect(-20, -158, 40, 60, { fill: C.white, strokeWidth: 3.5 });
      let L = [-38, -106], Rr = [38, -106];
      const wob = Math.sin(D.t * 11 + rnd(key) * 6);
      if (pose === 'up') { L = [-50, -226 + wob * 8]; Rr = [50, -226 - wob * 8]; }
      else if (pose === 'cook') { Rr = [50, -134 + wob * 5]; L = [-34, -112]; }
      else if (pose === 'hold') { Rr = [42, -138]; L = [-30, -112]; }
      else if (pose === 'carry') { Rr = [26, -98]; L = [-30, -110]; }
      else if (pose === 'wave') { Rr = [54, -222 + wob * 10]; }
      else if (pose === 'point') { Rr = [62, -168]; }
      R.line(0, -160, L[0], L[1], { strokeWidth: sw }); R.line(0, -160, Rr[0], Rr[1], { strokeWidth: sw });
      if (tie) R.poly([[-14, -170], [14, -156], [14, -170], [-14, -156]], { fill: C.red, strokeWidth: 3 });
      if (prop === 'clipboard') { R.rect(Rr[0] - 6, Rr[1] - 44, 48, 62, { fill: C.wood, strokeWidth: 4 }); R.rect(Rr[0] + 8, Rr[1] - 50, 20, 10, { fill: C.grey, strokeWidth: 3 }); const c = D.ctx; c.strokeStyle = C.ink; c.lineWidth = 2.6; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(Rr[0] + 4, Rr[1] - 26 + i * 13); c.lineTo(Rr[0] + 32, Rr[1] - 26 + i * 13); c.stroke(); } }
      if (prop === 'suitcase') { R.arc(Rr[0], Rr[1] + 6, 24, 20, Math.PI, 2 * Math.PI, false, { strokeWidth: 4 }); R.rect(Rr[0] - 26, Rr[1] + 6, 52, 38, { fill: '#B98B5E', strokeWidth: 4 }); }
      if (prop === 'spoon') { R.line(Rr[0], Rr[1], Rr[0] + 16, Rr[1] - 44, { strokeWidth: 4.5 }); R.ellipse(Rr[0] + 19, Rr[1] - 54, 20, 26, { fill: C.grey, strokeWidth: 3.5 }); }
      if (hat === 'chef') { R.circle(-24, -276, 40, { fill: C.white, strokeWidth: 4 }); R.circle(24, -276, 40, { fill: C.white, strokeWidth: 4 }); R.circle(0, -288, 48, { fill: C.white, strokeWidth: 4 }); }
      R.circle(0, -206, 74, { fill: mix(C.skin, C.red, red), strokeWidth: sw });
      if (hat === 'chef') R.rect(-31, -262, 62, 24, { fill: C.white, strokeWidth: 4 });
      if (hat === 'cap') { R.path('M -38 -232 Q -34 -282 4 -282 Q 38 -280 38 -232 Z', { fill: C.blueD, strokeWidth: 4.5 }); R.line(30, -234, 64, -228, { strokeWidth: 6 }); }
      if (hat === 'hair') { R.curve([[-30, -236], [-12, -252], [6, -240], [22, -250], [32, -234]], { strokeWidth: 5 }); }
      face(0, -200, 60, expr, key);
    });
    if (expr === 'sweating') sweat(x, y - 214 * s * sy, 40 * s, 3, key);
  }

  // ---- kitchen station (= one server: tiny server icon on the front) ----
  function station(x, y, s, o = {}) {
    const { lit = 1, key = 'st' } = o, on = lit > 0.5; sid(key);
    withT(x, y, s, s, 0, () => {
      R.rect(-80, -104, 160, 104, { fill: on ? C.wood : C.grey, strokeWidth: 5 });
      R.rect(-90, -120, 180, 20, { fill: on ? '#F1DBB8' : '#B4B0A4', strokeWidth: 4 });
      R.rect(-24, -82, 48, 62, { fill: on ? C.blue : '#A9A9A2', strokeWidth: 3.5 });
      const c = D.ctx; c.strokeStyle = C.ink; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-14, -66 + i * 14); c.lineTo(14, -66 + i * 14); c.stroke(); }
      c.fillStyle = on ? C.greenD : '#5d5d5d'; c.beginPath(); c.arc(10, -32, 5, 0, 7); c.fill();
      R.rect(-64, -152, 54, 32, { fill: on ? '#8FA3B5' : '#9A9A94', strokeWidth: 4 }); R.line(-72, -142, -64, -142, { strokeWidth: 4 }); R.line(-10, -142, -2, -142, { strokeWidth: 4 });
      if (on) { const ph = D.t * 2.2 + rnd(key) * 5; for (let i = 0; i < 2; i++) { const bx = -48 + i * 22, a = Math.sin(ph + i) * 6; R.curve([[bx, -160], [bx + a, -176], [bx - a, -192], [bx + a * 0.6, -208]], { strokeWidth: 3, stroke: C.greyD, roughness: 0.8 }); } }
      else R.rect(-80, -104, 160, 104, { fill: 'rgba(20,33,61,0.42)', fillStyle: 'hachure', hachureGap: 9, fillWeight: 2.2, stroke: 'none' });
    });
  }

  // ---- Wi-Fi router character ----
  function router(x, y, s, o = {}) {
    const key = o.key || 'router'; sid(key);
    withT(x, y, s, s, 0, () => {
      shadow(0, 4, 300);
      R.line(-70, -96, -92, -200, { strokeWidth: 6 }); R.line(70, -96, 92, -200, { strokeWidth: 6 });
      R.circle(-93, -206, 20, { fill: C.ink, strokeWidth: 3 }); R.circle(93, -206, 20, { fill: C.ink, strokeWidth: 3 });
      R.path(rrect(-130, -110, 260, 108, 18), { fill: '#DDE6CC', strokeWidth: 6 });
      const c = D.ctx; c.fillStyle = C.greenD; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-96 + i * 20, -24, 6, 0, 7); c.fill(); }
      face(0, -62, 92, o.expr || 'happy', key);
      const n = o.waves == null ? 3 : o.waves;
      for (let i = 0; i < n; i++) R.arc(0, -214, 90 + i * 76, 90 + i * 76, Math.PI * 1.22, Math.PI * 1.78, false, { strokeWidth: 7, roughness: 0.9 });
    });
  }

  // ---- door (sign above), open: 0..1 ----
  function door(x, y, s, o = {}) {
    const { open = 0, sign = '', key = 'door', lock = false } = o; sid(key);
    withT(x, y, s, s, 0, () => {
      R.rect(-100, -384, 200, 384, { fill: '#8C6E54', strokeWidth: 6 });
      R.rect(-82, -366, 164, 366, { fill: '#3A3340', strokeWidth: 4 });
      const w = 164 * (1 - open * 0.78);
      R.rect(-82, -366, w, 366, { fill: '#D2A679', strokeWidth: 4.5 });
      if (open < 0.4) { R.circle(-82 + w - 26, -180, 18, { fill: C.gold, strokeWidth: 3.5 }); }
      if (lock && open < 0.4) { R.arc(0, -262, 44, 50, Math.PI, 2 * Math.PI, false, { strokeWidth: 6 }); R.path(rrect(-32, -262, 64, 52, 8), { fill: C.gold, strokeWidth: 4.5 }); const c = D.ctx; c.fillStyle = C.ink; c.beginPath(); c.arc(0, -240, 7, 0, 7); c.fill(); c.fillRect(-3, -240, 6, 16); }
      if (sign) { const sw = D.measure(sign, 38) + 40; R.path(rrect(-sw / 2, -462, sw, 58, 8), { fill: C.white, strokeWidth: 4 }); text(sign, 0, -431, { size: 38, key: key + 'sign' }); }
    });
  }

  // ---- generic hooded figure with a laptop (for the "not a hack" cross-out) ----
  function hacker(x, y, s) {
    sid('hacker');
    withT(x, y, s, s, 0, () => {
      shadow(0, 4, 300);
      R.path('M -118 0 Q -128 -150 -64 -214 Q 0 -268 64 -214 Q 128 -150 118 0 Z', { fill: '#66728C', strokeWidth: 6 });
      R.ellipse(0, -138, 104, 118, { fill: C.ink, strokeWidth: 3 });
      const c = D.ctx; c.fillStyle = C.white; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * 20, -146, 9, 6, sx * 0.3, 0, 7); c.fill(); }
      R.path(rrect(-96, -74, 192, 78, 8), { fill: C.grey, strokeWidth: 5 });
      R.line(-118, 6, 118, 6, { strokeWidth: 7 });
      R.circle(0, -34, 20, { fill: C.greyD, strokeWidth: 3 });
    });
  }
  function stamp(x, y, s, rot, str, size = 124) {
    const w = D.measure(str, size) + 90, h = size + 70; sid('stamp' + str);
    withT(x, y, s, s, rot, () => {
      R.rect(-w / 2, -h / 2, w, h, { stroke: C.redD, strokeWidth: 10, fill: 'rgba(200,64,47,0.10)', roughness: 2 });
      R.rect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32, { stroke: C.redD, strokeWidth: 4, roughness: 1.6 });
      text(str, 0, 4, { size, color: C.redD, key: 'stamp' + str });
    });
  }
  // control box with a lever; ang: +0.6 (forward) .. -0.6 (pulled back)
  function leverBox(x, y, s, ang, label) {
    sid('lever');
    withT(x, y, s, s, 0, () => {
      shadow(0, 4, 430);
      withT(0, -150, 1, 1, ang, () => { R.line(0, 0, 0, -186, { strokeWidth: 13 }); R.circle(0, -200, 70, { fill: C.red, strokeWidth: 6 }); });
      R.path(rrect(-190, -156, 380, 152, 16), { fill: C.blue, strokeWidth: 6 });
      R.rect(-74, -172, 148, 22, { fill: C.ink, strokeWidth: 3 });
      text(label, 0, -76, { size: 46, key: 'leverlabel' });
    });
  }
  function clock(x, y, s, hAng, mAng) {
    sid('clock');
    withT(x, y, s, s, 0, () => {
      R.line(-90, 150, -128, 200, { strokeWidth: 8 }); R.line(90, 150, 128, 200, { strokeWidth: 8 });
      R.circle(-120, -150, 90, { fill: C.gold, strokeWidth: 6 }); R.circle(120, -150, 90, { fill: C.gold, strokeWidth: 6 });
      R.circle(0, 0, 360, { fill: C.white, strokeWidth: 8 });
      const c = D.ctx; c.strokeStyle = C.ink; c.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.lineWidth = i % 3 ? 4 : 8; c.beginPath(); c.moveTo(Math.sin(a) * 142, -Math.cos(a) * 142); c.lineTo(Math.sin(a) * 162, -Math.cos(a) * 162); c.stroke(); }
      R.line(0, 0, Math.sin(hAng) * 86, -Math.cos(hAng) * 86, { strokeWidth: 12, roughness: 0.8 });
      R.line(0, 0, Math.sin(mAng) * 132, -Math.cos(mAng) * 132, { strokeWidth: 7, roughness: 0.8 });
      R.circle(0, 0, 24, { fill: C.ink, strokeWidth: 3 });
    });
  }
  // globe with abstract land blobs; pins: [{x, y}] in unit-disc coords, shown: how many (fractional = popping)
  const LAND = [
    [[-200, -90], [-150, -170], [-70, -190], [-30, -130], [-60, -60], [-120, -20], [-170, -30]],
    [[-90, 20], [-40, 30], [-20, 110], [-60, 190], [-100, 120]],
    [[30, -160], [110, -200], [190, -120], [150, -50], [80, -60], [40, -100]],
    [[60, 0], [130, -20], [170, 60], [120, 150], [70, 90]],
    [[170, 150], [215, 130], [210, 190], [160, 200]],
  ];
  function globe(x, y, s, pins, shown) {
    sid('globe');
    withT(x, y, s, s, 0, () => {
      shadow(0, 268, 420);
      R.circle(0, 0, 520, { fill: C.sky, strokeWidth: 7 });
      const c = D.ctx; c.save(); c.beginPath(); c.arc(0, 0, 256, 0, 7); c.clip();
      LAND.forEach((b) => R.curve([...b, b[0], b[1]], { fill: C.green, strokeWidth: 4, roughness: 1.6 }));
      R.ellipse(0, 0, 516, 190, { stroke: 'rgba(20,33,61,0.35)', strokeWidth: 3 }); R.ellipse(0, 0, 210, 516, { stroke: 'rgba(20,33,61,0.35)', strokeWidth: 3 });
      c.restore();
      pins.forEach((p, i) => {
        const k = clamp(shown - i); if (k <= 0) return;
        const sc = D.back(k), px = p.x * 236, py = p.y * 236;
        c.save(); c.translate(px + (brnd('pin', i) - 0.5), py); c.scale(sc, sc);
        c.strokeStyle = C.ink; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -22); c.stroke();
        c.fillStyle = C.red; c.beginPath(); c.arc(0, -29, 10, 0, 7); c.fill(); c.stroke(); c.restore();
      });
    });
  }

  D.chars = { face, drop, sweat, zzz, server, envelope, ticket, mailIcon, spinner, phone, person, station, router, door, hacker, stamp, leverBox, clock, globe };
})();
