import PixelButton from '../components/PixelButton';
import { COPY } from '../data/copy';

export interface LeaderboardEntry {
  name: string;
  meters: number;
  rank: string;
}

export function Leaderboard({
  hoveredId,
  entries,
  yourRank,
  onHome,
}: {
  hoveredId: string | null;
  /** Placeholder empty array is fine for Phase 2 -- real persistence is Phase 4's
   *  data/leaderboard.ts. */
  entries: LeaderboardEntry[];
  yourRank: number | null;
  onHome: () => void;
}) {
  return (
    <>
      <div id="lb-title" style={{ position: 'absolute', left: '50%', top: 8, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
        {COPY.leaderboard.title}
      </div>
      <div style={{ position: 'absolute', left: '50%', top: 28, transform: 'translateX(-50%)', width: 280 }}>
        {Array.from({ length: 10 }).map((_, i) => {
          const entry = entries[i];
          return (
            <div
              key={i}
              id={`lb-row-${i}`}
              style={{
                display: 'grid',
                gridTemplateColumns: '20px 1fr 60px 90px',
                height: 12,
                fontFamily: 'var(--font-body)',
                fontSize: 10,
                color: 'var(--paper)',
                alignItems: 'center',
              }}
            >
              <span>{i + 1}</span>
              <span>{entry?.name ?? '---'}</span>
              <span>{entry ? `${entry.meters} M` : ''}</span>
              <span>{entry?.rank ?? ''}</span>
            </div>
          );
        })}
      </div>
      {yourRank !== null && (
        <div id="lb-your-rank" style={{ position: 'absolute', left: '50%', bottom: 28, transform: 'translateX(-50%)', fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--accent)' }}>
          {COPY.leaderboard.yourRankPrefix}{yourRank}
        </div>
      )}
      <PixelButton id="btn-home" hovered={hoveredId === 'btn-home'} onClick={onHome}
        style={{ position: 'absolute', left: '50%', bottom: 4, transform: 'translateX(-50%)', width: 96, height: 24 }}>
        {COPY.leaderboard.home}
      </PixelButton>
    </>
  );
}
