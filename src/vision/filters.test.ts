import { describe, it, expect } from 'vitest';
import { OneEuroFilter } from './filters';

describe('OneEuroFilter', () => {
  it('first call returns the input unchanged (no history to smooth against)', () => {
    const f = new OneEuroFilter(1.0, 0.4, 1.0);
    expect(f.filter(10, 0)).toBe(10);
  });
  it('smooths a noisy near-constant signal toward the mean', () => {
    const f = new OneEuroFilter(1.0, 0.4, 1.0);
    const noisy = [10, 10.5, 9.6, 10.3, 9.8, 10.1];
    let out = 0;
    noisy.forEach((v, i) => { out = f.filter(v, i * 33); });
    expect(out).toBeGreaterThan(9.5);
    expect(out).toBeLessThan(10.5);
  });
  it('tracks a fast, real movement without excessive lag', () => {
    const f = new OneEuroFilter(1.0, 0.4, 1.0);
    f.filter(0, 0);
    const out = f.filter(100, 100); // big jump over 100ms
    expect(out).toBeGreaterThan(50); // must follow, not lag near 0
  });
  it('reset() clears history so the next value passes through unfiltered', () => {
    const f = new OneEuroFilter(1.0, 0.4, 1.0);
    f.filter(10, 0);
    f.filter(20, 33);
    f.reset();
    expect(f.filter(5, 66)).toBe(5);
  });
});
