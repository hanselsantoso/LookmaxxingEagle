import { COPY } from '../data/copy';
import { MEMES } from '../data/memes';

export function Attract({ bestTodayMeters }: { bestTodayMeters: number }) {
  return (
    <>
      <div id="attract-best" style={{ position: 'absolute', top: 4, right: 4, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--muted)' }}>
        {COPY.attract.bestTodayPrefix} {bestTodayMeters} M
      </div>
      <div id="attract-logo" style={{ position: 'absolute', left: '50%', top: 32, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
        {COPY.attract.title}
      </div>
      {/* The attract loop's hook. Swole Doge because the whole game is curling:
          the joke lands before anyone reads the instructions. Sits in the slot
          the placeholder box used to occupy. */}
      <img
        id="attract-demo"
        src={MEMES.swole.src}
        alt={MEMES.swole.alt}
        style={{ position: 'absolute', left: '50%', top: 78, transform: 'translateX(-50%)', width: 40, height: 54, objectFit: 'contain' }}
      />
      <div id="attract-cta" className="blink" style={{ position: 'absolute', left: '50%', top: 146, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 7, color: 'var(--accent)', textAlign: 'center', whiteSpace: 'nowrap' }}>
        {COPY.attract.ctaLine1}<br />{COPY.attract.ctaLine2}
      </div>
    </>
  );
}
