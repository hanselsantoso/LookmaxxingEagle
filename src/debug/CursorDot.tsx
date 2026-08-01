import React from 'react';
import type { CursorState } from '../vision/types';
import { STAGE } from '../config';

const DOT_RADIUS = 6;
const RING_RADIUS = 16;

/**
 * Always-visible gesture cursor indicator — NOT gated behind the debug overlay's
 * 'D' toggle. The cursor is core feedback a tester needs to see regardless of debug
 * mode: without this, raising a hand produces no visible change anywhere on screen,
 * which reads as "nothing is happening" even when detection is working correctly.
 *
 * Maps the same way hoverTargetAt() in useVisionFrame.ts hit-tests: stretches the
 * 320x180 stage across the full viewport. Keeping both in the same mapping means
 * the dot drawn here always lines up with what's actually being hit-tested.
 */
export function CursorDot({ cursor }: { cursor: CursorState }) {
  if (!cursor.visible) return null;

  const px = (cursor.x / STAGE.width) * window.innerWidth;
  const py = (cursor.y / STAGE.height) * window.innerHeight;
  const fillDeg = Math.max(0, Math.min(1, cursor.dwellProgress)) * 360;

  return (
    <div
      style={{
        position: 'fixed',
        left: px,
        top: py,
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
          background: `conic-gradient(#0f0 ${fillDeg}deg, rgba(0,255,0,0.25) ${fillDeg}deg)`,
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
          backgroundColor: '#fff',
          border: '2px solid #000',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: RING_RADIUS + 4,
          top: -8,
          fontFamily: 'monospace',
          fontSize: 11,
          color: '#0f0',
          backgroundColor: 'rgba(0,0,0,0.7)',
          padding: '1px 4px',
          borderRadius: 3,
          whiteSpace: 'nowrap',
        }}
      >
        {cursor.hand} hand
      </div>
    </div>
  );
}
