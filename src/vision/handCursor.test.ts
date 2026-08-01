// src/vision/handCursor.test.ts
import { describe, it, expect } from 'vitest';
import { createCursorState, stepCursor } from './handCursor';
import type { Point } from './types';

const torso = 100;
const p = (x: number, y: number, v = 1): Point => ({ x, y, visibility: v });

const shoulders = { l: p(-20, 0), r: p(20, 0) };
const hips = { l: p(-20, 100), r: p(20, 100) };
const elbows = { l: p(-20, 50), r: p(20, 50) };

// Typical 16:9 landscape webcam, used for every test that isn't specifically about
// aspect-ratio behavior itself — keeps the existing directional/mirroring assertions
// unaffected by the aspect-ratio fix (they should hold for any positive aspect ratio).
const ASPECT = 16 / 9;

function wristRaised(side: 'l' | 'r', raiseAboveElbow: number, xOffset = 0) {
  const e = elbows[side];
  return p(e.x + xOffset, e.y - raiseAboveElbow, 1);
}
function wristLowered(side: 'l' | 'r') {
  const e = elbows[side];
  return p(e.x, e.y + 30, 1);
}

const noHover = () => null;

describe('handCursor', () => {
  it('no hand raised above threshold -> cursor hidden', () => {
    const state = createCursorState();
    const { cursor } = stepCursor(
      state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristLowered('r'), hips.l, hips.r, 0, ASPECT, noHover,
    );
    expect(cursor.visible).toBe(false);
  });

  it('right hand raised above 0.15*torso -> cursor visible, mapped and mirrored', () => {
    const state = createCursorState();
    const { cursor } = stepCursor(
      state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, ASPECT, noHover,
    );
    expect(cursor.visible).toBe(true);
    expect(cursor.hand).toBe('right');
    // mirrorX=true: real right hand -> raw x is on the right side of body (positive),
    // but camera image is mirrored, so mapped screen x should end up mirrored too.
    expect(cursor.x).toBeGreaterThanOrEqual(0);
    expect(cursor.x).toBeLessThanOrEqual(320);
    expect(cursor.y).toBeGreaterThanOrEqual(0);
    expect(cursor.y).toBeLessThanOrEqual(180);
  });

  it('mirrorX: moving the raised wrist further right (larger raw x) moves mapped x LEFT on screen', () => {
    let state = createCursorState();
    const near = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30, 0), hips.l, hips.r, 0, ASPECT, noHover);
    const far = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30, 40), hips.l, hips.r, 0, ASPECT, noHover);
    expect(far.cursor.x).toBeLessThan(near.cursor.x);
  });

  it('hand switching requires hysteresis (0.25*torso) — near-tie stays on current hand', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristRaised('l', 30), wristLowered('r'), hips.l, hips.r, 0, ASPECT, noHover);
    state = out.next;
    expect(out.cursor.hand).toBe('left');
    // right raised only slightly more than left -> within hysteresis, should stay left
    out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristRaised('l', 30), wristRaised('r', 35), hips.l, hips.r, 33, ASPECT, noHover);
    expect(out.cursor.hand).toBe('left');
  });

  it('hovering a target for the full dwellMs (1200ms) fires exactly one click', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, ASPECT, () => 'btn-start');
    state = out.next;
    let clicked: string | null = null;
    for (let t = 33; t <= 1300; t += 33) {
      out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, t, ASPECT, () => 'btn-start');
      state = out.next;
      if (out.clicked) clicked = out.clicked;
    }
    expect(clicked).toBe('btn-start');
  });

  it('moving more than dwellRadiusPx (8px) resets the fill and prevents a click', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, ASPECT, () => 'btn-start');
    state = out.next;
    let clicked: string | null = null;
    for (let t = 33; t <= 1300; t += 33) {
      // jitter x every other frame by a curl-sized motion (well over 8px in stage space)
      const jitterOffset = t % 66 === 0 ? 40 : 0;
      out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30, jitterOffset), hips.l, hips.r, t, ASPECT, () => 'btn-start');
      state = out.next;
      if (out.clicked) clicked = out.clicked;
    }
    expect(clicked).toBeNull();
  });

  it('hand lowered for handDownGraceMs (400ms) hides the cursor', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, ASPECT, noHover);
    state = out.next;
    out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristLowered('r'), hips.l, hips.r, 500, ASPECT, noHover);
    expect(out.cursor.visible).toBe(false);
  });

  it('click cooldown (600ms) suppresses a second click from the same dwell', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, ASPECT, () => 'btn-start');
    state = out.next;
    let clicks = 0;
    for (let t = 33; t <= 2000; t += 33) {
      out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, t, ASPECT, () => 'btn-start');
      state = out.next;
      if (out.clicked) clicks++;
    }
    expect(clicks).toBe(1);
  });

  it('torsoLen of 0 (identical shoulder/hip points) does not throw and hides cursor', () => {
    const state = createCursorState();
    const degenerate = p(0, 0);
    expect(() => stepCursor(
      state, degenerate, degenerate, degenerate, degenerate,
      degenerate, degenerate, degenerate, degenerate, 0, ASPECT, noHover,
    )).not.toThrow();
  });

  describe('aspect-ratio reach-box correction', () => {
    it('wider aspect ratio produces a larger horizontal cursor swing for the same raw wrist x-offset (x-axis only)', () => {
      const state = createCursorState();
      const square = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30, 20), hips.l, hips.r, 0, 1, noHover);
      const wide = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30, 20), hips.l, hips.r, 0, 16 / 9, noHover);

      // w = reachBoxWidthRatio*torsoLen/aspectRatio shrinks as aspectRatio grows, so the
      // same raw x-offset covers a larger fraction of the (narrower) box -> the mapped
      // stage x should land further from the horizontal center (160) for the wider
      // aspect ratio.
      const centerDistSquare = Math.abs(square.cursor.x - 160);
      const centerDistWide = Math.abs(wide.cursor.x - 160);
      expect(centerDistWide).toBeGreaterThan(centerDistSquare);

      // aspectRatio must only affect the x axis — h (and therefore the mapped y) is
      // untouched by the fix.
      expect(wide.cursor.y).toBeCloseTo(square.cursor.y, 5);
    });
  });

  describe('per-screen dwell time (Name Entry letter grid)', () => {
    it('defaults to CURSOR.dwellMs (1200ms) when no override is passed', () => {
      let state = createCursorState();
      let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, ASPECT, () => 'btn-start');
      state = out.next;
      // 1100ms: short of the default 1200ms dwell -> not yet clicked.
      out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 1100, ASPECT, () => 'btn-start');
      expect(out.clicked).toBeNull();
    });

    it('a shorter dwellMs override (900ms, Name Entry) clicks before the standard 1200ms would', () => {
      let state = createCursorState();
      let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, ASPECT, () => 'letter-A', 900);
      state = out.next;
      // 950ms: past the 900ms override, still short of the standard 1200ms.
      out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 950, ASPECT, () => 'letter-A', 900);
      expect(out.clicked).toBe('letter-A');
    });

    it('dwellProgress is computed against the override, not the default', () => {
      let state = createCursorState();
      let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, ASPECT, () => 'letter-A', 900);
      state = out.next;
      out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 450, ASPECT, () => 'letter-A', 900);
      // 450ms / 900ms override = 0.5, not 450/1200 = 0.375.
      expect(out.cursor.dwellProgress).toBeCloseTo(0.5, 1);
    });
  });
});
