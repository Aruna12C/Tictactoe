interface Props { seconds: number; isMyTurn: boolean; }

export function Timer({ seconds, isMyTurn }: Props) {
  const pct = Math.round((seconds / 30) * 100);
  const color = seconds <= 10 ? 'var(--color-text-danger)' : 'var(--color-text-success)';
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
          {isMyTurn ? 'Your time remaining' : "Opponent's time"}
        </span>
        <span style={{ fontSize: 14, fontWeight: 500, color }}>{seconds}s</span>
      </div>
      <div style={{ height: 4, background: 'var(--color-background-secondary)',
                    borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`,
                      background: color, borderRadius: 2,
                      transition: 'width 1s linear, background 0.3s' }} />
      </div>
    </div>
  );
}