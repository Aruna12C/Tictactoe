const rpcCreatePrivateMatch: nkruntime.RpcFunction = (
  ctx, logger, nk, payload
): string => {
  const params = payload ? JSON.parse(payload) : {};
  const mode = params.mode ?? 'classic';
  const matchId = nk.matchCreate('tictactoe', { mode });
  return JSON.stringify({ matchId });
};

const rpcGetLeaderboard: nkruntime.RpcFunction = (
  ctx, logger, nk, payload
): string => {
  const records = nk.leaderboardRecordsList('global_wins', [], 10, undefined, 0);
  return JSON.stringify({ records: records.records });
};

const rpcGetPlayerStats: nkruntime.RpcFunction = (
  ctx, logger, nk, payload
): string => {
  const userId = ctx.userId;
  const wins   = nk.leaderboardRecordsList('global_wins',   [userId], 1, undefined, 0);
  const losses = nk.leaderboardRecordsList('global_losses', [userId], 1, undefined, 0);
  return JSON.stringify({
    wins:   wins.ownerRecords[0]?.score   ?? 0,
    losses: losses.ownerRecords[0]?.score ?? 0,
  });
};

export { rpcCreatePrivateMatch, rpcGetLeaderboard, rpcGetPlayerStats };