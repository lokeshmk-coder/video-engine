// Hidden Tech #1: the street plate's paint-outs become a shallow-focus defocus of everything behind the road.
import fs from 'node:fs';
const p='config/hidden-01-atm.js'; let s=fs.readFileSync(p,'utf8');
const re=/D1: \{ src: 'pexels-34679319\.mp4', in: 0, dur: 16, zoom: 1\.3, crop: \[0\.98, 0\.71\], pre: '[^']*' \},/;
if(!re.test(s)) throw new Error('D1 not found');
s=s.replace(re,()=>`D1: { src: 'pexels-34679319.mp4', in: 0, dur: 16, zoom: 1.3, crop: [0.98, 0.71], pre: "split[dofA][dofB];[dofB]gblur=sigma=16,format=yuva444p,geq=lum='lum(X,Y)':cb='cb(X,Y)':cr='cr(X,Y)':a='255*clip((1285-Y)/70,0,1)'[dofC];[dofA][dofC]overlay=format=auto" },`);
s=s.replace("billboards painted out in the conform;","everything behind the road defocused in the conform (shallow-focus look: all signs and billboards unreadable);");
fs.writeFileSync(p,s);
const c='assets/hidden-01/CREDITS.md'; let m=fs.readFileSync(c,'utf8');
m=m.replace('Every billboard and the red banners painted over as blank panels before the grade; plate text gone.','Everything behind the road strongly defocused before the grade (shallow-focus look), so every billboard, banner and road sign is unreadable.');
m=m.replace('Batumi, Georgia (read from a billboard, then removed)','Batumi, Georgia (read from a billboard, then defocused)');
fs.writeFileSync(c,m);
console.log('ok');
