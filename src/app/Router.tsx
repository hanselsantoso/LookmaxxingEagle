import { useCallback, useEffect, useRef, useState } from 'react';
import { transition, type ScreenName, type RouterEvent } from './routerTransition';
import type { VisionFrame } from '../vision/types';
import { isPresent } from '../vision/presence';
import { PRESENCE } from '../config';

export interface UseRouterOptions {
  visionFrame: VisionFrame;
  /** useVisionFrame's `error` field -- null when the camera/pose source is healthy. */
  cameraError: string | null;
}

export interface UseRouterResult {
  screen: ScreenName;
  dispatch: (event: RouterEvent) => void;
}

/**
 * Owns the screen state machine's React lifecycle: camera-error override to
 * NoCamera (and back once it clears), and presence-loss auto-return to Attract.
 *
 * Deliberately a hook, not a screen-rendering component: Task 6 lands before any
 * real screen component exists (Tasks 8-10j build those), so there is nothing yet
 * to render here. Screen-to-component wiring (the `Record<ScreenName, ...>` lookup
 * the plan describes) lives in main.tsx (Task 13), which assembles the full screens
 * map once every screen is built. This hook is the piece Task 13 actually needs:
 * the current screen name plus a dispatch function, driven by the same `transition`
 * table already covered by Router.test.ts.
 */
export function useRouter({ visionFrame, cameraError }: UseRouterOptions): UseRouterResult {
  const [screen, setScreen] = useState<ScreenName>('attract');

  const dispatch = useCallback((event: RouterEvent) => {
    setScreen((current) => transition(current, event));
  }, []);

  // Camera error/recovery overrides everything else. Edge-triggered (only dispatch
  // on the transition into/out of an error state) so this doesn't spam CAMERA_ERROR
  // on every frame while the camera stays broken.
  const wasErrorRef = useRef(false);
  useEffect(() => {
    if (cameraError && !wasErrorRef.current) {
      wasErrorRef.current = true;
      dispatch({ type: 'CAMERA_ERROR' });
    } else if (!cameraError && wasErrorRef.current) {
      wasErrorRef.current = false;
      dispatch({ type: 'CAMERA_RECOVERED' });
    }
  }, [cameraError, dispatch]);

  // Presence-loss auto-return to Attract. Position Setup gets a longer grace window
  // (presenceLostMsSetup) since a visitor is actively finding the floor mark and
  // moving around more than on any other screen; every other screen uses the
  // standard presenceLostMs. Uses wall-clock time (not a vision-frame timestamp --
  // VisionFrame carries no `t` field) since this is UI-level timing in the impure
  // application layer, not one of the pure vision modules Global Constraint 7 binds.
  //
  // BUG FIXED (final review, Phase 2): this effect only re-runs when its dependency
  // values CHANGE. presence/armsVisible flip once on the transition into "absent"
  // and then stay constant the whole time a visitor is gone -- so with no timer
  // inside the effect, the elapsed-time check above only ever ran once, immediately
  // returned early (absentSinceRef was still null), and never ran again. The
  // auto-return silently never fired on a steady absence, only by accident if
  // presence happened to flicker between two "not present" classifications. Fixed
  // with a real setInterval that keeps ticking on its own regardless of whether
  // this effect re-runs, checking elapsed time each tick.
  //
  // BUG FIXED (re-review, round 2): the first fix depended on the raw
  // `visionFrame.presence` STRING plus `armsVisible`, not the derived "present"
  // boolean -- so if presence flapped between two different "not present"
  // classifications (e.g. 'none' <-> 'too_far', plausible at the edge of
  // detection), the effect tore down and re-armed its interval every time,
  // starving the 250ms tick before it could ever land. It also dropped the
  // immediate elapsed-time check the original code had at effect entry. Fixed by
  // depending on the derived boolean (computed in the component body, stable
  // across any flapping between "not present" states) and restoring the
  // immediate check.
  //
  // BUG FIXED (re-review, round 3): this used its own narrower `=== 'ok'`
  // definition of "present" than main.tsx's PERSON_DETECTED gate (which
  // deliberately widened to "any detection" so far/close visitors aren't stuck on
  // Attract -- see presence.ts). The mismatch meant a too-far/too-close visitor
  // with no visible arms would get bounced Home -> (4s later) Attract -> Home in
  // a loop. Now shares the same `isPresent` predicate as the gate.
  const present = isPresent(visionFrame);
  const absentSinceRef = useRef<number | null>(null);
  useEffect(() => {
    if (present) {
      absentSinceRef.current = null;
      return;
    }
    if (absentSinceRef.current === null) {
      absentSinceRef.current = Date.now();
    }
    const timeoutMs = screen === 'positionSetup' ? PRESENCE.presenceLostMsSetup : PRESENCE.presenceLostMs;
    // Immediate check: covers the case where enough time already elapsed since
    // absentSinceRef was stamped on a PRIOR run of this effect (e.g. `screen`
    // changed mid-absence, tearing down and re-arming this effect without
    // resetting the clock).
    if (Date.now() - absentSinceRef.current >= timeoutMs) {
      dispatch({ type: 'PRESENCE_TIMEOUT' });
      absentSinceRef.current = null;
      return;
    }
    const id = setInterval(() => {
      if (absentSinceRef.current !== null && Date.now() - absentSinceRef.current >= timeoutMs) {
        dispatch({ type: 'PRESENCE_TIMEOUT' });
        absentSinceRef.current = null;
      }
    }, 250);
    return () => clearInterval(id);
  }, [present, screen, dispatch]);

  return { screen, dispatch };
}
