import PixelButton from '../components/PixelButton';
import { COPY } from '../data/copy';

export type PositionState = 'far' | 'close' | 'arms' | 'ok';

const STATUS_TEXT: Record<PositionState, string> = {
  far: COPY.positionSetup.far,
  close: COPY.positionSetup.close,
  arms: COPY.positionSetup.armsHidden,
  ok: COPY.positionSetup.ok,
};

const STATUS_COLOR: Record<PositionState, string> = {
  far: 'var(--warn)',
  close: 'var(--warn)',
  arms: 'var(--warn)',
  ok: 'var(--accent)',
};

export function PositionSetup({
  hoveredId,
  dataState,
  lockProgress,
  onBack,
}: {
  hoveredId: string | null;
  dataState: PositionState;
  /** 0..1, fills over PRESENCE.positionLockMs (1500ms) once dataState === 'ok'. */
  lockProgress: number;
  onBack: () => void;
}) {
  const fillDeg = Math.max(0, Math.min(1, lockProgress)) * 360;
  return (
    <>
      {/* Placeholder outline, final silhouette from assets.json later — Global Constraint 12 */}
      <div id="pos-silhouette" style={{ position: 'absolute', left: '50%', top: 30, transform: 'translateX(-50%)', width: 60, height: 110, border: '2px dashed var(--muted)' }} />
      <div id="pos-status" data-state={dataState} style={{ position: 'absolute', left: '50%', top: 148, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 7, color: STATUS_COLOR[dataState], whiteSpace: 'nowrap' }}>
        {STATUS_TEXT[dataState]}
      </div>
      {dataState === 'ok' && (
        // KNOWN EXCEPTION (pre-existing, not introduced by phase4a-visual-conformance):
        // this element violates three guideline-01 rules at once --
        // `borderRadius: '50%'` (no rounded corners, ever), `conic-gradient(...)`
        // (solid fills only, no gradients), and `rgba(61,224,213,0.2)` (no partial
        // opacity). A palette-legal replacement means designing a stepped,
        // non-radial progress indicator (e.g. a segmented bar or discrete tick
        // marks) -- real design work, out of scope for this fix wave. Deliberately
        // carried forward; the redesign belongs to a future visual-polish pass.
        <div id="pos-lock-ring" style={{ position: 'absolute', left: '50%', top: 85, transform: 'translate(-50%, -50%)', width: 20, height: 20, borderRadius: '50%', background: `conic-gradient(var(--accent) ${fillDeg}deg, rgba(61,224,213,0.2) ${fillDeg}deg)` }} />
      )}
      <PixelButton id="btn-back" variant="ghost" hovered={hoveredId === 'btn-back'} onClick={onBack}
        style={{ position: 'absolute', left: 6, bottom: 6, width: 64, height: 20 }}>
        {COPY.positionSetup.back}
      </PixelButton>
    </>
  );
}
