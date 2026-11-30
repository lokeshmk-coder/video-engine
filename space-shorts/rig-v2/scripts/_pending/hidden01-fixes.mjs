import fs from 'node:fs';
function rep(p, pairs){ let s=fs.readFileSync(p,'utf8'); const eol=s.includes('\r\n'); for(const [a0,b0] of pairs){ const a=eol?a0.replace(/\n/g,'\r\n'):a0, b=eol?b0.replace(/\n/g,'\r\n'):b0; if(s.split(a).length!==2) throw new Error('no unique match: '+a.slice(0,70)); s=s.replace(a,()=>b);} fs.writeFileSync(p,s); }
rep('rig-v2/world/atm-world.js',[
[`    box(0.13, 0.34, 0.07, 0, 0.1, -NW / 2 - 0.14, gw); box(0.13, 0.34, 0.07, 0, 0.1, NW / 2 + 0.14, gw);
    box(0.13, 0.06, NW + 0.35, 0, 0.26, 0, gw);`,`    this.gw = gw;
    box(0.07, 0.34, 0.07, 0, 0.1, -NW / 2 - 0.14, gw); box(0.07, 0.34, 0.07, 0, 0.1, NW / 2 + 0.14, gw);
    box(0.07, 0.05, NW + 0.35, 0, 0.26, 0, gw);`],
[`    if (alarm > 0) this.beamMat.color.copy(RED).multiplyScalar(2.2); else this.beamMat.color.copy(GOLD).multiplyScalar(1.3);`,`    if (alarm > 0) this.beamMat.color.copy(RED).multiplyScalar(2.2); else this.beamMat.color.copy(GOLD).multiplyScalar(1.3);
    this.gw.emissive.copy(alarm > 0 ? RED : GOLD); this.gw.emissiveIntensity = alarm > 0 ? 0.9 : 0.35;`],
[`    sign.position.set(0, -0.02, NW / 2 + 0.17); sign.rotation.x = -0.5; this.bin.add(sign);`,`    sign.material.color.setScalar(1.7);
    sign.position.set(0, -0.02, NW / 2 + 0.17); sign.rotation.x = -0.5; this.bin.add(sign);`],
[`th.position.set(0.08, -0.015, 0.012); th.rotation.z = -1.05; H.add(th);`,`th.position.set(0.078, -0.012, 0.01); th.rotation.z = -0.62; H.add(th);`],
]);
rep('config/hidden-01-atm.js',[
[`{ type: 'edgeFlash', at: x.catches, dur: 0.8 },`,`{ type: 'goldLabel', start: x.measures - 0.1, end: x.two - 0.1, anchor: { world: add(DISP, [0, 0.28, 0]) }, offset: [-90, -70], text: 'Sensor', size: 40 },
        { type: 'edgeFlash', at: x.catches, dur: 0.8 },`],
// plate: dim, soft unlit panels; a brighter street
[`color=0x2c3a63:t=fill`,`color=0x18203a:t=fill`], [`color=0xaab8c4:t=fill`,`color=0x222c3a:t=fill`], [`drawbox=x=740:y=1103:w=38:h=68:color=0x9fb0b8:t=fill`,`drawbox=x=740:y=1103:w=38:h=68:color=0x253040:t=fill`], [`drawbox=x=796:y=1128:w=28:h=50:color=0x9fb0b8:t=fill`,`drawbox=x=796:y=1128:w=28:h=50:color=0x28344a:t=fill`], [`color=0xa9b8bf:t=fill`,`color=0x2c384c:t=fill`],
[`start: 0, from: 0, fog: false, brightness: 1.25,`,`start: 0, from: 0, fog: false, brightness: 1.75,`],
[`from: 195, fog: false, brightness: 1.25,`,`from: 195, fog: false, brightness: 1.75,`],
// slot shot: framed further left (the hand reads sooner); the card with real perspective
[`zoom: 1.4, crop: [0.463, 1], pre:`,`zoom: 1.4, crop: [0.414, 1], pre:`],
[`[24, -40, 90, 1130, 1205, 1120, 1195], [28, -40, 500, 1125, 1215, 1105, 1205], [32, -40, 860, 1120, 1225, 1072, 1240], [40, -40, 880, 1110, 1235, 1056, 1280],
          [48, -30, 870, 1050, 1165, 1064, 1195], [55, -30, 890, 1025, 1140, 1050, 1160], [58, 190, 880, 1030, 1125, 1045, 1140], [62, 415, 860, 1030, 1095, 1036, 1100], [66, 555, 860, 1034, 1088, 1038, 1090],`,`[24, -40, 220, 1070, 1270, 1100, 1215], [28, -40, 630, 1060, 1270, 1095, 1205], [32, -40, 990, 1050, 1270, 1085, 1190], [40, -40, 1010, 1040, 1270, 1075, 1185],
          [48, -30, 1000, 1025, 1240, 1072, 1180], [55, -30, 1020, 1005, 1215, 1060, 1160], [58, 320, 1010, 1020, 1160, 1055, 1145], [62, 545, 990, 1028, 1105, 1038, 1105], [66, 685, 990, 1034, 1092, 1038, 1092],`],
[`x: 0, y: 720, w: 300, h: 330 }] },`,`x: 0, y: 720, w: 400, h: 300 }] },`],
]);
console.log('ok');
