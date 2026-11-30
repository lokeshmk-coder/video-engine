import fs from 'node:fs';
function rep(p, pairs){ let s=fs.readFileSync(p,'utf8'); const eol=s.includes('\r\n'); for(const [a0,b0] of pairs){ const a=eol?a0.replace(/\n/g,'\r\n'):a0, b=eol?b0.replace(/\n/g,'\r\n'):b0; if(s.split(a).length!==2) throw new Error('no unique match: '+a.slice(0,70)); s=s.replace(a,()=>b);} fs.writeFileSync(p,s); }
rep('rig-v2/world/atm-world.js',[
[`    const rim = new THREE.PointLight(0xffb627, 0.1, 0.5, 2); rim.position.set(0, 0.04, 0.37); this.group.add(rim);\n`,``],
[`const zStart = 0.345 + this.LEN / 2 + 0.34, zEnd`,`const zStart = 0.345 + this.LEN / 2 + 0.42, zEnd`],
[`    this.card.position.z = zStart + (zEnd - zStart) * u;`,`    this.card.visible = t >= o.inAt;
    this.card.position.z = zStart + (zEnd - zStart) * u;`],
]);
// credits: shot A is no longer footage
const c='assets/hidden-01/CREDITS.md'; let m=fs.readFileSync(c,'utf8');
m=m.replace(/\| L2 card in \| pexels:7252272 .*\n/, '');
m=m.replace('Built from primitives\nin code (`rig-v2/world/atm-world.js`): the ATM,', 'Built from primitives\nin code (`rig-v2/world/atm-world.js`): the ATM, the generic card going into the slot,');
fs.writeFileSync(c,m);
console.log('ok');
