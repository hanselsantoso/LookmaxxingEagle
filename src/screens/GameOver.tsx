import PixelButton from '../components/PixelButton';
import { COPY, rankTitleForMeters } from '../data/copy';

export function GameOver({
  hoveredId,
  distanceMeters,
  onRetry,
  onGoHome,
}: {
  hoveredId: string | null;
  distanceMeters: number;
  onRetry: () => void;
  onGoHome: () => void;
}) {
  return (
    <>
      <div id="over-title" style={{ position: 'absolute', left: '50%', top: 16, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 21, color: 'var(--danger)' }}>
        {COPY.gameOver.title}
      </div>
      <div id="over-distance" style={{ position: 'absolute', left: '50%', top: 50, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 21, color: 'var(--paper)' }}>
        {distanceMeters} M
      </div>
      <div id="over-rank" style={{ position: 'absolute', left: '50%', top: 78, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 7, color: 'var(--accent-2)' }}>
        {rankTitleForMeters(distanceMeters)}
      </div>
      {/* Placeholder text panel — Phase 4 owns the Goat roast content */}
      <div id="over-roast" style={{ position: 'absolute', left: '50%', top: 100, transform: 'translateX(-50%)', width: 160, textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--muted)' }}>
        &nbsp;
      </div>
      <PixelButton id="btn-retry" hovered={hoveredId === 'btn-retry'} onClick={onRetry}
        style={{ position: 'absolute', left: '50%', top: 130, transform: 'translate(calc(-100% - 4px), 0)', width: 72, height: 24 }}>
        {COPY.gameOver.retry}
      </PixelButton>
      <PixelButton id="btn-home" variant="ghost" hovered={hoveredId === 'btn-home'} onClick={onGoHome}
        style={{ position: 'absolute', left: '50%', top: 130, transform: 'translate(4px, 0)', width: 72, height: 24 }}>
        {COPY.gameOver.home}
      </PixelButton>
    </>
  );
}
