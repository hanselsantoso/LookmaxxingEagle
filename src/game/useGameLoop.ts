// src/game/useGameLoop.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import type { VisionFrame } from '../vision/types';
import { createInitialGameState, stepGame, type GameState } from './gameLoop';
import { eraForDistance } from './eraForDistance';
import { isCookModeActive } from './cookMode';

export interface UseGameLoopOptions {
  /** Only ticks physics while true (screen === 'playHud'). GameCanvas still
   *  draws whatever is in `stateRef` while inactive, so the bird/background
   *  sit frozen and visible during Countdown -- per the inventory doc's "the
   *  era 1 background is already visible so the transition into Play is
   *  seamless." */
  active: boolean;
  frame: VisionFrame;
  onGameOver: () => void;
}

export interface UseGameLoopResult {
  stateRef: { current: GameState };
  distanceMeters: number;
  eraName: string;
  cookModeActive: boolean;
  reset: () => void;
}

function hudFor(state: GameState) {
  return {
    distanceMeters: Math.floor(state.distanceMeters),
    eraName: eraForDistance(state.distanceMeters).name,
    cookModeActive: isCookModeActive(state.elapsedMs),
  };
}

export function useGameLoop({ active, frame, onGameOver }: UseGameLoopOptions): UseGameLoopResult {
  const stateRef = useRef<GameState>(createInitialGameState());
  const [hud, setHud] = useState(() => hudFor(stateRef.current));

  // A new (non-empty) `frame.flaps` array means a flap fired on the LATEST
  // vision frame -- same "trust the array, it's already deduped upstream"
  // assumption main.tsx's Arm Check effect makes off the same field.
  const flapPendingRef = useRef(false);
  useEffect(() => {
    if (active && frame.flaps.length > 0) flapPendingRef.current = true;
  }, [frame.flaps, active]);

  // Read via a ref, not a dependency, so a caller passing a fresh inline
  // arrow function for onGameOver every render doesn't restart the rAF loop
  // (same class of bug the project already hit and fixed once for
  // Countdown's onDone -- see main.tsx's own comment on onCountdownDone).
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const collidedNotifiedRef = useRef(false);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let lastT = performance.now();

    function tick(nowMs: number) {
      // Clamp both ends: the upper bound stops a tab-switch stall from
      // teleporting the bird, the lower bound guards against a rAF timestamp
      // that isn't monotonic with the `performance.now()` call that seeded
      // `lastT` (see main.wiring.test.tsx's comment on this exact failure
      // mode under jsdom) -- a negative dtMs would reverse gravity and let
      // #over-distance render an impossible negative score.
      const dtMs = Math.max(0, Math.min(nowMs - lastT, 100));
      lastT = nowMs;

      const flapped = flapPendingRef.current;
      flapPendingRef.current = false;

      const prev = stateRef.current;
      const next = stepGame(prev, dtMs, flapped);
      stateRef.current = next;

      const prevHud = hudFor(prev);
      const nextHud = hudFor(next);
      if (
        nextHud.distanceMeters !== prevHud.distanceMeters ||
        nextHud.eraName !== prevHud.eraName ||
        nextHud.cookModeActive !== prevHud.cookModeActive
      ) {
        setHud(nextHud);
      }

      if (next.collided && !collidedNotifiedRef.current) {
        collidedNotifiedRef.current = true;
        onGameOverRef.current();
      }

      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const reset = useCallback(() => {
    collidedNotifiedRef.current = false;
    flapPendingRef.current = false;
    stateRef.current = createInitialGameState();
    setHud(hudFor(stateRef.current));
  }, []);

  return { stateRef, distanceMeters: hud.distanceMeters, eraName: hud.eraName, cookModeActive: hud.cookModeActive, reset };
}
