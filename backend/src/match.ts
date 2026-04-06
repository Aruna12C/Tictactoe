import { OpCode, GameState, WINNING_LINES, TICKS_PER_TURN } from './opcodes';

const matchInit: nkruntime.MatchInitFunction = (
  ctx, logger, nk, params
): { state: nkruntime.MatchState; tickRate: number; label: string } => {
  const mode = (params['mode'] as string) ?? 'classic';
  const state: GameState = {
    board: Array(9).fill(null),
    marks: {},
    currentTurn: '',
    winner: null,
    isDraw: false,
    ticksRemaining: TICKS_PER_TURN,
    mode: mode === 'timed' ? 'timed' : 'classic',
  };
  return {
    state,
    tickRate: 1,          // 1 tick per second
    label: JSON.stringify({ mode, open: true }),
  };
};

const matchJoinAttempt: nkruntime.MatchJoinAttemptFunction = (
  ctx, logger, nk, dispatcher, tick, state, presence, metadata
): { state: nkruntime.MatchState; accept: boolean; rejectMessage?: string } => {
  const gs = state as GameState;
  if (Object.keys(gs.marks).length >= 2) {
    return { state, accept: false, rejectMessage: 'Match is full' };
  }
  return { state, accept: true };
};

const matchJoin: nkruntime.MatchJoinFunction = (
  ctx, logger, nk, dispatcher, tick, state, presences
): { state: nkruntime.MatchState } => {
  const gs = state as GameState;

  for (const p of presences) {
    const existingMarks = Object.values(gs.marks);
    gs.marks[p.userId] = existingMarks.includes('X') ? 'O' : 'X';
  }

  if (Object.keys(gs.marks).length === 2) {
    // Both players joined — pick X to go first
    gs.currentTurn = Object.entries(gs.marks).find(([, v]) => v === 'X')![0];
    gs.ticksRemaining = TICKS_PER_TURN;
    // Update label so matchmaker knows match is closed
    dispatcher.matchLabelUpdate(JSON.stringify({ mode: gs.mode, open: false }));
  }

  dispatcher.broadcastMessage(OpCode.GAME_STATE, JSON.stringify(gs));
  return { state: gs };
};

const matchLeave: nkruntime.MatchLeaveFunction = (
  ctx, logger, nk, dispatcher, tick, state, presences
): { state: nkruntime.MatchState } => {
  const gs = state as GameState;
  for (const p of presences) {
    const mark = gs.marks[p.userId];
    logger.info(`Player ${p.userId} (${mark}) left`);
  }
  // Notify remaining player
  dispatcher.broadcastMessage(OpCode.PLAYER_LEFT, JSON.stringify({ presences }));
  return { state: gs };
};

const matchLoop: nkruntime.MatchLoopFunction = (
  ctx, logger, nk, dispatcher, tick, state, messages
): { state: nkruntime.MatchState } | null => {
  const gs = state as GameState;

  // Process incoming moves
  for (const msg of messages) {
    if (msg.opCode !== OpCode.MOVE) continue;
    if (gs.winner || gs.isDraw) continue;

    const data = JSON.parse(nk.binaryToString(msg.data)) as { position: number };
    const { position } = data;
    const userId = msg.sender.userId;

    // Validate: correct turn, valid cell, empty cell
    if (
      userId !== gs.currentTurn ||
      position < 0 || position > 8 ||
      gs.board[position] !== null
    ) {
      logger.warn(`Invalid move from ${userId}: position ${position}`);
      continue;
    }

    // Apply move
    gs.board[position] = gs.marks[userId];
    gs.ticksRemaining = TICKS_PER_TURN;

    // Check win
    const winner = checkWinner(gs.board);
    if (winner) {
      gs.winner = Object.entries(gs.marks).find(([, v]) => v === winner)![0];
      dispatcher.broadcastMessage(OpCode.GAME_OVER, JSON.stringify(gs));
      recordResult(nk, gs);
      return null; // terminate match
    }

    // Check draw
    if (gs.board.every(c => c !== null)) {
      gs.isDraw = true;
      dispatcher.broadcastMessage(OpCode.GAME_OVER, JSON.stringify(gs));
      return null;
    }

    // Switch turn
    const players = Object.keys(gs.marks);
    gs.currentTurn = players.find(id => id !== userId)!;
    dispatcher.broadcastMessage(OpCode.GAME_STATE, JSON.stringify(gs));
  }

  // Timer logic (timed mode only)
  if (gs.mode === 'timed' && gs.currentTurn && !gs.winner && !gs.isDraw) {
    gs.ticksRemaining -= 1;
    dispatcher.broadcastMessage(OpCode.TIMER_TICK, JSON.stringify({ remaining: gs.ticksRemaining }));

    if (gs.ticksRemaining <= 0) {
      // Current player forfeits
      gs.winner = Object.keys(gs.marks).find(id => id !== gs.currentTurn)!;
      dispatcher.broadcastMessage(OpCode.GAME_OVER, JSON.stringify({ ...gs, forfeit: true }));
      recordResult(nk, gs);
      return null;
    }
  }

  return { state: gs };
};

const matchTerminate: nkruntime.MatchTerminateFunction = (
  ctx, logger, nk, dispatcher, tick, state, graceSeconds
): { state: nkruntime.MatchState } => {
  dispatcher.broadcastMessage(OpCode.PLAYER_LEFT, JSON.stringify({ terminated: true }));
  return { state };
};

function checkWinner(board: (string | null)[]): string | null {
  for (const [a, b, c] of WINNING_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a]!;
    }
  }
  return null;
}

function recordResult(nk: nkruntime.Nakama, gs: GameState) {
  if (!gs.winner) return; // draw — no leaderboard write for now
  const loser = Object.keys(gs.marks).find(id => id !== gs.winner)!;
  // Increment wins on leaderboard (best score = highest wins)
  nk.leaderboardRecordWrite('global_wins', gs.winner, undefined, 1, undefined, undefined);
  // Optionally track losses
  nk.leaderboardRecordWrite('global_losses', loser, undefined, 1, undefined, undefined);
}

export const matchHandler: nkruntime.MatchHandler = {
  matchInit,
  matchJoinAttempt,
  matchJoin,
  matchLeave,
  matchLoop,
  matchTerminate,
};