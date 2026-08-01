// src/vision/handCursor.ts
import { CURSOR, STAGE } from '../config';
import { midpoint, torsoLength } from './geometry';
import type { Point, CursorState } from './types';

export type DwellState = 'hidden' | 'idle' | 'hover' | 'filling' | 'click' | 'cooldown';

export interface CursorDetectorState {
  dwell: DwellState;
  activeHand: 'left' | 'right' | null;
  handDownSinceMs: number | null;
  fillStartMs: number | null;
  fillAnchor: { x: number; y: number } | null;
  cooldownUntilMs: number | null;
  lastCursor: { x: number; y: number } | null;
}

export function createCursorState(): CursorDetectorState {
  return {
    dwell: 'hidden',
    activeHand: null,
    handDownSinceMs: null,
    fillStartMs: null,
    fillAnchor: null,
    cooldownUntilMs: null,
    lastCursor: null,
  };
}

function hiddenCursor(): CursorState {
  return { visible: false, x: 0, y: 0, hand: null, dwellProgress: 0, hoverTarget: null };
}

// Body-relative "reach box": a rectangle anchored to the shoulder midpoint, sized
// relative to torso length, mapped onto 320x180 stage coordinates. mirrorX flips the
// x axis because the camera feed is a mirror image — a real right-hand movement to the
// viewer's right must move the on-screen cursor right, which (since the raw landmark's
// x increases the same direction the camera sees it, i.e. mirrored relative to the
// visitor's own perspective) requires flipping x when mapping to stage space.
//
// Aspect-ratio correction (x axis only): wrist/shoulder/hip coords are MediaPipe-
// normalized, i.e. x = px/imageWidth and y = px/imageHeight. Because the torso is
// near-vertical, torsoLen (Euclidean distance of two normalized points) is dominated
// by the y term, so torsoLen ~= torsoPx/imageHeight — it is already expressed in
// "fraction of image HEIGHT" units. reachBoxHeightRatio*torsoLen is compared against
// wrist.y, which is also "fraction of height", so h needs no correction.
// reachBoxWidthRatio*torsoLen carries those same "fraction of height" units, but it's
// compared against wrist.x, which is "fraction of image WIDTH". Converting a length
// from fraction-of-height to the equivalent fraction-of-width means multiplying by
// (imageHeight/imageWidth), i.e. DIVIDING by aspectRatio (aspectRatio =
// imageWidth/imageHeight). Concretely, for a 16:9 landscape camera (aspectRatio ~1.78),
// the uncorrected w was ~1.78x too large in real pixels (more physical hand travel
// needed to sweep the reach box), which is what made the outer edges hard to reach.
function mapToStage(
  wrist: Point,
  shoulderMid: Point,
  torsoLen: number,
  aspectRatio: number,
): { x: number; y: number } {
  const w = (CURSOR.reachBoxWidthRatio * torsoLen) / aspectRatio;
  const h = CURSOR.reachBoxHeightRatio * torsoLen;
  const left = shoulderMid.x - w / 2;
  const top = shoulderMid.y - h * CURSOR.reachBoxUpBias;
  let nx = Math.min(1, Math.max(0, (wrist.x - left) / w));
  const ny = Math.min(1, Math.max(0, (wrist.y - top) / h));
  if (CURSOR.mirrorX) nx = 1 - nx;
  return { x: nx * STAGE.width, y: ny * STAGE.height };
}

// Decide which hand is "active" this frame, with hysteresis to avoid flicker when both
// hands hover near the raise threshold. The switch-away condition must compare the
// CANDIDATE hand's raise amount against the CURRENT hand's raise amount (not just
// against the threshold) — otherwise a hand that is merely "raised enough" would keep
// stealing control from a hand that is raised much higher, defeating the point of
// hysteresis.
function pickActiveHand(
  raiseLeft: number,
  raiseRight: number,
  threshold: number,
  hysteresis: number,
  currentHand: 'left' | 'right' | null,
): 'left' | 'right' | null {
  const leftAbove = raiseLeft >= threshold;
  const rightAbove = raiseRight >= threshold;

  if (currentHand === 'left') {
    if (leftAbove) {
      // Only steal control from the current hand if the other hand clears it by
      // more than the hysteresis margin.
      if (rightAbove && raiseRight > raiseLeft + hysteresis) return 'right';
      return 'left';
    }
    return rightAbove ? 'right' : null;
  }

  if (currentHand === 'right') {
    if (rightAbove) {
      if (leftAbove && raiseLeft > raiseRight + hysteresis) return 'left';
      return 'right';
    }
    return leftAbove ? 'left' : null;
  }

  // No current hand: pick whichever is above threshold, preferring the higher raise.
  if (leftAbove && rightAbove) return raiseLeft >= raiseRight ? 'left' : 'right';
  if (leftAbove) return 'left';
  if (rightAbove) return 'right';
  return null;
}

export function stepCursor(
  state: CursorDetectorState,
  leftShoulder: Point, rightShoulder: Point,
  leftElbow: Point, rightElbow: Point,
  leftWrist: Point, rightWrist: Point,
  leftHip: Point, rightHip: Point,
  nowMs: number,
  aspectRatio: number,
  hoverTargetAt: (stageX: number, stageY: number) => string | null,
  // Per-screen dwell time. Defaults to the standard CURSOR.dwellMs (1200ms) so
  // every existing call site keeps working unchanged; Name Entry's letter grid
  // (cells below the general 48x20 minimum target size) passes
  // CURSOR.dwellMsLetterGrid (900ms) instead, since the smaller targets need a
  // faster, more forgiving dwell to stay usable.
  dwellMs: number = CURSOR.dwellMs,
): { next: CursorDetectorState; cursor: CursorState; clicked: string | null } {
  const shoulderMid = midpoint(leftShoulder, rightShoulder);
  const hipMid = midpoint(leftHip, rightHip);
  const torsoLen = torsoLength(shoulderMid, hipMid);

  if (torsoLen <= 0) {
    return { next: createCursorState(), cursor: hiddenCursor(), clicked: null };
  }

  const raiseLeft = leftElbow.y - leftWrist.y;
  const raiseRight = rightElbow.y - rightWrist.y;
  const threshold = CURSOR.handRaiseThreshold * torsoLen;
  const hysteresis = CURSOR.handSwitchHysteresis * torsoLen;

  const hand = pickActiveHand(raiseLeft, raiseRight, threshold, hysteresis, state.activeHand);

  if (hand === null) {
    // handDownSinceMs doubles as "timestamp of the last frame the hand was seen
    // active." If it's null, the hand was never active (or the grace period already
    // expired and the state was reset) — hide immediately, no grace period needed.
    if (state.handDownSinceMs === null) {
      return { next: createCursorState(), cursor: hiddenCursor(), clicked: null };
    }
    const elapsedDown = nowMs - state.handDownSinceMs;
    if (elapsedDown >= CURSOR.handDownGraceMs) {
      return { next: createCursorState(), cursor: hiddenCursor(), clicked: null };
    }
    // Still within the grace period: keep showing the last known cursor position so a
    // brief tracking dropout doesn't flicker the cursor away.
    const next: CursorDetectorState = { ...state, activeHand: null };
    const cursor: CursorState = state.lastCursor
      ? {
          visible: true,
          x: state.lastCursor.x,
          y: state.lastCursor.y,
          hand: state.activeHand,
          dwellProgress: 0,
          hoverTarget: null,
        }
      : hiddenCursor();
    return { next, cursor, clicked: null };
  }

  const wrist = hand === 'left' ? leftWrist : rightWrist;
  const { x, y } = mapToStage(wrist, shoulderMid, torsoLen, aspectRatio);

  const next: CursorDetectorState = {
    ...state,
    activeHand: hand,
    handDownSinceMs: nowMs, // record "last seen active" timestamp
    lastCursor: { x, y },
  };

  const hoverTarget = hoverTargetAt(x, y);
  let clicked: string | null = null;
  let dwellProgress = 0;

  const inCooldown = state.cooldownUntilMs !== null && nowMs < state.cooldownUntilMs;
  if (inCooldown) {
    next.dwell = 'cooldown';
    next.fillStartMs = null;
    next.fillAnchor = null;
    next.cooldownUntilMs = state.cooldownUntilMs;
  } else {
    next.cooldownUntilMs = null;
    if (!hoverTarget) {
      next.dwell = 'idle';
      next.fillStartMs = null;
      next.fillAnchor = null;
    } else {
      const withinRadius = state.fillAnchor
        ? Math.hypot(x - state.fillAnchor.x, y - state.fillAnchor.y) <= CURSOR.dwellRadiusPx
        : false;

      if (state.dwell === 'filling' && withinRadius && state.fillStartMs !== null) {
        const elapsed = nowMs - state.fillStartMs;
        dwellProgress = Math.min(1, elapsed / dwellMs);
        if (elapsed >= dwellMs) {
          clicked = hoverTarget;
          next.dwell = 'cooldown';
          next.cooldownUntilMs = nowMs + CURSOR.clickCooldownMs;
          next.fillStartMs = null;
          next.fillAnchor = null;
          dwellProgress = 1;
        } else {
          next.dwell = 'filling';
          next.fillStartMs = state.fillStartMs;
          next.fillAnchor = state.fillAnchor;
        }
      } else {
        // Not currently filling, or moved outside the stillness radius: (re)anchor.
        next.dwell = 'filling';
        next.fillStartMs = nowMs;
        next.fillAnchor = { x, y };
        dwellProgress = 0;
      }
    }
  }

  return {
    next,
    cursor: { visible: true, x, y, hand, dwellProgress, hoverTarget: hoverTarget ?? null },
    clicked,
  };
}
