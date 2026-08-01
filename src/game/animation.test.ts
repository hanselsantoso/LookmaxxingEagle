import { describe, it, expect } from 'vitest';
import { frameIndex, isFinished } from './animation';

const loopA = { frames: 2, ms: 400, loop: true }; // Nugget idle
const flap = { frames: 4, ms: 60, loop: false }; // Nugget flap -- 240ms total
const still = { frames: 1, ms: 0, loop: false }; // shades -- a single frame

describe('frameIndex', () => {
  it('starts on frame 0', () => {
    expect(frameIndex(loopA, 0)).toBe(0);
  });

  it('advances one frame per ms budget', () => {
    expect(frameIndex(loopA, 399)).toBe(0);
    expect(frameIndex(loopA, 400)).toBe(1);
  });

  it('wraps a looping animation', () => {
    expect(frameIndex(loopA, 800)).toBe(0);
    expect(frameIndex(loopA, 1200)).toBe(1);
  });

  it('holds the last frame of a one-shot instead of wrapping', () => {
    expect(frameIndex(flap, 180)).toBe(3);
    expect(frameIndex(flap, 240)).toBe(3);
    expect(frameIndex(flap, 100000)).toBe(3);
  });

  it('walks flap through all four frames inside its 240ms budget', () => {
    // The inventory: "flap must read clearly in 240ms -- if the player cannot
    // see the wings move, they will not believe the system is reading them."
    expect([0, 60, 120, 180].map((t) => frameIndex(flap, t))).toEqual([0, 1, 2, 3]);
  });

  it('never divides by zero on a single-frame animation', () => {
    expect(frameIndex(still, 0)).toBe(0);
    expect(frameIndex(still, 99999)).toBe(0);
  });

  it('clamps negative elapsed time to frame 0 rather than returning a negative index', () => {
    expect(frameIndex(loopA, -50)).toBe(0);
  });

  it('returns an integer -- frames never interpolate (guideline-01)', () => {
    for (const t of [0, 33, 150, 470, 999]) {
      expect(Number.isInteger(frameIndex(loopA, t))).toBe(true);
    }
  });

  it('never returns an index outside the strip, for either loop mode', () => {
    for (const def of [loopA, flap, still]) {
      for (const t of [0, 1, 59, 240, 1000, 123456]) {
        const i = frameIndex(def, t);
        expect(i).toBeGreaterThanOrEqual(0);
        expect(i).toBeLessThan(def.frames);
      }
    }
  });
});

describe('isFinished', () => {
  it('is never true for a looping animation', () => {
    expect(isFinished(loopA, 100000)).toBe(false);
  });

  it('is true once a one-shot has played its full length', () => {
    expect(isFinished(flap, 239)).toBe(false);
    expect(isFinished(flap, 240)).toBe(true);
  });

  it('treats a single static frame as immediately finished', () => {
    expect(isFinished(still, 0)).toBe(true);
  });
});
