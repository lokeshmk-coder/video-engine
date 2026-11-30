/*
 * scene.js — boots the 2D rig and builds the ONE master GSAP timeline.
 * Same render-mode contract as the 3D rig (rig/rig.js), reimplemented here
 * standalone (this project has no Three.js dependency at all):
 *   SR_meta, SR_ready, SR_renderFrame(i), SR_seek(t)
 * frameUpdate(t) is the single place that turns "time" into pixels: it
 * seeks the paused master timeline (covers every GSAP-tweened property)
 * and then explicitly re-runs the non-tween deterministic effects (grain,
 * glitch jitter, captions, the data card) keyed off the same t / frame —
 * never requestAnimationFrame, never Math.random().
 */
(function () {
  const FPS = 30;
  const W = 1080, H = 1920;

  // ---- board geometry — MEASURED, not eyeballed --------------------------
  // captionTop = the rendered top edge (getBoundingClientRect, at 1080x1920)
  // of a two-line caption's text box, measured via scripts/_measure.mjs:
  //   every 2-line caption cue (hook, coldOpen_2, bug_2, data_1 — they all
  //   wrap to exactly 2 lines at size:40/bottom:24%) lands at the SAME
  //   top=1372.8px, since rig/captions.js anchors from a fixed bottom point
  //   and 2 lines is a fixed height regardless of which 2-line cue it is.
  // NOTE: collapse and resolution_2 wrap to THREE lines (top=1329.6px, i.e.
  // higher/tighter) — taller than this reference. Not yet a live conflict
  // (no beat shows the board during those two cues yet), but when the
  // COLLAPSE beat's board is built, this margin needs re-measuring against
  // that 3-line caption specifically. The runtime assert below (see
  // `assertBoardClearsCaption`) will fail the render immediately if that
  // turns out unsafe, rather than shipping a silently-buried frame.
  const CAPTION_TOP_2LINE = 1372.8;
  const BOARD_GEOMETRY = (() => {
    const size = Math.round(W * 0.90); // 90% width, per spec (never below 88%)
    const bottom = CAPTION_TOP_2LINE - 40;
    const top = bottom - size;
    return { size, top, bottom, stampZoneTop: 150, stampZoneBottom: top - 30 };
  })();

  // COLLAPSE's own caption ("He lost game two, suspected cheating...") is
  // the 3-line case flagged above — measured top=1329.6px (taller than the
  // 2-line reference, so BOARD_GEOMETRY isn't safe for THIS beat's board).
  // Own geometry, same >=40px-clearance rule, falling back from 90% to the
  // 88% floor only if 90% doesn't leave room for the move-counter stamp
  // above it (it does, at current numbers, but this stays a real check,
  // not an assumption).
  const CAPTION_TOP_3LINE = 1329.6;
  // CP-B review fix (item 2): the move counter is now the DOMINANT element
  // above the board — Anton ~220px plus a small "MOVE" label — which needs
  // far more headroom than the small stamp this geometry originally sized
  // for (a 90%/88%-width trial against a 60px minimum). COUNTER_BLOCK_H is
  // a measured-generous estimate of that stacked label+number block's own
  // height (see buildCollapse). `bottom` is fixed by the caption-clearance
  // rule, so a taller counter block means a SMALLER board, not a bigger
  // one — board size is solved FROM the counter's space requirement.
  const COUNTER_BLOCK_H = 300; // label (~36px) + gap (12px) + 220px Anton number (~231px box) + padding
  const COLLAPSE_BOARD_GEOMETRY = (() => {
    const bottom = CAPTION_TOP_3LINE - 40;
    const maxSize = Math.round(bottom - 30 - 150 - COUNTER_BLOCK_H);
    const size = Math.min(Math.round(W * 0.90), Math.max(Math.round(W * 0.60), maxSize));
    const top = bottom - size;
    const stampZoneBottom = top - 30;
    if (stampZoneBottom - 150 < COUNTER_BLOCK_H - 20) {
      // fail loudly rather than silently ship a clipped/cramped counter —
      // caught here, at build time, not discovered later as a rendered frame.
      throw new Error('[safe-zone] COLLAPSE board geometry has no room for the dominant move-counter stamp');
    }
    return { size, top, bottom, stampZoneTop: 150, stampZoneBottom };
  })();

  function qp(name, def) {
    const v = new URLSearchParams(location.search).get(name);
    return v == null ? def : v;
  }

  async function boot() {
    const mode = qp('mode', 'preview');
    document.body.classList.add(mode === 'render' ? 'render' : 'preview');

    const res = await fetch('audio/vo.timing.json', { cache: 'no-store' });
    const timing = await res.json();
    const B = timing.beats;
    const duration = timing.duration;

    const stage = document.getElementById('stage');
    stage.style.width = W + 'px';
    stage.style.height = H + 'px';
    const scene = document.getElementById('scene');
    const ui = document.getElementById('ui');

    gsap.ticker.lagSmoothing(0);
    const master = gsap.timeline({ paused: true });

    const deterministicUpdates = []; // { update(frame) } — grain, glitches
    function track(u) { deterministicUpdates.push(u); return u; }

    // every <img> created while building beats registers its decode()
    // promise here — SR_ready (below) gates on ALL of them, the same way
    // the 3D rig gates on texture loads. Without this, the first captured
    // frame can show a still-loading image as blank/broken (confirmed:
    // several piece SVGs and both photos raced the very first CP-A
    // render before this gate existed).
    const imgReady = [];
    function trackImg(img) {
      imgReady.push(img.decode ? img.decode().catch(() => {}) : new Promise((res) => { img.onload = img.onerror = res; }));
      return img;
    }

    // board/caption safe-zone guard (see BOARD_GEOMETRY below): every beat
    // that shows the 2D board registers { el, start, end } here. frameUpdate
    // checks, on every frame inside that window, that the board's rect
    // never intersects any currently-visible caption cue's rect — and
    // THROWS if it does, so a placement regression fails the render loudly
    // instead of shipping a frame with buried text.
    const boardRegions = [];
    function registerBoard(el, start, end) { boardRegions.push({ el, start, end }); }

    // full-bleed guard for the hook's face image (CP-A round 3 review, item
    // 2): every registered { el, start, end } must have a bounding rect
    // that covers the ENTIRE 1080x1920 frame on every frame inside its
    // window — THROWS (failing the render) if any edge is exposed, the
    // same letterboxing bug a previous round shipped without catching.
    const coverRegions = [];
    function registerFullBleed(el, start, end) { coverRegions.push({ el, start, end }); }

    // ---- HOOK -------------------------------------------------------------
    buildHook(scene, master, B, track, trackImg, registerFullBleed);
    // ---- COLD OPEN ----------------------------------------------------------
    buildColdOpen(scene, master, B, track, trackImg);
    // ---- BUG ----------------------------------------------------------------
    const bugTerm = buildBug(scene, master, B, track, trackImg, registerBoard);
    // ---- REACTION -----------------------------------------------------------
    buildReaction(scene, master, B, track, trackImg);
    // ---- DATA BEAT ------------------------------------------------------------
    const dataCard = buildData(scene, master, B, track, trackImg);
    // ---- COLLAPSE -------------------------------------------------------------
    buildCollapse(scene, master, B, track, trackImg, registerBoard, registerFullBleed);
    // ---- RESOLUTION -----------------------------------------------------------
    buildResolution(scene, master, B, track, trackImg);
    // ---- CLOSE ------------------------------------------------------------------
    buildClose(scene, master, B, track, trackImg, registerBoard);

    // pad timeline to full VO duration so seek(duration) is valid even
    // before every beat is built out (later beats added in a follow-up pass)
    master.to({}, { duration: Math.max(0.001, duration), ease: 'none' }, 0);

    // ---- captions (reused rig/captions.js, unchanged) ----------------------
    const VO_LINE_TEXT = timing.lines.reduce((m, l) => { m[l.key] = l; return m; }, {});
    const captionCues = timing.lines
      .filter((l) => l.key !== 'cta_sub')
      .map((l) => ({ start: B[l.key].start, end: B[l.key].end, text: CAPTION_TEXT[l.key] || '' }))
      .filter((c) => c.text);
    const captions = new SR.Captions(ui, captionCues, { size: 40, bottom: '24%' });

    // ---- grain (deterministic, seeded per frame) ---------------------------
    const grainCanvas = document.getElementById('grain-canvas');
    grainCanvas.width = W; grainCanvas.height = H;
    const grain = DBFX.makeGrain(grainCanvas, { opacity: 0.06, cell: 2 });

    function rectsIntersect(a, b) {
      return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
    }

    function assertBoardClearsCaption(tc) {
      const active = boardRegions.filter((r) => tc >= r.start && tc <= r.end);
      if (!active.length) return;
      // any caption cue currently meaningfully visible (opacity above the
      // fade-transition noise floor — matches rig/captions.js's own
      // ENTER/EXIT envelope, ~0.32s/0.28s)
      const visibleCaptions = captions.els
        .map((el) => ({ el, op: parseFloat(el.style.opacity || '0') }))
        .filter((c) => c.op > 0.15);
      if (!visibleCaptions.length) return;
      for (const region of active) {
        const boardRect = region.el.getBoundingClientRect();
        for (const c of visibleCaptions) {
          const capRect = c.el.getBoundingClientRect();
          if (rectsIntersect(boardRect, capRect)) {
            throw new Error(
              `[safe-zone] board rect ${JSON.stringify(boardRect)} intersects a visible caption rect ${JSON.stringify(capRect)} at t=${tc.toFixed(3)}s`
            );
          }
        }
      }
    }

    // CP-B review fix (item 1): every terminal directory line's rendered
    // width must fit inside the terminal's own inner box — a real assert,
    // not an eyeballed render, so a future copy change that clips gets
    // caught immediately. Checked ONCE, after fonts are guaranteed loaded
    // (scrollWidth against the fallback font would be meaningless — see the
    // JETBRAINS_MONO_BOLD_EM_PER_CHAR comment in buildBug for the same
    // font-race lesson learned earlier), not every frame: the lines are
    // static text, so a per-frame check would just be wasted work.
    function assertTerminalLinesFit() {
      const innerWidth = bugTerm.term.clientWidth;
      for (const l of bugTerm.lineEls) {
        if (l.scrollWidth > innerWidth) {
          throw new Error(
            `[terminal-fit] line "${l.textContent}" scrollWidth=${l.scrollWidth}px exceeds terminal inner width=${innerWidth}px`
          );
        }
      }
    }

    function assertFullBleed(tc) {
      const active = coverRegions.filter((r) => tc >= r.start && tc <= r.end);
      for (const region of active) {
        const r = region.el.getBoundingClientRect();
        if (r.left > 0.5 || r.top > 0.5 || r.right < W - 0.5 || r.bottom < H - 0.5) {
          throw new Error(
            `[full-bleed] image rect ${JSON.stringify(r)} does not cover the ${W}x${H} frame at t=${tc.toFixed(3)}s`
          );
        }
      }
    }

    function frameUpdate(t) {
      // CP-A round 3 find: GSAP's .set(target, props, 0) — used throughout
      // every beat for its OWN opening state — does not apply when the
      // timeline is seeked to EXACTLY position 0 (confirmed: t=0 rendered
      // beat-hook at opacity 0 despite `master.set(beat,{opacity:1},0)`;
      // t=0.0001 rendered it correctly, as does every t>0). Frame 0 is a
      // real frame every render captures, so the floor is nudged a hair
      // off zero rather than special-casing every single `,0)` call site.
      const tc = Math.max(0.0001, Math.min(duration, t));
      const frame = Math.round(tc * FPS);
      master.seek(tc, false);
      captions.update(tc);
      dataCard.update(tc);
      grain.update(frame);
      deterministicUpdates.forEach((u) => u.update(frame, tc));
      assertBoardClearsCaption(tc);
      assertFullBleed(tc);
    }

    // exposed for the measurement script (scripts/measure-safe-zone.mjs)
    // and for debugging — not used by the render path itself.
    window.__scene = { captions, captionCues, timing, boardRegions, coverRegions };

    const meta = { duration, fps: FPS, frames: Math.round(duration * FPS), width: W, height: H, beats: B, mode };
    window.SR_meta = meta;
    window.SR_seek = (t) => frameUpdate(t);
    window.SR_renderFrame = (i) => { frameUpdate(i / FPS); return true; };

    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    window.SR_ready = Promise.all([fontsReady].concat(imgReady)).then(() => {
      assertTerminalLinesFit();
      frameUpdate(0);
      document.body.classList.add('sr-ready');
      return meta;
    });

    if (mode !== 'render') {
      let t0 = null;
      const loop = (now) => {
        if (t0 == null) t0 = now;
        const t = ((now - t0) / 1000) % duration;
        frameUpdate(t);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
      const fit = () => {
        const s = Math.min(innerWidth / W, innerHeight / H);
        stage.style.transform = 'scale(' + s + ')';
      };
      fit();
      addEventListener('resize', fit);
    }
  }

  // caption text is intentionally NOT re-typed here — same words as the
  // frozen VO the 3D version already used (reused verbatim, per the brief).
  const CAPTION_TEXT = {
    hook: 'The move that rattled the world chess champion… was a bug.',
    coldOpen_1: 'Nineteen ninety-seven.',
    coldOpen_2: "Garry Kasparov versus IBM's Deep Blue.",
    bug_1: 'Game one, move forty-four:',
    bug_2: 'a glitch reportedly forced Deep Blue into a fallback move.',
    reaction_1: 'Kasparov won anyway.',
    reaction_2: 'But the move puzzled him.',
    data_1: 'Deep Blue checked two hundred million positions a second.',
    data_2: 'A grandmaster? Just a few.',
    collapse: 'He lost game two, suspected cheating, and resigned the final game in nineteen moves.',
    resolution_1: 'Deep Blue won.',
    resolution_2: 'One of its designers later said the bug may have made Kasparov overestimate it.',
    close: 'Follow for more.',
  };

  // ==========================================================================
  // HOOK
  // ==========================================================================
  function buildHook(scene, master, B, track, trackImg, registerFullBleed) {
    const beat = el('div', 'beat', scene);
    beat.id = 'beat-hook';

    // CP-A round 3 rebuild. Two bugs in the previous version:
    //  1. It ran a live SVG duotone filter on a huge explicit-size <img>
    //     every frame — catastrophically slow (~10s/frame, and glitch-burst
    //     frames with 8 filtered clones hung past Playwright's timeout).
    //     Fixed by baking the duotone OFFLINE (scripts/bake-images.sh) into
    //     kasparov_paper_face.jpg — a 1350x2400 (EXACT 9:16) crop, already
    //     centered on his face at fraction (0.5, 0.333), i.e. eyes land at
    //     y=640 (the upper-third line) with NO runtime position math needed.
    //  2. Its "coverage never depends on source resolution" reasoning was
    //     WRONG — when the source was downsized 5760->1920 for performance,
    //     the same zoom constant under-covered the frame by exactly that
    //     3x factor, letterboxing at every frame before full push-in
    //     (confirmed on an actual render, not assumed). Rebuilt so
    //     coverage is guaranteed by construction instead of a derived
    //     minimum: the display BOX is deliberately oversized relative to
    //     the frame (BOX_W/H below), sized so that even at the LOOSEST
    //     GSAP scale (0.92) the box still exceeds 1080x1920 — the asserted
    //     invariant (assertHookCoversFrame) checks this on every frame.
    const img = trackImg(document.createElement('img'));
    img.src = 'assets/kasparov_paper_face.jpg';
    // box is EXACTLY 9:16 (matches the baked crop's own aspect, so
    // object-fit:cover never actually crops anything, just scales) and
    // ~11% larger than the frame in each dimension, with ~3% extra margin
    // beyond the 0.92-scale break-even point (1080/0.92=1173.9).
    const BOX_W = 1210, BOX_H = Math.round(BOX_W * 1920 / 1080); // 1210 x 2151
    Object.assign(img.style, {
      position: 'absolute', left: '50%', top: '50%', width: BOX_W + 'px', height: BOX_H + 'px',
      objectFit: 'cover', transformOrigin: '50% 50%',
    });
    gsap.set(img, { xPercent: -50, yPercent: -50 });
    beat.appendChild(img);

    const glitch = DBFX.buildGlitchLayer(beat, img, 6);
    const glitchFx = track(DBFX.makeGlitch(glitch.layers, { seedSalt: 11 }));

    const stamp = document.createElement('div');
    stamp.className = 'stamp anton';
    stamp.textContent = 'BUG.';
    Object.assign(stamp.style, {
      left: '50%', top: '14%', transform: 'translate(-50%,-50%)',
      fontSize: '225px', width: '100%', // 1.5x the original 150px, per CP3 review
    });
    beat.appendChild(stamp);
    const flash = document.createElement('div');
    flash.className = 'flash';
    beat.appendChild(flash);

    const H0 = B.hook.start, H1 = B.hook.end;
    registerFullBleed(img, H0, H1);
    master.set(beat, { opacity: 1 }, H0);

    // glitch burst + "BUG." stamp timed to the word "bug" near the end of
    // the hook line (proportional estimate — same idiom the 3D build used
    // for word-level sync: charIndex/len * span). Computed BEFORE the
    // push-in tweens below since they're keyed to this same instant.
    const bugWordAt = H0 + (H1 - H0) * 0.86;

    // motion from frame 1: 92% -> 100% by the stamp (bugWordAt), then a
    // slow creep to 105% through the rest of the beat. Anchored at 50%/50%
    // (the baked crop is already face-centered, see above), so it stays
    // centered as it scales — and per BOX_W/H's construction, 0.92 is
    // still comfortably above the break-even point, so this never
    // uncovers an edge (asserted every frame — see assertHookCoversFrame).
    master.set(img, { scale: 0.92 }, H0);
    master.to(img, { scale: 1.0, duration: bugWordAt - H0, ease: 'none' }, H0);
    master.to(img, { scale: 1.05, duration: H1 - bugWordAt, ease: 'none' }, bugWordAt);

    master.set(glitch.root, { opacity: 1 }, bugWordAt - 0.02);
    master.to(glitch.root, { opacity: 0, duration: 0.08 }, bugWordAt + 0.38);
    DBFX.addStamp(master, stamp, bugWordAt, { rotation: -5, flashEl: flash });

    // CP-B find: hard-cutting exactly at H1 (this beat's own VO end)
    // exposed a black gap during the natural pause before the NEXT beat's
    // VO starts (hook.end=3.85, coldOpen.start=4.25 — a dead 0.4s hold,
    // caught by a contact-sheet still landing right in it). Every beat
    // below now holds until the NEXT beat's start instead of its own end,
    // so beats butt up against each other with no gap — "something is
    // always moving" / no unfilled black frame, per the visual-system brief.
    master.set(beat, { opacity: 0 }, B.coldOpen.start);

    // per-frame glitch jitter only matters while the burst is visible, but
    // it's cheap to just always recompute — no per-beat gating needed.
    void glitchFx;
  }

  // ==========================================================================
  // COLD OPEN
  // ==========================================================================
  function buildColdOpen(scene, master, B, track, trackImg) {
    const beat = el('div', 'beat', scene);
    beat.id = 'beat-coldopen';

    const top = document.createElement('div');
    Object.assign(top.style, { position: 'absolute', left: 0, top: 0, width: '100%', height: '50%', overflow: 'hidden' });
    const topImg = trackImg(document.createElement('img'));
    topImg.src = 'assets/kasparov_paper_wide.jpg'; // duotone pre-baked, see scripts/bake-images.sh
    Object.assign(topImg.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '68% 20%' });
    top.appendChild(topImg);
    beat.appendChild(top);

    const bottom = document.createElement('div');
    Object.assign(bottom.style, { position: 'absolute', left: 0, top: '50%', width: '100%', height: '50%', overflow: 'hidden' });
    const botImg = trackImg(document.createElement('img'));
    botImg.src = 'assets/deepblue_green.jpg'; // duotone pre-baked, see scripts/bake-images.sh
    Object.assign(botImg.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 30%' });
    bottom.appendChild(botImg);
    beat.appendChild(bottom);

    const seamVs = document.createElement('div');
    seamVs.className = 'stamp anton';
    seamVs.textContent = 'VS';
    Object.assign(seamVs.style, { left: '50%', top: '50%', transform: 'translate(-50%,-50%)', fontSize: '120px', color: 'var(--paper)', textShadow: '0 0 24px rgba(0,0,0,0.8)' });
    beat.appendChild(seamVs);

    const dateStamp = document.createElement('div');
    dateStamp.className = 'mono';
    Object.assign(dateStamp.style, {
      position: 'absolute', left: '6%', top: '6%', color: 'var(--term)',
      fontSize: '30px', letterSpacing: '2px', textShadow: '0 0 10px rgba(57,255,136,0.7)',
      opacity: '0',
    });
    beat.appendChild(dateStamp);

    const C0 = B.coldOpen.start, C1 = B.coldOpen.end;
    master.set(beat, { opacity: 1 }, C0);
    // halves slide in from opposite sides
    master.set(top, { xPercent: -100 }, C0);
    master.set(bottom, { xPercent: 100 }, C0);
    master.to(top, { xPercent: 0, duration: 0.5, ease: 'power3.out' }, C0);
    master.to(bottom, { xPercent: 0, duration: 0.5, ease: 'power3.out' }, C0);
    // continuous motion for the whole beat: both duotone photos drift
    // CP3-review fix: these were exactly cover-fit (100%/100%) with NO
    // overscan margin, so sliding x by +-30px dragged an uncovered strip
    // into view on the trailing edge. scale:1.1 (>=1.06 spec) gives real
    // margin to drift within, at both the start AND end of the tween.
    DBFX.addKenBurns(master, topImg, C0, C1 - C0, { x: 0, scale: 1.1 }, { x: -30, scale: 1.1 });
    DBFX.addKenBurns(master, botImg, C0, C1 - C0, { x: 0, scale: 1.1 }, { x: 30, scale: 1.1 });

    DBFX.addStamp(master, seamVs, C0 + 0.45, { rotation: 3 });

    // "MAY 1997" types on, character by character, deterministic (a plain
    // GSAP text tween keyed to the master timeline, not a timer)
    const full = 'MAY 1997';
    master.set(dateStamp, { opacity: 1 }, C0 + 0.2);
    for (let i = 0; i <= full.length; i++) {
      master.call(() => { dateStamp.textContent = full.slice(0, i) + (i < full.length ? '_' : ''); }, null, C0 + 0.2 + i * 0.06);
    }

    master.set(beat, { opacity: 0 }, B.bug.start); // holds through the gap to the next beat (see hook's note)
  }

  // ==========================================================================
  // BUG — terminal, then hard cut to the 2D board
  // ==========================================================================
  function buildBug(scene, master, B, track, trackImg, registerBoard) {
    const beat = el('div', 'beat', scene);
    beat.id = 'beat-bug';

    // ---- terminal ----
    const term = document.createElement('div');
    Object.assign(term.style, {
      position: 'absolute', inset: '4% 5%', borderRadius: '28px',
      background: '#02120a', overflow: 'hidden',
      boxShadow: 'inset 0 0 120px rgba(0,0,0,0.85), inset 0 0 70px rgba(57,255,136,0.28)',
      border: '2px solid rgba(57,255,136,0.25)',
    });
    beat.appendChild(term);
    const scanlines = document.createElement('div');
    Object.assign(scanlines.style, {
      position: 'absolute', inset: '0',
      background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.35) 0px, rgba(0,0,0,0.35) 1px, transparent 2px, transparent 4px)',
      pointerEvents: 'none',
    });
    term.appendChild(scanlines);

    // "DRAMATIZED" tag — top-right corner, OUTSIDE the text fill area (see
    // TERM_FILL below), on a solid --ink pill so nothing can print under it.
    const tag = document.createElement('div');
    tag.className = 'mono';
    tag.textContent = 'DRAMATIZED';
    Object.assign(tag.style, {
      position: 'absolute', right: '4%', top: '3%', color: 'var(--muted)',
      fontSize: '16px', letterSpacing: '2px', background: 'var(--ink)',
      padding: '8px 14px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.12)',
    });
    term.appendChild(tag);

    // Fill geometry, MEASURED against the same 2-line-caption reference as
    // the board (BOARD_GEOMETRY, above): lines fill from just under the
    // DRAMATIZED tag down to 40px above the caption's measured top edge —
    // the same CAPTION_TOP_2LINE - 40 boundary BOARD_GEOMETRY.bottom uses.
    const TERM_FILL = { top: 180, bottom: CAPTION_TOP_2LINE - 40 };
    const LINE_FONT = 56, LINE_H = LINE_FONT * 1.3;
    const SLOT_COUNT = Math.floor((TERM_FILL.bottom - TERM_FILL.top) / LINE_H); // 15 at current geometry

    const linesWrap = document.createElement('div');
    Object.assign(linesWrap.style, { position: 'absolute', left: '6%', top: TERM_FILL.top + 'px', width: '88%', color: 'var(--term)' });
    term.appendChild(linesWrap);

    // CP3-review CHESS FIX: Deep Blue was BLACK in Game 1 — these must be
    // Black's own legal replies in the position after 44.f6 (chess.js-
    // verified, see js/data.js's GAME1_BLACK_CANDIDATE_MOVES), not White's
    // pieces. 2 header lines + 13 candidate moves = 15 lines = SLOT_COUNT.
    // CP-B review fix: the old line 2 ("MOVE 44 — SEARCHING... DEPTH 12")
    // clipped against `term`'s own inner edge at 56px/700-weight — shortened
    // to a middle-dot separator (a real assert below now catches any future
    // regression here instead of relying on eyeballing a render).
    const HEADER_LINES = ['DEEP BLUE // GAME 1', 'MOVE 44 · DEPTH 12'];
    const MOVE_LINES = DEEP_BLUE_DATA.GAME1_BLACK_CANDIDATE_MOVES.slice(0, SLOT_COUNT - HEADER_LINES.length)
      .map((m) => `${m.san.padEnd(7, ' ')}${m.evalCp.toFixed(2)}`);
    const ALL_LINES = HEADER_LINES.concat(MOVE_LINES);

    const lineEls = ALL_LINES.map((txt, i) => {
      const l = document.createElement('div');
      l.textContent = txt;
      l.className = 'mono';
      Object.assign(l.style, {
        position: 'absolute', left: '0', top: (i * LINE_H) + 'px',
        fontSize: LINE_FONT + 'px', fontWeight: '700', whiteSpace: 'pre',
        opacity: '0', color: 'var(--term)', textShadow: '0 0 14px rgba(57,255,136,0.9), 0 0 3px rgba(200,255,220,0.8)',
      });
      linesWrap.appendChild(l);
      return l;
    });

    // ~110px is the SPEC size, but "NO MOVE SELECTED" (17 chars) at 110px
    // is ~1056px wide (measured — JetBrains Mono Bold's advance width is
    // ~0.564em/char, confirmed with fonts.ready properly awaited first;
    // an in-page DOM probe done at THIS point in boot() — before fonts are
    // guaranteed loaded — raced the font load and silently measured the
    // fallback font instead, so it's hardcoded here rather than re-probed).
    // That's already wider than this text's actual container: printEls are
    // children of `term`, which is inset 5% (54px each side) AND
    // overflow:hidden — so the real budget is `term`'s own inner width
    // (972px), not the full 1080px frame. First render at 110px confirmed
    // exactly this: both the N and the D were clipped by `term`'s own
    // edge, not the frame's.
    const printLines = ['NO MOVE SELECTED', 'FALLBACK MOVE:', '44... Rd1'];
    const JETBRAINS_MONO_BOLD_EM_PER_CHAR = 0.564;
    const PRINT_MAX_WIDTH = 900; // margin inside term's own 972px inner width
    const PRINT_BASE_SIZE = 110;
    const widestChars = Math.max(...printLines.map((t) => t.length));
    const widestPx = widestChars * JETBRAINS_MONO_BOLD_EM_PER_CHAR * PRINT_BASE_SIZE;
    const printFontSize = widestPx > PRINT_MAX_WIDTH ? PRINT_BASE_SIZE * (PRINT_MAX_WIDTH / widestPx) : PRINT_BASE_SIZE;

    // solid --ink band behind "NO MOVE SELECTED" (fires at the same moment
    // as that line, alongside dimming the move list) so the alert text
    // reads clean against the still-visible (if dimmed) green log behind it.
    const noMoveBand = document.createElement('div');
    Object.assign(noMoveBand.style, {
      position: 'absolute', left: '0', width: '100%', top: (700 - printFontSize * 0.8) + 'px',
      height: (printFontSize * 1.6) + 'px', background: 'var(--ink)', opacity: '0',
    });
    term.insertBefore(noMoveBand, linesWrap.nextSibling);

    const printEls = printLines.map((txt, i) => {
      const l = document.createElement('div');
      l.textContent = '';
      l.className = 'mono';
      Object.assign(l.style, {
        position: 'absolute', left: '50%', top: (700 + i * 150) + 'px', transform: 'translateX(-50%)',
        fontSize: printFontSize + 'px', color: 'var(--alert)', opacity: '0', textAlign: 'center',
        textShadow: '0 0 28px rgba(255,59,59,0.8), 0 0 6px rgba(255,180,180,0.9)', fontWeight: '700', whiteSpace: 'pre',
      });
      term.appendChild(l);
      return l;
    });

    const termGlitch = DBFX.buildGlitchLayer(beat, term, 7);
    track(DBFX.makeGlitch(termGlitch.layers, { seedSalt: 23 }));

    // ---- 2D board (hard cut, after the terminal) ----
    // geometry MEASURED (see BOARD_GEOMETRY at the top of this file), not
    // eyeballed: boardBottom sits a fixed 40px above a real 2-line
    // caption's measured top edge, board width 90% (never below 88%).
    const boardWrap = document.createElement('div');
    Object.assign(boardWrap.style, {
      position: 'absolute', left: '50%', top: BOARD_GEOMETRY.top + 'px', transform: 'translate(-50%,0)',
      opacity: '0', visibility: 'hidden',
    });
    beat.appendChild(boardWrap);
    const board = DBBoard.buildBoard(boardWrap, DEEP_BLUE_DATA.GAME1_HOOK_BOARD, BOARD_GEOMETRY.size, trackImg);

    const boardLabel = document.createElement('div');
    boardLabel.className = 'mono';
    boardLabel.textContent = 'MOVE 44 — FALLBACK MOVE';
    // must fit within [stampZoneTop, stampZoneBottom] (150 .. boardTop-30)
    Object.assign(boardLabel.style, {
      position: 'absolute', left: '50%', top: BOARD_GEOMETRY.stampZoneBottom - 40 + 'px', transform: 'translate(-50%,0)',
      color: 'var(--alert)', fontSize: '34px', letterSpacing: '1px', opacity: '0', textAlign: 'center', width: '90%',
    });
    beat.appendChild(boardLabel);

    // ---- timing ----
    const T0 = B.bug.start; // 9.545
    const scrollDur = 2.0;
    const glitchAt = T0 + scrollDur; // 11.545
    const printAt = glitchAt + 0.4; // 11.945
    const cutAt = printAt + 1.65; // 13.6 — hard cut to board
    const moveDur = 0.32;
    const arrowAt = cutAt + 0.1;
    const T1 = B.bug.end; // 15.35
    registerBoard(boardWrap, cutAt, T1);

    master.set(beat, { opacity: 1 }, T0);

    // Lines print one at a time, filling the slots top-to-bottom (no
    // scroll needed — SLOT_COUNT was sized to exactly fit ALL_LINES). The
    // newest line sits at full brightness with a blinking "_" cursor;
    // every earlier line dims as soon as the next one appears.
    const revealSpan = 1.4; // 15 lines over 1.4s, then a hold with the cursor blinking
    const revealStep = revealSpan / (ALL_LINES.length - 1);
    lineEls.forEach((l, i) => {
      const at = T0 + i * revealStep;
      master.set(l, { opacity: 1 }, at);
      if (i > 0) master.set(lineEls[i - 1], { opacity: 0.38 }, at);
    });
    // blinking cursor on the newest (last) line during the hold, before
    // the glitch — deterministic on/off toggles on the master timeline,
    // same idiom as the cold-open's typed date stamp.
    const lastLine = lineEls[lineEls.length - 1];
    const lastText = ALL_LINES[ALL_LINES.length - 1];
    const cursorStart = T0 + (ALL_LINES.length - 1) * revealStep;
    for (let c = 0; c * 0.2 <= glitchAt - cursorStart; c++) {
      const on = c % 2 === 0;
      master.call(() => { lastLine.textContent = lastText + (on ? ' █' : ''); }, null, cursorStart + c * 0.2);
    }

    // glitch burst -> freeze
    master.set(termGlitch.root, { opacity: 1 }, glitchAt);
    master.to(termGlitch.root, { opacity: 0, duration: 0.06 }, glitchAt + 0.32);
    master.to(linesWrap, { opacity: 0.15, duration: 0.15 }, glitchAt);

    // "NO MOVE SELECTED" fades in right after the glitch, on its own --ink
    // band (both at printAt, alongside the move list dimming above) so the
    // alert text reads clean; "FALLBACK MOVE:" and "44... Rd1" TYPE ON
    // below it, character by character (same deterministic master.call()
    // idiom as the date stamp / cursor above).
    master.set(noMoveBand, { opacity: 0 }, printAt);
    master.to(noMoveBand, { opacity: 0.9, duration: 0.12 }, printAt);
    master.set(printEls[0], { opacity: 0 }, printAt);
    printEls[0].textContent = printLines[0];
    master.to(printEls[0], { opacity: 1, duration: 0.12 }, printAt);
    [1, 2].forEach((i) => {
      const full = printLines[i];
      const startAt = printAt + i * 0.55;
      master.set(printEls[i], { opacity: 1 }, startAt);
      for (let c = 0; c <= full.length; c++) {
        master.call(() => { printEls[i].textContent = full.slice(0, c) + (c < full.length ? '█' : ''); }, null, startAt + c * 0.035);
      }
    });

    // hard cut: terminal out, board in
    master.set(term, { visibility: 'visible' }, T0);
    master.to(term, { opacity: 0, duration: 0.001 }, cutAt);
    master.set(term, { visibility: 'hidden' }, cutAt + 0.001);
    master.set(boardWrap, { visibility: 'visible', opacity: 1 }, cutAt);
    master.to(boardLabel, { opacity: 1, duration: 0.15 }, cutAt);

    // the bug move: rook d5 -> d1, with the arrow drawing on alongside it
    const rook = board.pieces['d5'];
    const p1 = board.squareXY('d1');
    master.to(rook, { x: p1.x, y: p1.y, duration: moveDur, ease: 'power2.out' }, cutAt + 0.15);
    const arrow1 = board.arrow('d5', 'd1');
    arrow1.draw(master, arrowAt, 0.3);

    master.set(beat, { opacity: 0 }, B.reaction.start); // holds through the gap to the next beat

    // returned for the boot()-level, once-after-fonts-ready assert (see
    // assertTerminalLinesFit) — CP-B review fix: catches a header-line
    // clipping regression at build time instead of relying on a human
    // spotting it in a rendered still.
    return { term, lineEls };
  }

  // ==========================================================================
  // REACTION — different crop, push-in toward the eyes; "?!" on "puzzled"
  // ==========================================================================
  function buildReaction(scene, master, B, track, trackImg) {
    const beat = el('div', 'beat', scene);
    beat.id = 'beat-reaction';

    const img = trackImg(document.createElement('img'));
    img.src = 'assets/kasparov_paper_wide.jpg';
    Object.assign(img.style, {
      position: 'absolute', left: '50%', top: '50%', width: '120%', height: '120%',
      objectFit: 'cover', objectPosition: '58% 22%',
    });
    gsap.set(img, { xPercent: -50, yPercent: -50, transformOrigin: '55% 24%' });
    beat.appendChild(img);

    const stamp = document.createElement('div');
    stamp.className = 'stamp anton';
    stamp.textContent = '?!';
    Object.assign(stamp.style, { left: '76%', top: '40%', transform: 'translate(-50%,-50%)', fontSize: '170px' });
    beat.appendChild(stamp);
    const flash = document.createElement('div');
    flash.className = 'flash';
    beat.appendChild(flash);

    const footnote = document.createElement('div');
    footnote.className = 'mono';
    footnote.textContent = '?! = DUBIOUS MOVE';
    Object.assign(footnote.style, {
      position: 'absolute', left: '76%', top: '47%', transform: 'translateX(-50%)',
      color: 'var(--muted)', fontSize: '22px', letterSpacing: '1px', opacity: '0',
    });
    beat.appendChild(footnote);

    const R0 = B.reaction.start, R1 = B.reaction.end;
    master.set(beat, { opacity: 1 }, R0);
    master.set(img, { scale: 1.0 }, R0);
    master.to(img, { scale: 1.14, duration: R1 - R0, ease: 'none' }, R0);

    // "puzzled" — near the end of reaction_2 ("But the move puzzled him.")
    const r2 = B.reaction_2;
    const puzzledAt = r2.start + (r2.end - r2.start) * 0.55;
    DBFX.addStamp(master, stamp, puzzledAt, { rotation: 6, flashEl: flash });
    master.set(footnote, { opacity: 0 }, puzzledAt);
    master.to(footnote, { opacity: 1, duration: 0.2 }, puzzledAt + 0.15);

    master.set(beat, { opacity: 0 }, B.data.start); // holds through the gap to the next beat
  }

  // ==========================================================================
  // DATA BEAT — the reused data card, over a blurred scrolling background
  // ==========================================================================
  function buildData(scene, master, B, track, trackImg) {
    const beat = el('div', 'beat', scene);
    beat.id = 'beat-data';

    const bgWrap = document.createElement('div');
    Object.assign(bgWrap.style, {
      position: 'absolute', inset: '0', opacity: '0.3', filter: 'blur(3px)',
      overflow: 'hidden', background: 'var(--ink)',
    });
    beat.appendChild(bgWrap);
    for (let i = 0; i < 24; i++) {
      const l = document.createElement('div');
      l.className = 'mono';
      l.textContent = 'POS/SEC  ' + (150000000 + i * 3172531);
      Object.assign(l.style, { position: 'absolute', left: '6%', top: (i * 90) + 'px', fontSize: '40px', color: 'var(--term)', fontWeight: '700' });
      bgWrap.appendChild(l);
    }

    // CP-B review fix (item 3): the scrolling POS/SEC lines showed through
    // behind the caption. A vertical --ink gradient over the band from 60px
    // above the (2-line, per CAPTION_TOP_2LINE) caption's measured top down
    // to the frame bottom — sitting above bgWrap but still a child of
    // `beat`, so it only exists while this beat is visible, no separate
    // timing needed. rgba(7,8,10,*) is --ink's own #07080a written as
    // channels (a CSS gradient can't pull channels out of a hex custom
    // property directly).
    const dataGradient = document.createElement('div');
    Object.assign(dataGradient.style, {
      position: 'absolute', left: '0', width: '100%', pointerEvents: 'none',
      top: (CAPTION_TOP_2LINE - 60) + 'px', height: (H - (CAPTION_TOP_2LINE - 60)) + 'px',
      background: 'linear-gradient(to bottom, rgba(7,8,10,0) 0%, rgba(7,8,10,0.95) 100%)',
    });
    beat.appendChild(dataGradient);

    const D0 = B.data.start, D1 = B.data.end;
    master.set(beat, { opacity: 1 }, D0);
    master.set(bgWrap, { y: 0 }, D0);
    master.to(bgWrap, { y: -260, duration: D1 - D0, ease: 'none' }, D0);
    master.set(beat, { opacity: 0 }, B.collapse.start); // holds through the gap to the next beat

    // reused, unchanged — same opts as the 3D version (title, items,
    // annotation), just mounted here via the same rig/chess-data-diagram.js.
    return new SR.ChessDataDiagram(document.getElementById('overlays'), {
      start: D0, end: D1, fade: 0.4,
      title: 'POSITIONS CHECKED PER SECOND',
      growKey: 'deepblue', growDuration: 1.5,
      items: [
        { key: 'deepblue', label: 'DEEP BLUE', color: '#4fa8ff', value: 200000000 },
        { key: 'grandmaster', label: 'GRANDMASTER', color: '#ffb340', value: 5, valueLabel: 'A FEW' },
      ],
      annotation: { key: 'grandmaster', text: "yes, it's there", at: 1.9 },
    });
  }

  // ==========================================================================
  // COLLAPSE — glitching cabinet + "CHEATING?", then Game 6 rapid replay
  // ==========================================================================
  function buildCollapse(scene, master, B, track, trackImg, registerBoard, registerFullBleed) {
    const beat = el('div', 'beat', scene);
    beat.id = 'beat-collapse';

    // ---- phase 1: Deep Blue cabinet, glitching, "CHEATING?" ----
    const img = trackImg(document.createElement('img'));
    img.src = 'assets/deepblue_green.jpg';
    Object.assign(img.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', transformOrigin: '50% 50%' });
    beat.appendChild(img);
    const cabinetGlitch = DBFX.buildGlitchLayer(beat, img, 6);
    track(DBFX.makeGlitch(cabinetGlitch.layers, { seedSalt: 31 }));

    const cheatStamp = document.createElement('div');
    cheatStamp.className = 'stamp anton';
    cheatStamp.textContent = 'CHEATING?';
    Object.assign(cheatStamp.style, { left: '50%', top: '50%', transform: 'translate(-50%,-50%)', fontSize: '150px', width: '100%' });
    beat.appendChild(cheatStamp);
    const flash1 = document.createElement('div');
    flash1.className = 'flash';
    beat.appendChild(flash1);

    // ---- phase 2: the board ----
    const boardWrap = document.createElement('div');
    Object.assign(boardWrap.style, {
      position: 'absolute', left: '50%', top: COLLAPSE_BOARD_GEOMETRY.top + 'px', transform: 'translate(-50%,0)',
      opacity: '0', visibility: 'hidden',
    });
    beat.appendChild(boardWrap);
    const board = DBBoard.buildBoard(boardWrap, DEEP_BLUE_DATA.GAME6_STANDARD_BOARD, COLLAPSE_BOARD_GEOMETRY.size, trackImg);

    // CP-B review fix (item 2): counter is now the dominant element above
    // the board — a small mono "MOVE" label over an Anton ~220px number,
    // the (label+number) block vertically centered in the space between
    // y=150 and boardTop-30 (COLLAPSE_BOARD_GEOMETRY.stampZoneTop/Bottom —
    // solved to have room for exactly this, see COUNTER_BLOCK_H above).
    // Centering uses gsap xPercent (not a raw CSS transform) because scale
    // is also animated on this element below — GSAP takes over `transform`
    // entirely once any gsap x/y/scale/rotation prop touches an element, so
    // mixing it with a hand-written `transform: translateX()` would silently
    // fight/overwrite it (the establish pattern elsewhere in this file, e.g.
    // buildHook's face image, already avoids this the same way).
    const LABEL_H = 36, GAP = 12, NUMBER_H = 231;
    const blockH = LABEL_H + GAP + NUMBER_H;
    const blockTop = COLLAPSE_BOARD_GEOMETRY.stampZoneTop
      + (COLLAPSE_BOARD_GEOMETRY.stampZoneBottom - COLLAPSE_BOARD_GEOMETRY.stampZoneTop - blockH) / 2;

    const counterLabel = document.createElement('div');
    counterLabel.className = 'mono';
    counterLabel.textContent = 'MOVE';
    Object.assign(counterLabel.style, {
      position: 'absolute', left: '50%', top: blockTop + 'px',
      color: 'var(--muted)', fontSize: '30px', letterSpacing: '6px', opacity: '0', textAlign: 'center', width: '100%',
    });
    gsap.set(counterLabel, { xPercent: -50 });
    beat.appendChild(counterLabel);

    const counter = document.createElement('div');
    counter.className = 'anton';
    Object.assign(counter.style, {
      position: 'absolute', left: '50%', top: (blockTop + LABEL_H + GAP) + 'px',
      color: 'var(--paper)', fontSize: '220px', lineHeight: '1', opacity: '0', textAlign: 'center', width: '100%',
      textShadow: '0 0 20px rgba(0,0,0,0.6)',
    });
    gsap.set(counter, { xPercent: -50, scale: 1, transformOrigin: '50% 50%' });
    beat.appendChild(counter);

    const resignStamp = document.createElement('div');
    resignStamp.className = 'stamp anton';
    resignStamp.textContent = 'RESIGNS.';
    Object.assign(resignStamp.style, { left: '50%', top: '11%', transform: 'translate(-50%,-50%)', fontSize: '160px', width: '100%' });
    beat.appendChild(resignStamp);
    const flash2 = document.createElement('div');
    flash2.className = 'flash';
    beat.appendChild(flash2);

    function flashSquare(square, at) {
      const p = board.squareXY(square);
      const h = document.createElement('div');
      Object.assign(h.style, {
        position: 'absolute', left: (p.x - board.sq / 2) + 'px', top: (p.y - board.sq / 2) + 'px',
        width: board.sq + 'px', height: board.sq + 'px', background: 'var(--alert)', opacity: '0',
      });
      boardWrap.appendChild(h);
      master.to(h, { opacity: 0.55, duration: 0.1 }, at);
      master.to(h, { opacity: 0, duration: 0.45 }, at + 0.1);
    }

    // ---- timing ----
    const C0 = B.collapse.start, C1 = B.collapse.end;
    master.set(beat, { opacity: 1 }, C0);

    const phase1Dur = (C1 - C0) * 0.32;
    const cutAt = C0 + phase1Dur;
    master.set(img, { scale: 1.05 }, C0);
    master.to(img, { scale: 1.16, duration: phase1Dur, ease: 'none' }, C0);

    // "suspected cheating" — proportional position within the single
    // collapse line ("He lost game two, suspected cheating, and resigned
    // the final game in nineteen moves.")
    const cheatAt = C0 + (C1 - C0) * 0.2;
    master.set(cabinetGlitch.root, { opacity: 1 }, cheatAt - 0.02);
    master.to(cabinetGlitch.root, { opacity: 0, duration: 0.3 }, cheatAt + 0.3);
    DBFX.addStamp(master, cheatStamp, cheatAt, { rotation: -4, flashEl: flash1, fadeOutAt: cutAt - 0.1 });

    // hard cut: cabinet out, board in
    master.to(img, { opacity: 0, duration: 0.001 }, cutAt);
    master.set(img, { visibility: 'hidden' }, cutAt + 0.001);
    master.set(boardWrap, { visibility: 'visible', opacity: 1 }, cutAt);
    registerBoard(boardWrap, cutAt, C1);
    master.set(counterLabel, { opacity: 1 }, cutAt);
    master.set(counter, { opacity: 1 }, cutAt);
    counter.textContent = '1';

    // all 19 (White) moves / 37 plies, ACCELERATING (first ~0.3s, last ~0.08s)
    const plies = DEEP_BLUE_DATA.GAME6_PLIES;
    const n = plies.length;
    const movesStart = cutAt + 0.1;
    const movesEnd = C1 - 1.0; // leave room for RESIGNS + king tip
    const movesDur = movesEnd - movesStart;
    const cuts = [];
    for (let i = 0; i <= n; i++) cuts.push(movesStart + Math.pow(i / n, 1.7) * movesDur);

    const occ = {}; // square -> piece id (home square), replayed at BUILD time
    DEEP_BLUE_DATA.GAME6_STANDARD_BOARD.forEach((c) => { if (c) occ[c.square] = c.square; });

    let lastMoveEnd = movesStart;
    plies.forEach((ply, i) => {
      const at = cuts[i];
      const dur = Math.max(0.05, Math.min(0.4, (cuts[i + 1] - cuts[i]) * 0.8));
      lastMoveEnd = Math.max(lastMoveEnd, at + dur);
      const id = occ[ply.from];
      const piece = board.pieces[id];
      const dest = board.squareXY(ply.to);
      if (piece) master.to(piece, { x: dest.x, y: dest.y, duration: dur, ease: 'power1.out' }, at);
      if (ply.captured) {
        const capturedId = occ[ply.to];
        if (capturedId && board.pieces[capturedId]) {
          master.to(board.pieces[capturedId], { opacity: 0, duration: 0.15 }, at + dur * 0.7);
        }
      }
      if (ply.castleRook) {
        const rid = occ[ply.castleRook.from];
        const rp = board.squareXY(ply.castleRook.to);
        if (board.pieces[rid]) master.to(board.pieces[rid], { x: rp.x, y: rp.y, duration: dur, ease: 'power1.out' }, at);
        occ[ply.castleRook.to] = rid;
        delete occ[ply.castleRook.from];
      }
      delete occ[ply.from];
      occ[ply.to] = id;

      if (ply.highlight) flashSquare(ply.to, at + dur * 0.5);

      // move counter ticks on White's plies only (even index = White), with
      // a tiny scale pop on each tick (CP-B review fix, item 2).
      if (i % 2 === 0) {
        const moveNo = Math.floor(i / 2) + 1;
        master.call(() => { counter.textContent = String(moveNo); }, null, at);
        master.to(counter, { scale: 1.15, duration: 0.08, ease: 'power1.out' }, at);
        master.to(counter, { scale: 1, duration: 0.18, ease: 'power1.in' }, at + 0.08);
      }
    });

    // Black king (home e8) tips over — rotate + fade, holds tipped
    const kingTipAt = lastMoveEnd + 0.15;
    const king = board.pieces['e8'];
    if (king) {
      master.to(king, { rotation: 82, opacity: 0.35, duration: 0.6, ease: 'power2.in', transformOrigin: '50% 90%' }, kingTipAt);
    }
    // counter/label fade out as the king tips, just before RESIGNS. slams
    // in on the SAME timing beat (below) — the now much taller ~220px
    // counter block occupies exactly the space RESIGNS. stamps into, so
    // without this hand-off the two collide/overlap on the final held frame.
    master.to([counterLabel, counter], { opacity: 0, duration: 0.2 }, kingTipAt);
    master.set(resignStamp, { opacity: 0 }, kingTipAt);
    DBFX.addStamp(master, resignStamp, kingTipAt + 0.1, { rotation: -3, flashEl: flash2 });

    master.set(beat, { opacity: 0 }, B.resolution.start); // holds through the gap to the next beat
  }

  // ==========================================================================
  // RESOLUTION — final score, full-bleed cabinet, glitch on "overestimate it"
  // ==========================================================================
  function buildResolution(scene, master, B, track, trackImg) {
    const beat = el('div', 'beat', scene);
    beat.id = 'beat-resolution';

    const img = trackImg(document.createElement('img'));
    img.src = 'assets/deepblue_green.jpg';
    Object.assign(img.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', transformOrigin: '50% 50%' });
    beat.appendChild(img);

    // CP-B review fix (item 4): each label sits directly above ITS OWN
    // number, center-aligned to it — not pinned to the frame/row edges
    // (the old flex `space-between` labelRow put them at the row's own
    // edges, which lined up with nothing in particular once the numbers
    // were drawn as one combined centered string). Built as two independent
    // label+number columns in a row, with the en dash as its own element
    // between them, bottom-aligned to the row so it sits at the numbers'
    // baseline rather than the labels'.
    const scoreWrap = document.createElement('div');
    Object.assign(scoreWrap.style, {
      position: 'absolute', left: '50%', top: '44%', transform: 'translate(-50%,-50%)',
      width: '92%', opacity: '0',
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
    });
    beat.appendChild(scoreWrap);

    function scoreColumn(labelText, numberText) {
      const col = document.createElement('div');
      Object.assign(col.style, { display: 'flex', flexDirection: 'column', alignItems: 'center' });
      const l = document.createElement('div');
      l.className = 'mono';
      l.textContent = labelText;
      Object.assign(l.style, { color: 'var(--paper)', fontSize: '26px', letterSpacing: '2px', marginBottom: '6px' });
      col.appendChild(l);
      const n = document.createElement('div');
      n.className = 'anton';
      n.textContent = numberText;
      Object.assign(n.style, { color: 'var(--paper)', fontSize: '150px', lineHeight: '1', textShadow: '0 6px 30px rgba(0,0,0,0.7)' });
      col.appendChild(n);
      return col;
    }

    const scoreNumbers = document.createElement('div'); // glitch target: the whole score row (both label+number columns + the dash)
    Object.assign(scoreNumbers.style, { display: 'flex', alignItems: 'flex-end', justifyContent: 'center' });
    scoreNumbers.appendChild(scoreColumn('DEEP BLUE', '3½'));
    const dashEl = document.createElement('div');
    dashEl.className = 'anton';
    dashEl.textContent = '–'; // en dash, not a hyphen
    Object.assign(dashEl.style, { color: 'var(--paper)', fontSize: '150px', lineHeight: '1', padding: '0 20px', textShadow: '0 6px 30px rgba(0,0,0,0.7)' });
    scoreNumbers.appendChild(dashEl);
    scoreNumbers.appendChild(scoreColumn('KASPAROV', '2½'));
    scoreWrap.appendChild(scoreNumbers);
    const scoreText = scoreNumbers; // kept as `scoreText` for the glitch wiring below

    const RS0 = B.resolution.start, RS1 = B.resolution.end;
    master.set(beat, { opacity: 1 }, RS0);
    master.set(img, { scale: 1.0 }, RS0);
    master.to(img, { scale: 1.1, duration: RS1 - RS0, ease: 'none' }, RS0);
    master.set(scoreWrap, { opacity: 0 }, RS0 + 0.3);
    master.to(scoreWrap, { opacity: 1, duration: 0.4 }, RS0 + 0.3);

    // glitch on "overestimate it" — near the end of resolution_2
    const r2 = B.resolution_2;
    const overestimateAt = r2.start + (r2.end - r2.start) * 0.75;
    const scoreGlitch = DBFX.buildGlitchLayer(beat, scoreText, 5);
    track(DBFX.makeGlitch(scoreGlitch.layers, { seedSalt: 41 }));
    master.set(scoreGlitch.root, { opacity: 1 }, overestimateAt);
    master.to(scoreGlitch.root, { opacity: 0, duration: 0.3 }, overestimateAt + 0.35);

    master.set(beat, { opacity: 0 }, B.close.start); // holds through the gap to the next beat
  }

  // ==========================================================================
  // CLOSE — Game 1's final board again (the callback), arrow pulsing once
  // ==========================================================================
  function buildClose(scene, master, B, track, trackImg, registerBoard) {
    const beat = el('div', 'beat', scene);
    beat.id = 'beat-close';

    const boardWrap = document.createElement('div');
    Object.assign(boardWrap.style, {
      position: 'absolute', left: '50%', top: BOARD_GEOMETRY.top + 'px', transform: 'translate(-50%,0)',
    });
    beat.appendChild(boardWrap);
    const board = DBBoard.buildBoard(boardWrap, DEEP_BLUE_DATA.GAME1_FINAL_BOARD, BOARD_GEOMETRY.size, trackImg);

    const CL0 = B.close.start, CL1 = B.close.end;
    master.set(beat, { opacity: 1 }, CL0);
    registerBoard(boardWrap, CL0, CL1);

    // already-drawn (this is a hold/callback, not a fresh reveal) — draw()
    // with a near-zero duration sets the tint squares + line to their final
    // state in one frame, then a single pulse partway through the hold.
    const arrow = board.arrow('d5', 'd1');
    arrow.draw(master, CL0, 0.001);
    arrow.pulse(master, CL0 + (CL1 - CL0) * 0.5);

    master.set(beat, { opacity: 0 }, CL1 + 1); // last beat — holds to (beyond) the very end; frameUpdate clamps to `duration` anyway
  }

  function el(tag, cls, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  boot();
})();
