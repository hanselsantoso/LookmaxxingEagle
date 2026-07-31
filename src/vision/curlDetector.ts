import { CURL } from '../config';
import { elbowAngleDeg, distance } from './geometry';
import type { Point, FlapEvent } from './types';

export type ArmState = 'not_visible' | 'straight' | 'bending' | 'flexed' | 'straightening';

export interface ArmDetectorState {
  state: ArmState;
  straightSinceMs: number | null;
  bendStartMs: number | null;
  minAngleThisCurl: number;
  wristAtBendStart: Point | null;
  lastFlapMs: number | null;
}

export function createArmState(): ArmDetectorState {
  return {
    state: 'not_visible',
    straightSinceMs: null,
    bendStartMs: null,
    minAngleThisCurl: 180,
    wristAtBendStart: null,
    lastFlapMs: null,
  };
}

// Pure step function: given current state + new frame data, returns next state
// and an optional FlapEvent if a flap fired on this step.
export function stepArm(
  state: ArmDetectorState,
  arm: 'left' | 'right',
  shoulder: Point, elbow: Point, wrist: Point,
  torsoLen: number,
  nowMs: number,
  lightMode: boolean,
): { next: ArmDetectorState; flap: FlapEvent | null } {
  const visible = shoulder.visibility >= CURL.minVisibility
    && elbow.visibility >= CURL.minVisibility
    && wrist.visibility >= CURL.minVisibility;

  if (!visible) {
    return { next: createArmState(), flap: null };
  }

  const angle = elbowAngleDeg(shoulder, elbow, wrist);
  let next: ArmDetectorState = { ...state };
  let flap: FlapEvent | null = null;

  switch (state.state) {
    case 'not_visible':
      if (angle >= CURL.angleStraight) {
        next = { ...next, state: 'straight', straightSinceMs: nowMs };
      }
      break;

    case 'straight':
      if (angle < CURL.angleStraight) {
        next = {
          ...next,
          state: 'bending',
          bendStartMs: nowMs,
          minAngleThisCurl: angle,
          wristAtBendStart: wrist,
        };
      }
      break;

    case 'bending': {
      const minAngle = Math.min(next.minAngleThisCurl, angle);
      next = { ...next, minAngleThisCurl: minAngle };

      if (angle <= CURL.angleFlexed) {
        const straightDwellOk = state.straightSinceMs !== null
          && (state.bendStartMs ?? nowMs) - state.straightSinceMs >= CURL.minDwellStraightMs; // S1
        const durationOk = (nowMs - (state.bendStartMs ?? nowMs)) <= CURL.maxCurlDurationMs;   // S2
        const travelRatio = torsoLen > 0
          ? distance(wrist, state.wristAtBendStart ?? wrist) / torsoLen
          : 0;
        const minTravel = lightMode ? CURL.minWristTravelRatioLight : CURL.minWristTravelRatio;
        const travelOk = travelRatio >= minTravel;                                              // S4
        const debounceOk = state.lastFlapMs === null || (nowMs - state.lastFlapMs) >= CURL.perArmCooldownMs; // S5

        if (torsoLen > 0 && straightDwellOk && durationOk && travelOk && debounceOk) {
          flap = {
            arm, t: nowMs, minAngle,
            curlDuration: nowMs - (state.bendStartMs ?? nowMs),
            quality: Math.max(0, Math.min(1, 1 - minAngle / CURL.angleFlexed)),
          };
          next = { ...next, state: 'flexed', lastFlapMs: nowMs };
        } else {
          next = { ...next, state: 'straightening' };
        }
      } else if (angle > minAngle && angle >= state.minAngleThisCurl + 0) {
        // angle rising without ever reaching angleFlexed -> only go back to the
        // straight track once the arm has actually re-extended past angleStraight;
        // a bounce or partial re-extension stays in 'bending' (this guard is what
        // keeps a half curl or a shake from ever firing a flap).
        if (angle >= CURL.angleStraight) {
          next = { ...next, state: 'straight', straightSinceMs: nowMs };
        }
      }
      break;
    }

    case 'flexed':
      if (angle > CURL.angleFlexed) {
        next = { ...next, state: 'straightening' };
      }
      break;

    case 'straightening':
      if (angle >= CURL.angleStraight) {
        next = { ...next, state: 'straight', straightSinceMs: nowMs };
      }
      break;
  }

  return { next, flap };
}
