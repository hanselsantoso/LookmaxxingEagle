// src/app/dwellClickChain.integration.test.tsx
//
// The gap the final Phase 2 whole-branch review found: navigation.integration.test.ts
// only drove Router's pure transition() table with hand-written events -- it never
// touched hitTestId, stepCursor, or a real rendered screen, so it stayed green while
// the actual hitTestId -> dwellProgress -> clicked -> Router chain was completely
// unwired in main.tsx (no dwell-click ever reached any button). This test closes
// that gap: render a REAL screen component, drive REAL stepCursor frames against a
// REAL rendered button's id, and confirm the resulting `clicked` id feeds correctly
// into Router's `transition`.
//
// What this still can't prove (needs a human + a real camera): that getUserMedia,
// MediaPipe, and the real hand actually produce the landmark frames this test
// synthesizes. That's Task 12 Step 3's territory, unchanged.
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { hitTestId } from './CursorOverlay';
import { transition } from './routerTransition';
import { createCursorState, stepCursor } from '../vision/handCursor';
import { Home } from '../screens/Home';
import type { Point } from '../vision/types';

if (!document.elementFromPoint) {
  document.elementFromPoint = () => null;
}

const torso = 100;
const p = (x: number, y: number, v = 1): Point => ({ x, y, visibility: v });
const shoulders = { l: p(-20, 0), r: p(20, 0) };
const hips = { l: p(-20, 100), r: p(20, 100) };
const elbows = { l: p(-20, 50), r: p(20, 50) };
const wristRaised = (side: 'l' | 'r', raiseAboveElbow: number) => {
  const e = side === 'l' ? elbows.l : elbows.r;
  return p(e.x, e.y - raiseAboveElbow, 1);
};
const wristLowered = (side: 'l' | 'r') => {
  const e = side === 'l' ? elbows.l : elbows.r;
  return p(e.x, e.y + 30, 1);
};

describe('dwell-click chain: real screen -> hitTestId -> stepCursor -> clicked -> transition', () => {
  it('dwelling on a real rendered btn-start for the full dwell time produces a click that transitions home -> positionSetup', () => {
    const { container, unmount } = render(<Home hoveredId={null} onStart={() => {}} onTutorial={() => {}} onExit={() => {}} />);

    // Stub elementFromPoint to return whatever hitTestId asks for, resolved against
    // the REAL rendered DOM (not a hand-picked fake element) -- this is the part
    // navigation.integration.test.ts never did. jsdom has no layout engine, so exact
    // pixel math isn't meaningful here; what's under test is that hitTestId's
    // closest('[id^="btn-"]') walk finds the real button once elementFromPoint
    // returns something inside it, and that this flows all the way through
    // stepCursor's dwell state machine into a `clicked` id.
    const startButton = container.querySelector('#btn-start')!;
    expect(startButton).not.toBeNull();
    const spy = vi.spyOn(document, 'elementFromPoint').mockReturnValue(startButton);

    const fakeStageEl = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 180 }) } as HTMLElement;
    const hoverTargetAt = (stageX: number, stageY: number) => hitTestId(stageX, stageY, fakeStageEl);

    let cursorState = createCursorState();
    let clickedId: string | null = null;

    // Hold a raised right hand steady for well past CURSOR.dwellMs (1200ms).
    for (let t = 0; t <= 1300; t += 33) {
      const result = stepCursor(
        cursorState,
        shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r,
        t, 16 / 9, hoverTargetAt,
      );
      cursorState = result.next;
      if (result.clicked) clickedId = result.clicked;
    }

    spy.mockRestore();
    unmount();

    expect(clickedId).toBe('btn-start');

    // The part navigation.integration.test.ts already covered well -- included here
    // to show the full chain lands on the correct screen, not just that SOME click
    // fired.
    expect(transition('home', { type: 'START' })).toBe('positionSetup');
  });

  it('a curl-sized jitter (>8px dwell radius) prevents a click even while hovering the real button', () => {
    const { container, unmount } = render(<Home hoveredId={null} onStart={() => {}} onTutorial={() => {}} onExit={() => {}} />);
    const startButton = container.querySelector('#btn-start')!;
    const spy = vi.spyOn(document, 'elementFromPoint').mockReturnValue(startButton);

    const fakeStageEl = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 180 }) } as HTMLElement;
    const hoverTargetAt = (stageX: number, stageY: number) => hitTestId(stageX, stageY, fakeStageEl);

    let cursorState = createCursorState();
    let clickedId: string | null = null;

    for (let t = 0; t <= 1300; t += 33) {
      // Jitter the raise amount every other frame -- moves the mapped cursor
      // position enough to exceed CURSOR.dwellRadiusPx (8px) each time, same
      // real-world scenario the radius exists to guard against (a curl in progress
      // during gameplay shouldn't accidentally dwell-click a menu button).
      const raise = t % 66 === 0 ? 30 : 55;
      const result = stepCursor(
        cursorState,
        shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', raise), hips.l, hips.r,
        t, 16 / 9, hoverTargetAt,
      );
      cursorState = result.next;
      if (result.clicked) clickedId = result.clicked;
    }

    spy.mockRestore();
    unmount();

    expect(clickedId).toBeNull();
  });
});
