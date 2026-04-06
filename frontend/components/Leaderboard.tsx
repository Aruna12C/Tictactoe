interface Props { records: any[]; onBack: () => void; }

export function Leaderboard({ records, onBack }: Props) {
  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 500, marginBottom: '1rem' }}>Top players</h2>
      {records.length === 0 && (
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 14 }}>No games played yet.</p>
      )}
      {records.map((r: any, i: number) => (
        <div key={r.ownerId} style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '10px 0', borderBottom: '0.5px solid var(--color-border-tertiary)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 13, color: 'var(--color-text-secondary)',
                           width: 24, textAlign: 'right' }}>#{i + 1}</span>
            <span style={{ fontSize: 14 }}>{r.username ?? r.ownerId.slice(0, 8)}</span>
          </div>
          <span style={{ fontSize: 14, fontWeight: 500 }}>{r.score} wins</span>
        </div>
      ))}
      <button style={{ marginTop: 16 }} onClick={onBack}>Back ↗</button>
    </div>
  );
}