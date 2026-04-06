import { matchHandler } from './match';
import { rpcCreatePrivateMatch, rpcGetLeaderboard, rpcGetPlayerStats } from './rpc';

function InitModule(
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  initializer: nkruntime.Initializer
) {
  // Register match handler
  initializer.registerMatch('tictactoe', matchHandler);

  // Register RPCs
  initializer.registerRpc('create_private_match', rpcCreatePrivateMatch);
  initializer.registerRpc('get_leaderboard', rpcGetLeaderboard);
  initializer.registerRpc('get_player_stats', rpcGetPlayerStats);

  // Create leaderboards on startup (idempotent)
  nk.leaderboardCreate('global_wins',   false, 'desc', 'incr', undefined, true);
  nk.leaderboardCreate('global_losses', false, 'desc', 'incr', undefined, true);

  logger.info('TicTacToe module initialised');
}

// Required Nakama entry point
// @ts-ignore
!InitModule && InitModule.bind(null);