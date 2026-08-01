import PixelButton from '../components/PixelButton';
import { COPY } from '../data/copy';

export function Home({
  hoveredId,
  onStart,
  onTutorial,
  onExit,
}: {
  hoveredId: string | null;
  onStart: () => void;
  onTutorial: () => void;
  onExit: () => void;
}) {
  return (
    <>
      <div id="home-title" style={{ position: 'absolute', left: '50%', top: 24, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
        {COPY.home.title}
      </div>
      <PixelButton id="btn-start" hovered={hoveredId === 'btn-start'} onClick={onStart}
        style={{ position: 'absolute', left: '50%', top: 70, transform: 'translateX(-50%)', width: 96, height: 24 }}>
        {COPY.home.start}
      </PixelButton>
      <PixelButton id="btn-tutorial" variant="ghost" hovered={hoveredId === 'btn-tutorial'} onClick={onTutorial}
        style={{ position: 'absolute', left: '50%', top: 106, transform: 'translateX(-50%)', width: 96, height: 24 }}>
        {COPY.home.tutorial}
      </PixelButton>
      <PixelButton id="btn-exit" variant="ghost" hovered={hoveredId === 'btn-exit'} onClick={onExit}
        style={{ position: 'absolute', left: '50%', top: 142, transform: 'translateX(-50%)', width: 96, height: 24 }}>
        {COPY.home.exit}
      </PixelButton>
      {/* Placeholder box, final sprite from assets.json later — Global Constraint 12 */}
      <div id="goat-sprite" style={{ position: 'absolute', right: 4, bottom: 4, width: 24, height: 24, backgroundColor: 'var(--panel)', border: '2px solid var(--panel-edge)' }} />
    </>
  );
}
