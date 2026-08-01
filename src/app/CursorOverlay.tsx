import type { CursorState } from '../vision/types';
import { STAGE } from '../config';

// Production hit-test, replacing Phase 1's hardcoded-single-target hoverTargetAt.
// Reads the REAL #stage element's rect rather than assuming it fills the whole
// viewport -- Stage.tsx (Task 5) letterboxes with black bars around a non-16:9-
// perfect window, and the Phase 1 stub's full-viewport-stretch assumption is no
// longer valid once that real letterboxed stage exists.
export function hitTestId(stageX: number, stageY: number, stageEl: HTMLElement | null): string | null {
  if (!stageEl) return null;
  const rect = stageEl.getBoundingClientRect();
  const scale = rect.width / STAGE.width; // stage is uniformly scaled, x and y scale factors are identical
  const px = rect.left + stageX * scale;
  const py = rect.top + stageY * scale;
  const el = document.elementFromPoint(px, py);
  const target = el?.closest('[id^="btn-"], [id^="letter-"]');
  return target ? (target as HTMLElement).id : null;
}

const DOT_RADIUS = 3;
const RING_RADIUS = 8;

/**
 * Renders the gesture cursor as a child of #stage -- already in 320x180 stage
 * coordinate space (Stage.tsx's transform: scale(N) on the parent handles the
 * real-pixel sizing, so no window.innerWidth/innerHeight math is needed here,
 * unlike Phase 1's CursorDot which had to stretch across the raw viewport itself).
 * pointer-events: none so it never blocks its own hit-test target underneath it.
 */
export function CursorOverlay({ cursor }: { cursor: CursorState }) {
  if (!cursor.visible) return null;

  const fillDeg = Math.max(0, Math.min(1, cursor.dwellProgress)) * 360;

  return (
    <div
      style={{
        position: 'absolute',
        left: cursor.x,
        top: cursor.y,
        transform: 'translate(-50%, -50%)',
        zIndex: 10000,
        pointerEvents: 'none',
      }}
    >
      {/* Dwell-fill ring: empty outline normally, fills clockwise as dwellProgress climbs. */}
      <div
        style={{
          position: 'absolute',
          left: -RING_RADIUS,
          top: -RING_RADIUS,
          width: RING_RADIUS * 2,
          height: RING_RADIUS * 2,
          borderRadius: '50%',
          background: `conic-gradient(var(--accent) ${fillDeg}deg, rgba(61,224,213,0.25) ${fillDeg}deg)`,
        }}
      />
      {/* Solid center dot marking the exact hit-test point. */}
      <div
        style={{
          position: 'absolute',
          left: -DOT_RADIUS,
          top: -DOT_RADIUS,
          width: DOT_RADIUS * 2,
          height: DOT_RADIUS * 2,
          borderRadius: '50%',
          backgroundColor: 'var(--paper)',
          border: '1px solid var(--ink)',
        }}
      />
    </div>
  );
}
