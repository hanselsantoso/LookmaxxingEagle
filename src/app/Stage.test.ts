// src/app/Stage.test.ts
import { describe, it, expect } from 'vitest';
import { computeStageScale } from './Stage';

describe('computeStageScale', () => {
  it('scales to fit exactly at 1920x1080 (6x, per game-design.md)', () => {
    expect(computeStageScale(1920, 1080)).toBe(6);
  });
  it('scales to fit exactly at 2560x1440 (8x, per game-design.md)', () => {
    expect(computeStageScale(2560, 1440)).toBe(8);
  });
  it('always floors — never returns a fractional scale', () => {
    // 1000x600 -> min(1000/320, 600/180) = min(3.125, 3.33) = 3.125 -> floor 3
    expect(computeStageScale(1000, 600)).toBe(3);
    expect(Number.isInteger(computeStageScale(1000, 600))).toBe(true);
  });
  it('never returns less than minScale even on a tiny window', () => {
    expect(computeStageScale(100, 100)).toBeGreaterThanOrEqual(1);
  });
});
