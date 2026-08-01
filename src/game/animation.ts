// src/game/animation.ts
//
// Pure frame arithmetic -- the same shape as the vision layer's step functions
// and the game core's stepGame. guideline-01: "Animations step between frames,
// never interpolate", so every result here is an integer index into a sprite
// strip. There is no tweening and no sub-frame position.

export interface FrameTiming {
  frames: number;
  ms: number;
  loop: boolean;
}

/**
 * Which frame of `def` is showing after `elapsedMs`.
 *
 * A looping animation wraps; a one-shot holds its last frame forever rather
 * than wrapping or running off the end of the strip -- that hold is what lets
 * `cooked` stay on its final frame for as long as the Game Over screen is up.
 */
export function frameIndex(def: FrameTiming, elapsedMs: number): number {
  // A single-frame accessory (shades) is declared with ms: 0. Guard before
  // dividing rather than letting it produce Infinity.
  if (def.frames <= 1 || def.ms <= 0) return 0;
  const raw = Math.floor(Math.max(0, elapsedMs) / def.ms);
  return def.loop ? raw % def.frames : Math.min(raw, def.frames - 1);
}

/** True once a one-shot has played its full length. Never true for a loop. */
export function isFinished(def: FrameTiming, elapsedMs: number): boolean {
  if (def.loop) return false;
  if (def.frames <= 1 || def.ms <= 0) return true;
  return elapsedMs >= def.frames * def.ms;
}
