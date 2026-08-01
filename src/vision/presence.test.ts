// src/vision/presence.test.ts
import { describe, it, expect } from 'vitest';
import { isPresent } from './presence';

describe('isPresent', () => {
  it('true when comfortably positioned (ok)', () => {
    expect(isPresent({ presence: 'ok', armsVisible: false })).toBe(true);
  });
  it('true when too far but still detected', () => {
    expect(isPresent({ presence: 'too_far', armsVisible: false })).toBe(true);
  });
  it('true when too close but still detected', () => {
    expect(isPresent({ presence: 'too_close', armsVisible: false })).toBe(true);
  });
  it('true when arms are visible even if presence itself reads none', () => {
    expect(isPresent({ presence: 'none', armsVisible: true })).toBe(true);
  });
  it('false only when presence is none AND arms are not visible', () => {
    expect(isPresent({ presence: 'none', armsVisible: false })).toBe(false);
  });
});
