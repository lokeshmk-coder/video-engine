/*
 * iPhone mock with an approximate Instagram Reels interface (generic shapes, no Instagram artwork),
 * for checking what the app's overlay covers. The real interface varies by app version and device.
 *   iphoneSheet(browser, { title, note, frames: [[pngPath, label]], guides, out })
 */
import fs from 'node:fs';
import { FORMATS } from '../../../brand/formats.mjs';
import { PALETTE } from '../../../brand/brand.mjs';

const f = FORMATS['9x16'], vw = 393, vh = Math.round(vw * 16 / 9), k = vw / 1080, b64 = (p) => `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;
const phone = (img, guides) => `<div class="phone"><div class="screen"><div class="status"><span>9:41</span><span>●●● ▮</span></div>
  <div class="video" style="background-image:url(${img})">
    ${guides ? `<div class="g" style="top:${f.safe.top * k}px;bottom:${(1920 - f.safe.bottom) * k}px;left:${f.safe.left * k}px;right:${(1080 - f.safe.right) * k}px"></div><div class="g rail" style="top:${f.safe.railY * k}px;left:${f.safe.railX * k}px;right:0;bottom:${(1920 - f.safe.bottom) * k}px"></div>` : ''}
    <div class="top"><b>Reels</b><i class="ic"></i></div>
    <div class="rail-ui">${['♥', '💬', '↗', '⋯'].map((s) => `<div><span>${s}</span><small>${s === '⋯' ? '' : '1.2K'}</small></div>`).join('')}<div class="sq"></div></div>
    <div class="cap"><div class="who"><i></i><b>offpagemedia</b><em>Follow</em></div><div>Three leaders. One room. A world watching. Donald Trump, Xi…</div><div class="aud">♫ offpagemedia · Original audio</div></div>
  </div><div class="tabs">${'⌂ ⌕ ⊕ ▶ ◯'.split(' ').map((s) => `<span>${s}</span>`).join('')}</div></div><div class="lbl">LABEL</div></div>`;
const css = `body{margin:0;background:#2A2A2A;font:14px/1.3 -apple-system,Arial,sans-serif;color:#fff}h1{font:600 22px Arial;margin:24px 32px 4px;color:${PALETTE.ivory}}p{margin:0 32px 18px;color:#bbb}
.row{display:flex;gap:26px;padding:0 32px 32px}.phone{width:${vw + 24}px}.phone>.screen{width:${vw}px;height:852px;border-radius:50px;overflow:hidden;background:#000;position:relative;border:12px solid #0b0b0b;box-shadow:0 0 0 2px #444}
.lbl{text-align:center;margin-top:10px;color:#ddd;font:600 14px Arial}
.status{height:54px;display:flex;justify-content:space-between;align-items:center;padding:0 30px;font-weight:600;font-size:15px}.video{position:relative;width:${vw}px;height:${vh}px;background-size:cover}
.top{position:absolute;top:10px;left:14px;right:14px;display:flex;justify-content:space-between;font-size:20px;text-shadow:0 1px 3px #000}.ic{width:22px;height:18px;border:2px solid #fff;border-radius:5px}
.rail-ui{position:absolute;right:10px;bottom:16px;display:flex;flex-direction:column;align-items:center;gap:16px;text-shadow:0 1px 3px #000}.rail-ui div{display:flex;flex-direction:column;align-items:center;font-size:24px}.rail-ui small{font-size:11px}.rail-ui .sq{width:28px;height:28px;border:2px solid #fff;border-radius:6px}
.cap{position:absolute;left:12px;right:64px;bottom:14px;text-shadow:0 1px 3px #000;font-size:13px}.cap div{margin-top:6px}.who{display:flex;align-items:center;gap:8px}.who i{width:28px;height:28px;border-radius:50%;background:${PALETTE.signal}}.who em{font-style:normal;border:1px solid #fff;border-radius:6px;padding:1px 8px;font-size:12px}.aud{font-size:12px;opacity:.9}
.tabs{position:absolute;bottom:0;left:0;right:0;height:${852 - 54 - vh}px;background:#000;display:flex;justify-content:space-around;align-items:center;font-size:22px;border-top:1px solid #222}
.g{position:absolute;border:2px dashed ${PALETTE.signal};box-sizing:border-box}.g.rail{border-color:#ff5a5a;background:rgba(255,90,90,.12)}`;


export async function iphoneSheet(browser, { title, note, frames, guides, out }) {
  const page = await (await browser.newContext({ viewport: { width: frames.length * (vw + 24) + (frames.length - 1) * 26 + 64, height: 1000 }, deviceScaleFactor: 3 })).newPage();
  await page.setContent(`<style>${css}</style><h1>${title}</h1><p>${note} The Instagram interface is an approximate mock drawn with generic shapes; its real position varies by app version and device, and this does not guarantee identical placement.${guides ? ' Yellow: brand 9:16 safe zone (brand/formats.mjs). Red: action-rail area.' : ''}</p><div class="row">${frames.map(([p, label]) => phone(b64(p), guides).replace('LABEL', label)).join('')}</div>`);
  await page.screenshot({ path: out, fullPage: true });
  await page.close();
}
