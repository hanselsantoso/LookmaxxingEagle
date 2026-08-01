import { PHYSICS, GATE } from '../config';
import { stepBird, BIRD, type BirdState } from './physics';
import { spawnGate, advanceGates, type Gate } from './gates';
import { checkCollision } from './collision';
import { eraForDistance } from './eraForDistance';
import { isCookModeActive, cookModeGapHeight } from './cookMode';

export interface GameState {
  bird: BirdState;
  gates: Gate[];
  distanceMeters: number;
  elapsedMs: number;
  nextGateId: number;
  distanceSinceLastSpawn: number;
  gatesPassedInCookMode: number;
  collided: boolean;
}

export function createInitialGameState(): GameState {
  return {
    bird: { y: BIRD.startY, vy: 0 },
    gates: [],
    distanceMeters: 0,
    elapsedMs: 0,
    nextGateId: 1,
    distanceSinceLastSpawn: 0,
    gatesPassedInCookMode: 0,
    collided: false,
  };
}

export function stepGame(
  state: GameState,
  dtMs: number,
  flapped: boolean,
  random: () => number = Math.random,
): GameState {
  // Once crashed, the round is over -- return the SAME object so callers (and
  // this test suite) can tell "still the frozen game-over state" apart from
  // "recomputed to the same values," and so nothing downstream re-renders.
  if (state.collided) return state;

  const era = eraForDistance(state.distanceMeters);
  const dxPx = era.scroll * (dtMs / 1000);
  const cookActive = isCookModeActive(state.elapsedMs);

  const bird = stepBird(state.bird, dtMs, flapped);
  let gates = advanceGates(state.gates, dxPx);

  // Mark gates passed (their right edge is behind the bird) -- tracked so Cook
  // Mode's per-gate gap shrink (Task 5) has something to count.
  let gatesPassedInCookMode = state.gatesPassedInCookMode;
  gates = gates.map((g) => {
    if (g.passed) return g;
    if (g.x + GATE.width < BIRD.x - BIRD.hitboxW / 2) {
      if (cookActive) gatesPassedInCookMode += 1;
      return { ...g, passed: true };
    }
    return g;
  });

  let nextGateId = state.nextGateId;
  let distanceSinceLastSpawn = state.distanceSinceLastSpawn + dxPx;
  if (distanceSinceLastSpawn >= era.spacing) {
    distanceSinceLastSpawn -= era.spacing;
    const gapHeight = cookActive ? cookModeGapHeight(era.gap, gatesPassedInCookMode) : era.gap;
    gates = [...gates, spawnGate(nextGateId, gapHeight, random)];
    nextGateId += 1;
  }

  const distanceMeters = state.distanceMeters + dxPx * PHYSICS.metersPerPixel;
  const collided = checkCollision(bird, gates);

  return {
    bird,
    gates,
    distanceMeters,
    elapsedMs: state.elapsedMs + dtMs,
    nextGateId,
    distanceSinceLastSpawn,
    gatesPassedInCookMode,
    collided,
  };
}
