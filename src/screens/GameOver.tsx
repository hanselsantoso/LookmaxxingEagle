import PixelButton from '../components/PixelButton';
import { COPY, rankTitleForMeters } from '../data/copy';
import { memeForMeters } from '../data/memes';

export function GameOver({
  hoveredId,
  distanceMeters,
  roast,
  onRetry,
  onGoHome,
}: {
  hoveredId: string | null;
  distanceMeters: number;
  roast: string;
  onRetry: () => void;
  onGoHome: () => void;
}) {
  return (
    <>
      {/* The verdict, in meme form. Sits in the left margin: the distance and
          rank are centred, so this column is otherwise empty. Which meme
          appears is keyed to the score (see memeForMeters), so a bad run gets
          screamed at and a good one gets the swole dog. */}
      <img
        id="over-meme"
        src={memeForMeters(distanceMeters).src}
        alt={memeForMeters(distanceMeters).alt}
        style={{ position: 'absolute', left: 10, top: 44, width: 48, height: 48, objectFit: 'contain' }}
      />
      <div id="over-title" style={{ position: 'absolute', left: '50%', top: 16, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 21, color: 'var(--danger)' }}>
        {COPY.gameOver.title}
      </div>
      <div id="over-distance" style={{ position: 'absolute', left: '50%', top: 50, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 21, color: 'var(--paper)' }}>
        {distanceMeters} M
      </div>
      <div id="over-rank" style={{ position: 'absolute', left: '50%', top: 78, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 7, color: 'var(--accent-2)' }}>
        {rankTitleForMeters(distanceMeters)}
      </div>
      {/* The Goat's roast (src/data/copy.ts#roastForMeters), budgeted to fit
          this exact box: 28 chars/line x 2 lines, 56 chars total.
          lineHeight is set explicitly to '14px' (whole px, per guideline-01)
          instead of inheriting Tailwind preflight's 1.5 (21px/line): at the
          inherited value, the inventory's allowed "2 lines maximum" occupies
          y100-142 and collides with btn-retry/btn-home at top:130. height:28
          (2 * 14px lines) plus overflow:hidden hard-clamps the box to exactly
          2 lines so a realistic roast can never grow into the buttons below
          it. lineHeight must be the STRING '14px', not the number 14 -- React
          treats a bare number for lineHeight as unitless (a 14x font-size
          multiplier per the CSS spec), not a pixel value; that would silently
          blow the line box out to 196px instead of 14px. */}
      <div id="over-roast" style={{ position: 'absolute', left: '50%', top: 100, transform: 'translateX(-50%)', width: 160, height: 28, overflow: 'hidden', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 14, lineHeight: '14px', color: 'var(--muted)' }}>
        {roast}
      </div>
      <PixelButton id="btn-retry" hovered={hoveredId === 'btn-retry'} onClick={onRetry}
        style={{ position: 'absolute', left: '50%', top: 130, transform: 'translate(calc(-100% - 6px), 0)', width: 72, height: 24 }}>
        {COPY.gameOver.retry}
      </PixelButton>
      <PixelButton id="btn-home" variant="ghost" hovered={hoveredId === 'btn-home'} onClick={onGoHome}
        style={{ position: 'absolute', left: '50%', top: 130, transform: 'translate(6px, 0)', width: 72, height: 24 }}>
        {COPY.gameOver.home}
      </PixelButton>
    </>
  );
}
