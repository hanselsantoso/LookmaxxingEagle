import { describe, it, expect } from 'vitest';
import { isCookModeActive, cookModeGapHeight } from './cookMode';
import { COOK_MODE } from '../config';

describe('isCookModeActive', () => {
  it('is false before the threshold', () => {
    expect(isCookModeActive(COOK_MODE.afterSeconds * 1000 - 1)).toBe(false);
  });
  it('is true at and after the threshold', () => {
    expect(isCookModeActive(COOK_MODE.afterSeconds * 1000)).toBe(true);
  });
});

describe('cookModeGapHeight', () => {
  it('shrinks the gap by gapShrinkPerGate for each gate passed', () => {
    expect(cookModeGapHeight(80, 3)).toBe(80 - 3 * COOK_MODE.gapShrinkPerGate);
  });
  it('never shrinks below minGap', () => {
    expect(cookModeGapHeight(80, 1000)).toBe(COOK_MODE.minGap);
  });
});
