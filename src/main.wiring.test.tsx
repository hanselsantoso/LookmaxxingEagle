// src/main.wiring.test.tsx
//
// Closes the gap two rounds of re-review confirmed: every test up to this point
// covered EXTRACTED pure logic (resolveDwellClick, transition, hitTestId+stepCursor
// against a standalone screen) but never rendered the actual KioskApp component, so
// the wiring effects living directly in main.tsx -- the PERSON_DETECTED gate and the
// dwell-click routing effect -- had zero coverage. Both regressions that originally
// shipped with a fully green suite lived exactly there.
//
// Strategy: mock useVisionFrame entirely (it owns getUserMedia/MediaPipe, neither of
// which exist in jsdom) so this test controls exactly what KioskApp receives each
// render, then drives the REAL exported KioskApp through two real screen
// transitions and confirms the right DOM appears.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { KioskApp } from './main';
import { useVisionFrame } from './vision/useVisionFrame';
import type { VisionFrame, CursorState } from './vision/types';

vi.mock('./vision/useVisionFrame', () => ({ useVisionFrame: vi.fn() }));

const HIDDEN_CURSOR: CursorState = { visible: false, x: 0, y: 0, hand: null, dwellProgress: 0, hoverTarget: null };

function baseFrame(overrides: Partial<VisionFrame> = {}): VisionFrame {
  return {
    flaps: [],
    cursor: HIDDEN_CURSOR,
    torsoLen: 0,
    leftAngle: 180,
    rightAngle: 180,
    presence: 'none',
    armsVisible: false,
    ...overrides,
  };
}

describe('KioskApp wiring (main.tsx effects, not just the pure logic they call)', () => {
  let mockReturn: ReturnType<typeof useVisionFrame>;

  beforeEach(() => {
    mockReturn = {
      frame: baseFrame(),
      leftArmState: 'not_visible',
      rightArmState: 'not_visible',
      flapLog: [],
      lastClick: null,
      error: null,
      landmarks: null,
      downloadFixture: vi.fn(),
    };
    vi.mocked(useVisionFrame).mockImplementation(() => mockReturn);
  });

  it('boots to Attract, advances to Home once PERSON_DETECTED fires from real presence data, then advances to PositionSetup from a real dwell-click on btn-start', () => {
    const { container, rerender } = render(<KioskApp />);

    // Boots to Attract: no presence yet, no home-screen content in the DOM.
    expect(container.querySelector('#attract-cta')).not.toBeNull();
    expect(container.querySelector('#btn-start')).toBeNull();

    // A person is detected (presence: 'ok') -- this is the exact effect that was
    // completely missing before the fix (final review finding #2).
    act(() => {
      mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok' }) };
    });
    rerender(<KioskApp />);

    expect(container.querySelector('#attract-cta')).toBeNull();
    expect(container.querySelector('#btn-start')).not.toBeNull();

    // A dwell-click resolves on btn-start -- this is the routing effect that was
    // completely missing before the fix (final review finding #1). `t` must be a
    // NEW value each time (the effect dedupes on it), matching how a real
    // stepCursor-produced `lastClick` behaves.
    act(() => {
      mockReturn = {
        ...mockReturn,
        lastClick: { target: 'btn-start', t: Date.now() },
      };
    });
    rerender(<KioskApp />);

    expect(container.querySelector('#pos-status')).not.toBeNull();
    expect(container.querySelector('#btn-start')).toBeNull();
  });

  it('a dwell-click on an id that does not exist on the current screen is a safe no-op, not a crash', () => {
    const { container, rerender } = render(<KioskApp />);

    act(() => {
      mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok' }) };
    });
    rerender(<KioskApp />);
    expect(container.querySelector('#btn-start')).not.toBeNull();

    act(() => {
      mockReturn = { ...mockReturn, lastClick: { target: 'btn-nonexistent', t: Date.now() } };
    });
    expect(() => rerender(<KioskApp />)).not.toThrow();
    // Still on Home -- the bogus id didn't move the screen.
    expect(container.querySelector('#btn-start')).not.toBeNull();
  });
});
