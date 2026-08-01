// src/game/useGameLoop.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { useGameLoop } from './useGameLoop';
import type { VisionFrame, CursorState, FlapEvent } from '../vision/types';

const HIDDEN_CURSOR: CursorState = { visible: false, x: 0, y: 0, hand: null, dwellProgress: 0, hoverTarget: null };
function baseFrame(overrides: Partial<VisionFrame> = {}): VisionFrame {
  return { flaps: [], cursor: HIDDEN_CURSOR, torsoLen: 0, leftAngle: 180, rightAngle: 180, presence: 'ok', armsVisible: true, ...overrides };
}
const flapEvent = (): FlapEvent => ({ arm: 'left', t: Date.now(), minAngle: 60, curlDuration: 300, quality: 1 });

// requestAnimationFrame doesn't exist in a form we can drive deterministically
// in jsdom -- stub it as a manual queue so each `flushFrame` call simulates
// exactly one animation frame at a controlled elapsed time. Mirrors the
// existing project pattern (main.wiring.test.tsx) of mocking the one
// non-deterministic boundary and driving everything else for real.
let rafQueue: FrameRequestCallback[] = [];
let now = 0;

function flushFrame(dtMs: number) {
  now += dtMs;
  const queued = rafQueue;
  rafQueue = [];
  act(() => {
    queued.forEach((cb) => cb(now));
  });
}

beforeEach(() => {
  rafQueue = [];
  now = 0;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    rafQueue.push(cb);
    return rafQueue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});

function Harness({ active, frame, onGameOver }: { active: boolean; frame: VisionFrame; onGameOver: () => void }) {
  const { distanceMeters, eraName, cookModeActive } = useGameLoop({ active, frame, onGameOver });
  return (
    <div>
      <span data-testid="distance">{distanceMeters}</span>
      <span data-testid="era">{eraName}</span>
      <span data-testid="cook">{String(cookModeActive)}</span>
    </div>
  );
}

describe('useGameLoop', () => {
  it('does not tick at all while inactive', () => {
    const { getByTestId } = render(<Harness active={false} frame={baseFrame()} onGameOver={vi.fn()} />);
    flushFrame(1000);
    expect(getByTestId('distance').textContent).toBe('0');
  });

  it('distance increases once active, purely from elapsed time', () => {
    const { getByTestId } = render(<Harness active={true} frame={baseFrame()} onGameOver={vi.fn()} />);
    for (let i = 0; i < 60; i++) flushFrame(16);
    expect(Number(getByTestId('distance').textContent)).toBeGreaterThan(0);
  });

  it('calls onGameOver exactly once when the bird crashes with no flaps', () => {
    const onGameOver = vi.fn();
    render(<Harness active={true} frame={baseFrame()} onGameOver={onGameOver} />);
    for (let i = 0; i < 30; i++) flushFrame(200);
    expect(onGameOver).toHaveBeenCalledTimes(1);
  });

  it('a real FlapEvent from the vision frame is consumed as a flap on the next tick', () => {
    const onGameOver = vi.fn();
    const { rerender, getByTestId } = render(<Harness active={true} frame={baseFrame()} onGameOver={onGameOver} />);
    // A few ticks of pure gravity first so vy is clearly positive (falling).
    for (let i = 0; i < 5; i++) flushFrame(100);

    act(() => {
      rerender(<Harness active={true} frame={baseFrame({ flaps: [flapEvent()] })} onGameOver={onGameOver} />);
    });
    // The flap must survive to the NEXT physics tick even though the frame
    // prop can change between rAF callbacks.
    flushFrame(16);
    rerender(<Harness active={true} frame={baseFrame()} onGameOver={onGameOver} />);
    // No crash from a single flap sequence this short.
    expect(onGameOver).not.toHaveBeenCalled();
  });

  it('reset re-arms a fresh round after a crash', () => {
    const onGameOver = vi.fn();
    let result: ReturnType<typeof useGameLoop>;
    function ResetHarness(props: { active: boolean; frame: VisionFrame }) {
      result = useGameLoop({ ...props, onGameOver });
      return null;
    }
    render(<ResetHarness active={true} frame={baseFrame()} />);
    for (let i = 0; i < 30; i++) flushFrame(200);
    expect(onGameOver).toHaveBeenCalledTimes(1);

    act(() => {
      result!.reset();
    });
    expect(result!.stateRef.current.distanceMeters).toBe(0);

    for (let i = 0; i < 30; i++) flushFrame(200);
    expect(onGameOver).toHaveBeenCalledTimes(2);
  });
});
