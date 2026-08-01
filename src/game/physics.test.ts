import { describe, it, expect } from 'vitest';
import { stepBird, BIRD } from './physics';
import { PHYSICS } from '../config';

describe('stepBird', () => {
  it('gravity increases downward velocity when not flapping', () => {
    const start = { y: 90, vy: 0 };
    const next = stepBird(start, 100, false);
    expect(next.vy).toBeCloseTo(PHYSICS.gravity * 0.1, 5);
    expect(next.vy).toBeGreaterThan(0);
  });

  it('a flap snaps velocity to -flapImpulse regardless of prior velocity', () => {
    const fastFalling = { y: 90, vy: 200 };
    const next = stepBird(fastFalling, 16, true);
    expect(next.vy).toBe(-PHYSICS.flapImpulse);
  });

  it('downward velocity never exceeds maxFallSpeed', () => {
    let bird = { y: 0, vy: 0 };
    for (let i = 0; i < 50; i++) bird = stepBird(bird, 100, false);
    expect(bird.vy).toBeLessThanOrEqual(PHYSICS.maxFallSpeed);
  });

  it('y integrates using the updated velocity (semi-implicit Euler)', () => {
    const start = { y: 90, vy: 0 };
    const next = stepBird(start, 100, false);
    const expectedVy = PHYSICS.gravity * 0.1;
    expect(next.y).toBeCloseTo(90 + expectedVy * 0.1, 5);
  });

  it('BIRD hitbox matches the inventory doc (Nugget hitbox 10x8, centered)', () => {
    expect(BIRD.hitboxW).toBe(10);
    expect(BIRD.hitboxH).toBe(8);
  });
});
