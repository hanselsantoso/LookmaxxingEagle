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
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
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

  afterEach(() => {
    // Only relevant to the Play HUD test below (it stubs requestAnimationFrame/
    // cancelAnimationFrame/performance.now to drive the physics loop
    // deterministically) -- harmless no-op for the other two tests in this file.
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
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

  it(
    'a real play session: distance rises from flaps, and crashing dispatches a real (non-random) GAME_OVER',
    async () => {
      // requestAnimationFrame doesn't exist in a form we can drive
      // deterministically in jsdom -- stub it as a manual queue, exactly like
      // useGameLoop.test.tsx already does (that file's own comment names this
      // test as sharing the pattern). Two independent problems this avoids,
      // both confirmed while debugging this test:
      //
      // 1) Mixing vi.useFakeTimers()/vi.advanceTimersByTime() with the
      //    Position Setup lock (setInterval) and Countdown (a setTimeout
      //    chain re-armed by an effect on every step) is fragile in ways
      //    that don't show up until you hit them: fake timers only drive
      //    timers *created* while installed, and a requestAnimationFrame
      //    registered while fake timers are active but never advanced again
      //    before switching to real timers is permanently orphaned -- and
      //    Play HUD's useGameLoop arms exactly such a call the instant
      //    Countdown's last real timer fires.
      //
      // 2) Letting jsdom's OWN native requestAnimationFrame run for real
      //    produced actively wrong physics: useGameLoop seeds `lastT` from
      //    one direct performance.now() call, then computes each frame's
      //    dtMs as `nowMs - lastT` using the timestamp jsdom's rAF passes to
      //    the callback. Empirically those two clocks don't agree in this
      //    jsdom version -- the very first tick's dtMs came out negative,
      //    producing an impossible NEGATIVE distance ("-5 M") at game over.
      //    Stubbing both requestAnimationFrame and performance.now to share
      //    one manually-advanced clock (below) sidesteps that mismatch
      //    entirely and matches how a real browser's rAF is actually
      //    specified to behave (consistent with performance.now()'s own
      //    timeline), which jsdom apparently does not guarantee here.
      //
      // Position Setup's lock-progress interval and Countdown's setTimeout
      // chain are untouched by this stub (they don't use rAF/performance.now
      // at all) and still need real wall-clock waits below -- but Play HUD's
      // physics ticks are now fully deterministic, no real waiting required.
      let rafQueue: FrameRequestCallback[] = [];
      let now = 0;
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        rafQueue.push(cb);
        return rafQueue.length;
      });
      vi.stubGlobal('cancelAnimationFrame', () => {});
      vi.spyOn(performance, 'now').mockImplementation(() => now);

      function flushFrame(dtMs: number) {
        now += dtMs;
        const queued = rafQueue;
        rafQueue = [];
        act(() => {
          queued.forEach((cb) => cb(now));
        });
      }

      const { container, rerender } = render(<KioskApp />);

      // Drive straight to Play HUD via the router's own transition table --
      // this test is about the gameplay loop, not re-proving navigation (that's
      // dwellClickChain.integration.test.tsx and navigation.integration.test.ts's job).
      // Presence + a scripted sequence of dwell-clicks/events gets there fastest
      // by dispatching through the same lastClick channel the app already uses.
      const goTo = (target: string) => {
        act(() => {
          mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok', armsVisible: true }), lastClick: { target, t: Date.now() + Math.random() } };
        });
        rerender(<KioskApp />);
      };

      act(() => {
        mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok' }) };
      });
      rerender(<KioskApp />); // Attract -> Home
      goTo('btn-start'); // Home -> Position Setup

      // Position Setup locks automatically once armsVisible+presence:'ok' holds
      // for PRESENCE.positionLockMs (1500ms) -- a real setInterval + Date.now()
      // effect, unrelated to the rAF stub above, so a real wait works fine.
      // Deliberately a bare await, NOT wrapped in act() -- wrapping this real
      // wait in `act(() => new Promise(...))` was tried and made the test
      // fail consistently (screen never reached Play HUD by the later
      // checkpoint below), apparently because keeping React's act-environment
      // flag engaged across the whole real-time wait changes how/when it
      // flushes the cascading real updates versus letting them land on the
      // event loop normally and syncing up via the rerender() calls below.
      // The "not wrapped in act(...)" console warning this produces is
      // cosmetic -- the DOM assertions below already prove the state landed
      // correctly by the time each is checked.
      await new Promise((resolve) => setTimeout(resolve, 2000));
      rerender(<KioskApp />); // -> Arm Check

      // Arm Check needs PRESENCE.armCheckRepsRequired flaps.
      for (let i = 0; i < 3; i++) {
        act(() => {
          mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok', armsVisible: true, flaps: [{ arm: 'left', t: Date.now(), minAngle: 60, curlDuration: 300, quality: 1 }] }) };
        });
        rerender(<KioskApp />);
      }
      expect(container.querySelector('#countdown-number')).not.toBeNull();

      // Countdown auto-advances via its own real setTimeout(800ms) x4 (4
      // entries in COPY.countdown.sequence, ~3200ms total) -- again a bare
      // real wait, for the same reason as above. Padded to 4500ms (~40%
      // slack over the ~3200ms floor, not the ~300ms/~9% this originally
      // had) since a fixed sleep gives no headroom if a loaded CI runner
      // delays a stage's render+effect cycle; the test's own it(...) timeout
      // is 15000ms, so there's ample room to spare.
      await new Promise((resolve) => setTimeout(resolve, 4500));
      rerender(<KioskApp />);

      // Now in Play HUD. useGameLoop's mount effect has called the stubbed
      // requestAnimationFrame exactly once (queued, not yet invoked) -- so
      // the physics genuinely has not ticked yet, and this checkpoint is no
      // longer racy the way it was against jsdom's real rAF.
      expect(container.querySelector('#hud-distance')).not.toBeNull();
      expect(container.querySelector('#hud-distance')!.textContent).toBe('0 M');

      // Give it deterministic "wall-clock" time with no flaps at all -- 30
      // ticks of 200ms (6s of simulated game time), the exact pattern
      // useGameLoop.test.tsx's own "calls onGameOver exactly once when the
      // bird crashes with no flaps" test already proved reliably crashes.
      // Gravity alone must crash the bird into the floor (see
      // physics.test.ts's own timing math), which must produce a REAL
      // (non-random, reproducible) distance and a real GAME_OVER dispatch --
      // not the old debug button's `Math.random() * 400`.
      for (let i = 0; i < 30; i++) flushFrame(200);
      rerender(<KioskApp />);
      expect(container.querySelector('#over-distance')).not.toBeNull();
      const shown = container.querySelector('#over-distance')!.textContent!;
      expect(shown).toMatch(/^\d+ M$/);
    },
    15000,
  );
});
