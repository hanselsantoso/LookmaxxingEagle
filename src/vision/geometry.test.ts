import { describe, it, expect } from 'vitest';
import { elbowAngleDeg, torsoLength, midpoint, distance } from './geometry';

const p = (x: number, y: number) => ({ x, y, visibility: 1 });

describe('geometry', () => {
  it('straight arm reads ~180 degrees', () => {
    // shoulder, elbow, wrist collinear, arm extended
    const angle = elbowAngleDeg(p(0, 0), p(0, 1), p(0, 2));
    expect(angle).toBeCloseTo(180, 0);
  });
  it('fully flexed arm (wrist back at shoulder height) reads a small angle', () => {
    const angle = elbowAngleDeg(p(0, 0), p(0, 1), p(0, 0));
    expect(angle).toBeLessThan(10);
  });
  it('right-angle bend reads ~90 degrees', () => {
    const angle = elbowAngleDeg(p(0, 0), p(0, 1), p(1, 1));
    expect(angle).toBeCloseTo(90, 0);
  });
  it('never returns NaN near 0 or 180 (the reason atan2 is used, not acos)', () => {
    expect(Number.isNaN(elbowAngleDeg(p(0, 0), p(0, 1), p(0, 2)))).toBe(false);
    expect(Number.isNaN(elbowAngleDeg(p(0, 0), p(0, 1), p(0, 0)))).toBe(false);
  });
  it('torsoLength is distance between shoulder-mid and hip-mid', () => {
    const shoulders = midpoint(p(-1, 0), p(1, 0));
    const hips = midpoint(p(-1, 10), p(1, 10));
    expect(torsoLength(shoulders, hips)).toBeCloseTo(10, 5);
  });
  it('distance is euclidean', () => {
    expect(distance(p(0, 0), p(3, 4))).toBeCloseTo(5, 5);
  });
});
