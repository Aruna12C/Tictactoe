import { useState, useEffect, useCallback } from 'react';
import { authenticateDevice, connectSocket, joinMatchmaker,
         createPrivateMatch, joinMatch, sendMove, getLeaderboard } from './nakama';
import { Board } from './components/Board';
import { Lobby } from './components/Lobby';
import { Leaderboard } from './components/Leaderboard';
import { Timer } from './components/Timer';

type View = 'lobby' | 'game' | 'leaderboard';

export default function App() {
  const [view, setView]           = useState<View>('lobby');
  const [gameState, setGameState] = useState<any>(null);
  const [matchId, setMatchId]     = useState<string | null>(null);
  const [myUserId, setMyUserId]   = useState<string | null>(null);
  const [status, setStatus]       = useState('');
  const [timerSec, setTimerSec]   = useState(30);
  const [scores, setScores]       = useState<any[]>([]);

  useEffect(() => {
    const run = async () => {
      // Use a stable device ID stored in localStorage
      let deviceId = localStorage.getItem('deviceId');
      if (!deviceId) {
        deviceId = crypto.randomUUID();
        localStorage.setItem('deviceId', deviceId);
      }
      const session = await authenticateDevice(deviceId);
      setMyUserId(session.user_id ?? null);
      const socket = await connectSocket();

      // Matchmaker matched event
      socket.onmatchmakermatched = async (matched) => {
        setStatus('Match found! Joining…');
        const match = await socket.joinMatch(matched.match_id!,
                                             matched.token, undefined);
        setMatchId(match.match_id);
        setView('game');
      };

      // Incoming match state (game events)
      socket.onmatchdata = (data) => {
        const payload = JSON.parse(new TextDecoder().decode(data.data));
        if (data.op_code === 2 /* GAME_STATE */ || data.op_code === 3 /* GAME_OVER */) {
          setGameState(payload);
          if (payload.mode === 'timed') setTimerSec(payload.ticksRemaining);
        }
        if (data.op_code === 5 /* TIMER_TICK */) {
          setTimerSec(payload.remaining);
        }
        if (data.op_code === 4 /* PLAYER_LEFT */) {
          setStatus('Opponent disconnected.');
        }
      };
    };
    run().catch(console.error);
  }, []);

  const handleMove = useCallback((pos: number) => {
    if (!matchId) return;
    sendMove(matchId, pos).catch(console.error);
  }, [matchId]);

  const handleMatchmaker = async (mode: 'classic' | 'timed') => {
    setStatus('Searching for opponent…');
    await joinMatchmaker(mode);
  };

  const handlePrivate = async (mode: 'classic' | 'timed') => {
    const id = await createPrivateMatch(mode);
    setMatchId(id);
    const socket = (await import('./nakama'))._socket;
    if (socket) {
      const match = await joinMatch(id);
      setMatchId(match.match_id);
      setView('game');
      setStatus(`Share this code: ${id}`);
    }
  };

  const handleLeaderboard = async () => {
    const res = await getLeaderboard();
    setScores((res.payload as any)?.records ?? []);
    setView('leaderboard');
  };

  const myMark = gameState?.marks?.[myUserId ?? ''] ?? null;
  const isMyTurn = gameState?.currentTurn === myUserId;
  const isOver = !!(gameState?.winner || gameState?.isDraw);

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '1.5rem 1rem' }}>
      <h1 style={{ fontSize: 22, fontWeight: 500, marginBottom: '1.5rem' }}>
        Tic-Tac-Toe
      </h1>

      {view === 'lobby' && (
        <Lobby
          status={status}
          onMatchmaker={handleMatchmaker}
          onPrivate={handlePrivate}
          onLeaderboard={handleLeaderboard}
        />
      )}

      {view === 'game' && gameState && (
        <>
          {gameState.mode === 'timed' && (
            <Timer seconds={timerSec} isMyTurn={isMyTurn} />
          )}
          <p style={{ marginBottom: 12, color: 'var(--color-text-secondary)', fontSize: 14 }}>
            {isOver
              ? (gameState.winner === myUserId ? '🏆 You win!' : gameState.isDraw ? 'Draw!' : 'You lose.')
              : isMyTurn ? `Your turn (${myMark})` : "Opponent's turn"}
          </p>
          <Board
            board={gameState.board}
            onMove={isMyTurn && !isOver ? handleMove : undefined}
            winner={gameState.winner}
            marks={gameState.marks}
            myUserId={myUserId ?? ''}
          />
          {isOver && (
            <button style={{ marginTop: 16 }} onClick={() => {
              setGameState(null); setMatchId(null); setView('lobby');
            }}>
              Back to lobby ↗
            </button>
          )}
        </>
      )}

      {view === 'leaderboard' && (
        <Leaderboard records={scores} onBack={() => setView('lobby')} />
      )}
    </div>
  );
}