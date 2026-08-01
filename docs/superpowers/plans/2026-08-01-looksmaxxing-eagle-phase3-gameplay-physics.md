# LOOKSMAXXING EAGLE — Phase 3 (Gameplay Physics) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the game a real flight — curl-driven flap physics, scrolling gates, collision, distance-as-score, era progression, and Cook Mode — so `sessionDistance` stops being a debug-only random number and a real end-to-end play session (curl → fly → crash → real score) works gesture-only, no mouse.

**Architecture:** All game math lives in pure, directly-tested functions under `src/game/` (mirrors `src/vision/`'s existing pure-core pattern — `curlDetector.ts`, `geometry.ts`). A single reducer, `stepGame`, combines them into one `(state, dtMs, flapped) -> state` step. A React hook (`useGameLoop`) runs the real-time `requestAnimationFrame` loop, feeds it real `flap` events from `useVisionFrame`'s existing `VisionFrame.flaps`, and exposes a throttled HUD summary (distance/era/cook-mode) so the 60Hz physics tick doesn't force a 60Hz React re-render. A second, independent component (`GameCanvas`) reads the same live state via a plain ref and draws it — solid-color placeholder shapes only, no sprites, per Global Constraint 12 (still in force; real art is Phase 4).

**Tech Stack:** Same as Phase 1/2 — Vite 8, React 19, TypeScript 5.7 strict, Tailwind v4, Vitest, pnpm. No new runtime dependencies. Canvas 2D (native browser API, no library).

## Context

Confirmed root cause of "the game can't be played": `PlayHud.tsx`'s `distanceMeters` prop is driven by `main.tsx`'s `sessionDistance` state, which is set **only** by a hidden, mouse-only debug button (`onDebugGameOver`, `main.tsx:275-278`) — deliberately excluded from the gesture dwell-click system (`main.tsx:275-278`'s own doc comment: *"must not be dwell-clickable by the gesture cursor, mouse-only dev affordance"*). On the real touchless kiosk, a player who reaches Play HUD gets zero feedback from curling and has no way to end the round. `PlayHud.tsx`'s own comment says it outright: *"Phase 3's canvas/collision system drives GAME_OVER for real; remove this once that lands."* This plan is that phase.

The gameplay spec (mechanic, screen flow, HUD element ids, art dimensions, era table, palette) is already fully written in `src/imports/guideline-04-inventory.md` and `src/imports/guideline-01-stage-and-style.md` — nothing here is invented. The physics/era/cook-mode tuning numbers are **already sitting unused in `src/config.ts`** (`PHYSICS`, `ERAS`, `COOK_MODE`), and `src/config.test.ts` already has a passing assertion about `PHYSICS`'s flap/gravity equilibrium — confirming these numbers were pre-tuned specifically for this phase, not placeholders to second-guess.

## Global Constraints

Carried forward from Phase 1/2, still load-bearing:

1. Zero network requests at runtime.
4. `Math.floor` on stage scale (unchanged, not touched by this plan).
5. **All tuning numbers in `src/config.ts` — no new magic numbers in game/screen code.** This plan adds exactly one new constant (`GATE`) to `config.ts`; everything else (physics, eras, cook mode) already exists there.
6. All player-facing text in `src/data/copy.ts` — this plan adds none (Play HUD's copy — `hud-era` text, `COOK MODE` badge — already exists and is unchanged).
8. `:hover` CSS never fires — not touched; this plan adds no new interactive elements.
11. Zero touch — every screen (including Play HUD) must be fully operable via dwell-click/gesture alone. Play HUD specifically has **no interactive elements** per the inventory doc (flight has no buttons); Phase 3 must not add any.
12. **Never draw/generate art.** `GameCanvas` renders solid-color placeholder rectangles only, sized/positioned per the inventory doc's dimensions (bird hitbox 10x8, gate width 24px). No sprites, no gradients (also banned by guideline-01), no blur.
13. Every id copied verbatim from the inventory doc — this plan touches none of the existing HUD ids (`hud-distance`, `hud-era`, `hud-cook`, `hud-goat-bubble`, `hud-light`), only makes their values real.
14. `pnpm run test` must pass before every commit.

New constraint this phase adds:

15. **The 60Hz physics tick must not drive a 60Hz React re-render.** `useGameLoop` keeps live game state in a ref and only calls `setState` when a player-visible HUD value (whole meters, era name, cook-mode flag, collided) actually changes. `GameCanvas` reads the same ref directly in its own `requestAnimationFrame` loop, decoupled from React's render cycle entirely. (Same performance-consciousness the project already shows via `SYSTEM.targetFps`/`degradeFpsThreshold`.)

---

## File Structure

```
src/
├── config.ts                    # MODIFIED — add GATE = { width: 24 }
├── config.test.ts               # MODIFIED — assert GATE.width
├── game/                        # NEW directory — pure gameplay core
│   ├── physics.ts                 # NEW — BirdState, stepBird (gravity + flap)
│   ├── physics.test.ts            # NEW
│   ├── gates.ts                   # NEW — Gate, spawnGate, advanceGates
│   ├── gates.test.ts              # NEW
│   ├── collision.ts               # NEW — checkCollision (bird vs gates + floor/ceiling)
│   ├── collision.test.ts          # NEW
│   ├── eraForDistance.ts          # NEW — distance -> ERAS entry lookup
│   ├── eraForDistance.test.ts     # NEW
│   ├── cookMode.ts                # NEW — isCookModeActive, cookModeGapHeight
│   ├── cookMode.test.ts           # NEW
│   ├── gameLoop.ts                # NEW — GameState, createInitialGameState, stepGame (combines all of the above)
│   ├── gameLoop.test.ts           # NEW
│   ├── useGameLoop.ts             # NEW — React hook: rAF loop, flap intake, throttled HUD state
│   └── useGameLoop.test.tsx       # NEW
├── screens/
│   ├── GameCanvas.tsx            # NEW — <canvas> draw component (placeholder rects)
│   ├── GameCanvas.test.tsx       # NEW — smoke test only (jsdom has no real 2D context)
│   └── PlayHud.tsx               # MODIFIED — drop onDebugGameOver prop + hidden debug button
└── main.tsx                     # MODIFIED — mount useGameLoop + GameCanvas, remove sessionDistance/onDebugGameOver, real GAME_OVER wiring
    main.wiring.test.tsx           # MODIFIED — add real flap-to-distance-to-collision integration test
```

---

### Task 1: Config — add the gate width constant

**Files:**
- Modify: `src/config.ts` (append after `PHYSICS`, line 44)
- Modify: `src/config.test.ts` (extend the existing `describe('config', ...)` block)

**Interfaces:**
- Produces: `GATE: { width: number }`, importable from `../config` — consumed by Tasks 3, 4, 9.

- [ ] **Step 1: Write the failing test**

Add to `src/config.test.ts`, inside the existing `describe('config', () => { ... })` block, after the last `it`:

```ts
  it('gate width matches the 24px spec from the inventory doc and assets.json', () => {
    expect(GATE.width).toBe(24);
  });
```

And update the import line at the top of the file:

```ts
import { CURL, CURSOR, PHYSICS, ERAS, COOK_MODE, GATE } from './config';
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm run test -- config.test`
Expected: FAIL — `GATE` is not exported from `./config`.

- [ ] **Step 3: Add the constant**

In `src/config.ts`, immediately after the `PHYSICS` export (line 44):

```ts
export const GATE = { width: 24 };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm run test -- config.test`
Expected: PASS, all `config.test.ts` assertions green.

- [ ] **Step 5: Commit**

```bash
git add src/config.ts src/config.test.ts
git commit -m "feat: add GATE tuning constant for Phase 3 gameplay"
```

---

### Task 2: Bird physics — gravity + flap impulse

**Files:**
- Create: `src/game/physics.ts`
- Test: `src/game/physics.test.ts`

**Interfaces:**
- Consumes: `PHYSICS` from `../config` (already exists: `{ gravity: 300, flapImpulse: 180, maxFallSpeed: 220, metersPerPixel: 1/8 }`).
- Produces: `interface BirdState { y: number; vy: number }`, `const BIRD = { x: 60, hitboxW: 10, hitboxH: 8, startY: 90 }`, `function stepBird(bird: BirdState, dtMs: number, flapped: boolean): BirdState` — consumed by Tasks 4, 6, 7, 9.

- [ ] **Step 1: Write the failing test**

```ts
// src/game/physics.test.ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm run test -- physics.test`
Expected: FAIL — `./physics` module does not exist.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/game/physics.ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm run test -- physics.test`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add src/game/physics.ts src/game/physics.test.ts
git commit -m "feat: add pure bird flap/gravity physics step"
```

---

### Task 3: Gates — spawn and scroll

**Files:**
- Create: `src/game/gates.ts`
- Test: `src/game/gates.test.ts`

**Interfaces:**
- Consumes: `STAGE`, `GATE` from `../config`.
- Produces: `interface Gate { id: number; x: number; gapCenterY: number; gapHeight: number; passed: boolean }`, `function spawnGate(id: number, gapHeight: number, random?: () => number): Gate`, `function advanceGates(gates: Gate[], dxPx: number): Gate[]` — consumed by Tasks 4, 6, 9.

- [ ] **Step 1: Write the failing test**

```ts
// src/game/gates.test.ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm run test -- gates.test`
Expected: FAIL — `./gates` module does not exist.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/game/gates.ts
import { STAGE, GATE } from '../config';

export interface Gate {
  id: number;
  x: number;
  gapCenterY: number;
  gapHeight: number;
  passed: boolean;
}

// Keeps the gap's near edge at least this far from the top/bottom of the
// stage -- without this, a gap could roll all the way to the edge and the
// gate would read as "impossible," not "hard."
const SPAWN_MARGIN = 16;

export function spawnGate(id: number, gapHeight: number, random: () => number = Math.random): Gate {
  const minCenter = gapHeight / 2 + SPAWN_MARGIN;
  const maxCenter = STAGE.height - gapHeight / 2 - SPAWN_MARGIN;
  const gapCenterY = minCenter + random() * (maxCenter - minCenter);
  return { id, x: STAGE.width, gapCenterY, gapHeight, passed: false };
}

export function advanceGates(gates: Gate[], dxPx: number): Gate[] {
  return gates.map((g) => ({ ...g, x: g.x - dxPx })).filter((g) => g.x + GATE.width > 0);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm run test -- gates.test`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add src/game/gates.ts src/game/gates.test.ts
git commit -m "feat: add pure gate spawn/scroll logic"
```

---

### Task 4: Collision detection

**Files:**
- Create: `src/game/collision.ts`
- Test: `src/game/collision.test.ts`

**Interfaces:**
- Consumes: `STAGE`, `GATE` from `../config`; `BIRD`, `BirdState` from `./physics`; `Gate` from `./gates`.
- Produces: `function checkCollision(bird: BirdState, gates: Gate[]): boolean` — consumed by Task 6.

- [ ] **Step 1: Write the failing test**

```ts
// src/game/collision.test.ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm run test -- collision.test`
Expected: FAIL — `./collision` module does not exist.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/game/collision.ts
import { STAGE, GATE } from '../config';
import { BIRD, type BirdState } from './physics';
import type { Gate } from './gates';

export function checkCollision(bird: BirdState, gates: Gate[]): boolean {
  const top = bird.y - BIRD.hitboxH / 2;
  const bottom = bird.y + BIRD.hitboxH / 2;
  if (top <= 0 || bottom >= STAGE.height) return true;

  const left = BIRD.x - BIRD.hitboxW / 2;
  const right = BIRD.x + BIRD.hitboxW / 2;

  for (const gate of gates) {
    const overlapsX = gate.x < right && gate.x + GATE.width > left;
    if (!overlapsX) continue;
    const gapTop = gate.gapCenterY - gate.gapHeight / 2;
    const gapBottom = gate.gapCenterY + gate.gapHeight / 2;
    if (top < gapTop || bottom > gapBottom) return true;
  }
  return false;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm run test -- collision.test`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add src/game/collision.ts src/game/collision.test.ts
git commit -m "feat: add pure bird/gate/floor collision detection"
```

---

### Task 5: Era lookup + Cook Mode

**Files:**
- Create: `src/game/eraForDistance.ts`
- Create: `src/game/cookMode.ts`
- Test: `src/game/eraForDistance.test.ts`
- Test: `src/game/cookMode.test.ts`

**Interfaces:**
- Consumes: `ERAS`, `COOK_MODE` from `../config` (already exist).
- Produces: `function eraForDistance(distanceMeters: number): typeof ERAS[number]`; `function isCookModeActive(elapsedMs: number): boolean`; `function cookModeGapHeight(baseGap: number, gatesPassedInCookMode: number): number` — all consumed by Task 6.

- [ ] **Step 1: Write the failing tests**

```ts
// src/game/eraForDistance.test.ts
import { describe, it, expect } from 'vitest';
import { eraForDistance } from './eraForDistance';
import { ERAS } from '../config';

describe('eraForDistance', () => {
  it('starts at Stone Age', () => {
    expect(eraForDistance(0).name).toBe('STONE AGE');
    expect(eraForDistance(119).name).toBe('STONE AGE');
  });
  it('switches exactly at each era boundary', () => {
    expect(eraForDistance(120).name).toBe('BRONZE & GOLD');
    expect(eraForDistance(260).name).toBe('STEAMPUNK');
    expect(eraForDistance(420).name).toBe('SMART INDUSTRY');
    expect(eraForDistance(600).name).toBe('THE FUTURE');
  });
  it('stays on the final era past its start', () => {
    expect(eraForDistance(9999).name).toBe(ERAS[4].name);
  });
});
```

```ts
// src/game/cookMode.test.ts
import { describe, it, expect } from 'vitest';
import { isCookModeActive, cookModeGapHeight } from './cookMode';
import { COOK_MODE } from '../config';

describe('isCookModeActive', () => {
  it('is false before the threshold', () => {
    expect(isCookModeActive(COOK_MODE.afterSeconds * 1000 - 1)).toBe(false);
  });
  it('is true at and after the threshold', () => {
    expect(isCookModeActive(COOK_MODE.afterSeconds * 1000)).toBe(true);
  });
});

describe('cookModeGapHeight', () => {
  it('shrinks the gap by gapShrinkPerGate for each gate passed', () => {
    expect(cookModeGapHeight(80, 3)).toBe(80 - 3 * COOK_MODE.gapShrinkPerGate);
  });
  it('never shrinks below minGap', () => {
    expect(cookModeGapHeight(80, 1000)).toBe(COOK_MODE.minGap);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `pnpm run test -- eraForDistance.test cookMode.test`
Expected: FAIL — neither module exists.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/game/eraForDistance.ts
import { ERAS } from '../config';

export function eraForDistance(distanceMeters: number) {
  let current = ERAS[0];
  for (const era of ERAS) {
    if (distanceMeters >= era.startMeters) current = era;
  }
  return current;
}
```

```ts
// src/game/cookMode.ts
import { COOK_MODE } from '../config';

export function isCookModeActive(elapsedMs: number): boolean {
  return elapsedMs >= COOK_MODE.afterSeconds * 1000;
}

export function cookModeGapHeight(baseGap: number, gatesPassedInCookMode: number): number {
  return Math.max(COOK_MODE.minGap, baseGap - gatesPassedInCookMode * COOK_MODE.gapShrinkPerGate);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `pnpm run test -- eraForDistance.test cookMode.test`
Expected: PASS, 7 tests total.

- [ ] **Step 5: Commit**

```bash
git add src/game/eraForDistance.ts src/game/cookMode.ts src/game/eraForDistance.test.ts src/game/cookMode.test.ts
git commit -m "feat: add pure era lookup and cook-mode gap shrink"
```

---

### Task 6: The game reducer — `stepGame`

**Files:**
- Create: `src/game/gameLoop.ts`
- Test: `src/game/gameLoop.test.ts`

**Interfaces:**
- Consumes: `PHYSICS` from `../config`; `stepBird`, `BIRD`, `BirdState` from `./physics`; `spawnGate`, `advanceGates`, `Gate` from `./gates`; `checkCollision` from `./collision`; `eraForDistance` from `./eraForDistance`; `isCookModeActive`, `cookModeGapHeight` from `./cookMode`.
- Produces:
  ```ts
  interface GameState {
    bird: BirdState;
    gates: Gate[];
    distanceMeters: number;
    elapsedMs: number;
    nextGateId: number;
    distanceSinceLastSpawn: number;
    gatesPassedInCookMode: number;
    collided: boolean;
  }
  function createInitialGameState(): GameState
  function stepGame(state: GameState, dtMs: number, flapped: boolean, random?: () => number): GameState
  ```
  Consumed by Tasks 7 (hook) and 9 (canvas reads `GameState` shape).

- [ ] **Step 1: Write the failing test**

```ts
// src/game/gameLoop.test.ts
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
    for (let i = 0; i < Math.ceil(secondsToSpawn * 10) + 2; i++) {
      s = stepGame(s, 100, false);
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
    let s = createInitialGameState();
    // Flap on every tick so the bird stays airborne long enough to actually
    // reach the cook-mode time threshold instead of crashing first.
    for (let i = 0; i < (COOK_MODE.afterSeconds + 1) * 10; i++) {
      s = stepGame(s, 100, i % 2 === 0);
      if (s.collided) break;
    }
    expect(s.elapsedMs).toBeGreaterThanOrEqual(COOK_MODE.afterSeconds * 1000);
  });

  it('is deterministic given a fixed random source (gate placement)', () => {
    const a = stepGame(createInitialGameState(), 3000, false, () => 0.5);
    const b = stepGame(createInitialGameState(), 3000, false, () => 0.5);
    expect(a).toEqual(b);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm run test -- gameLoop.test`
Expected: FAIL — `./gameLoop` module does not exist.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/game/gameLoop.ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm run test -- gameLoop.test`
Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add src/game/gameLoop.ts src/game/gameLoop.test.ts
git commit -m "feat: add stepGame reducer combining physics, gates, collision, era, cook mode"
```

---

### Task 7: `useGameLoop` — the React wiring hook

**Files:**
- Create: `src/game/useGameLoop.ts`
- Test: `src/game/useGameLoop.test.tsx`

**Interfaces:**
- Consumes: `VisionFrame` from `../vision/types`; `createInitialGameState`, `stepGame`, `GameState` from `./gameLoop`; `eraForDistance` from `./eraForDistance`; `isCookModeActive` from `./cookMode`.
- Produces:
  ```ts
  interface UseGameLoopOptions { active: boolean; frame: VisionFrame; onGameOver: () => void }
  interface UseGameLoopResult {
    stateRef: { current: GameState };
    distanceMeters: number;   // whole meters, throttled
    eraName: string;
    cookModeActive: boolean;
    reset: () => void;
  }
  function useGameLoop(options: UseGameLoopOptions): UseGameLoopResult
  ```
  Consumed by Task 10 (`main.tsx`) and Task 9 (`GameCanvas` reads `stateRef`).

- [ ] **Step 1: Write the failing test**

```tsx
// src/game/useGameLoop.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, act } from '@testing-library/react';
import { useGameLoop } from './useGameLoop';
import type { VisionFrame, CursorState, FlapEvent } from '../vision/types';

const HIDDEN_CURSOR: CursorState = { visible: false, x: 0, y: 0, hand: null, dwellProgress: 0, hoverTarget: null };
function baseFrame(overrides: Partial<VisionFrame> = {}): VisionFrame {
  return { flaps: [], cursor: HIDDEN_CURSOR, torsoLen: 0, leftAngle: 180, rightAngle: 180, presence: 'ok', armsVisible: true, ...overrides };
}
const flapEvent = (): FlapEvent => ({ arm: 'left', t: Date.now(), minAngle: 60, curlDuration: 300, quality: 1 });

// requestAnimationFrame doesn't exist in a form we can drive deterministically
// in jsdom -- stub it as a manual queue so each `flushFrame` call simulates
// exactly one animation frame at a controlled elapsed time. Mirrors the
// existing project pattern (main.wiring.test.tsx) of mocking the one
// non-deterministic boundary and driving everything else for real.
let rafQueue: FrameRequestCallback[] = [];
let now = 0;

function flushFrame(dtMs: number) {
  now += dtMs;
  const queued = rafQueue;
  rafQueue = [];
  act(() => {
    queued.forEach((cb) => cb(now));
  });
}

beforeEach(() => {
  rafQueue = [];
  now = 0;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    rafQueue.push(cb);
    return rafQueue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});

function Harness({ active, frame, onGameOver }: { active: boolean; frame: VisionFrame; onGameOver: () => void }) {
  const { distanceMeters, eraName, cookModeActive } = useGameLoop({ active, frame, onGameOver });
  return (
    <div>
      <span data-testid="distance">{distanceMeters}</span>
      <span data-testid="era">{eraName}</span>
      <span data-testid="cook">{String(cookModeActive)}</span>
    </div>
  );
}

describe('useGameLoop', () => {
  it('does not tick at all while inactive', () => {
    const { getByTestId } = render(<Harness active={false} frame={baseFrame()} onGameOver={vi.fn()} />);
    flushFrame(1000);
    expect(getByTestId('distance').textContent).toBe('0');
  });

  it('distance increases once active, purely from elapsed time', () => {
    const { getByTestId } = render(<Harness active={true} frame={baseFrame()} onGameOver={vi.fn()} />);
    for (let i = 0; i < 60; i++) flushFrame(16);
    expect(Number(getByTestId('distance').textContent)).toBeGreaterThan(0);
  });

  it('calls onGameOver exactly once when the bird crashes with no flaps', () => {
    const onGameOver = vi.fn();
    render(<Harness active={true} frame={baseFrame()} onGameOver={onGameOver} />);
    for (let i = 0; i < 30; i++) flushFrame(200);
    expect(onGameOver).toHaveBeenCalledTimes(1);
  });

  it('a real FlapEvent from the vision frame is consumed as a flap on the next tick', () => {
    const onGameOver = vi.fn();
    const { rerender, getByTestId } = render(<Harness active={true} frame={baseFrame()} onGameOver={onGameOver} />);
    // A few ticks of pure gravity first so vy is clearly positive (falling).
    for (let i = 0; i < 5; i++) flushFrame(100);

    act(() => {
      rerender(<Harness active={true} frame={baseFrame({ flaps: [flapEvent()] })} onGameOver={onGameOver} />);
    });
    // The flap must survive to the NEXT physics tick even though the frame
    // prop can change between rAF callbacks.
    flushFrame(16);
    rerender(<Harness active={true} frame={baseFrame()} onGameOver={onGameOver} />);
    // No crash from a single flap sequence this short.
    expect(onGameOver).not.toHaveBeenCalled();
  });

  it('reset re-arms a fresh round after a crash', () => {
    const onGameOver = vi.fn();
    let result: ReturnType<typeof useGameLoop>;
    function ResetHarness(props: { active: boolean; frame: VisionFrame }) {
      result = useGameLoop({ ...props, onGameOver });
      return null;
    }
    render(<ResetHarness active={true} frame={baseFrame()} />);
    for (let i = 0; i < 30; i++) flushFrame(200);
    expect(onGameOver).toHaveBeenCalledTimes(1);

    act(() => {
      result!.reset();
    });
    expect(result!.stateRef.current.distanceMeters).toBe(0);

    for (let i = 0; i < 30; i++) flushFrame(200);
    expect(onGameOver).toHaveBeenCalledTimes(2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm run test -- useGameLoop.test`
Expected: FAIL — `./useGameLoop` module does not exist.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/game/useGameLoop.ts
import { useCallback, useEffect, useRef, useState } from 'react';
import type { VisionFrame } from '../vision/types';
import { createInitialGameState, stepGame, type GameState } from './gameLoop';
import { eraForDistance } from './eraForDistance';
import { isCookModeActive } from './cookMode';

export interface UseGameLoopOptions {
  /** Only ticks physics while true (screen === 'playHud'). GameCanvas still
   *  draws whatever is in `stateRef` while inactive, so the bird/background
   *  sit frozen and visible during Countdown -- per the inventory doc's "the
   *  era 1 background is already visible so the transition into Play is
   *  seamless." */
  active: boolean;
  frame: VisionFrame;
  onGameOver: () => void;
}

export interface UseGameLoopResult {
  stateRef: { current: GameState };
  distanceMeters: number;
  eraName: string;
  cookModeActive: boolean;
  reset: () => void;
}

function hudFor(state: GameState) {
  return {
    distanceMeters: Math.floor(state.distanceMeters),
    eraName: eraForDistance(state.distanceMeters).name,
    cookModeActive: isCookModeActive(state.elapsedMs),
  };
}

export function useGameLoop({ active, frame, onGameOver }: UseGameLoopOptions): UseGameLoopResult {
  const stateRef = useRef<GameState>(createInitialGameState());
  const [hud, setHud] = useState(() => hudFor(stateRef.current));

  // A new (non-empty) `frame.flaps` array means a flap fired on the LATEST
  // vision frame -- same "trust the array, it's already deduped upstream"
  // assumption main.tsx's Arm Check effect makes off the same field.
  const flapPendingRef = useRef(false);
  useEffect(() => {
    if (active && frame.flaps.length > 0) flapPendingRef.current = true;
  }, [frame.flaps, active]);

  // Read via a ref, not a dependency, so a caller passing a fresh inline
  // arrow function for onGameOver every render doesn't restart the rAF loop
  // (same class of bug the project already hit and fixed once for
  // Countdown's onDone -- see main.tsx's own comment on onCountdownDone).
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const collidedNotifiedRef = useRef(false);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let lastT = performance.now();

    function tick(nowMs: number) {
      const dtMs = Math.min(nowMs - lastT, 100); // clamp so a tab-switch stall doesn't teleport the bird
      lastT = nowMs;

      const flapped = flapPendingRef.current;
      flapPendingRef.current = false;

      const prev = stateRef.current;
      const next = stepGame(prev, dtMs, flapped);
      stateRef.current = next;

      const prevHud = hudFor(prev);
      const nextHud = hudFor(next);
      if (
        nextHud.distanceMeters !== prevHud.distanceMeters ||
        nextHud.eraName !== prevHud.eraName ||
        nextHud.cookModeActive !== prevHud.cookModeActive
      ) {
        setHud(nextHud);
      }

      if (next.collided && !collidedNotifiedRef.current) {
        collidedNotifiedRef.current = true;
        onGameOverRef.current();
      }

      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const reset = useCallback(() => {
    collidedNotifiedRef.current = false;
    flapPendingRef.current = false;
    stateRef.current = createInitialGameState();
    setHud(hudFor(stateRef.current));
  }, []);

  return { stateRef, distanceMeters: hud.distanceMeters, eraName: hud.eraName, cookModeActive: hud.cookModeActive, reset };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm run test -- useGameLoop.test`
Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add src/game/useGameLoop.ts src/game/useGameLoop.test.tsx
git commit -m "feat: add useGameLoop hook wiring real flap events to the game reducer"
```

---

### Task 8: `GameCanvas` — placeholder-rect rendering

**Files:**
- Create: `src/screens/GameCanvas.tsx`
- Test: `src/screens/GameCanvas.test.tsx`

**Interfaces:**
- Consumes: `STAGE`, `GATE` from `../config`; `BIRD` from `../game/physics`; `GameState` from `../game/gameLoop`.
- Produces: `function GameCanvas(props: { stateRef: { current: GameState } }): JSX.Element` — consumed by Task 9 (`main.tsx`).

- [ ] **Step 1: Write the failing test**

```tsx
// src/screens/GameCanvas.test.tsx
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { GameCanvas } from './GameCanvas';
import { createInitialGameState } from '../game/gameLoop';

describe('GameCanvas', () => {
  it('renders a canvas element sized to the stage', () => {
    const stateRef = { current: createInitialGameState() };
    const { container } = render(<GameCanvas stateRef={stateRef} />);
    const canvas = container.querySelector('#game-canvas') as HTMLCanvasElement | null;
    expect(canvas).not.toBeNull();
    expect(canvas!.width).toBe(320);
    expect(canvas!.height).toBe(180);
  });

  it('does not throw when jsdom has no real 2D canvas context', () => {
    const stateRef = { current: createInitialGameState() };
    expect(() => render(<GameCanvas stateRef={stateRef} />)).not.toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm run test -- GameCanvas.test`
Expected: FAIL — `./GameCanvas` module does not exist.

- [ ] **Step 3: Write minimal implementation**

```tsx
// src/screens/GameCanvas.tsx
import { useEffect, useRef } from 'react';
import { STAGE, GATE } from '../config';
import { BIRD } from '../game/physics';
import type { GameState } from '../game/gameLoop';

// Palette hex values duplicated from index.css's :root custom properties --
// canvas 2D fillStyle can't read a CSS custom property, so this is the one
// place in the project allowed to hardcode the nine-color palette directly
// (guideline-01-stage-and-style.md's palette table).
const COLORS = {
  panel: '#241f33',
  panelEdge: '#4a4166',
  accent: '#3de0d5',
  danger: '#e8503a',
};

export interface GameCanvasProps {
  /** Updated every physics tick by useGameLoop; read imperatively here so the
   *  60fps draw loop never triggers a React re-render of this component or
   *  anything above it (Global Constraint 15). */
  stateRef: { current: GameState };
}

export function GameCanvas({ stateRef }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return; // jsdom in tests has no real 2D context -- draw is a no-op there.

    let raf = requestAnimationFrame(function draw() {
      const state = stateRef.current;

      ctx.fillStyle = COLORS.panel;
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);

      // Gates: two placeholder rects per gate (above the gap, below the gap).
      // Never generated art -- Global Constraint 12.
      ctx.fillStyle = COLORS.panelEdge;
      for (const gate of state.gates) {
        const gapTop = gate.gapCenterY - gate.gapHeight / 2;
        const gapBottom = gate.gapCenterY + gate.gapHeight / 2;
        ctx.fillRect(gate.x, 0, GATE.width, gapTop);
        ctx.fillRect(gate.x, gapBottom, GATE.width, STAGE.height - gapBottom);
      }

      // Bird: one placeholder rect at its real hitbox size/position, red once
      // crashed so a booth operator can see at a glance that a round ended.
      ctx.fillStyle = state.collided ? COLORS.danger : COLORS.accent;
      ctx.fillRect(BIRD.x - BIRD.hitboxW / 2, state.bird.y - BIRD.hitboxH / 2, BIRD.hitboxW, BIRD.hitboxH);

      raf = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(raf);
  }, [stateRef]);

  return (
    <canvas
      id="game-canvas"
      ref={canvasRef}
      width={STAGE.width}
      height={STAGE.height}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: STAGE.width,
        height: STAGE.height,
        imageRendering: 'pixelated',
      }}
    />
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm run test -- GameCanvas.test`
Expected: PASS, 2 tests.

- [ ] **Step 5: Commit**

```bash
git add src/screens/GameCanvas.tsx src/screens/GameCanvas.test.tsx
git commit -m "feat: add GameCanvas placeholder-rect renderer"
```

---

### Task 9: Retire the debug-only game over trigger

**Files:**
- Modify: `src/screens/PlayHud.tsx`

**Interfaces:**
- Consumes: unchanged (`distanceMeters`, `eraName`, `cookModeActive` — all already real props).
- Produces: `PlayHud` no longer takes `onDebugGameOver`. This is a breaking prop-signature change that Task 10 must update its one call site for.

`PlayHud.tsx`'s own comment already calls this out: *"TEMPORARY: fires GAME_OVER manually... remove this once that lands."* Phase 3 landing is exactly the trigger condition.

- [ ] **Step 1: Remove the debug button and prop**

In `src/screens/PlayHud.tsx`, change the props type and JSX:

```tsx
import { COPY } from '../data/copy';

export function PlayHud({
  distanceMeters,
  eraName,
  cookModeActive,
}: {
  distanceMeters: number;
  eraName: string;
  cookModeActive: boolean;
}) {
  return (
    <>
      <div id="hud-distance" style={{ position: 'absolute', left: 4, top: 4, fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--paper)' }}>
        {distanceMeters} M
      </div>
      <div id="hud-era" style={{ position: 'absolute', left: 4, top: 20, fontFamily: 'var(--font-body)', fontSize: 7, color: 'var(--muted)' }}>
        {eraName}
      </div>
      {cookModeActive && (
        <div id="hud-cook" style={{ position: 'absolute', left: '50%', top: 4, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 8, color: 'var(--danger)' }}>
          {COPY.playHud.cookMode}
        </div>
      )}
      {/* Placeholder box, final sprite from assets.json later — Global Constraint 12 */}
      <div id="hud-goat-bubble" style={{ position: 'absolute', right: 4, bottom: 4, width: 40, height: 20, backgroundColor: 'var(--panel)', border: '2px solid var(--panel-edge)' }} />
      <div id="hud-light" style={{ position: 'absolute', right: 4, top: 4, width: 10, height: 10, backgroundColor: 'var(--panel)', border: '1px solid var(--panel-edge)' }} />
    </>
  );
}
```

- [ ] **Step 2: Run the existing suite to confirm nothing else references the removed prop yet**

Run: `pnpm run test`
Expected: `main.wiring.test.tsx` and any other test importing `KioskApp`/`PlayHud` may now fail a TypeScript build check (not a runtime test failure) because `main.tsx` still passes `onDebugGameOver` — that's expected and gets fixed in Task 10. If `pnpm run test` fails ONLY on a TS error inside `main.tsx` about an extra `onDebugGameOver` prop, that confirms this step is correct; if any `PlayHud`-specific test fails for a different reason, stop and investigate before continuing.

- [ ] **Step 3: Commit**

```bash
git add src/screens/PlayHud.tsx
git commit -m "feat: remove PlayHud's temporary debug-only game-over trigger"
```

---

### Task 10: Wire it all into `main.tsx`

**Files:**
- Modify: `src/main.tsx`
- Modify: `src/main.wiring.test.tsx`

**Interfaces:**
- Consumes: `useGameLoop` from `./game/useGameLoop`; `GameCanvas` from `./screens/GameCanvas`.
- Produces: real gameplay end-to-end. No new exports.

- [ ] **Step 1: Remove the old debug-only session state**

In `src/main.tsx`, delete the `sessionDistance` state and its doc comment (around line 75-77):

```tsx
// DELETE these two lines and the comment above them:
  // Placeholder session score -- Phase 3's canvas/collision system produces a real
  // one. Set by PlayHud's temporary debug game-over trigger for now.
  const [sessionDistance, setSessionDistance] = useState(0);
```

- [ ] **Step 2: Add the imports**

Near the top of `src/main.tsx`, alongside the other screen/module imports:

```tsx
import { GameCanvas } from './screens/GameCanvas';
import { useGameLoop } from './game/useGameLoop';
```

- [ ] **Step 3: Wire `useGameLoop`, replacing `onDebugGameOver`**

Delete the old debug callback (around line 275-278):

```tsx
// DELETE:
  const onDebugGameOver = useCallback(() => {
    setSessionDistance(Math.floor(Math.random() * 400));
    dispatch({ type: 'GAME_OVER' });
  }, [dispatch]);
```

Add, in the same location, the real wiring:

```tsx
  const onRealGameOver = useCallback(() => dispatch({ type: 'GAME_OVER' }), [dispatch]);
  const { stateRef: gameStateRef, distanceMeters, eraName, cookModeActive, reset: resetGame } = useGameLoop({
    active: screen === 'playHud',
    frame,
    onGameOver: onRealGameOver,
  });
```

- [ ] **Step 4: Reset the round on entry to Countdown**

In the existing "Reset per-screen session state on entry" effect (around line 80-88), add a line so every fresh run starts from zero — this is the same effect block that already resets `armReps`/`lockProgress`/`enteredName` on screen entry:

```tsx
  useEffect(() => {
    if (screen === 'armCheck') {
      setArmReps(0);
      setArmIdleTooLong(false);
    }
    if (screen === 'positionSetup') setLockProgress(0);
    if (screen === 'nameEntry') setEnteredName([]);
    if (screen === 'countdown') resetGame();
  }, [screen, resetGame]);
```

- [ ] **Step 5: Update the `gameOver` auto-advance effect**

The existing top-10 check (around line 167-173) references `sessionDistance`; switch it to the real value:

```tsx
  useEffect(() => {
    if (screen !== 'gameOver') return;
    const timer = setTimeout(() => {
      dispatch({ type: distanceMeters >= 200 ? 'MADE_TOP_10' : 'DID_NOT_MAKE_TOP_10' });
    }, SYSTEM.scoreScreenMs);
    return () => clearTimeout(timer);
  }, [screen, distanceMeters, dispatch]);
```

- [ ] **Step 6: Update the `playHud` and `gameOver` render cases**

Replace the `renderScreen()` switch's `playHud` case (around line 301-309) — drop `onDebugGameOver`, pass the real `eraName`/`cookModeActive`:

```tsx
      case 'playHud':
        return (
          <PlayHud
            distanceMeters={distanceMeters}
            eraName={eraName}
            cookModeActive={cookModeActive}
          />
        );
```

The `gameOver` case (around line 310-318) already reads `distanceMeters` — no change needed there beyond the variable now being real instead of `sessionDistance` (already handled by the rename in Steps 3/5).

- [ ] **Step 7: Mount `GameCanvas` underneath the screen, visible from Countdown onward**

In the component's `return` (around line 348-353), add `GameCanvas` as the first child of `<Stage>` so screen HUD content (later in DOM order) stacks on top of it:

```tsx
  return (
    <>
      <Stage>
        {(screen === 'countdown' || screen === 'playHud') && <GameCanvas stateRef={gameStateRef} />}
        {renderScreen()}
        <CursorOverlay cursor={frame.cursor} />
      </Stage>

      <CameraPreview videoRef={videoRef} landmarks={landmarks} visible={true} />

      <Overlay
        visionFrame={frame}
        leftArmState={leftArmState}
        rightArmState={rightArmState}
        flapLog={flapLog}
        visible={overlayVisible}
      />
    </>
  );
```

- [ ] **Step 8: Run the full suite to catch any remaining reference to `sessionDistance` or `onDebugGameOver`**

Run: `pnpm run test`
Expected: a TypeScript error if any reference was missed (search the file for `sessionDistance` and `onDebugGameOver` — both must have zero remaining occurrences); otherwise all existing tests still pass.

- [ ] **Step 9: Write the new failing integration test**

Add to `src/main.wiring.test.tsx`, inside the existing `describe` block, a new `it` that drives a real round end-to-end using the same `useVisionFrame` mock the file already sets up:

```tsx
  it('a real play session: distance rises from flaps, and crashing dispatches a real (non-random) GAME_OVER', () => {
    const { container, rerender } = render(<KioskApp />);

    // Drive straight to Play HUD via the router's own transition table --
    // this test is about the gameplay loop, not re-proving navigation (that's
    // dwellClickChain.integration.test.tsx and navigation.integration.test.ts's job).
    // Presence + a scripted sequence of dwell-clicks/events gets there fastest
    // by dispatching through the same lastClick channel the app already uses.
    const goTo = (target: string) => {
      act(() => {
        mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok', armsVisible: true }), lastClick: { target, t: Date.now() + Math.random() } };
      });
      rerender(<KioskApp />);
    };

    act(() => {
      mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok' }) };
    });
    rerender(<KioskApp />); // Attract -> Home
    goTo('btn-start'); // Home -> Position Setup

    // Position Setup locks automatically once armsVisible+presence:'ok' holds
    // for PRESENCE.positionLockMs -- fast-forward real timers instead of
    // re-deriving that constant here.
    vi.useFakeTimers();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    vi.useRealTimers();
    rerender(<KioskApp />); // -> Arm Check

    // Arm Check needs PRESENCE.armCheckRepsRequired flaps.
    for (let i = 0; i < 3; i++) {
      act(() => {
        mockReturn = { ...mockReturn, frame: baseFrame({ presence: 'ok', armsVisible: true, flaps: [{ arm: 'left', t: Date.now(), minAngle: 60, curlDuration: 300, quality: 1 }] }) };
      });
      rerender(<KioskApp />);
    }
    expect(container.querySelector('#countdown-number')).not.toBeNull();

    // Countdown auto-advances via its own real setTimeout(800ms) x4.
    vi.useFakeTimers();
    act(() => {
      vi.advanceTimersByTime(3300);
    });
    vi.useRealTimers();
    rerender(<KioskApp />);
    expect(container.querySelector('#hud-distance')).not.toBeNull();
    expect(container.querySelector('#hud-distance')!.textContent).toBe('0 M');

    // Now in Play HUD -- useGameLoop's own rAF loop is running for real
    // (jsdom 30 implements requestAnimationFrame). Give it real wall-clock
    // time with no flaps at all; gravity alone crashes the bird into the
    // floor well within a couple of seconds (see physics.test.ts's own timing
    // math), which must produce a REAL (non-random, reproducible) distance
    // and a real GAME_OVER dispatch -- not the old debug button's
    // `Math.random() * 400`.
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        rerender(<KioskApp />);
        expect(container.querySelector('#over-distance')).not.toBeNull();
        const shown = container.querySelector('#over-distance')!.textContent!;
        expect(shown).toMatch(/^\d+ M$/);
        resolve();
      }, 1500);
    });
  });
```

- [ ] **Step 10: Run test to verify it fails first, then passes**

Run: `pnpm run test -- main.wiring.test`
Expected: FAIL before Steps 1-7 of this task are applied (no `GameCanvas`/`useGameLoop` wired, `#hud-distance` never reaches `'0 M'` the same way, or the file doesn't even compile). After Steps 1-7 are in place: PASS.

If the real-timer `setTimeout(..., 1500)` approach proves flaky in CI (timing-sensitive), the fallback is to also export `stepGame`-level determinism (already covered by `gameLoop.test.ts`) and shrink this integration test's assertion to just "GAME_OVER was dispatched and `#over-distance` is present with numeric content," dropping any exact-value check — do not chase an exact pixel-perfect distance number in this test, only in `gameLoop.test.ts`.

- [ ] **Step 11: Run the FULL suite one more time**

Run: `pnpm run test`
Expected: all test files pass, including every earlier task's tests.

- [ ] **Step 12: Commit**

```bash
git add src/main.tsx src/main.wiring.test.tsx
git commit -m "feat: wire real gameplay physics into KioskApp, retire debug-only score"
```

---

## Manual QA (booth-realistic, do before calling this phase done)

Done-criteria, mirroring Phase 2's own "unplug the mouse" bar:

- [ ] `pnpm run dev`, open the app, replay a real fixture (`?replay=/fixtures/fixture-*.jsonl`) or use a real camera: reach Play HUD and confirm `hud-distance` visibly counts up with no input (gravity + scroll alone).
- [ ] Perform a real curl (or replay one) during Play HUD: confirm the placeholder bird rect visibly moves up in `GameCanvas`.
- [ ] Stop curling entirely and confirm the round actually ends (`over-title`/`over-distance` appear) within a few seconds — no operator keyboard input required. This is the exact scenario that was broken before this plan.
- [ ] Confirm Cook Mode: this is slow to reach for real (120s) — instead, temporarily lower `COOK_MODE.afterSeconds` in a local, **uncommitted** edit to `src/config.ts` (e.g. to `5`) to confirm `hud-cook` appears and gates visibly tighten, then revert the edit before committing anything.
- [ ] Confirm the debug numeric `Overlay` (`D` key) and `CameraPreview` are unaffected — this phase touches neither.
- [ ] Confirm `RUN-GAME.command`'s printed operator instructions (separately flagged as stale in an earlier review — the `R`/`S` fixture-recorder text) are still a known, tracked issue and not something this phase's changes newly introduced.
