import { describe, it, expect } from 'vitest';
import { spawnGate, advanceGates } from './gates';
import { STAGE, GATE } from '../config';

describe('spawnGate', () => {
  it('spawns at the right edge of the stage', () => {
    const gate = spawnGate(1, 80, () => 0.5);
    expect(gate.x).toBe(STAGE.width);
    expect(gate.id).toBe(1);
    expect(gate.gapHeight).toBe(80);
    expect(gate.passed).toBe(false);
  });

  it('gapCenterY stays fully on-stage with room for the gap on both sides', () => {
    const lowRandom = spawnGate(1, 82, () => 0);
    const highRandom = spawnGate(2, 82, () => 1);
    expect(lowRandom.gapCenterY - 82 / 2).toBeGreaterThanOrEqual(0);
    expect(highRandom.gapCenterY + 82 / 2).toBeLessThanOrEqual(STAGE.height);
  });

  it('defaults to Math.random when no generator is supplied', () => {
    const gate = spawnGate(1, 80);
    expect(gate.gapCenterY).toBeGreaterThan(0);
    expect(gate.gapCenterY).toBeLessThan(STAGE.height);
  });
});

describe('advanceGates', () => {
  it('moves every gate left by dxPx', () => {
    const gates = [spawnGate(1, 80, () => 0.5)];
    const next = advanceGates(gates, 10);
    expect(next[0].x).toBe(STAGE.width - 10);
  });

  it('drops gates once fully off the left edge', () => {
    const gates = [{ id: 1, x: -GATE.width - 1, gapCenterY: 90, gapHeight: 80, passed: false }];
    expect(advanceGates(gates, 0)).toHaveLength(0);
  });

  it('keeps a gate whose right edge is still exactly on-screen', () => {
    const gates = [{ id: 1, x: -GATE.width + 1, gapCenterY: 90, gapHeight: 80, passed: false }];
    expect(advanceGates(gates, 0)).toHaveLength(1);
  });
});
