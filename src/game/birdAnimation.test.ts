import { describe, it, expect } from 'vitest';
import { nuggetAnimFor, FLAP_ANIM_MS } from './birdAnimation';
import { createInitialGameState } from './gameLoop';
import type { GameState } from './gameLoop';

const base: GameState = createInitialGameState();
const withState = (over: Partial<GameState>): GameState => ({ ...base, ...over });

describe('nuggetAnimFor', () => {
  it('is idle before the round has moved at all', () => {
    expect(nuggetAnimFor(base, null).anim).toBe('idle');
  });

  it('glides when airborne and rising', () => {
    const s = withState({ bird: { y: 90, vy: -50 }, elapsedMs: 1000 });
    expect(nuggetAnimFor(s, null).anim).toBe('glide');
  });

  it('falls when velocity is downward', () => {
    const s = withState({ bird: { y: 90, vy: 120 }, elapsedMs: 1000 });
    expect(nuggetAnimFor(s, null).anim).toBe('fall');
  });

  it('a flap in progress beats falling -- the 240ms one-shot must finish', () => {
    const s = withState({ bird: { y: 90, vy: 120 }, elapsedMs: 1000 });
    expect(nuggetAnimFor(s, 900).anim).toBe('flap'); // 100ms in
  });

  it('reports elapsed time measured from the flap, not from the round start', () => {
    const s = withState({ bird: { y: 90, vy: 120 }, elapsedMs: 1000 });
    expect(nuggetAnimFor(s, 900).elapsedMs).toBe(100);
  });

  it('falls back to fall once the flap one-shot has played out', () => {
    const s = withState({ bird: { y: 90, vy: 120 }, elapsedMs: 1000 });
    expect(nuggetAnimFor(s, 700).anim).toBe('fall'); // 300ms > 240ms
  });

  it('treats the exact end of the flap window as finished', () => {
    const s = withState({ bird: { y: 90, vy: 120 }, elapsedMs: 1000 });
    expect(nuggetAnimFor(s, 1000 - FLAP_ANIM_MS).anim).toBe('fall');
  });

  it('cooked overrides everything, including a flap that just fired', () => {
    const s = withState({ collided: true, elapsedMs: 1000 });
    expect(nuggetAnimFor(s, 990).anim).toBe('cooked');
  });

  it('cooked overrides falling', () => {
    const s = withState({ collided: true, bird: { y: 176, vy: 220 }, elapsedMs: 1000 });
    expect(nuggetAnimFor(s, null).anim).toBe('cooked');
  });

  it('ignores a flap timestamp from the future rather than showing a negative frame', () => {
    const s = withState({ bird: { y: 90, vy: 120 }, elapsedMs: 500 });
    expect(nuggetAnimFor(s, 900).anim).toBe('fall');
  });

  it('never reports negative elapsed time', () => {
    for (const flapAt of [null, 0, 500, 900, 2000]) {
      const s = withState({ bird: { y: 90, vy: 10 }, elapsedMs: 1000 });
      expect(nuggetAnimFor(s, flapAt).elapsedMs).toBeGreaterThanOrEqual(0);
    }
  });
});
