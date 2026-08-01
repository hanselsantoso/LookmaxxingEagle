import PixelButton from '../components/PixelButton';
import { COPY } from '../data/copy';

export function ExitConfirm({
  hoveredId,
  onYes,
  onNo,
}: {
  hoveredId: string | null;
  onYes: () => void;
  onNo: () => void;
}) {
  return (
    <>
      <div id="exit-question" style={{ position: 'absolute', left: '50%', top: 60, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--paper)' }}>
        {COPY.exitConfirm.question}
      </div>
      <PixelButton id="btn-yes" variant="ghost" hovered={hoveredId === 'btn-yes'} onClick={onYes}
        style={{ position: 'absolute', left: '50%', top: 100, transform: 'translate(calc(-100% - 6px), 0)', width: 64, height: 24 }}>
        {COPY.exitConfirm.yes}
      </PixelButton>
      {/* btn-no carries the default/pre-hovered look per the inventory's "hesitation
          resolves to staying" note -- accent variant so it reads as the default choice,
          visually distinct from btn-yes's recessive ghost variant. */}
      <PixelButton id="btn-no" hovered={hoveredId === 'btn-no'} onClick={onNo}
        style={{ position: 'absolute', left: '50%', top: 100, transform: 'translate(6px, 0)', width: 64, height: 24 }}>
        {COPY.exitConfirm.no}
      </PixelButton>
    </>
  );
}
