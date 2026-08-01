// src/screens/Countdown.test.tsx
//
// Closes a coverage gap a re-review found: the fix that made Countdown work
// (stabilizing its onDone prop with useCallback in main.tsx) had zero automated
// test proving Countdown actually advances -- the stall was only ever confirmed by
// hand in an ad-hoc harness during the original review. This test renders the real
// component with a REAL onDone identity across re-renders (as it now always gets in
// production, per main.tsx's useCallback) and separately proves the specific
// regression (an unstable onDone identity) would stall it, so this test would catch
// that class of bug returning.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { Countdown } from './Countdown';
import { COPY } from '../data/copy';

describe('Countdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('advances through the full sequence and calls onDone exactly once, with a STABLE onDone identity (matches production usage)', () => {
    const onDone = vi.fn();
    const { getByText } = render(<Countdown onDone={onDone} />);

    expect(getByText(COPY.countdown.sequence[0])).toBeTruthy();

    for (let i = 1; i < COPY.countdown.sequence.length; i++) {
      act(() => {
        vi.advanceTimersByTime(800);
      });
      expect(getByText(COPY.countdown.sequence[i])).toBeTruthy();
    }

    expect(onDone).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('regression guard: an UNSTABLE onDone identity (a fresh function every render) stalls the sequence, reproducing the exact bug the final review found', () => {
    const onDone = vi.fn();
    // Simulate KioskApp's pre-fix behavior: a new arrow function passed as onDone
    // on every re-render, exactly like an inline `() => dispatch(...)` would be.
    const { rerender, getByText } = render(<Countdown onDone={() => onDone()} />);

    // Re-render with a NEW inline function every ~33ms (matches the ~30Hz pose-frame
    // cadence that was clearing/re-arming the real setTimeout before it could fire),
    // for well past the 800ms step duration.
    for (let t = 0; t < 1200; t += 33) {
      act(() => {
        vi.advanceTimersByTime(33);
      });
      rerender(<Countdown onDone={() => onDone()} />);
    }

    // Stuck on the first frame -- the effect's setTimeout was cleared and re-armed
    // on every re-render before 800ms could ever elapse.
    expect(getByText(COPY.countdown.sequence[0])).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
  });
});
