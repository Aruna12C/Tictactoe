export const OpCode = {
  MOVE: 1,
  GAME_STATE: 2,
  GAME_OVER: 3,
  PLAYER_LEFT: 4,
  TIMER_TICK: 5,
} as const;

export interface GameState {
  board: (string | null)[];   // 9 cells: 'X', 'O', or null
  marks: Record<string, string>; // userId → 'X' | 'O'
  currentTurn: string;         // userId whose turn it is
  winner: string | null;
  isDraw: boolean;
  ticksRemaining: number;      // for timed mode
  mode: 'classic' | 'timed';
}

export const WINNING_LINES = [
  [0,1,2],[3,4,5],[6,7,8],   // rows
  [0,3,6],[1,4,7],[2,5,8],   // cols
  [0,4,8],[2,4,6],           // diagonals
];

export const TICKS_PER_TURN = 30; // 30 seconds at tick_rate=1000ms