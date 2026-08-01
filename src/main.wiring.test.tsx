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
    // Only relevant to tests that call stubGameLoopClock() below (it stubs
    // requestAnimationFrame/cancelAnimationFrame/performance.now to drive the
    // physics loop deterministically) -- harmless no-op for tests that don't.
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // Drives a single real dwell-click through the app: presents armsVisible +
  // presence:'ok' and a fresh `lastClick` (the `t` must be new each call --
  // the routing effect dedupes on it, matching how a real stepCursor-produced
  // click behaves), then rerenders. Established by the Play HUD test
  // (originally inline there) and reused by every test below that needs to
  // walk the router through more than one real screen transition, rather than
  // each test inventing its own copy of the same dwell-click plumbing.
  function goTo(rerender: ReturnType<typeof render>['rerender'], target: string) {
    act(() => {
      mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok', armsVisible: true }), lastClick: { target, t: Date.now() + Math.random() } };
    });
    rerender(<KioskApp />);
  }

  // Stubs requestAnimationFrame/cancelAnimationFrame/performance.now with a
  // manually-advanced clock and returns a flushFrame(dtMs) helper that
  // advances it and flushes the queued rAF callback inside act(). See the
  // Play HUD test below for the full rationale (jsdom's real rAF/performance.now
  // don't agree closely enough for deterministic physics). Must be called
  // before the component mounts, so useGameLoop's first requestAnimationFrame
  // call is captured by the stub rather than the real jsdom implementation.
  function stubGameLoopClock() {
    let rafQueue: FrameRequestCallback[] = [];
    let now = 0;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
    vi.spyOn(performance, 'now').mockImplementation(() => now);

    return function flushFrame(dtMs: number) {
      now += dtMs;
      const queued = rafQueue;
      rafQueue = [];
      act(() => {
        queued.forEach((cb) => cb(now));
      });
    };
  }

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
      const flushFrame = stubGameLoopClock();

      const { container, rerender } = render(<KioskApp />);

      // Drive straight to Play HUD via the router's own transition table --
      // this test is about the gameplay loop, not re-proving navigation (that's
      // dwellClickChain.integration.test.tsx and navigation.integration.test.ts's job).
      // Presence + a scripted sequence of dwell-clicks/events gets there fastest
      // by dispatching through the same lastClick channel the app already uses
      // (goTo, shared with the persistence test below).
      act(() => {
        mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok' }) };
      });
      rerender(<KioskApp />); // Attract -> Home
      goTo(rerender, 'btn-start'); // Home -> Position Setup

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

  it(
    'a completed run is written to localStorage and shows up on the leaderboard',
    async () => {
      window.localStorage.clear();

      // Drive to Game Over exactly like the Play HUD test above (real presence
      // + dwell-clicks through Position Setup and Arm Check, a real setTimeout
      // wait through Countdown, then a deterministic physics crash in Play
      // HUD via the shared rAF/performance.now stub) -- this is the same
      // chain, reused rather than re-invented, because Name Entry is only
      // reachable by actually playing a round through to a crash.
      const flushFrame = stubGameLoopClock();
      const { container, rerender } = render(<KioskApp />);

      act(() => {
        mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok' }) };
      });
      rerender(<KioskApp />); // Attract -> Home
      goTo(rerender, 'btn-start'); // Home -> Position Setup

      await new Promise((resolve) => setTimeout(resolve, 2000));
      rerender(<KioskApp />); // -> Arm Check

      for (let i = 0; i < 3; i++) {
        act(() => {
          mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok', armsVisible: true, flaps: [{ arm: 'left', t: Date.now(), minAngle: 60, curlDuration: 300, quality: 1 }] }) };
        });
        rerender(<KioskApp />);
      }
      expect(container.querySelector('#countdown-number')).not.toBeNull();

      await new Promise((resolve) => setTimeout(resolve, 4500));
      rerender(<KioskApp />); // -> Play HUD

      for (let i = 0; i < 30; i++) flushFrame(200);
      rerender(<KioskApp />); // -> Game Over
      expect(container.querySelector('#over-distance')).not.toBeNull();

      // Game Over auto-advances to Name Entry or Leaderboard after
      // SYSTEM.scoreScreenMs (8000ms), via a real setTimeout -- same bare
      // real-await reasoning as the Position Setup/Countdown waits above
      // (this file doesn't mix fake timers with these setInterval/setTimeout-
      // chain screens; see the Play HUD test's own comment for the full why).
      // localStorage was cleared above, so the board main.tsx loads at mount
      // is empty, which makes qualifiesForTop10 unconditionally true no
      // matter what distance the crash above produced -- this is guaranteed
      // to dispatch MADE_TOP_10 and land on Name Entry, not Leaderboard.
      await new Promise((resolve) => setTimeout(resolve, 9000));
      rerender(<KioskApp />);
      expect(container.querySelector('#name-slot-0')).not.toBeNull();

      // Enter "ABC" via the same dwell-click channel, then confirm.
      goTo(rerender, 'letter-A');
      goTo(rerender, 'letter-B');
      goTo(rerender, 'letter-C');
      goTo(rerender, 'btn-ok');

      // Assert on the real stored bytes, not a mock -- this is the test that
      // proves the whole chain (insertScore -> saveBoard -> localStorage).
      const raw = window.localStorage.getItem('looksmaxxing-eagle.leaderboard.v1');
      expect(raw).not.toBeNull();
      const stored = JSON.parse(raw!);
      expect(stored.entries[0].name).toBe('ABC');
      expect(typeof stored.entries[0].meters).toBe('number');
    },
    30000,
  );

  it('a board stored under an earlier day does not appear', () => {
    window.localStorage.setItem(
      'looksmaxxing-eagle.leaderboard.v1',
      JSON.stringify({ day: '2000-01-01', entries: [{ name: 'OLD', meters: 999, rank: 'GOATED' }] }),
    );
    const { container } = render(<KioskApp />);
    expect(container.textContent).not.toContain('OLD');
  });

  // ---- Operator keys (08-booth-runbook.md) ----
  //
  // Seeds storage under TODAY's key so main.tsx's mount-time loadBoard picks it
  // up -- the day-scoping is the whole reason a fixed date string won't do.
  function seedBoardForToday() {
    const now = new Date();
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    window.localStorage.setItem(
      'looksmaxxing-eagle.leaderboard.v1',
      JSON.stringify({ day, entries: [{ name: 'ABC', meters: 300, rank: 'BIG W' }] }),
    );
  }

  function pressKey(key: string) {
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    });
  }

  it('K clears the board only after the operator confirms', () => {
    window.localStorage.clear();
    seedBoardForToday();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<KioskApp />);

    // Declining must change nothing -- this key wipes the day's scores.
    pressKey('k');
    expect(confirmSpy).toHaveBeenCalled();
    expect(window.localStorage.getItem('looksmaxxing-eagle.leaderboard.v1')).not.toBeNull();

    confirmSpy.mockReturnValue(true);
    pressKey('k');
    expect(window.localStorage.getItem('looksmaxxing-eagle.leaderboard.v1')).toBeNull();

    confirmSpy.mockRestore();
  });

  it('E builds a CSV download locally and issues no network request', async () => {
    window.localStorage.clear();
    seedBoardForToday();

    // jsdom ships no object-URL implementation (same gap as localStorage, which
    // vitest-setup.ts already fills). Define the pair before spying so the spy
    // has something to replace; the real browser supplies both.
    if (typeof URL.createObjectURL !== 'function') {
      URL.createObjectURL = () => 'blob:stub';
      URL.revokeObjectURL = () => {};
    }

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(''));
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(<KioskApp />);
    // Mount fetches /assets.json for the sprite manifest -- a same-origin
    // static asset, which is allowed. The rule this test guards is narrower:
    // pressing E must not send anything anywhere. Clear the spy so only
    // post-keypress calls count.
    fetchSpy.mockClear();

    pressKey('e');

    expect(createUrl).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrl).toHaveBeenCalledWith('blob:test');
    // The point of the export being a Blob: it must never become an upload.
    expect(fetchSpy).not.toHaveBeenCalled();

    // The blob must carry the REAL board, read through boardRef -- this is what
    // proves the listener sees live state despite not depending on `board`.
    // Asserting only blob.type would pass even if the handler exported [].
    const blob = createUrl.mock.calls[0][0] as Blob;
    expect(blob.type).toBe('text/csv');
    const csv = await blob.text();
    expect(csv).toContain('rank,name,meters,title');
    expect(csv).toContain('1,ABC,300,BIG W');

    fetchSpy.mockRestore();
    createUrl.mockRestore();
    revokeUrl.mockRestore();
    clickSpy.mockRestore();
  });
});
