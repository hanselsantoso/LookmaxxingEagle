import { COPY } from '../data/copy';

export function Attract({ bestTodayMeters }: { bestTodayMeters: number }) {
  return (
    <>
      <div id="attract-best" style={{ position: 'absolute', top: 4, right: 4, fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--muted)' }}>
        {COPY.attract.bestTodayPrefix} {bestTodayMeters} M
      </div>
      <div id="attract-logo" style={{ position: 'absolute', left: '50%', top: 32, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
        {COPY.attract.title}
      </div>
      {/* Placeholder box, final dims TBD by real sprite — Global Constraint 12 */}
      <div id="attract-demo" style={{ position: 'absolute', left: '50%', top: 80, transform: 'translateX(-50%)', width: 64, height: 48, backgroundColor: 'var(--panel)', border: '2px solid var(--panel-edge)' }} />
      <div id="attract-cta" className="blink" style={{ position: 'absolute', left: '50%', top: 146, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 7, color: 'var(--accent)', textAlign: 'center', whiteSpace: 'nowrap' }}>
        {COPY.attract.ctaLine1}<br />{COPY.attract.ctaLine2}
      </div>
    </>
  );
}
