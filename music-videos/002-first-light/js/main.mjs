/*
 * Boot + the capture contract shared with space-shorts' other rigs:
 *   window.SR_ready            { width, height, fps, frames, duration, f0, fonts }
 *   window.SR_renderFrame(i)   draws output frame i (async; pure function of i)
 *
 * URL params: mode=render (no preview UI) · layout=land|vert ·
 * w/h (canvas size; default 1920×1080 land, 1080×1920 vert) ·
 * plates=full|preview (plates/ or plates-preview/) · overlays=0 (picture only).
 * Without mode=render it plays the song and draws the frame under the playhead.
 */
import config from '../config.mjs';
import artist from '../../artist.mjs';
import { resolveConfig } from './timing.mjs';
import { Film } from './film.mjs';

const q = new URLSearchParams(location.search);
const layout = q.get('layout') === 'vert' ? 'vert' : 'land';
const W = parseInt(q.get('w') || (layout === 'vert' ? '1080' : '1920'), 10);
const H = parseInt(q.get('h') || (layout === 'vert' ? '1920' : '1080'), 10);
const render = q.get('mode') === 'render';
const plateBase = q.get('plates') === 'preview' ? 'plates-preview' : 'plates';
if (render) document.body.classList.add('render');

const cv = document.getElementById('film');
cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px';
const ctx = cv.getContext('2d', { alpha: false });

const metadata = await fetch(config.track.metadata, { cache: 'no-store' }).then((r) => r.json());
const R = resolveConfig(config, { metadata, artist });
const overlays = q.get('overlays') !== '0';   // overlays=0: picture only (no type, no line, no end card) — for thumbnails
const [features, plates] = await Promise.all([
  fetch('music/features.json', { cache: 'no-store' }).then((r) => r.json()),
  fetch(`${plateBase}/manifest.json`, { cache: 'no-store' }).then((r) => r.json()),
]);
try { await document.fonts.load(`300 40px "${R.type.font}"`); await document.fonts.load(`400 20px "${R.type.font}"`); } catch (e) { /* falls back to sans-serif */ }
const film = new Film({ R, features, plates, plateBase, layout, W, H, overlays });

window.SR_renderFrame = (i) => film.render(ctx, i);
window.SR_ready = { width: W, height: H, fps: R.fps, frames: film.frames, f0: film.f0, duration: film.frames / R.fps, layout, fonts: document.fonts.check(`300 40px "${R.type.font}"`) };

if (!render) {
  const hint = document.getElementById('hint');
  const audio = new Audio('audio/first-light.wav');
  audio.currentTime = film.f0 / R.fps;
  hint.textContent = 'click to play';
  document.addEventListener('click', () => (audio.paused ? audio.play() : audio.pause()));
  let busy = false;
  (function loop() {
    if (!busy) {
      busy = true;
      const i = Math.max(0, Math.min(film.frames - 1, Math.floor(audio.currentTime * R.fps) - film.f0));
      film.render(ctx, i).then((id) => { hint.textContent = `${((film.f0 + i) / R.fps).toFixed(2)}s  ${id}`; busy = false; });
    }
    requestAnimationFrame(loop);
  })();
}
