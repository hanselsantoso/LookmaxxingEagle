import { describe, it, expect } from 'vitest';
import { CURL, CURSOR, PHYSICS, ERAS, COOK_MODE, GATE, STAGE } from './config';

describe('config', () => {
  it('equilibrium flap rate matches spec (~1.2s)', () => {
    const equilibriumSeconds = (2 * PHYSICS.flapImpulse) / PHYSICS.gravity;
    expect(equilibriumSeconds).toBeCloseTo(1.2, 1);
  });
  it('has 5 eras starting at Stone Age (Q1 resolved: 5 eras)', () => {
    expect(ERAS).toHaveLength(5);
    expect(ERAS[0]).toMatchObject({ name: 'STONE AGE', startMeters: 0 });
    expect(ERAS[4]).toMatchObject({ name: 'THE FUTURE', startMeters: 600 });
  });
  it('curl angleFlexed is stricter than angleStraight', () => {
    expect(CURL.angleFlexed).toBeLessThan(CURL.angleStraight);
  });
  it('cursor mirrorX defaults true', () => {
    expect(CURSOR.mirrorX).toBe(true);
  });
  it('cook mode min gap is below every era base gap', () => {
    expect(COOK_MODE.minGap).toBeLessThan(Math.min(...ERAS.map(e => e.gap)));
  });
  it('gate width matches the 24px spec from the inventory doc and assets.json', () => {
    expect(GATE.width).toBe(24);
  });
  it('gate spawnMargin leaves a positive spawn range even at the smallest possible gap', () => {
    expect(GATE.spawnMargin).toBe(16);
    // Mirrors gates.ts's spawnGate: minCenter must stay below maxCenter, i.e.
    // STAGE.height - gapHeight - 2*spawnMargin > 0, for the smallest gap the
    // game ever produces (Cook Mode's floor).
    expect(STAGE.height - COOK_MODE.minGap - 2 * GATE.spawnMargin).toBeGreaterThan(0);
  });
});
