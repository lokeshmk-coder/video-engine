// Hidden Tech #1: shot A becomes a fully 3D card going into the 3D ATM's slot (the composite over footage 7252272 is dropped).
import fs from 'node:fs';
function rep(p, pairs){ let s=fs.readFileSync(p,'utf8'); const eol=s.includes('\r\n'); for(const [a0,b0] of pairs){ const a=eol?a0.replace(/\n/g,'\r\n'):a0, b=eol?b0.replace(/\n/g,'\r\n'):b0; if(s.split(a).length!==2) throw new Error('no unique match: '+a.slice(0,70)); s=s.replace(a,()=>b);} fs.writeFileSync(p,s); }
let cfg = fs.readFileSync('config/hidden-01-atm.js','utf8');
// drop the slot footage overlay + card composite
const start = cfg.indexOf("{ type: 'footage', id: 'A1'"), end = cfg.indexOf("{ type: 'captionShade', start: x.aCut, end: x.chipCut },");
if (start < 0 || end < 0) throw new Error('A1 block not found');
cfg = cfg.slice(0, start) + cfg.slice(end);
fs.writeFileSync('config/hidden-01-atm.js', cfg);
rep('config/hidden-01-atm.js',[
[`        A1: { src: 'pexels-7252272.mp4', in: 2.5, dur: 4.5, zoom: 1.4, crop: [0.414, 1], pre: 'eq=gamma=1.3' },\n`,``],
[`    //  A1 7252272   ticket-machine slot; panel text blurred; the slip replaced by our generic card (overlay slotCard)\n`,``],
[`      const kpWin = [[B.pin.start - 0.03, B.network.start - 0.01]];`,`      const kpWin = [[B.pin.start - 0.03, B.network.start - 0.01]];
      const insWin = [[x.aCut, x.eCut + 0.02]];`],
[`show: [kpWin[0], [B.network.start - 0.01, x.travels + 0.9], diveWin[0], l9Win[0], l10Win[0]] },`,`show: [insWin[0], kpWin[0], [B.network.start - 0.01, x.travels + 0.9], diveWin[0], l9Win[0], l10Win[0]] },
        { module: 'atmCard', at: [0.205, 1.25, 0], inAt: x.insert - 0.05, homeAt: x.cardWord + 0.28, show: insWin },`],
[`        // chip
        C(x.chipCut - 0.02, add(CHIP, [0, 0, 8.6]), CHIP, 34, { hold: true }),`,`        // the card goes into the slot
        C(x.aCut + 0.01, Kp([0.1, 1.4, 0.92]), Kp([0.2, 1.25, 0.42]), 34, { hold: true }),
        C(x.eCut, Kp([0.13, 1.37, 0.84]), Kp([0.205, 1.25, 0.4]), 34, { ease: 'linear' }),
        // chip
        C(x.chipCut - 0.02, add(CHIP, [0, 0, 8.6]), CHIP, 34, { hold: true }),`],
[`street(0), street(x.chipCut - 0.03), macro(x.chipCut - 0.02),`,`street(0), street(x.aCut), macro(x.aCut + 0.01),`],
[`{ type: 'captionShade', start: 0, end: x.aCut, top: 1180, bottom: 1560, peak: 0.6 },`,`{ type: 'captionShade', start: 0, end: x.aCut, top: 1180, bottom: 1560, peak: 0.6 },
        { type: 'flash', at: x.aCut, dur: 0.25, peak: 0.25, color: '#fff3d6' },`],
[`{ name: 'card-insert', at: x.cardWord - 0.35, gain: -9 },`,`{ name: 'card-insert', at: x.cardWord - 0.22, gain: -9 },`],
]);
rep('rig-v2/world/atm-world.js',[
[`export const ATM_WORLD = {`,`// ---------------------------------------------------------------- the generic card, going into the slot
export class AtmCard extends Module {
  constructor(ctx, o) {
    super(ctx, o, 'atmCard');
    const tex = canvasTex(640, 1024, (g, W, H) => {
      const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#c6cedd'); bg.addColorStop(0.55, '#7f8dab'); bg.addColorStop(1, '#2a3c68');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = '#0b1530'; g.fillRect(0, 700, W, 324);
      g.fillStyle = '#ffb627'; g.fillRect(0, 692, W, 10);
    });
    const face = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.42, envMap: ctx.env, envMapIntensity: 0.7, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.1 });
    const edge = new THREE.MeshStandardMaterial({ color: 0x8e99b2, metalness: 0.9, roughness: 0.35, envMap: ctx.env });
    this.LEN = 0.17; this.WID = 0.108;
    this.card = new THREE.Group(); this.group.add(this.card);
    this.card.add(new THREE.Mesh(new THREE.BoxGeometry(this.WID, 0.0018, this.LEN), [edge, edge, face, face, edge, edge]));
    // gold chip near the leading edge (the end that goes in first)
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9a233, metalness: 1, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.1, emissive: GOLD.clone(), emissiveIntensity: 0.16 });
    const chip = new THREE.Group(); chip.position.set(-0.018, 0.0016, -this.LEN / 2 + 0.05); this.card.add(chip);
    for (const [x, z, w, d] of [[-0.0115, -0.0085, 0.0105, 0.0075], [-0.0115, 0, 0.0105, 0.0075], [-0.0115, 0.0085, 0.0105, 0.0075], [0.0115, -0.0085, 0.0105, 0.0075], [0.0115, 0, 0.0105, 0.0075], [0.0115, 0.0085, 0.0105, 0.0075], [0, -0.0085, 0.0105, 0.0075], [0, 0.0085, 0.0105, 0.0075], [0, 0, 0.0105, 0.0075]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.0012, d), gold); p.position.set(x, 0, z); chip.add(p);
    }
    const key = new THREE.SpotLight(0xfff0d8, 2.2, 2.2, 0.8, 0.8, 2); key.position.set(-0.15, 0.55, 0.75); key.target.position.set(0, 0, 0.42); this.group.add(key, key.target);
    const rim = new THREE.PointLight(0xffb627, 0.1, 0.5, 2); rim.position.set(0, 0.04, 0.37); this.group.add(rim);
  }
  update(t) {
    const o = this.o, u = easeInOut((t - o.inAt) / (o.homeAt - o.inAt));
    // slot mouth at z = 0.345: starts in front of the camera's frame, ends with 45 % still showing
    const zStart = 0.345 + this.LEN / 2 + 0.34, zEnd = 0.345 + this.LEN * 0.05;
    this.card.position.z = zStart + (zEnd - zStart) * u;
    this.card.position.y = 0.05 * (1 - u) * (1 - u);
    this.card.rotation.x = -0.1 * (1 - u);
  }
}

export const ATM_WORLD = {
  atmCard: AtmCard,`],
]);
console.log('ok');
