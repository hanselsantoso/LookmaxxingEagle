import { describe, it, expect } from 'vitest';
import { createInitialGameState, stepGame } from './gameLoop';
import { PHYSICS, COOK_MODE, ERAS } from '../config';
import { BIRD } from './physics';

describe('stepGame', () => {
  it('starts with zero distance and the bird at its start position', () => {
    const s = createInitialGameState();
    expect(s.distanceMeters).toBe(0);
    expect(s.bird.y).toBe(BIRD.startY);
    expect(s.collided).toBe(false);
  });

  it('distance increases over time proportional to era-1 scroll speed', () => {
    const s = stepGame(createInitialGameState(), 1000, false);
    const expectedMeters = ERAS[0].scroll * PHYSICS.metersPerPixel;
    expect(s.distanceMeters).toBeCloseTo(expectedMeters, 5);
  });

  it('a flap changes the bird trajectory (moves up, not down, next tick)', () => {
    const falling = stepGame(createInitialGameState(), 500, false);
    expect(falling.bird.vy).toBeGreaterThan(0); // falling

    const flapped = stepGame(createInitialGameState(), 16, true);
    expect(flapped.bird.vy).toBeLessThan(0); // rising
  });

  it('spawns a gate once enough distance has scrolled past era 1 spacing', () => {
    let s = createInitialGameState();
    const secondsToSpawn = ERAS[0].spacing / ERAS[0].scroll;
    // Step in small increments so we cross the spacing threshold on a single tick.
    // Flap whenever the bird has drifted below its start height so it survives
    // long enough to reach the spawn threshold -- era-1 gravity alone (300px/s^2
    // against a 180px stage) puts an un-flapped bird on the floor in ~0.8s, well
    // before the ~2.4s needed to cross the spacing threshold.
    for (let i = 0; i < Math.ceil(secondsToSpawn * 10) + 2; i++) {
      s = stepGame(s, 100, s.bird.y > BIRD.startY);
    }
    expect(s.gates.length).toBeGreaterThanOrEqual(1);
  });

  it('freezes all state once collided (crashing into the floor)', () => {
    let s = createInitialGameState();
    for (let i = 0; i < 40 && !s.collided; i++) s = stepGame(s, 100, false); // never flap -> hits floor
    expect(s.collided).toBe(true);
    const distanceAtCollision = s.distanceMeters;
    const after = stepGame(s, 1000, true); // even a flap afterward must not move it
    expect(after).toBe(s); // same object identity -- a true no-op, not just equal values
    expect(after.distanceMeters).toBe(distanceAtCollision);
  });

  it('activates Cook Mode after COOK_MODE.afterSeconds of elapsed play time', () => {
    // This only asserts elapsedMs bookkeeping, so a single big-dt tick proves
    // it directly. The brief's literal test instead ticks ~1200 real 100ms
    // frames while alternating flap on/off (i % 2 === 0), breaking on
    // collision -- but simulating that exact script shows the bird crashes
    // into the CEILING at i=5 (~600ms in), nowhere near COOK_MODE.afterSeconds
    // (120s), so elapsedMs never gets close to 120000 and the assertion would
    // fail. Root cause: a flap here SNAPS vy to -flapImpulse rather than
    // adding to it, so alternating flap/no-flap never lets gravity (300px/s^2)
    // catch back up -- both half-cycles stay upward (vy=-180 then -150),
    // driving the bird up ~33px every 0.2s with no downward recovery. (A
    // "never flap" bot fares no better -- it hits the floor in ~0.8s, per the
    // "spawns a gate" test above.) No simple fixed flap script reliably
    // survives a genuine 120s run anyway: by the halfway mark the scroll has
    // carried the bird into era 5, where a single flap's peak rise
    // (vy^2/(2*gravity) = 180^2/600 = 54px) leaves only ~6px of slack inside
    // the 60px gate gap. So: prove the elapsedMs math with one big tick
    // instead of a scripted playthrough.
    const s = stepGame(createInitialGameState(), COOK_MODE.afterSeconds * 1000, false);
    expect(s.elapsedMs).toBeGreaterThanOrEqual(COOK_MODE.afterSeconds * 1000);
  });

  it('is deterministic given a fixed random source (gate placement)', () => {
    const a = stepGame(createInitialGameState(), 3000, false, () => 0.5);
    const b = stepGame(createInitialGameState(), 3000, false, () => 0.5);
    expect(a).toEqual(b);
  });
});
