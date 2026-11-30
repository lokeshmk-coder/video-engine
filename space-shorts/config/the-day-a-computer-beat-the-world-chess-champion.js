/*
 * VIDEO CONFIG — "The Day a Computer Beat the World Chess Champion"
 * (Deep Blue vs. Kasparov, 1997). Standalone Short. See PRODUCTION_STANDARDS.md.
 *
 * ONE continuous 3D scene: a procedural chessboard + procedural piece set
 * (rig/chess-scene.js — the one new rig module this video adds) on a dark
 * stage, camera in continuous slow orbit/dolly throughout. The only 2D
 * inserts are two framed photo panels IN the 3D scene (cold open) and one
 * opaque data-viz card overlay (rig/chess-data-diagram.js, sibling of the
 * existing rig/atp-comparison-diagram.js "GRIP ON WET OBJECTS" pattern).
 *
 * CHESS DATA: both PGNs were validated ply-by-ply with chess.js (every
 * move parsed as legal — see the CP2 report). The exact from/to/captured
 * data below is chess.js's own output, not hand-derived. This config has
 * no chess rules logic — rig/chess-scene.js only plays back the schedule.
 *
 * GAME 1 board layout below (HOOK_BOARD) is chess.js's `.board()` dump of
 * the position after 44.f6 (Kasparov White, Deep Blue Black) — i.e. the
 * position the HOOK beat opens on, one ply before the bug move (44...Rd1).
 * GAME 6 uses the standard initial position (STANDARD_BOARD) plus its own
 * chess.js-validated 37-ply move list (GAME6_PLIES), with one synthetic
 * extra entry for the O-O castling rook (chess.js's move object for a
 * castle only reports the king's from/to; the rook's h1->f1 hop is not a
 * separate ply in the SAN — added explicitly below, at the same instant).
 *
 * VOICE — "Tony", pinned voiceId 1OaX9RPWpMIJElNXQlIp, same
 * provider/model/voiceSettings as the most recent Tony Short
 * (why-do-your-fingers-wrinkle-in-water-footage.js).
 *
 * VO WORDING IS FROZEN (brief's exact script) — every line below is a
 * verbatim substring of the brief, only CHUNKED at existing sentence/dash
 * boundaries into shorter TTS calls (same "multiple lines per beat"
 * mechanism tts.mjs already supports) so captions stay short. No word
 * added, removed, or reordered.
 *
 * Protected rig files untouched. rig/rig.js and index.html got only
 * ADDITIVE registration lines for the new kind:'chessScene' body and
 * type:'chessDataDiagram' overlay — the same pattern every prior new body/
 * overlay type in this project has used (breakupSequence, atpSynthase,
 * atmosphereCompositionDiagram, ...); no existing dispatch branch changed.
 */
(function (global) {
  const subKeys = (lines) => {
    const count = {};
    lines.forEach((l) => (count[l.beat] = (count[l.beat] || 0) + 1));
    const seen = {};
    return lines.map((l) => {
      seen[l.beat] = (seen[l.beat] || 0) + 1;
      return count[l.beat] > 1 ? `${l.beat}_${seen[l.beat]}` : l.beat;
    });
  };

  const VO = {
    provider: 'elevenlabs',
    voice: 'Tony',
    voiceId: '1OaX9RPWpMIJElNXQlIp',
    modelId: 'eleven_multilingual_v2',
    voiceSettings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    // REVISION (2026-09-27): the original script ran 56.8s at this voice's
    // natural pace (over the 42s cap) — see CP1 report. User supplied this
    // shorter frozen script (~85 words, target 36-40s) in its place, with
    // the shot plan change that the rook-on-d1 "callback" push-in now plays
    // under RESOLUTION (not its own CLOSE beat) and CLOSE is a brief hold
    // on that same shot — see the camera keyframes and GAME1 highlights
    // below, both updated to match.
    lines: [
      { beat: 'hook', text: 'The move that rattled the world chess champion… was a bug.', gapAfter: 0.4 },

      { beat: 'coldOpen', text: 'Nineteen ninety-seven.', gapAfter: 0.22 },
      { beat: 'coldOpen', text: "Garry Kasparov versus IBM's Deep Blue.", gapAfter: 0.38 },

      { beat: 'bug', text: 'Game one, move forty-four:', gapAfter: 0.14 },
      { beat: 'bug', text: 'a glitch reportedly forced Deep Blue into a fallback move.', gapAfter: 0.38 },

      { beat: 'reaction', text: 'Kasparov won anyway.', gapAfter: 0.2 },
      { beat: 'reaction', text: 'But the move puzzled him.', gapAfter: 0.4 },

      { beat: 'data', text: 'Deep Blue checked two hundred million positions a second.', gapAfter: 0.24 },
      { beat: 'data', text: 'A grandmaster? Just a few.', gapAfter: 0.4 },

      { beat: 'collapse', text: 'He lost game two, suspected cheating, and resigned the final game in nineteen moves.', gapAfter: 0.4 },

      { beat: 'resolution', text: 'Deep Blue won.', gapAfter: 0.22 },
      { beat: 'resolution', text: 'One of its designers later said the bug may have made Kasparov overestimate it.', gapAfter: 0.4 },

      { beat: 'close', text: 'Follow for more.', gapAfter: 0.0, tail: 0.6 },
    ],
  };

  const LINE_KEYS = subKeys(VO.lines);

  const ESTIMATED_TIMING = (() => {
    const fps = 30;
    const est = (t) => Math.max(0.6, 0.32 + (t ? t.length : 0) * 0.055);
    const count = {};
    VO.lines.forEach((l) => (count[l.beat] = (count[l.beat] || 0) + 1));
    const beats = {};
    let c = 0;
    VO.lines.forEach((l, i) => {
      const key = LINE_KEYS[i];
      const d = l.text ? est(l.text) : (l.holdSeconds ?? 2.0);
      beats[key] = { start: +c.toFixed(4), end: +(c + d).toFixed(4) };
      c += d + (l.gapAfter ?? 0) + (l.tail ?? 0);
    });
    for (const [name, n] of Object.entries(count)) {
      if (n <= 1) continue;
      beats[name] = { start: beats[`${name}_1`].start, end: beats[`${name}_${n}`].end };
    }
    return { fps, duration: +c.toFixed(4), beats, estimated: true };
  })();

  // ============================================================
  // CHESS DATA — chess.js-validated (see the CP2 report). No rules
  // logic lives here, just from/to/captured playback data.
  // ============================================================

  // Game 1 (Kasparov White, Deep Blue Black), position after 44.f6 —
  // the board the HOOK beat opens on, one ply before the bug move.
  const GAME1_HOOK_BOARD = [null, null, null, null, { type: 'r', color: 'b', square: 'e8' }, null, null, null, null, null, null, null, null, null, null, null, null, null, { type: 'p', color: 'b', square: 'c6' }, null, null, { type: 'p', color: 'w', square: 'f6' }, { type: 'p', color: 'w', square: 'g6' }, { type: 'k', color: 'b', square: 'h6' }, null, { type: 'p', color: 'b', square: 'b5' }, null, { type: 'r', color: 'b', square: 'd5' }, null, null, null, null, { type: 'p', color: 'b', square: 'a4' }, { type: 'p', color: 'w', square: 'b4' }, null, null, { type: 'p', color: 'b', square: 'e4' }, null, { type: 'r', color: 'w', square: 'g4' }, null, { type: 'p', color: 'w', square: 'a3' }, null, { type: 'b', color: 'w', square: 'c3' }, null, null, null, null, null, null, null, { type: 'p', color: 'w', square: 'c2' }, null, null, { type: 'k', color: 'w', square: 'f2' }, null, null, null, null, null, null, null, null, null, null];

  // Game 6 (Deep Blue White, Kasparov Black), standard initial position.
  const GAME6_STANDARD_BOARD = [{ type: 'r', color: 'b', square: 'a8' }, { type: 'n', color: 'b', square: 'b8' }, { type: 'b', color: 'b', square: 'c8' }, { type: 'q', color: 'b', square: 'd8' }, { type: 'k', color: 'b', square: 'e8' }, { type: 'b', color: 'b', square: 'f8' }, { type: 'n', color: 'b', square: 'g8' }, { type: 'r', color: 'b', square: 'h8' }, { type: 'p', color: 'b', square: 'a7' }, { type: 'p', color: 'b', square: 'b7' }, { type: 'p', color: 'b', square: 'c7' }, { type: 'p', color: 'b', square: 'd7' }, { type: 'p', color: 'b', square: 'e7' }, { type: 'p', color: 'b', square: 'f7' }, { type: 'p', color: 'b', square: 'g7' }, { type: 'p', color: 'b', square: 'h7' }, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, { type: 'p', color: 'w', square: 'a2' }, { type: 'p', color: 'w', square: 'b2' }, { type: 'p', color: 'w', square: 'c2' }, { type: 'p', color: 'w', square: 'd2' }, { type: 'p', color: 'w', square: 'e2' }, { type: 'p', color: 'w', square: 'f2' }, { type: 'p', color: 'w', square: 'g2' }, { type: 'p', color: 'w', square: 'h2' }, { type: 'r', color: 'w', square: 'a1' }, { type: 'n', color: 'w', square: 'b1' }, { type: 'b', color: 'w', square: 'c1' }, { type: 'q', color: 'w', square: 'd1' }, { type: 'k', color: 'w', square: 'e1' }, { type: 'b', color: 'w', square: 'f1' }, { type: 'n', color: 'w', square: 'g1' }, { type: 'r', color: 'w', square: 'h1' }];

  // Game 6, plies 1-37 (through 19.c4, the resignation point) —
  // {from,to,captured?,castleRook?}, chess.js-verified from/to/captured.
  const GAME6_PLIES = [
    { from: 'e2', to: 'e4' }, { from: 'c7', to: 'c6' },
    { from: 'd2', to: 'd4' }, { from: 'd7', to: 'd5' },
    { from: 'b1', to: 'c3' }, { from: 'd5', to: 'e4', captured: true },
    { from: 'c3', to: 'e4', captured: true }, { from: 'b8', to: 'd7' },
    { from: 'e4', to: 'g5' }, { from: 'g8', to: 'f6' },
    { from: 'f1', to: 'd3' }, { from: 'e7', to: 'e6' },
    { from: 'g1', to: 'f3' }, { from: 'h7', to: 'h6' },
    { from: 'g5', to: 'e6', captured: true, highlight: 'nxe6' }, // 8.Nxe6
    { from: 'd8', to: 'e7' },
    { from: 'e1', to: 'g1', castleRook: { from: 'h1', to: 'f1' } }, // 9.O-O
    { from: 'f7', to: 'e6', captured: true },
    { from: 'd3', to: 'g6' }, { from: 'e8', to: 'd8' },
    { from: 'c1', to: 'f4' }, { from: 'b7', to: 'b5' },
    { from: 'a2', to: 'a4' }, { from: 'c8', to: 'b7' },
    { from: 'f1', to: 'e1' }, { from: 'f6', to: 'd5' },
    { from: 'f4', to: 'g3' }, { from: 'd8', to: 'c8' },
    { from: 'a4', to: 'b5', captured: true }, { from: 'c6', to: 'b5', captured: true },
    { from: 'd1', to: 'd3' }, { from: 'b7', to: 'c6' },
    { from: 'g6', to: 'f5' }, { from: 'e6', to: 'f5', captured: true },
    { from: 'e1', to: 'e7', captured: true }, { from: 'f8', to: 'e7', captured: true },
    { from: 'c2', to: 'c4', highlight: 'c4' }, // 19.c4 — final move, Black resigned
  ];

  const UNIT = 7;
  const BOARD_POS = [0, -9, -95];

  function squareXYZ(square, yOff) {
    const file = square.charCodeAt(0) - 97;
    const rank = parseInt(square[1], 10) - 1;
    return [
      BOARD_POS[0] + (file - 3.5) * UNIT,
      BOARD_POS[1] + (yOff || 0),
      BOARD_POS[2] + (3.5 - rank) * UNIT,
    ];
  }
  // camera orbit pose around the board: az/el in degrees, dist in world units
  function orbitPos(azDeg, elDeg, dist) {
    const az = (azDeg * Math.PI) / 180, el = (elDeg * Math.PI) / 180;
    return [
      BOARD_POS[0] + dist * Math.cos(el) * Math.sin(az),
      BOARD_POS[1] + dist * Math.sin(el) + 10,
      BOARD_POS[2] + dist * Math.cos(el) * Math.cos(az),
    ];
  }

  // distributes `list` across [t0,t1] with an ACCELERATING pace (early
  // items get more time each, later items compress) — an ease-in exponent
  // on the cumulative-time fraction, not on any single item's own tween.
  function scheduleAccelerating(list, t0, t1) {
    const n = list.length;
    const cuts = [];
    for (let i = 0; i <= n; i++) cuts.push(t0 + Math.pow(i / n, 1.7) * (t1 - t0));
    return list.map((mv, i) => Object.assign({}, mv, {
      at: cuts[i],
      dur: Math.max(0.05, Math.min(0.5, (cuts[i + 1] - cuts[i]) * 0.78)),
    }));
  }

  function game1Games(B) {
    const H0 = B.hook.start, BUG0 = B.bug.start, R0 = B.reaction.start, R1 = B.reaction.end;
    const bugAt = H0 + 0.35, bugDur = 0.4;
    const rewindAt = BUG0 + 0.15, rewindDur = 0.32;
    const replayPawnAt = rewindAt + rewindDur + 0.25, replayPawnDur = 0.3;
    const replayRookAt = replayPawnAt + replayPawnDur + 0.15, replayRookDur = 0.4;
    const g7At = R0 + 0.2, g7Dur = 0.35;
    return [{
      windows: [{ start: 0, end: B.collapse.start }, { start: B.resolution.start, end: B.close.end }],
      initialBoard: GAME1_HOOK_BOARD,
      moves: [
        { at: bugAt, dur: bugDur, from: 'd5', to: 'd1', glitch: true },
        { at: rewindAt, dur: rewindDur, from: 'd1', to: 'd5' },
        { at: rewindAt, dur: rewindDur, from: 'f6', to: 'f5' },
        { at: replayPawnAt, dur: replayPawnDur, from: 'f5', to: 'f6' },
        { at: replayRookAt, dur: replayRookDur, from: 'd5', to: 'd1' },
        { at: g7At, dur: g7Dur, from: 'g6', to: 'g7' },
      ],
      // amber on the bug-move rook: once through REACTION (the original
      // "puzzled him" hold), then again once the board returns for
      // RESOLUTION's rook-on-d1 callback (the shot the CLOSE beat then
      // just holds on — see the camera keyframes below).
      highlights: [
        { id: 'd5', start: replayRookAt + replayRookDur, end: R1, color: '#c9821f' },
        { id: 'd5', start: B.resolution.start, end: B.close.end, color: '#c9821f' },
      ],
    }];
  }

  function game6Games(B) {
    const t0 = B.collapse.start + 0.15;
    const t1 = B.collapse.end - 0.65;
    const scheduled = scheduleAccelerating(GAME6_PLIES, t0, t1);
    const moves = [];
    scheduled.forEach((mv) => {
      moves.push({ at: mv.at, dur: mv.dur, from: mv.from, to: mv.to, captured: mv.captured });
      if (mv.castleRook) moves.push({ at: mv.at, dur: mv.dur, from: mv.castleRook.from, to: mv.castleRook.to });
    });
    const nxe6 = scheduled[14]; // 8.Nxe6
    const c4 = scheduled[36]; // 19.c4 (final)
    const lastEnd = c4.at + c4.dur;
    return [{
      windows: [{ start: B.collapse.start, end: B.resolution.start }],
      initialBoard: GAME6_STANDARD_BOARD,
      moves,
      highlights: [
        { id: 'b1', start: nxe6.at, end: nxe6.at + nxe6.dur + 0.85, color: '#c9821f' },
        { id: 'c2', start: c4.at, end: B.collapse.end, color: '#c9821f' },
      ],
      flourishes: [
        { id: 'e8', at: lastEnd + 0.15, dur: 0.65 },
      ],
    }];
  }

  const CHESS_BODY = (B) => ({
    id: 'chess',
    kind: 'chessScene',
    position: BOARD_POS,
    unit: UNIT,
    boardY: 0,
    woodColor: 0x2a1710,
    darkSquareColor: '#1c0f08',
    lightSquareColor: '#8a6a45',
    whiteColor: 0xe9e2d2,
    blackColor: 0x18161b,
    games: game1Games(B).concat(game6Games(B)),
    // REVISION: compressed to ~3s per the shot-plan change (the shortened
    // COLD OPEN VO no longer has room for a long, slow drift).
    photoPanels: [
      { src: 'assets/chess/garry-kasparov.jpg', side: 'left', start: B.coldOpen.start + 0.15, end: B.coldOpen.start + 3.15, width: 36, height: 46, pushIn: 2.2 },
      { src: 'assets/chess/deep-blue-cabinet.jpg', side: 'right', start: B.coldOpen.start + 0.45, end: B.coldOpen.start + 3.45, width: 36, height: 46, pushIn: 2.2 },
    ],
  });

  const CONFIG = {
    meta: {
      id: 'the-day-a-computer-beat-the-world-chess-champion',
      title: 'The Day a Computer Beat the World Chess Champion',
    },

    render: { width: 1080, height: 1920, fps: 30 },

    vo: VO,
    estimatedTiming: ESTIMATED_TIMING,

    scene: {
      background: 0x03040a,
      fov: 50,
      ambientColor: 0x12142a,
      ambientIntensity: 0.5,
      lights: [
        { color: 0xffb066, intensity: 1.1, distance: 2200, position: [-55, 75, -35] }, // warm key
        { color: 0x6f9fff, intensity: 1.05, distance: 2200, position: [70, 35, -175] }, // cool rim
      ],
      starfield: { seed: 11, layers: [] },
    },
    // REVISION (CP3 review): 0.32/0.82 bloomed a glossy piece's specular
    // hotspot into a large white flare at the 8.Nxe6 moment, reading as a
    // blown-out silhouette rather than the amber-highlighted knight —
    // pulled back per PRODUCTION_STANDARDS.md's daylight-scene bloom note
    // (same fix category: keep ordinary lit surfaces under threshold).
    bloom: { strength: 0.18, radius: 0.4, threshold: 0.95 },

    bodies: (B) => [CHESS_BODY(B)],

    bursts: [],

    // continuous slow orbit/dolly for the whole runtime — sampled at
    // t=2,8,14,20,26,32 (CP3) to confirm visible motion between each.
    camera: {
      keyframes: (B) => [
        { t: 0, pos: orbitPos(6, 20, 92), look: squareXYZ('d3', 1) },
        { t: B.hook.end, pos: orbitPos(20, 24, 112), look: squareXYZ('d1', 1) },

        { t: B.coldOpen.start + 0.8, pos: orbitPos(42, 29, 138), look: BOARD_POS },
        { t: B.coldOpen.end, pos: orbitPos(68, 27, 128), look: BOARD_POS },

        { t: B.bug.start, pos: orbitPos(84, 23, 104), look: squareXYZ('d3', 1) },
        { t: B.bug.end, pos: orbitPos(100, 21, 92), look: squareXYZ('d1', 1) },

        { t: B.reaction.start, pos: orbitPos(108, 19, 88), look: squareXYZ('d1', 1) },
        { t: B.reaction.end, pos: orbitPos(120, 24, 100), look: BOARD_POS },

        { t: B.data.start, pos: orbitPos(130, 26, 108), look: BOARD_POS },
        { t: B.data.end, pos: orbitPos(150, 27, 112), look: BOARD_POS },

        { t: B.collapse.start, pos: orbitPos(166, 30, 126), look: BOARD_POS },
        { t: B.collapse.end, pos: orbitPos(208, 25, 104), look: BOARD_POS },

        // RESOLUTION: game 1's board returns (the "callback" to the hook) —
        // orbit continues, then pushes in on the still-amber rook on d1
        // during resolution_2 ("...may have made Kasparov overestimate
        // it."), arriving close by the beat's end.
        { t: B.resolution.start, pos: orbitPos(226, 28, 130), look: BOARD_POS },
        { t: B.resolution.start + 0.9, pos: orbitPos(248, 22, 92), look: squareXYZ('d1', 1) },
        { t: B.resolution.end, pos: orbitPos(266, 15, 46), look: squareXYZ('d1', 1) },

        // CLOSE ("Follow for more.") — a short HOLD on that same close-up,
        // only a hair of continued creep, not a new push.
        { t: B.close.start, pos: orbitPos(269, 14, 42), look: squareXYZ('d1', 1) },
        { t: B.close.end, pos: orbitPos(272, 13, 38), look: squareXYZ('d1', 1) },
      ],
    },

    // a single amber pulse on the rook during the CLOSE hold — emissiveMul
    // multiplies whatever highlight color chess-scene.js is already
    // applying (see GAME1's highlights, above), so this needs no new rig
    // hook: it's the same generic 'body.<id>' tween proxy every body uses.
    tweens: (B) => [
      // NOTE: base highlight emissiveIntensity is 0.55 (see chess-scene.js's
      // Game.update — traced the CP3 "white flame" artifact to emissive
      // clipping at higher values, not lighting/bloom). This pulse still
      // gives a real, visible brighten (0.55 -> ~1.1 peak) without
      // returning to that clipped-white look.
      { target: 'body.chess', to: { emissiveMul: 2.0 }, duration: 0.28, at: B.close.start + 0.15, ease: 'power1.in' },
      { target: 'body.chess', to: { emissiveMul: 1 }, duration: 0.4, at: B.close.start + 0.43, ease: 'power1.out' },
    ],

    overlays: (B) => [
      {
        type: 'chessDataDiagram',
        start: B.data.start,
        // REVISION (CP3 review): must be fully gone (root opacity 0, i.e.
        // t > end+fade) before B.collapse.start (25.70s) so Game 6 plays on
        // a clean board — the previous end+fade (26.10s) bled ~0.4s into
        // COLLAPSE. end pulled in and fade shortened for a real margin.
        end: B.data.end - 0.1,
        fade: 0.3,
        title: 'POSITIONS CHECKED PER SECOND',
        growKey: 'deepblue',
        growDuration: 1.5,
        items: [
          { key: 'deepblue', label: 'DEEP BLUE', color: '#4fa8ff', value: 200000000 },
          { key: 'grandmaster', label: 'GRANDMASTER', color: '#ffb340', value: 5, valueLabel: 'A FEW' },
        ],
        annotation: { key: 'grandmaster', text: "yes, it's there", at: 1.9 },
      },
    ],

    captions: {
      // REVISION (CP3 review, safe-zone check): bottom:'11%' put the VO
      // caption band inside the bottom ~20% the Shorts player UI occupies.
      // 24% clears it (an ~11pt-fontsize x 2-3 lines caption's top edge
      // still lands well inside the upper 80% of the frame).
      opts: { size: 40, bottom: '24%' },
      cues: (B) =>
        VO.lines
          .map((l, i) => ({ l, key: LINE_KEYS[i] }))
          .filter(({ l, key }) => l.text && B[key])
          .map(({ l, key }) => ({ start: B[key].start, end: B[key].end, text: l.text })),
    },

    // upper-third title card — a THIRD rig/captions.js instance (see
    // rig/rig.js's CONFIG.titleCard, additive alongside the existing
    // `labels` pattern), positioned independently of both the on-board
    // `labels` band and the lower-third VO captions so it never sits over
    // the board itself. bottom:'82%' puts its (bottom-anchored, growing
    // upward) text inside the 8%-33%-from-top zone — verified at CP3r2.
    titleCard: {
      opts: { size: 46, bottom: '82%' },
      cues: (B) => [
        { start: B.hook.start + 0.05, end: B.hook.end - 0.15, text: 'IT WAS A BUG.', accent: '#ff5f5f' },
      ],
    },

    // on-board tags — a SECOND rig/captions.js instance (see
    // PRODUCTION_STANDARDS.md's "multi-piece labels" pattern), sequenced
    // one-at-a-time so they never share the anchor point simultaneously.
    // Positioned mid-frame (55%), clear of the lower-third VO captions
    // AND clear of the board's own key squares (d1/d5 sit centre-low in
    // frame per the camera poses above — verified at CP3).
    labels: {
      opts: { size: 46, bottom: '58%' },
      cues: (B) => [
        { start: B.coldOpen.start + 0.55, end: B.coldOpen.start + 2.2, text: 'GARRY KASPAROV' },
        { start: B.coldOpen.end - 1.7, end: B.coldOpen.end - 0.1, text: 'DEEP BLUE (IBM)' },
        { start: B.bug.end - 1.6, end: B.bug.end - 0.1, text: 'MOVE 44 — FALLBACK MOVE', accent: '#ffb340' },
        { start: B.reaction.start + 0.2, end: B.reaction.end - 0.3, text: 'KASPAROV WINS GAME 1' },
        { start: B.collapse.end - 1.4, end: B.collapse.end + 0.3, text: 'GAME 6 — RESIGNED IN 19 MOVES' },
        { start: B.resolution.start + 0.3, end: B.resolution.end - 0.2, text: 'DEEP BLUE 3½ — KASPAROV 2½', accent: '#ffd24a' },
      ],
    },
  };

  global.SR_CONFIG = CONFIG;
})(window);
