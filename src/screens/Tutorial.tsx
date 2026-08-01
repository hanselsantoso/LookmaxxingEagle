import { useEffect, useState } from 'react';
import PixelButton from '../components/PixelButton';
import { COPY } from '../data/copy';

export function Tutorial({ hoveredId, onBack }: { hoveredId: string | null; onBack: () => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => (s + 1) % COPY.tutorial.steps.length);
    }, 4000);
    return () => clearInterval(id);
  }, []);

  return (
    <>
      <div id="tut-step" style={{ position: 'absolute', left: '50%', top: 70, transform: 'translateX(-50%)', textAlign: 'center' }}>
        {/* Placeholder box, final sprite from assets.json later — Global Constraint 12 */}
        <div style={{ width: 64, height: 48, margin: '0 auto 8px', backgroundColor: 'var(--panel)', border: '2px solid var(--panel-edge)' }} />
        <div style={{ fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
          {COPY.tutorial.steps[step]}
        </div>
      </div>
      <div id="tut-dots" style={{ position: 'absolute', left: '50%', top: 128, transform: 'translateX(-50%)', display: 'flex', gap: 6 }}>
        {COPY.tutorial.steps.map((_, i) => (
          <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: i === step ? 'var(--accent)' : 'var(--panel-edge)' }} />
        ))}
      </div>
      <PixelButton id="btn-back" variant="ghost" hovered={hoveredId === 'btn-back'} onClick={onBack}
        style={{ position: 'absolute', left: 6, bottom: 6, width: 64, height: 20 }}>
        {COPY.tutorial.back}
      </PixelButton>
    </>
  );
}
