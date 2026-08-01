import { PHYSICS } from '../config';

export interface BirdState {
  y: number;
  vy: number;
}

// x is fixed -- only y moves, matching every flap-to-fly game's convention and
// the inventory doc's flight-corridor framing (the world scrolls, the bird
// doesn't advance horizontally). Hitbox size copied verbatim from the "Nugget —
// 32x32 canvas, anchor at centre, hitbox 10x8" line in guideline-04-inventory.md.
export const BIRD = { x: 60, hitboxW: 10, hitboxH: 8, startY: 90 };

// Pure step function, same shape as vision/curlDetector.ts's stepArm: given
// current state + a flap-happened-this-tick flag, returns the next state.
export function stepBird(bird: BirdState, dtMs: number, flapped: boolean): BirdState {
  const dtSec = dtMs / 1000;
  // Flap SNAPS velocity (not additive) -- matches config.test.ts's own
  // "equilibrium flap rate" assertion, which models a single flap resetting vy
  // to a fixed value that gravity then has to fight back from zero.
  let vy = flapped ? -PHYSICS.flapImpulse : bird.vy + PHYSICS.gravity * dtSec;
  vy = Math.min(vy, PHYSICS.maxFallSpeed);
  const y = bird.y + vy * dtSec;
  return { y, vy };
}
