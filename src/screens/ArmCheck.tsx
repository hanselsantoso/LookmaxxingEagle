import { COPY } from '../data/copy';

export function ArmCheck({ reps, idleTooLong }: { reps: number; idleTooLong: boolean }) {
  return (
    <>
      {/* Placeholder box, final sprite from assets.json later — Global Constraint 12 */}
      <div id="arm-demo" style={{ position: 'absolute', left: '50%', top: 36, transform: 'translateX(-50%)', width: 64, height: 48, backgroundColor: 'var(--panel)', border: '2px solid var(--panel-edge)' }} />
      <div id="arm-instruction" style={{ position: 'absolute', left: '50%', top: 96, transform: 'translateX(-50%)', textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 8, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
        {COPY.armCheck.instruction}
        <br />
        <span style={{ fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--muted)' }}>{COPY.armCheck.subInstruction}</span>
      </div>
      <div id="arm-reps" style={{ position: 'absolute', left: '50%', top: 130, transform: 'translateX(-50%)', display: 'flex', gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ width: 16, height: 16, border: '2px solid var(--panel-edge)', backgroundColor: i < reps ? 'var(--accent)' : 'transparent' }} />
        ))}
      </div>
      {idleTooLong && (
        // Placeholder box, final sprite from assets.json later — Global Constraint 12
        <div id="goat-bubble" style={{ position: 'absolute', right: 8, bottom: 8, width: 56, height: 24, backgroundColor: 'var(--panel)', border: '2px solid var(--panel-edge)' }} />
      )}
    </>
  );
}
