/*
 * DBBoard — flat 2D chessboard (cburnett SVG pieces, see CREDITS.md),
 * built once per beat that needs it and driven entirely by tweens on the
 * shared MASTER GSAP timeline (no imperative per-frame move logic needed:
 * a GSAP `.to()` IS the piece's state for all time after it, and
 * master.seek() interpolates/holds correctly in both directions, so this
 * stays deterministic for free).
 */
(function (global) {
  const PIECE_SRC = (type, color) => `assets/pieces/${color === 'w' ? 'w' : 'b'}${type.toUpperCase()}.svg`;

  function squareXY(square, sq) {
    const file = square.charCodeAt(0) - 97; // 0..7 (a..h)
    const rank = parseInt(square[1], 10) - 1; // 0..7 (1..8)
    const col = file, row = 7 - rank; // row 0 = rank 8 (top), white at bottom
    return { x: col * sq + sq / 2, y: row * sq + sq / 2 };
  }

  // Builds the board DOM (squares + coordinate labels) inside `containerEl`
  // (must already be positioned/sized — this fills 100%/100% of it) and
  // places one <img> piece per entry of `initialBoard` (chess.js's own
  // .board() shape — see js/data.js). Returns a handle with:
  //   .pieces         { homeSquare: <img> }
  //   .squareXY(sq)    -> {x,y} pixel center within the board
  //   .size            board side length in px
  //   .arrow(from,to,opts) -> builds an SVG arrow, returns {el, draw(master,at,dur), pulse(master,at)}
  function buildBoard(containerEl, initialBoard, size, trackImg) {
    containerEl.innerHTML = '';
    Object.assign(containerEl.style, { position: 'relative', width: size + 'px', height: size + 'px' });
    const sq = size / 8;

    const grid = document.createElement('div');
    Object.assign(grid.style, { position: 'absolute', inset: '0' });
    containerEl.appendChild(grid);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const light = (row + col) % 2 === 0;
        const cell = document.createElement('div');
        Object.assign(cell.style, {
          position: 'absolute', left: col * sq + 'px', top: row * sq + 'px',
          width: sq + 'px', height: sq + 'px',
          background: light ? '#e8dcc0' : '#8a6a45',
        });
        grid.appendChild(cell);
      }
    }
    // file/rank coordinates, small muted mono, along the bottom/left edges
    for (let col = 0; col < 8; col++) {
      const lbl = document.createElement('div');
      lbl.textContent = 'abcdefgh'[col];
      Object.assign(lbl.style, {
        position: 'absolute', left: col * sq + 4 + 'px', top: 8 * sq - 20 + 'px',
        fontFamily: '"JetBrains Mono", monospace', fontSize: '13px', color: 'rgba(0,0,0,0.35)',
      });
      grid.appendChild(lbl);
    }
    for (let row = 0; row < 8; row++) {
      const lbl = document.createElement('div');
      lbl.textContent = String(8 - row);
      Object.assign(lbl.style, {
        position: 'absolute', left: 4 + 'px', top: row * sq + 2 + 'px',
        fontFamily: '"JetBrains Mono", monospace', fontSize: '13px', color: 'rgba(0,0,0,0.35)',
      });
      grid.appendChild(lbl);
    }

    // square-tint layer (from/to highlight) — ABOVE the grid, BELOW the
    // arrow and pieces layers.
    const tintLayer = document.createElement('div');
    Object.assign(tintLayer.style, { position: 'absolute', inset: '0' });
    containerEl.appendChild(tintLayer);

    // arrow layer next (z-order: grid < tint < arrow < pieces — CP3-review
    // fix: pieces used to be added BEFORE the arrow SVG, so the arrowhead
    // rendered ON TOP of the destination piece and covered it).
    const arrowLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrowLayer.setAttribute('width', size);
    arrowLayer.setAttribute('height', size);
    Object.assign(arrowLayer.style, { position: 'absolute', inset: '0', overflow: 'visible' });
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    // CP-A round 3 review: arrowhead reduced to ~0.6 of a square, shaft to
    // ~0.12 (from ~1.4x-a-square and 0.14x). markerUnits=userSpaceOnUse (not
    // the SVG default 'strokeWidth', which scales the marker BY the stroke
    // width — a moving target once the shaft itself changed) makes the
    // arrowhead's actual pixel size directly controllable via markerWidth/
    // Height, independent of stroke width.
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'dbArrowHead-' + Math.random().toString(36).slice(2));
    marker.setAttribute('markerUnits', 'userSpaceOnUse');
    marker.setAttribute('markerWidth', String(sq * 0.6));
    marker.setAttribute('markerHeight', String(sq * 0.6));
    marker.setAttribute('viewBox', '0 0 10 10');
    marker.setAttribute('refX', '9');
    marker.setAttribute('refY', '5');
    marker.setAttribute('orient', 'auto');
    const tri = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tri.setAttribute('d', 'M0,0 L10,5 L0,10 Z');
    tri.setAttribute('fill', 'var(--alert)');
    marker.appendChild(tri);
    defs.appendChild(marker);
    arrowLayer.appendChild(defs);
    containerEl.appendChild(arrowLayer);

    // pieces LAST (topmost) — see z-order note above.
    const piecesLayer = document.createElement('div');
    Object.assign(piecesLayer.style, { position: 'absolute', inset: '0' });
    containerEl.appendChild(piecesLayer);

    const pieces = {};
    (initialBoard || []).forEach((cell) => {
      if (!cell) return;
      const img = trackImg ? trackImg(document.createElement('img')) : document.createElement('img');
      img.src = PIECE_SRC(cell.type, cell.color);
      const p = squareXY(cell.square, sq);
      Object.assign(img.style, {
        position: 'absolute', left: '0px', top: '0px',
        width: sq * 0.86 + 'px', height: sq * 0.86 + 'px',
        filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))',
      });
      piecesLayer.appendChild(img);
      gsap.set(img, { xPercent: -50, yPercent: -50, x: p.x, y: p.y });
      pieces[cell.square] = img;
    });

    function tintSquare(square, opacity) {
      const p = squareXY(square, sq);
      const t = document.createElement('div');
      Object.assign(t.style, {
        position: 'absolute', left: (p.x - sq / 2) + 'px', top: (p.y - sq / 2) + 'px',
        width: sq + 'px', height: sq + 'px', background: 'var(--alert)', opacity: '0',
      });
      tintLayer.appendChild(t);
      return t;
    }

    // from/to center-to-center, but the tip stops at the DESTINATION
    // square's near EDGE (+ a small clearance for the marker itself) —
    // CP3-review fix: the old version padded BOTH ends equally, so the
    // arrowhead landed mid-square, directly on top of the piece there.
    function arrow(from, to) {
      const a = squareXY(from, sq), b = squareXY(to, sq);
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len, uy = dy / len;
      const x1 = a.x, y1 = a.y; // starts AT the from-square's center
      const edgeGap = sq / 2 + sq * 0.08; // stop at the to-square's near edge + clearance
      const x2 = b.x - ux * edgeGap, y2 = b.y - uy * edgeGap;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1); line.setAttribute('y1', y1);
      line.setAttribute('x2', x2); line.setAttribute('y2', y2);
      line.setAttribute('stroke', 'var(--alert)');
      line.setAttribute('stroke-width', String(sq * 0.12));
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('marker-end', `url(#${marker.id})`);
      line.setAttribute('opacity', '0');
      arrowLayer.appendChild(line);
      const pathLen = Math.hypot(x2 - x1, y2 - y1);
      line.style.strokeDasharray = String(pathLen);
      line.style.strokeDashoffset = String(pathLen);

      const fromTint = tintSquare(from);
      const toTint = tintSquare(to);

      return {
        el: line,
        draw(master, at, dur) {
          master.set(line, { opacity: 1 }, at);
          master.set([fromTint, toTint], { opacity: 0.35 }, at);
          master.to(line, { strokeDashoffset: 0, duration: dur || 0.3, ease: 'power2.out' }, at);
        },
        fadeOut(master, at, dur) {
          master.to(line, { opacity: 0, duration: dur || 0.3 }, at);
          master.to([fromTint, toTint], { opacity: 0, duration: dur || 0.3 }, at);
        },
        pulse(master, at) {
          master.to(line, { strokeWidth: sq * 0.18, duration: 0.18, ease: 'power1.in' }, at);
          master.to(line, { strokeWidth: sq * 0.12, duration: 0.25, ease: 'power1.out' }, at + 0.18);
        },
      };
    }

    return { pieces, squareXY: (s) => squareXY(s, sq), size, sq, arrow, root: containerEl };
  }

  global.DBBoard = { buildBoard, squareXY };
})(window);
