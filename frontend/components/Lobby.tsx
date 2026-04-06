interface Props {
  status: string;
  onMatchmaker: (mode: 'classic' | 'timed') => void;
  onPrivate: (mode: 'classic' | 'timed') => void;
  onLeaderboard: () => void;
}

export function Lobby({ status, onMatchmaker, onPrivate, onLeaderboard }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {status && (
        <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{status}</p>
      )}
      <button onClick={() => onMatchmaker('classic')}>Find opponent — classic ↗</button>
      <button onClick={() => onMatchmaker('timed')}>Find opponent — timed (30s) ↗</button>
      <button onClick={() => onPrivate('classic')}>Create private room ↗</button>
      <button onClick={onLeaderboard}>Leaderboard ↗</button>
    </div>
  );
}