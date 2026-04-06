interface Props {
  board: (string | null)[];
  onMove?: (pos: number) => void;
  winner: string | null;
  marks: Record<string, string>;
  myUserId: string;
}

export function Board({ board, onMove, marks, myUserId }: Props) {
  const myMark = marks[myUserId];

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: 8,
    }}>
      {board.map((cell, i) => {
        const isMe = cell && Object.entries(marks).find(([uid, m]) => m === cell)?.[0] === myUserId;
        return (
          <button
            key={i}
            onClick={() => onMove?.(i)}
            disabled={!!cell || !onMove}
            style={{
              height: 100,
              fontSize: 36,
              fontWeight: 500,
              background: 'var(--color-background-primary)',
              border: '0.5px solid var(--color-border-secondary)',
              borderRadius: 'var(--border-radius-lg)',
              cursor: cell || !onMove ? 'default' : 'pointer',
              color: isMe
                ? 'var(--color-text-info)'
                : cell
                ? 'var(--color-text-danger)'
                : 'transparent',
              transition: 'background 0.1s',
            }}
          >
            {cell ?? ''}
          </button>
        );
      })}
    </div>
  );
}