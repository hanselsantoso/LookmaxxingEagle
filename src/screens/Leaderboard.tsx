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
  highlightRow,
  onHome,
}: {
  hoveredId: string | null;
  /** Placeholder empty array is fine for Phase 2 -- real persistence is Phase 4's
   *  data/leaderboard.ts. */
  entries: LeaderboardEntry[];
  yourRank: number | null;
  /** Row index (0-9) of a newly-added entry to blink-highlight, or null/undefined
   *  when there's nothing to highlight (always the case until Phase 4 has real
   *  entries). id present per guideline-04-inventory.md even though unused today. */
  highlightRow?: number | null;
  onHome: () => void;
}) {
  return (
    <>
      <div id="lb-title" style={{ position: 'absolute', left: '50%', top: 8, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
        {COPY.leaderboard.title}
      </div>
      {highlightRow != null && (
        <div
          id="lb-highlight"
          className="blink"
          style={{
            position: 'absolute',
            left: '50%',
            top: 28 + highlightRow * 12,
            transform: 'translateX(-50%)',
            width: 280,
            height: 12,
            // Solid, fully opaque -- no partial opacity (guideline-01 / Global
            // Constraint 7). The old 0.25 was a translucent wash; that's
            // unnecessary here since the row list below renders *after* this
            // div in DOM order with no z-index, so its text always paints on
            // top regardless of this bar's alpha. The `blink` class already
            // supplies the flash: its keyframes hold opacity at exactly 1 or
            // exactly 0 (steps(1), never in between), so this bar reads as a
            // solid accent flash rather than a dim tint.
            backgroundColor: 'var(--accent)',
            pointerEvents: 'none',
          }}
        />
      )}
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
                fontSize: 7,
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
        <div id="lb-your-rank" style={{ position: 'absolute', left: '50%', bottom: 28, transform: 'translateX(-50%)', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--accent)' }}>
          {COPY.leaderboard.yourRankPrefix}{yourRank}
        </div>
      )}
      <PixelButton id="btn-home" hovered={hoveredId === 'btn-home'} onClick={onHome}
        style={{ position: 'absolute', left: '50%', bottom: 6, transform: 'translateX(-50%)', width: 96, height: 24 }}>
        {COPY.leaderboard.home}
      </PixelButton>
    </>
  );
}
