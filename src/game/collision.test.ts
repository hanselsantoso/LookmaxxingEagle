import { describe, it, expect } from 'vitest';
import { checkCollision } from './collision';
import { BIRD } from './physics';
import { STAGE, GATE } from '../config';
import type { Gate } from './gates';

const gate = (over: Partial<Gate>): Gate => ({ id: 1, x: BIRD.x, gapCenterY: 90, gapHeight: 80, passed: false, ...over });

describe('checkCollision', () => {
  it('no collision in the open with no gates', () => {
    expect(checkCollision({ y: 90, vy: 0 }, [])).toBe(false);
  });

  it('collides with the ceiling', () => {
    expect(checkCollision({ y: BIRD.hitboxH / 2 - 1, vy: 0 }, [])).toBe(true);
  });

  it('collides with the floor', () => {
    expect(checkCollision({ y: STAGE.height - BIRD.hitboxH / 2 + 1, vy: 0 }, [])).toBe(true);
  });

  it('flying through the middle of a gap is safe', () => {
    const g = gate({ gapCenterY: 90, gapHeight: 80 });
    expect(checkCollision({ y: 90, vy: 0 }, [g])).toBe(false);
  });

  it('hitting a gate above the gap is a collision', () => {
    const g = gate({ gapCenterY: 90, gapHeight: 20 });
    expect(checkCollision({ y: 40, vy: 0 }, [g])).toBe(true);
  });

  it('hitting a gate below the gap is a collision', () => {
    const g = gate({ gapCenterY: 90, gapHeight: 20 });
    expect(checkCollision({ y: 140, vy: 0 }, [g])).toBe(true);
  });

  it('a gate the bird has not reached yet does not collide', () => {
    const g = gate({ x: BIRD.x + 100, gapCenterY: 0, gapHeight: 1 });
    expect(checkCollision({ y: 90, vy: 0 }, [g])).toBe(false);
  });

  it('a gate already fully passed does not collide', () => {
    const g = gate({ x: BIRD.x - GATE.width - 50, gapCenterY: 0, gapHeight: 1 });
    expect(checkCollision({ y: 90, vy: 0 }, [g])).toBe(false);
  });
});
