/*
 * Reused data — NOT regenerated. Beat timestamps come from the already-
 * measured VO (audio/vo.timing.json, fetched at boot — same file as the
 * 3D version's config/the-day-a-computer-beat-the-world-chess-champion
 * .timing.json). The chess board layouts/move lists below are copied
 * verbatim from that 3D config's own GAME1_HOOK_BOARD / GAME6_STANDARD_
 * BOARD / GAME6_PLIES constants, which were themselves chess.js-validated
 * against the real PGNs (see the 3D build's CP2 report) — this file adds
 * no new chess logic, just carries the same validated data into the 2D
 * renderer.
 */
(function (global) {
  const GAME1_HOOK_BOARD = [null, null, null, null, { type: 'r', color: 'b', square: 'e8' }, null, null, null, null, null, null, null, null, null, null, null, null, null, { type: 'p', color: 'b', square: 'c6' }, null, null, { type: 'p', color: 'w', square: 'f6' }, { type: 'p', color: 'w', square: 'g6' }, { type: 'k', color: 'b', square: 'h6' }, null, { type: 'p', color: 'b', square: 'b5' }, null, { type: 'r', color: 'b', square: 'd5' }, null, null, null, null, { type: 'p', color: 'b', square: 'a4' }, { type: 'p', color: 'w', square: 'b4' }, null, null, { type: 'p', color: 'b', square: 'e4' }, null, { type: 'r', color: 'w', square: 'g4' }, null, { type: 'p', color: 'w', square: 'a3' }, null, { type: 'b', color: 'w', square: 'c3' }, null, null, null, null, null, null, null, { type: 'p', color: 'w', square: 'c2' }, null, null, { type: 'k', color: 'w', square: 'f2' }, null, null, null, null, null, null, null, null, null, null];

  const GAME6_STANDARD_BOARD = [{ type: 'r', color: 'b', square: 'a8' }, { type: 'n', color: 'b', square: 'b8' }, { type: 'b', color: 'b', square: 'c8' }, { type: 'q', color: 'b', square: 'd8' }, { type: 'k', color: 'b', square: 'e8' }, { type: 'b', color: 'b', square: 'f8' }, { type: 'n', color: 'b', square: 'g8' }, { type: 'r', color: 'b', square: 'h8' }, { type: 'p', color: 'b', square: 'a7' }, { type: 'p', color: 'b', square: 'b7' }, { type: 'p', color: 'b', square: 'c7' }, { type: 'p', color: 'b', square: 'd7' }, { type: 'p', color: 'b', square: 'e7' }, { type: 'p', color: 'b', square: 'f7' }, { type: 'p', color: 'b', square: 'g7' }, { type: 'p', color: 'b', square: 'h7' }, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, { type: 'p', color: 'w', square: 'a2' }, { type: 'p', color: 'w', square: 'b2' }, { type: 'p', color: 'w', square: 'c2' }, { type: 'p', color: 'w', square: 'd2' }, { type: 'p', color: 'w', square: 'e2' }, { type: 'p', color: 'w', square: 'f2' }, { type: 'p', color: 'w', square: 'g2' }, { type: 'p', color: 'w', square: 'h2' }, { type: 'r', color: 'w', square: 'a1' }, { type: 'n', color: 'w', square: 'b1' }, { type: 'b', color: 'w', square: 'c1' }, { type: 'q', color: 'w', square: 'd1' }, { type: 'k', color: 'w', square: 'e1' }, { type: 'b', color: 'w', square: 'f1' }, { type: 'n', color: 'w', square: 'g1' }, { type: 'r', color: 'w', square: 'h1' }];

  // Game 6, plies 1-37 (through 19.c4, the resignation point).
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

  // Game 1 key moments (from chess.js-verified square data — see the 3D
  // config's header): the bug move, its rewind/replay, and 45.g7.
  const GAME1_MOVES = {
    bugMove: { from: 'd5', to: 'd1' },      // 44...Rd1
    rewindRook: { from: 'd1', to: 'd5' },
    rewindPawnF: { from: 'f6', to: 'f5' },
    replayPawnF: { from: 'f5', to: 'f6' },  // 44.f6
    replayRook: { from: 'd5', to: 'd1' },   // 44...Rd1 (replay)
    g7Push: { from: 'g6', to: 'g7' },       // 45.g7
  };

  // Legal BLACK moves (Deep Blue was Black in Game 1) in the position
  // AFTER 44.f6, BEFORE 44...Rd1 — chess.js `.moves({verbose:true})` against
  // FEN '4r3/8/2p2PPk/1p1r4/pP2p1R1/P1B5/2P2K2/8 b - - 0 44' (25 legal
  // moves total; a CP3-review fix — the terminal beat previously showed
  // WHITE moves (Bc3/Kf2/Rg4), which can't be candidates Deep Blue (Black)
  // was choosing between). Eval numbers are fabricated (the corner tag
  // says DRAMATIZED) but consistently signed (negative = bad for Black)
  // AND match the real situation: the position after 44.f6 was winning for
  // White, so every Black candidate should look bad, not near-equal —
  // CP-A round 3 fix, range widened from a near-0 -0.12..-0.31 band to a
  // -2.5..-5.0 band that actually reads as "losing" at a glance.
  const GAME1_BLACK_CANDIDATE_MOVES = [
    { san: 'Rf8', evalCp: -3.10 }, { san: 'Rg8', evalCp: -2.85 },
    { san: 'Rh8', evalCp: -2.60 }, { san: 'Re7', evalCp: -3.45 },
    { san: 'Re6', evalCp: -3.90 }, { san: 'Ree5', evalCp: -4.35 },
    { san: 'Red8', evalCp: -2.95 }, { san: 'Rc8', evalCp: -2.70 },
    { san: 'Rb8', evalCp: -2.55 }, { san: 'Ra8', evalCp: -2.50 },
    { san: 'c5', evalCp: -4.10 }, { san: 'Kh5', evalCp: -2.65 },
    { san: 'Rd6', evalCp: -3.65 }, { san: 'Rd7', evalCp: -3.25 },
    { san: 'Rdd8', evalCp: -3.00 },
  ];

  // Game 1's final position (after 44...Rd1, 45.g7) — GAME1_HOOK_BOARD with
  // the d5 rook relocated to d1 and the g6 pawn to g7. Used by the CLOSE
  // beat, which shows this same resting position again (the "callback")
  // as its own fresh board instance rather than reaching into the BUG
  // beat's DOM (each beat owns its own board — see js/board.js).
  const GAME1_FINAL_BOARD = GAME1_HOOK_BOARD.map((cell) => {
    if (cell && cell.square === 'd5') return { type: 'r', color: 'b', square: 'd1' };
    if (cell && cell.square === 'g6') return { type: 'p', color: 'w', square: 'g7' };
    return cell;
  });

  global.DEEP_BLUE_DATA = {
    GAME1_HOOK_BOARD, GAME1_FINAL_BOARD, GAME6_STANDARD_BOARD, GAME6_PLIES,
    GAME1_MOVES, GAME1_BLACK_CANDIDATE_MOVES,
  };
})(window);
