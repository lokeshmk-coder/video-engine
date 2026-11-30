/*
 * Boot + the capture contract shared with space-shorts' other rigs:
 *   window.SR_ready        { width, height, fps, frames, duration }
 *   window.SR_renderFrame(i)   draws frame i (pure function of i)
 *
 * URL params: mode=render (no preview UI), w/h (canvas size, default
 * 1920x1080), thumb=1 (draw the thumbnail still instead of the film).
 */
(async function () {
  const q = new URLSearchParams(location.search);
  const W = parseInt(q.get('w') || '1920', 10), H = parseInt(q.get('h') || '1080', 10);
  const render = q.get('mode') === 'render';
  if (render) document.body.classList.add('render');
  const cv = document.getElementById('film');
  cv.width = W; cv.height = H;
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const ctx = cv.getContext('2d');

  const timeline = await (await fetch('music/timeline.json', { cache: 'no-store' })).json();
  try { await document.fonts.load('400 50px "Cormorant Garamond"'); await document.fonts.load('italic 400 25px "Cormorant Garamond"'); } catch (e) { /* falls back to Georgia */ }
  Film.init(timeline, W, H);

  const FPS = timeline.fps;
  const frames = timeline.frames;
  window.SR_renderFrame = (i) => Film.render(ctx, i / FPS, i);
  window.SR_renderThumb = () => Film.renderThumb(ctx);
  window.SR_ready = { width: W, height: H, fps: FPS, frames, duration: frames / FPS, fonts: document.fonts.check('400 50px "Cormorant Garamond"') };

  if (render) return;
  if (q.get('thumb')) { Film.renderThumb(ctx); return; }
  // preview: play the song, draw whatever frame the audio is on
  const audio = new Audio('audio/001-coffee-at-2am.wav');
  const hint = document.getElementById('hint');
  let playing = false;
  document.addEventListener('click', () => { playing ? audio.pause() : audio.play(); playing = !playing; });
  (function loop() {
    const i = Math.min(frames - 1, Math.floor(audio.currentTime * FPS));
    const id = Film.render(ctx, i / FPS, i);
    hint.textContent = `${(i / FPS).toFixed(2)}s  ${id}  — click to play/pause`;
    requestAnimationFrame(loop);
  })();
})();
