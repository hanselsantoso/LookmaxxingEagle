// src/game/birdAnimation.ts
//
// Picks which Nugget animation the current game state calls for. Kept pure and
// out of the renderer so the rules are testable without a canvas -- the same
// split as stepGame vs GameCanvas.
import type { GameState } from './gameLoop';

export type NuggetAnim = 'idle' | 'glide' | 'flap' | 'fall' | 'cooked';

/** flap is 4 frames x 60ms (guideline-04). Mirrored here so the selector can
 *  protect the one-shot without reaching into the asset manifest at runtime;
 *  assets.test.ts asserts the manifest still agrees with this number. */
export const FLAP_ANIM_MS = 240;

/**
 * Rules, in priority order:
 *   1. collided            -> cooked   (nothing overrides the crash)
 *   2. flap within 240ms   -> flap     (the one-shot always gets to finish)
 *   3. falling (vy > 0)    -> fall
 *   4. not started yet     -> idle
 *   5. otherwise           -> glide
 *
 * `flapStartedAtMs` is the game-clock timestamp of the most recent flap, or
 * null if none has happened. Using the game clock rather than wall time keeps
 * this deterministic and replayable, like the rest of the game core.
 */
export function nuggetAnimFor(
  state: GameState,
  flapStartedAtMs: number | null,
): { anim: NuggetAnim; elapsedMs: number } {
  if (state.collided) {
    // Elapsed is measured from the crash so `cooked` plays once and holds. The
    // game freezes on collision (stepGame returns the same object), so
    // state.elapsedMs stops advancing and this stays at 0 -- the renderer's
    // own clock drives the playback.
    return { anim: 'cooked', elapsedMs: 0 };
  }

  if (flapStartedAtMs !== null) {
    const sinceFlap = state.elapsedMs - flapStartedAtMs;
    if (sinceFlap >= 0 && sinceFlap < FLAP_ANIM_MS) {
      return { anim: 'flap', elapsedMs: sinceFlap };
    }
  }

  if (state.bird.vy > 0) return { anim: 'fall', elapsedMs: state.elapsedMs };
  if (state.elapsedMs === 0 && state.bird.vy === 0) return { anim: 'idle', elapsedMs: 0 };
  return { anim: 'glide', elapsedMs: state.elapsedMs };
}
