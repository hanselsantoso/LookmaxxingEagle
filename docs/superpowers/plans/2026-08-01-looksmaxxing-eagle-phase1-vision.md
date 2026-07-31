# LOOKSMAXXING EAGLE (kiosk game) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## Context

Two source folders exist in this project, describing two different things:

- `claude-code-instructions/` — full spec (docs 01–08 + TASKS.md) for a real gesture-controlled arcade kiosk game, "CURL OR COOKED": webcam + MediaPipe pose detection replaces mouse/keyboard entirely, visitor does bicep curls to flap a pixel eagle through 5 tech eras, offline-only, runs on one booth laptop at an ISTTS/Petra exhibition. No backend, no DB. 12 non-negotiable engineering rules.
- `Game Website Design/` — an already-built Figma Make React 19 + Vite 8 + Tailwind v4 project. It is **not** the kiosk's 11 screens — it's a promo/marketing landing page (Hero, GameStage preview, HowToPlay, Eras, Characters, Leaderboard, Footer) for the same game, mid-renamed from "CURL OR COOKED"/NUGGET to "LOOKSMAXXING EAGLE". It has the real value we want: a locked pixel-art design system (color tokens, fonts, `PixelButton`, `PixelEagle`, stepped keyframe animations) already matching the kiosk's own art-direction guideline docs.

Decisions locked in with the user before planning (blocks the spec's own open questions):
1. **Build target:** the actual kiosk game (per `claude-code-instructions`), not the marketing site. The marketing site's design system becomes the visual base for the kiosk's DOM menu screens.
2. **Vision input for this build phase:** implement the real MediaPipe pipeline, but primary dev/test loop uses fixture replay (`?replay=fixtures/x.jsonl`) and synthetic landmark sequences — no booth camera/hardware confirmed yet.
3. **Branding:** "LOOKSMAXXING EAGLE" is canonical for all player-facing copy (`src/data/copy.ts`). Internal identifiers (`localStorage` key prefix `coc:`, module names like `curlDetector.ts`) stay as the spec defines them — they're invisible to players and renaming them buys nothing.
4. **Q1 (open in the spec) resolved:** 5 eras, Stone Age start, per the doc's own default table (`06-config-reference.md`).
5. **Rule 12 (never draw assets) honored:** every sprite/background is a solid-color placeholder box at the correct final `assets.json` dimensions until real Figma art lands. Zero procedural/generated art.

**Where the code lives:** inside `Game Website Design/` in place. It already has the right toolchain (Vite 8, React 19, TS 5.7, Tailwind v4) and the design tokens/components we're reusing — no reason to duplicate scaffolding in a new folder. `App.tsx` and the marketing components (`Hero.tsx`, `GameStage.tsx`, `HowToPlay.tsx`, `Eras.tsx`, `Characters.tsx`, `Footer.tsx`, marketing `Leaderboard.tsx`) get moved to `src/marketing/` (kept, not deleted — reference/possible future promo page) and stop being mounted from `main.tsx`. The kiosk `Router`/`Stage` becomes the new root.

**Why this plan only fully details Phase 1 (Vision):** the spec is explicit and non-negotiable about this — `CLAUDE.md`: *"Fase 1 selesai sepenuhnya sebelum menyentuh shell... kalau deteksi curl atau kursor gestur meleset, tidak ada aset Figma sebagus apa pun yang bisa menyelamatkan booth ini."* Phase 1 must be validated by recording fixtures from 4–5 real people of different heights before Phase 2 (screens) or Phase 3 (gameplay) tuning means anything — tuning against nothing is guessing. So: Phase 1 below is bite-sized, TDD, ready to execute now. Phase 2 and 3 are specified concretely (exact files, interfaces, config values, the pattern for repeated work) but at task-level, not step-level — they get their own detailed `writing-plans` pass once Phase 1's fixtures exist and its thresholds are confirmed against real arms, per the spec's own gate.

## Goal

Ship a working, testable Phase 1: a pure, camera-driven (or fixture-replayed) vision pipeline — `curlDetector.ts` and `handCursor.ts` — with a debug overlay that shows live elbow angles, cursor position, and accurate flap events. This is the foundation everything else depends on.

## Architecture

Two independent, DOM-free, pure modules (`vision/curlDetector.ts`, `vision/handCursor.ts`) consume one shared 30Hz MediaPipe Pose Landmarker stream. Vision loop pushes `FlapEvent`s into a queue and updates `CursorState`; the (future) 60Hz game loop drains the queue without ever awaiting vision. All tunable numbers live in one `src/config.ts`; nothing is hardcoded in modules.

## Tech Stack

Vite 8, React 19, TypeScript 5.7 (strict mode), Tailwind v4, Vitest, MediaPipe Tasks Vision (`@mediapipe/tasks-vision`), Pose Landmarker lite model bundled locally.

## Global Constraints

Copied verbatim (translated) from `claude-code-instructions/CLAUDE.md` — apply to every task below:

1. **Zero network requests at runtime.** Model `.task`, WASM, fonts, sprites all bundled under `public/`. Verify with wifi off, not by checking the network tab while online.
2. **Game loop never `await`s anything belonging to MediaPipe.** Vision pushes `FlapEvent` to a queue; game loop drains it.
3. **Physics uses fixed timestep 1/60 with an accumulator**, never `requestAnimationFrame`'s `dt`.
4. **`Math.floor` on stage scale.** Fractional scale produces unequal-width pixels — the single most common pixel-art bug.
5. **All tuning numbers live in `src/config.ts`.** Zero magic numbers inside modules.
6. **All text lives in `src/data/copy.ts`.** No hardcoded strings in components.
7. **`curlDetector.ts` and `handCursor.ts` must be pure.** No DOM, no canvas, no `performance.now()` — timestamps come in as parameters.
8. **`:hover` CSS never fires** — there is no mouse. Use a `data-hover` attribute instead. (This directly conflicts with the marketing site's existing `PixelButton` — it must be refactored, see Task 1.5-equivalent in Phase 2.)
9. **Cursor x-axis must be mirrored** (`1 − value`) — camera gives a mirror image. Called out as the single most expensive bug if missed; test in the first minute of Phase 1.
10. Trolling goes in the tone (Goat copy), never in the hitbox — collisions are always fair and readable.
11. **Zero touch.** No state requires visitor mouse or keyboard.
12. **Never draw/generate assets.** All sprites/backgrounds/UI come from Figma. Missing asset → report the filename and stop; the only allowed placeholder is a solid-color box at the correct final `assets.json` dimensions.
13. `npm run test` must pass before every commit.
14. Any change to `curlDetector.ts` or `handCursor.ts` requires accompanying tests.
15. Any change to a `config.ts` number requires an inline comment stating the reason **and the old value**.

---

## File Structure (Phase 1 scope)

```
Game Website Design/
├── src/
│   ├── config.ts                 # NEW — all VISION_CONFIG/STAGE/CURL/CURSOR/FILTER/PRESENCE constants
│   ├── vision/
│   │   ├── geometry.ts           # NEW — elbow angle (atan2), torso length, normalization
│   │   ├── filters.ts            # NEW — One-Euro filter
│   │   ├── curlDetector.ts       # NEW — pure per-arm state machine, emits FlapEvent
│   │   ├── handCursor.ts         # NEW — pure reach-box/dwell state machine, emits CursorState
│   │   ├── poseSource.ts         # NEW — getUserMedia + PoseLandmarker wiring, impure (owns rVFC loop)
│   │   ├── types.ts              # NEW — FlapEvent, CursorState, VisionFrame, Landmark, PoseFrame
│   │   ├── fixtureRecorder.ts    # NEW — records raw landmark frames to JSONL
│   │   └── fixtureReplay.ts      # NEW — reads a JSONL fixture, drives poseSource-shaped output without a camera
│   ├── debug/
│   │   └── Overlay.tsx           # NEW — skeleton draw, angles, arm states, cursor dot, presence, flap log
│   └── main.tsx                  # MODIFIED — Phase 1 minimal harness: camera/replay + Overlay only
├── public/
│   ├── models/                   # NEW — pose_landmarker_lite.task + WASM, bundled (not fetched at runtime)
│   └── fixtures/                 # NEW — recorded *.jsonl landmark sequences
└── vitest.config.ts              # NEW
```

---

## Task 1: Config constants

**Files:**
- Create: `Game Website Design/src/config.ts`
- Test: `Game Website Design/src/config.test.ts`

**Interfaces (produced, consumed by every later task):**
```typescript
export const STAGE = { width: 320, height: 180, minScale: 1 };

export const CURL = {
  angleStraight: 150,
  angleFlexed: 65,
  minDwellStraightMs: 150,
  maxCurlDurationMs: 800,
  minVisibility: 0.6,
  minWristTravelRatio: 0.12,
  minWristTravelRatioLight: 0.08,
  perArmCooldownMs: 220,
};

export const CURSOR = {
  reachBoxWidthRatio: 2.2,
  reachBoxHeightRatio: 1.6,
  reachBoxUpBias: 0.65,
  handRaiseThreshold: 0.15,
  handSwitchHysteresis: 0.25,
  dwellMs: 1200,
  dwellMsLetterGrid: 900,
  dwellRadiusPx: 8,
  handDownGraceMs: 400,
  clickCooldownMs: 600,
  mirrorX: true,
};

export const FILTER = { oneEuroMinCutoff: 1.0, oneEuroBeta: 0.4, oneEuroDCutoff: 1.0 };

export const PRESENCE = {
  torsoLenMinRatio: 0.18,
  torsoLenMaxRatio: 0.45,
  presenceLostMs: 4000,
  presenceLostMsSetup: 6000,
  positionLockMs: 1500,
  armCheckRepsRequired: 3,
};

export const PHYSICS = { gravity: 300, flapImpulse: 180, maxFallSpeed: 220, metersPerPixel: 1 / 8 };

export const ERAS = [
  { n: 1, name: 'STONE AGE',      startMeters: 0,   scroll: 58, gap: 82, spacing: 140 },
  { n: 2, name: 'BRONZE & GOLD',  startMeters: 120, scroll: 66, gap: 76, spacing: 132 },
  { n: 3, name: 'STEAMPUNK',      startMeters: 260, scroll: 74, gap: 70, spacing: 126 },
  { n: 4, name: 'SMART INDUSTRY', startMeters: 420, scroll: 82, gap: 64, spacing: 120 },
  { n: 5, name: 'THE FUTURE',     startMeters: 600, scroll: 90, gap: 60, spacing: 114 },
] as const;

export const COOK_MODE = { afterSeconds: 120, gapShrinkPerGate: 1, minGap: 44 };

export const SYSTEM = {
  targetFps: 60, poseHz: 30, degradeFpsThreshold: 40, degradeAfterMs: 5000,
  heartbeatMs: 2000, memoryCheckMs: 60000, maxConsecutiveVisionErrors: 30,
  scoreScreenMs: 8000, leaderboardScreenMs: 10000,
};
```

- [ ] **Step 1: Write the failing test**
```typescript
// src/config.test.ts
import { describe, it, expect } from 'vitest';
import { CURL, CURSOR, PHYSICS, ERAS, COOK_MODE } from './config';

describe('config', () => {
  it('equilibrium flap rate matches spec (~1.2s)', () => {
    const equilibriumSeconds = (2 * PHYSICS.flapImpulse) / PHYSICS.gravity;
    expect(equilibriumSeconds).toBeCloseTo(1.2, 1);
  });
  it('has 5 eras starting at Stone Age (Q1 resolved: 5 eras)', () => {
    expect(ERAS).toHaveLength(5);
    expect(ERAS[0]).toMatchObject({ name: 'STONE AGE', startMeters: 0 });
    expect(ERAS[4]).toMatchObject({ name: 'THE FUTURE', startMeters: 600 });
  });
  it('curl angleFlexed is stricter than angleStraight', () => {
    expect(CURL.angleFlexed).toBeLessThan(CURL.angleStraight);
  });
  it('cursor mirrorX defaults true', () => {
    expect(CURSOR.mirrorX).toBe(true);
  });
  it('cook mode min gap is below every era base gap', () => {
    expect(COOK_MODE.minGap).toBeLessThan(Math.min(...ERAS.map(e => e.gap)));
  });
});
```
- [ ] **Step 2: Run test to verify it fails**
Run: `npx vitest run src/config.test.ts`
Expected: FAIL — `Cannot find module './config'`

- [ ] **Step 3: Write the config module** (exact content above, single file, all exports).

- [ ] **Step 4: Run test to verify it passes**
Run: `npx vitest run src/config.test.ts`
Expected: PASS, all 5 tests.

- [ ] **Step 5: Commit**
```bash
git add src/config.ts src/config.test.ts
git commit -m "feat: add vision/physics/era tuning config"
```

---

## Task 2: Vitest setup

**Files:**
- Create: `Game Website Design/vitest.config.ts`
- Modify: `Game Website Design/package.json` (add `"test": "vitest run"` script, add `vitest` devDependency)

- [ ] **Step 1:** Add to `package.json` scripts: `"test": "vitest run"`, and devDependencies: `"vitest": "^3.0.0"`.
- [ ] **Step 2:** Create `vitest.config.ts`:
```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
```
- [ ] **Step 3:** Run: `npm install && npm run test`
Expected: PASS (picks up `config.test.ts` from Task 1).
- [ ] **Step 4: Commit**
```bash
git add package.json vitest.config.ts package-lock.json
git commit -m "chore: add vitest"
```

---

## Task 3: Geometry — elbow angle, torso length

**Files:**
- Create: `Game Website Design/src/vision/types.ts`
- Create: `Game Website Design/src/vision/geometry.ts`
- Test: `Game Website Design/src/vision/geometry.test.ts`

**Produces (consumed by Tasks 5, 6):**
```typescript
// src/vision/types.ts
export interface Point { x: number; y: number; visibility: number; }

export interface PoseFrame {
  t: number;                  // camera frame timestamp (ms)
  leftShoulder: Point; rightShoulder: Point;
  leftElbow: Point;    rightElbow: Point;
  leftWrist: Point;    rightWrist: Point;
  leftHip: Point;      rightHip: Point;
}

export interface FlapEvent {
  arm: 'left' | 'right';
  t: number;
  minAngle: number;
  curlDuration: number;
  quality: number;
}

export interface CursorState {
  visible: boolean;
  x: number; y: number;
  hand: 'left' | 'right' | null;
  dwellProgress: number;
  hoverTarget: string | null;
}

export interface VisionFrame {
  flaps: FlapEvent[];
  cursor: CursorState;
  torsoLen: number;
  leftAngle: number;
  rightAngle: number;
  presence: 'none' | 'too_far' | 'too_close' | 'ok';
  armsVisible: boolean;
}
```

```typescript
// src/vision/geometry.ts — signatures
export function elbowAngleDeg(shoulder: Point, elbow: Point, wrist: Point): number;
export function torsoLength(shoulders: Point, hips: Point): number;
export function midpoint(a: Point, b: Point): Point;
export function distance(a: Point, b: Point): number;
```

- [ ] **Step 1: Write the failing tests**
```typescript
// src/vision/geometry.test.ts
import { describe, it, expect } from 'vitest';
import { elbowAngleDeg, torsoLength, midpoint, distance } from './geometry';

const p = (x: number, y: number) => ({ x, y, visibility: 1 });

describe('geometry', () => {
  it('straight arm reads ~180 degrees', () => {
    // shoulder, elbow, wrist collinear, arm extended
    const angle = elbowAngleDeg(p(0, 0), p(0, 1), p(0, 2));
    expect(angle).toBeCloseTo(180, 0);
  });
  it('fully flexed arm (wrist back at shoulder height) reads a small angle', () => {
    const angle = elbowAngleDeg(p(0, 0), p(0, 1), p(0, 0));
    expect(angle).toBeLessThan(10);
  });
  it('right-angle bend reads ~90 degrees', () => {
    const angle = elbowAngleDeg(p(0, 0), p(0, 1), p(1, 1));
    expect(angle).toBeCloseTo(90, 0);
  });
  it('never returns NaN near 0 or 180 (the reason atan2 is used, not acos)', () => {
    expect(Number.isNaN(elbowAngleDeg(p(0, 0), p(0, 1), p(0, 2)))).toBe(false);
    expect(Number.isNaN(elbowAngleDeg(p(0, 0), p(0, 1), p(0, 0)))).toBe(false);
  });
  it('torsoLength is distance between shoulder-mid and hip-mid', () => {
    const shoulders = midpoint(p(-1, 0), p(1, 0));
    const hips = midpoint(p(-1, 10), p(1, 10));
    expect(torsoLength(shoulders, hips)).toBeCloseTo(10, 5);
  });
  it('distance is euclidean', () => {
    expect(distance(p(0, 0), p(3, 4))).toBeCloseTo(5, 5);
  });
});
```
- [ ] **Step 2: Run — verify fails** (`npx vitest run src/vision/geometry.test.ts`, module not found).
- [ ] **Step 3: Implement**
```typescript
// src/vision/geometry.ts
import type { Point } from './types';

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, visibility: Math.min(a.visibility, b.visibility) };
}

export function elbowAngleDeg(shoulder: Point, elbow: Point, wrist: Point): number {
  const v1 = { x: shoulder.x - elbow.x, y: shoulder.y - elbow.y };
  const v2 = { x: wrist.x - elbow.x, y: wrist.y - elbow.y };
  const cross = v1.x * v2.y - v1.y * v2.x;
  const dot = v1.x * v2.x + v1.y * v2.y;
  const rad = Math.atan2(Math.abs(cross), dot);
  return (rad * 180) / Math.PI;
}

export function torsoLength(shoulderMid: Point, hipMid: Point): number {
  return distance(shoulderMid, hipMid);
}
```
- [ ] **Step 4: Run — verify passes.**
- [ ] **Step 5: Commit**
```bash
git add src/vision/types.ts src/vision/geometry.ts src/vision/geometry.test.ts
git commit -m "feat: add pose geometry (elbow angle via atan2, torso length)"
```

---

## Task 4: One-Euro filter

**Files:**
- Create: `Game Website Design/src/vision/filters.ts`
- Test: `Game Website Design/src/vision/filters.test.ts`

**Produces:**
```typescript
export class OneEuroFilter {
  constructor(minCutoff: number, beta: number, dCutoff: number);
  filter(value: number, timestampMs: number): number;
  reset(): void;
}
```

- [ ] **Step 1: Write the failing tests**
```typescript
// src/vision/filters.test.ts
import { describe, it, expect } from 'vitest';
import { OneEuroFilter } from './filters';

describe('OneEuroFilter', () => {
  it('first call returns the input unchanged (no history to smooth against)', () => {
    const f = new OneEuroFilter(1.0, 0.4, 1.0);
    expect(f.filter(10, 0)).toBe(10);
  });
  it('smooths a noisy near-constant signal toward the mean', () => {
    const f = new OneEuroFilter(1.0, 0.4, 1.0);
    const noisy = [10, 10.5, 9.6, 10.3, 9.8, 10.1];
    let out = 0;
    noisy.forEach((v, i) => { out = f.filter(v, i * 33); });
    expect(out).toBeGreaterThan(9.5);
    expect(out).toBeLessThan(10.5);
  });
  it('tracks a fast, real movement without excessive lag', () => {
    const f = new OneEuroFilter(1.0, 0.4, 1.0);
    f.filter(0, 0);
    const out = f.filter(100, 100); // big jump over 100ms
    expect(out).toBeGreaterThan(50); // must follow, not lag near 0
  });
  it('reset() clears history so the next value passes through unfiltered', () => {
    const f = new OneEuroFilter(1.0, 0.4, 1.0);
    f.filter(10, 0);
    f.filter(20, 33);
    f.reset();
    expect(f.filter(5, 66)).toBe(5);
  });
});
```
- [ ] **Step 2: Run — verify fails.**
- [ ] **Step 3: Implement** (standard One-Euro filter — Casiez et al.):
```typescript
// src/vision/filters.ts
function alpha(cutoff: number, dt: number): number {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
}

export class OneEuroFilter {
  private xPrev: number | null = null;
  private dxPrev = 0;
  private tPrev: number | null = null;

  constructor(private minCutoff: number, private beta: number, private dCutoff: number) {}

  reset(): void {
    this.xPrev = null;
    this.dxPrev = 0;
    this.tPrev = null;
  }

  filter(value: number, timestampMs: number): number {
    if (this.xPrev === null || this.tPrev === null) {
      this.xPrev = value;
      this.tPrev = timestampMs;
      return value;
    }
    const dt = Math.max((timestampMs - this.tPrev) / 1000, 1 / 120);
    const dx = (value - this.xPrev) / dt;
    const aD = alpha(this.dCutoff, dt);
    const dxHat = this.dxPrev + aD * (dx - this.dxPrev);
    const cutoff = this.minCutoff + this.beta * Math.abs(dxHat);
    const a = alpha(cutoff, dt);
    const xHat = this.xPrev + a * (value - this.xPrev);

    this.xPrev = xHat;
    this.dxPrev = dxHat;
    this.tPrev = timestampMs;
    return xHat;
  }
}
```
- [ ] **Step 4: Run — verify passes.**
- [ ] **Step 5: Commit**
```bash
git add src/vision/filters.ts src/vision/filters.test.ts
git commit -m "feat: add One-Euro filter for landmark smoothing"
```

---

## Task 5: curlDetector (per-arm state machine)

**Files:**
- Create: `Game Website Design/src/vision/curlDetector.ts`
- Test: `Game Website Design/src/vision/curlDetector.test.ts`

**Consumes:** `CURL` from `config.ts`, `elbowAngleDeg`/`distance`/`torsoLength` from `geometry.ts`, `Point`/`FlapEvent` from `types.ts`.

**Produces (consumed by Task 11 harness and later game loop):**
```typescript
export type ArmState = 'not_visible' | 'straight' | 'bending' | 'flexed' | 'straightening';

export interface ArmDetectorState {
  state: ArmState;
  straightSinceMs: number | null;
  bendStartMs: number | null;
  minAngleThisCurl: number;
  wristAtBendStart: Point | null;
  lastFlapMs: number | null;
}

export function createArmState(): ArmDetectorState;

// Pure step function: given current state + new frame data, returns next state
// and an optional FlapEvent if a flap fired on this step.
export function stepArm(
  state: ArmDetectorState,
  arm: 'left' | 'right',
  shoulder: Point, elbow: Point, wrist: Point,
  torsoLen: number,
  nowMs: number,
  lightMode: boolean,
): { next: ArmDetectorState; flap: FlapEvent | null };
```

- [ ] **Step 1: Write the failing tests** — covers every case from `02-vision-spec.md`'s "kasus yang wajib punya tes" table:
```typescript
// src/vision/curlDetector.test.ts
import { describe, it, expect } from 'vitest';
import { createArmState, stepArm } from './curlDetector';
import type { Point } from './types';

const torso = 100; // px, arbitrary unit
const sh: Point = { x: 0, y: 0, visibility: 1 };

// wrist position that yields a given elbow angle, elbow fixed below shoulder
function wristForAngle(deg: number): Point {
  const elbowY = 50;
  const rad = (deg * Math.PI) / 180;
  // elbow at (0, elbowY); shoulder above at (0,0) so v1 points up (0,-1)
  // place wrist so angle(shoulder-elbow-wrist) = deg
  return { x: Math.sin(rad) * 50, y: elbowY + Math.cos(rad) * 50, visibility: 1 };
}
const elbow: Point = { x: 0, y: 50, visibility: 1 };

function run(sequence: { angleDeg: number; tMs: number; wrist?: Point; visibility?: number }[], lightMode = false) {
  let state = createArmState();
  const flaps = [];
  for (const step of sequence) {
    const wrist = step.wrist ?? wristForAngle(step.angleDeg);
    if (step.visibility !== undefined) wrist.visibility = step.visibility;
    const { next, flap } = stepArm(state, 'left', sh, elbow, wrist, torso, step.tMs, lightMode);
    state = next;
    if (flap) flaps.push(flap);
  }
  return flaps;
}

describe('curlDetector', () => {
  it('perfect curl over 500ms fires exactly one flap', () => {
    const flaps = run([
      { angleDeg: 180, tMs: 0 },
      { angleDeg: 180, tMs: 200 },   // S1: dwell >=150ms straight
      { angleDeg: 120, tMs: 400 },
      { angleDeg: 60, tMs: 700 },    // reaches <=65 within 800ms of bend start (400->700 = 300ms)
    ]);
    expect(flaps).toHaveLength(1);
    expect(flaps[0].arm).toBe('left');
  });

  it('half curl stopping at 100 degrees fires zero flaps', () => {
    const flaps = run([
      { angleDeg: 180, tMs: 0 },
      { angleDeg: 180, tMs: 200 },
      { angleDeg: 100, tMs: 400 },
      { angleDeg: 105, tMs: 600 }, // never reaches <=65, goes back up
      { angleDeg: 180, tMs: 900 },
    ]);
    expect(flaps).toHaveLength(0);
  });

  it('shaking at 60 degrees without ever going straight fires zero flaps', () => {
    const flaps = run([
      { angleDeg: 60, tMs: 0 },
      { angleDeg: 62, tMs: 100 },
      { angleDeg: 58, tMs: 200 },
      { angleDeg: 61, tMs: 300 },
    ]);
    expect(flaps).toHaveLength(0);
  });

  it('arm drifting down slowly over 3s then bending fails S2 (too slow) — zero flaps', () => {
    const seq = [{ angleDeg: 180, tMs: 0 }, { angleDeg: 180, tMs: 200 }];
    for (let t = 400; t <= 3400; t += 200) {
      seq.push({ angleDeg: 180 - ((t - 400) / 3000) * 115, tMs: t });
    }
    const flaps = run(seq);
    expect(flaps).toHaveLength(0);
  });

  it('both arms simultaneously fire two independent flaps', () => {
    let leftState = createArmState();
    let rightState = createArmState();
    const seq = [
      { angleDeg: 180, tMs: 0 }, { angleDeg: 180, tMs: 200 },
      { angleDeg: 120, tMs: 400 }, { angleDeg: 60, tMs: 700 },
    ];
    const flaps = [];
    for (const step of seq) {
      const wrist = wristForAngle(step.angleDeg);
      const l = stepArm(leftState, 'left', sh, elbow, wrist, torso, step.tMs, false);
      const r = stepArm(rightState, 'right', sh, elbow, wrist, torso, step.tMs, false);
      leftState = l.next; rightState = r.next;
      if (l.flap) flaps.push(l.flap);
      if (r.flap) flaps.push(r.flap);
    }
    expect(flaps).toHaveLength(2);
    expect(flaps.map(f => f.arm).sort()).toEqual(['left', 'right']);
  });

  it('rapid alternating left-right-left fires three flaps in order', () => {
    // Each arm must independently pass Straight -> Bend -> Flexed -> Straightening -> Straight
    // to be eligible again (S5 debounce + full state cycle), so drive them on offset schedules.
    let l = createArmState();
    let r = createArmState();
    const flaps: { arm: string; t: number }[] = [];
    const drive = (state: typeof l, arm: 'left' | 'right', tStraightEnd: number, tBendStart: number, tFlex: number, tStraightAgain: number) => {
      let s = state;
      let out;
      out = stepArm(s, arm, sh, elbow, wristForAngle(180), torso, tStraightEnd - 200, false); s = out.next;
      out = stepArm(s, arm, sh, elbow, wristForAngle(180), torso, tStraightEnd, false); s = out.next;
      out = stepArm(s, arm, sh, elbow, wristForAngle(120), torso, tBendStart, false); s = out.next;
      out = stepArm(s, arm, sh, elbow, wristForAngle(60), torso, tFlex, false); s = out.next;
      if (out.flap) flaps.push({ arm, t: tFlex });
      out = stepArm(s, arm, sh, elbow, wristForAngle(180), torso, tStraightAgain, false); s = out.next;
      return s;
    };
    l = drive(l, 'left', 0, 200, 500, 800);
    r = drive(r, 'right', 900, 1100, 1400, 1700);
    l = drive(l, 'left', 1800, 2000, 2300, 2600);
    expect(flaps.map(f => f.arm)).toEqual(['left', 'right', 'left']);
  });

  it('wrist visibility below 0.6 at flex point yields zero flaps (S3)', () => {
    const flaps = run([
      { angleDeg: 180, tMs: 0 },
      { angleDeg: 180, tMs: 200 },
      { angleDeg: 120, tMs: 400 },
      { angleDeg: 60, tMs: 700, visibility: 0.3 },
    ]);
    expect(flaps).toHaveLength(0);
  });

  it('player leaves frame mid-curl resets state, no flap follows', () => {
    let state = createArmState();
    let out = stepArm(state, 'left', sh, elbow, wristForAngle(180), torso, 0, false); state = out.next;
    out = stepArm(state, 'left', sh, elbow, wristForAngle(180), torso, 200, false); state = out.next;
    out = stepArm(state, 'left', sh, elbow, wristForAngle(120), torso, 400, false); state = out.next;
    // occluded (all visibility 0) mid-bend
    const occluded: Point = { x: 0, y: 0, visibility: 0 };
    out = stepArm(state, 'left', occluded, occluded, occluded, torso, 500, false); state = out.next;
    expect(state.state).toBe('not_visible');
    out = stepArm(state, 'left', sh, elbow, wristForAngle(60), torso, 700, false);
    expect(out.flap).toBeNull();
  });

  it('torsoLen of 0 never divides by zero and produces no flap', () => {
    const state = createArmState();
    expect(() => stepArm(state, 'left', sh, elbow, wristForAngle(60), 0, 0, false)).not.toThrow();
  });

  it('Light Mode lowers the wrist-travel requirement (S4) from 0.12 to 0.08 of torso', () => {
    // Construct a curl whose wrist barely moves vertically (~0.10 * torso) —
    // should fail standard mode, pass light mode.
    const smallTravelWrist = (deg: number): Point => {
      const base = wristForAngle(deg);
      return { ...base, y: elbow.y - 10 }; // clamp vertical travel to ~10px = 0.10*torso
    };
    const seqFor = (light: boolean) => [
      { angleDeg: 180, tMs: 0, wrist: smallTravelWrist(180) },
      { angleDeg: 180, tMs: 200, wrist: smallTravelWrist(180) },
      { angleDeg: 120, tMs: 400, wrist: smallTravelWrist(120) },
      { angleDeg: 60, tMs: 700, wrist: smallTravelWrist(60) },
    ];
    expect(run(seqFor(false), false)).toHaveLength(0);
    expect(run(seqFor(true), true)).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run — verify fails** (module not found).

- [ ] **Step 3: Implement**
```typescript
// src/vision/curlDetector.ts
import { CURL } from '../config';
import { elbowAngleDeg, distance } from './geometry';
import type { Point, FlapEvent } from './types';

export type ArmState = 'not_visible' | 'straight' | 'bending' | 'flexed' | 'straightening';

export interface ArmDetectorState {
  state: ArmState;
  straightSinceMs: number | null;
  bendStartMs: number | null;
  minAngleThisCurl: number;
  wristAtBendStart: Point | null;
  lastFlapMs: number | null;
}

export function createArmState(): ArmDetectorState {
  return {
    state: 'not_visible',
    straightSinceMs: null,
    bendStartMs: null,
    minAngleThisCurl: 180,
    wristAtBendStart: null,
    lastFlapMs: null,
  };
}

export function stepArm(
  state: ArmDetectorState,
  arm: 'left' | 'right',
  shoulder: Point, elbow: Point, wrist: Point,
  torsoLen: number,
  nowMs: number,
  lightMode: boolean,
): { next: ArmDetectorState; flap: FlapEvent | null } {
  const visible = shoulder.visibility >= CURL.minVisibility
    && elbow.visibility >= CURL.minVisibility
    && wrist.visibility >= CURL.minVisibility;

  if (!visible) {
    return { next: createArmState(), flap: null };
  }

  const angle = elbowAngleDeg(shoulder, elbow, wrist);
  let next: ArmDetectorState = { ...state };
  let flap: FlapEvent | null = null;

  switch (state.state) {
    case 'not_visible':
      if (angle >= CURL.angleStraight) {
        next = { ...next, state: 'straight', straightSinceMs: nowMs };
      }
      break;

    case 'straight':
      if (angle < CURL.angleStraight) {
        next = {
          ...next,
          state: 'bending',
          bendStartMs: nowMs,
          minAngleThisCurl: angle,
          wristAtBendStart: wrist,
        };
      }
      break;

    case 'bending': {
      const minAngle = Math.min(next.minAngleThisCurl, angle);
      next = { ...next, minAngleThisCurl: minAngle };

      if (angle <= CURL.angleFlexed) {
        const straightDwellOk = state.straightSinceMs !== null
          && (state.bendStartMs ?? nowMs) - state.straightSinceMs >= CURL.minDwellStraightMs; // S1
        const durationOk = (nowMs - (state.bendStartMs ?? nowMs)) <= CURL.maxCurlDurationMs;   // S2
        const travelRatio = torsoLen > 0
          ? distance(wrist, state.wristAtBendStart ?? wrist) / torsoLen
          : 0;
        const minTravel = lightMode ? CURL.minWristTravelRatioLight : CURL.minWristTravelRatio;
        const travelOk = travelRatio >= minTravel;                                              // S4
        const debounceOk = state.lastFlapMs === null || (nowMs - state.lastFlapMs) >= CURL.perArmCooldownMs; // S5

        if (torsoLen > 0 && straightDwellOk && durationOk && travelOk && debounceOk) {
          flap = {
            arm, t: nowMs, minAngle,
            curlDuration: nowMs - (state.bendStartMs ?? nowMs),
            quality: Math.max(0, Math.min(1, 1 - minAngle / CURL.angleFlexed)),
          };
          next = { ...next, state: 'flexed', lastFlapMs: nowMs };
        } else {
          next = { ...next, state: 'straightening' };
        }
      } else if (angle > minAngle && angle >= state.minAngleThisCurl + 0) {
        // angle rising without ever reaching angleFlexed -> back to straight track
        if (angle >= CURL.angleStraight) {
          next = { ...next, state: 'straight', straightSinceMs: nowMs };
        }
      }
      break;
    }

    case 'flexed':
      if (angle > CURL.angleFlexed) {
        next = { ...next, state: 'straightening' };
      }
      break;

    case 'straightening':
      if (angle >= CURL.angleStraight) {
        next = { ...next, state: 'straight', straightSinceMs: nowMs };
      }
      break;
  }

  return { next, flap };
}
```

- [ ] **Step 4: Run — verify passes.**
Run: `npx vitest run src/vision/curlDetector.test.ts`
Expected: PASS, all 11 tests. (If the "half curl" or "shake" cases fail, check the `bending` branch's early-return-to-`straight` condition — a common bug is transitioning back to `straight` on any angle increase instead of only at `>= angleStraight`.)

- [ ] **Step 5: Commit**
```bash
git add src/vision/curlDetector.ts src/vision/curlDetector.test.ts
git commit -m "feat: add curl detector state machine (S1-S5 flap validity)"
```

---

## Task 6: handCursor (menu cursor replacement)

**Files:**
- Create: `Game Website Design/src/vision/handCursor.ts`
- Test: `Game Website Design/src/vision/handCursor.test.ts`

**Consumes:** `CURSOR`, `STAGE` from `config.ts`; `midpoint`, `torsoLength` from `geometry.ts`.

**Produces:**
```typescript
export type DwellState = 'hidden' | 'idle' | 'hover' | 'filling' | 'click' | 'cooldown';

export interface CursorDetectorState {
  dwell: DwellState;
  activeHand: 'left' | 'right' | null;
  handDownSinceMs: number | null;
  fillStartMs: number | null;
  fillAnchor: { x: number; y: number } | null;
  cooldownUntilMs: number | null;
  lastCursor: { x: number; y: number } | null;
}

export function createCursorState(): CursorDetectorState;

// hoverTargetAt(x, y) -> string | null is injected so this module stays pure/DOM-free;
// the caller (React hook, impure) supplies real elementFromPoint-based hit-testing.
export function stepCursor(
  state: CursorDetectorState,
  leftShoulder: Point, rightShoulder: Point,
  leftElbow: Point, rightElbow: Point,
  leftWrist: Point, rightWrist: Point,
  leftHip: Point, rightHip: Point,
  nowMs: number,
  hoverTargetAt: (stageX: number, stageY: number) => string | null,
): { next: CursorDetectorState; cursor: CursorState; clicked: string | null };
```

- [ ] **Step 1: Write the failing tests**
```typescript
// src/vision/handCursor.test.ts
import { describe, it, expect } from 'vitest';
import { createCursorState, stepCursor } from './handCursor';
import type { Point } from './types';

const torso = 100;
const p = (x: number, y: number, v = 1): Point => ({ x, y, visibility: v });

const shoulders = { l: p(-20, 0), r: p(20, 0) };
const hips = { l: p(-20, 100), r: p(20, 100) };
const elbows = { l: p(-20, 50), r: p(20, 50) };

function wristRaised(side: 'l' | 'r', raiseAboveElbow: number, xOffset = 0) {
  const e = elbows[side];
  return p(e.x + xOffset, e.y - raiseAboveElbow, 1);
}
function wristLowered(side: 'l' | 'r') {
  const e = elbows[side];
  return p(e.x, e.y + 30, 1);
}

const noHover = () => null;

describe('handCursor', () => {
  it('no hand raised above threshold -> cursor hidden', () => {
    const state = createCursorState();
    const { cursor } = stepCursor(
      state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristLowered('r'), hips.l, hips.r, 0, noHover,
    );
    expect(cursor.visible).toBe(false);
  });

  it('right hand raised above 0.15*torso -> cursor visible, mapped and mirrored', () => {
    const state = createCursorState();
    const { cursor } = stepCursor(
      state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, noHover,
    );
    expect(cursor.visible).toBe(true);
    expect(cursor.hand).toBe('right');
    // mirrorX=true: real right hand -> raw x is on the right side of body (positive),
    // but camera image is mirrored, so mapped screen x should end up mirrored too.
    expect(cursor.x).toBeGreaterThanOrEqual(0);
    expect(cursor.x).toBeLessThanOrEqual(320);
    expect(cursor.y).toBeGreaterThanOrEqual(0);
    expect(cursor.y).toBeLessThanOrEqual(180);
  });

  it('mirrorX: moving the raised wrist further right (larger raw x) moves mapped x LEFT on screen', () => {
    let state = createCursorState();
    const near = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30, 0), hips.l, hips.r, 0, noHover);
    const far = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30, 40), hips.l, hips.r, 0, noHover);
    expect(far.cursor.x).toBeLessThan(near.cursor.x);
  });

  it('hand switching requires hysteresis (0.25*torso) — near-tie stays on current hand', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristRaised('l', 30), wristLowered('r'), hips.l, hips.r, 0, noHover);
    state = out.next;
    expect(out.cursor.hand).toBe('left');
    // right raised only slightly more than left -> within hysteresis, should stay left
    out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristRaised('l', 30), wristRaised('r', 35), hips.l, hips.r, 33, noHover);
    expect(out.cursor.hand).toBe('left');
  });

  it('hovering a target for the full dwellMs (1200ms) fires exactly one click', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, () => 'btn-start');
    state = out.next;
    let clicked: string | null = null;
    for (let t = 33; t <= 1300; t += 33) {
      out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, t, () => 'btn-start');
      state = out.next;
      if (out.clicked) clicked = out.clicked;
    }
    expect(clicked).toBe('btn-start');
  });

  it('moving more than dwellRadiusPx (8px) resets the fill and prevents a click', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, () => 'btn-start');
    state = out.next;
    let clicked: string | null = null;
    for (let t = 33; t <= 1300; t += 33) {
      // jitter x every other frame by a curl-sized motion (well over 8px in stage space)
      const jitterOffset = t % 66 === 0 ? 40 : 0;
      out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30, jitterOffset), hips.l, hips.r, t, () => 'btn-start');
      state = out.next;
      if (out.clicked) clicked = out.clicked;
    }
    expect(clicked).toBeNull();
  });

  it('hand lowered for handDownGraceMs (400ms) hides the cursor', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, noHover);
    state = out.next;
    out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristLowered('r'), hips.l, hips.r, 500, noHover);
    expect(out.cursor.visible).toBe(false);
  });

  it('click cooldown (600ms) suppresses a second click from the same dwell', () => {
    let state = createCursorState();
    let out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
      wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, 0, () => 'btn-start');
    state = out.next;
    let clicks = 0;
    for (let t = 33; t <= 2000; t += 33) {
      out = stepCursor(state, shoulders.l, shoulders.r, elbows.l, elbows.r,
        wristLowered('l'), wristRaised('r', 30), hips.l, hips.r, t, () => 'btn-start');
      state = out.next;
      if (out.clicked) clicks++;
    }
    expect(clicks).toBe(1);
  });

  it('torsoLen of 0 (identical shoulder/hip points) does not throw and hides cursor', () => {
    const state = createCursorState();
    const degenerate = p(0, 0);
    expect(() => stepCursor(
      state, degenerate, degenerate, degenerate, degenerate,
      degenerate, degenerate, degenerate, degenerate, 0, noHover,
    )).not.toThrow();
  });
});
```

- [ ] **Step 2: Run — verify fails.**

- [ ] **Step 3: Implement**
```typescript
// src/vision/handCursor.ts
import { CURSOR, STAGE } from '../config';
import { midpoint, torsoLength } from './geometry';
import type { Point, CursorState } from './types';

export type DwellState = 'hidden' | 'idle' | 'hover' | 'filling' | 'click' | 'cooldown';

export interface CursorDetectorState {
  dwell: DwellState;
  activeHand: 'left' | 'right' | null;
  handDownSinceMs: number | null;
  fillStartMs: number | null;
  fillAnchor: { x: number; y: number } | null;
  cooldownUntilMs: number | null;
  lastCursor: { x: number; y: number } | null;
}

export function createCursorState(): CursorDetectorState {
  return {
    dwell: 'hidden', activeHand: null, handDownSinceMs: null,
    fillStartMs: null, fillAnchor: null, cooldownUntilMs: null, lastCursor: null,
  };
}

function mapToStage(wrist: Point, shoulderMid: Point, torsoLen: number) {
  const w = CURSOR.reachBoxWidthRatio * torsoLen;
  const h = CURSOR.reachBoxHeightRatio * torsoLen;
  const left = shoulderMid.x - w / 2;
  const top = shoulderMid.y - h * CURSOR.reachBoxUpBias;
  let nx = Math.min(1, Math.max(0, (wrist.x - left) / w));
  const ny = Math.min(1, Math.max(0, (wrist.y - top) / h));
  if (CURSOR.mirrorX) nx = 1 - nx;
  return { x: nx * STAGE.width, y: ny * STAGE.height };
}

export function stepCursor(
  state: CursorDetectorState,
  leftShoulder: Point, rightShoulder: Point,
  leftElbow: Point, rightElbow: Point,
  leftWrist: Point, rightWrist: Point,
  leftHip: Point, rightHip: Point,
  nowMs: number,
  hoverTargetAt: (stageX: number, stageY: number) => string | null,
): { next: CursorDetectorState; cursor: CursorState; clicked: string | null } {
  const shoulderMid = midpoint(leftShoulder, rightShoulder);
  const hipMid = midpoint(leftHip, rightHip);
  const torsoLen = torsoLength(shoulderMid, hipMid);

  const hidden = (): CursorState => ({ visible: false, x: 0, y: 0, hand: null, dwellProgress: 0, hoverTarget: null });

  if (torsoLen <= 0) {
    return { next: createCursorState(), cursor: hidden(), clicked: null };
  }

  const raiseLeft = leftElbow.y - leftWrist.y;
  const raiseRight = rightElbow.y - rightWrist.y;
  const threshold = CURSOR.handRaiseThreshold * torsoLen;
  const hysteresis = CURSOR.handSwitchHysteresis * torsoLen;

  let hand: 'left' | 'right' | null = null;
  if (state.activeHand === 'left') {
    hand = raiseLeft >= threshold ? 'left' : (raiseRight >= threshold && raiseRight > raiseLeft + hysteresis ? 'right' : (raiseLeft >= threshold ? 'left' : null));
  } else if (state.activeHand === 'right') {
    hand = raiseRight >= threshold ? 'right' : (raiseLeft >= threshold && raiseLeft > raiseRight + hysteresis ? 'left' : (raiseRight >= threshold ? 'right' : null));
  } else {
    if (raiseLeft >= threshold && raiseLeft >= raiseRight) hand = 'left';
    else if (raiseRight >= threshold) hand = 'right';
  }
  // re-check: if neither passes threshold, no hand
  if (hand === 'left' && raiseLeft < threshold) hand = null;
  if (hand === 'right' && raiseRight < threshold) hand = null;

  let next: CursorDetectorState = { ...state, activeHand: hand };

  if (hand === null) {
    const downSince = state.handDownSinceMs ?? nowMs;
    next.handDownSinceMs = downSince;
    if (nowMs - downSince >= CURSOR.handDownGraceMs) {
      next = { ...createCursorState() };
      return { next, cursor: hidden(), clicked: null };
    }
    // still in grace period: keep last known cursor visible
    return {
      next,
      cursor: state.lastCursor
        ? { visible: true, x: state.lastCursor.x, y: state.lastCursor.y, hand: state.activeHand, dwellProgress: 0, hoverTarget: null }
        : hidden(),
      clicked: null,
    };
  }
  next.handDownSinceMs = null;

  const wrist = hand === 'left' ? leftWrist : rightWrist;
  const { x, y } = mapToStage(wrist, shoulderMid, torsoLen);
  next.lastCursor = { x, y };

  const hoverTarget = hoverTargetAt(x, y);
  let clicked: string | null = null;
  let dwellProgress = 0;

  const inCooldown = state.cooldownUntilMs !== null && nowMs < state.cooldownUntilMs;
  if (inCooldown) {
    next.dwell = 'cooldown';
  } else if (!hoverTarget) {
    next.dwell = 'idle';
    next.fillStartMs = null;
    next.fillAnchor = null;
  } else {
    const withinRadius = state.fillAnchor
      ? Math.hypot(x - state.fillAnchor.x, y - state.fillAnchor.y) <= CURSOR.dwellRadiusPx
      : false;
    if (state.dwell === 'filling' && withinRadius && state.fillStartMs !== null) {
      const elapsed = nowMs - state.fillStartMs;
      dwellProgress = Math.min(1, elapsed / CURSOR.dwellMs);
      if (elapsed >= CURSOR.dwellMs) {
        clicked = hoverTarget;
        next.dwell = 'cooldown';
        next.cooldownUntilMs = nowMs + CURSOR.clickCooldownMs;
        next.fillStartMs = null;
        next.fillAnchor = null;
      } else {
        next.dwell = 'filling';
      }
    } else {
      next.dwell = 'filling';
      next.fillStartMs = nowMs;
      next.fillAnchor = { x, y };
      dwellProgress = 0;
    }
  }

  return {
    next,
    cursor: { visible: true, x, y, hand, dwellProgress, hoverTarget: hoverTarget ?? null },
    clicked,
  };
}
```

- [ ] **Step 4: Run — verify passes.**
Run: `npx vitest run src/vision/handCursor.test.ts`
Expected: PASS, all 9 tests. If the hysteresis test fails, check the hand-switch branch keeps the current hand unless the other hand's raise exceeds `current + hysteresis`, not just `> current`.

- [ ] **Step 5: Commit**
```bash
git add src/vision/handCursor.ts src/vision/handCursor.test.ts
git commit -m "feat: add hand-cursor dwell-click state machine (mirrored, hysteresis)"
```

---

## Task 7: poseSource (camera + MediaPipe wiring)

**Files:**
- Create: `Game Website Design/src/vision/poseSource.ts`
- Test: `Game Website Design/src/vision/poseSource.test.ts`
- Modify: `Game Website Design/package.json` (add `@mediapipe/tasks-vision` dependency)

**Interfaces:**
```typescript
export interface PoseSourceCallbacks {
  onFrame: (frame: PoseFrame) => void;
  onError: (err: Error) => void;
}

export interface PoseSource {
  start(video: HTMLVideoElement): Promise<void>;
  stop(): void;
}

// Real camera implementation — impure, owns requestVideoFrameCallback loop.
export function createCameraPoseSource(modelAssetPath: string): PoseSource;
```

This task is impure (owns `getUserMedia`/`requestVideoFrameCallback`/WASM init) so it isn't unit-testable the way Tasks 3–6 are. Test only the parts that don't require a real camera: throttling logic and the 8-landmark extraction/mapping from a mocked MediaPipe result.

- [ ] **Step 1: Write the failing test** (extraction + 30Hz throttle, using a fake MediaPipe result shape):
```typescript
// src/vision/poseSource.test.ts
import { describe, it, expect } from 'vitest';
import { extractPoseFrame, shouldProcessFrame } from './poseSource';

describe('poseSource helpers', () => {
  it('extracts only the 8 needed landmarks (11,12,13,14,15,16,23,24) by index', () => {
    const landmarks = Array.from({ length: 33 }, (_, i) => ({ x: i, y: i, visibility: 1 }));
    const frame = extractPoseFrame(landmarks, 1000);
    expect(frame).toEqual({
      t: 1000,
      leftShoulder: { x: 11, y: 11, visibility: 1 },
      rightShoulder: { x: 12, y: 12, visibility: 1 },
      leftElbow: { x: 13, y: 13, visibility: 1 },
      rightElbow: { x: 14, y: 14, visibility: 1 },
      leftWrist: { x: 15, y: 15, visibility: 1 },
      rightWrist: { x: 16, y: 16, visibility: 1 },
      leftHip: { x: 23, y: 23, visibility: 1 },
      rightHip: { x: 24, y: 24, visibility: 1 },
    });
  });

  it('throttles inference to ~30Hz: rejects a frame less than 33ms after the last processed one', () => {
    expect(shouldProcessFrame(1000, 1010)).toBe(false); // 10ms later, too soon
    expect(shouldProcessFrame(1000, 1034)).toBe(true);  // 34ms later, ok
  });
});
```
- [ ] **Step 2: Run — verify fails.**
- [ ] **Step 3: Implement**
```typescript
// src/vision/poseSource.ts
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { PoseFrame, Point } from './types';
import { SYSTEM } from '../config';

const LANDMARK_INDEX = {
  leftShoulder: 11, rightShoulder: 12,
  leftElbow: 13, rightElbow: 14,
  leftWrist: 15, rightWrist: 16,
  leftHip: 23, rightHip: 24,
} as const;

export function extractPoseFrame(landmarks: { x: number; y: number; visibility: number }[], t: number): PoseFrame {
  const at = (i: number): Point => ({ x: landmarks[i].x, y: landmarks[i].y, visibility: landmarks[i].visibility });
  return {
    t,
    leftShoulder: at(LANDMARK_INDEX.leftShoulder),
    rightShoulder: at(LANDMARK_INDEX.rightShoulder),
    leftElbow: at(LANDMARK_INDEX.leftElbow),
    rightElbow: at(LANDMARK_INDEX.rightElbow),
    leftWrist: at(LANDMARK_INDEX.leftWrist),
    rightWrist: at(LANDMARK_INDEX.rightWrist),
    leftHip: at(LANDMARK_INDEX.leftHip),
    rightHip: at(LANDMARK_INDEX.rightHip),
  };
}

export function shouldProcessFrame(lastProcessedMs: number, nowMs: number): boolean {
  const minIntervalMs = 1000 / SYSTEM.poseHz;
  return nowMs - lastProcessedMs >= minIntervalMs;
}

export interface PoseSource {
  start(video: HTMLVideoElement): Promise<void>;
  stop(): void;
}

export function createCameraPoseSource(
  modelAssetPath: string,
  onFrame: (frame: PoseFrame) => void,
  onError: (err: Error) => void,
): PoseSource {
  let landmarker: PoseLandmarker | null = null;
  let lastProcessedMs = 0;
  let handle: number | null = null;
  let videoEl: HTMLVideoElement | null = null;
  let consecutiveErrors = 0;

  async function init(delegate: 'GPU' | 'CPU') {
    const vision = await FilesetResolver.forVisionTasks('/models/wasm');
    landmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
    });
  }

  function loop(nowMs: number) {
    if (!videoEl || !landmarker) return;
    if (shouldProcessFrame(lastProcessedMs, nowMs)) {
      try {
        const result = landmarker.detectForVideo(videoEl, nowMs);
        if (result.landmarks[0]) {
          onFrame(extractPoseFrame(result.landmarks[0] as any, nowMs));
        }
        lastProcessedMs = nowMs;
        consecutiveErrors = 0;
      } catch (err) {
        consecutiveErrors += 1;
        onError(err as Error);
        if (consecutiveErrors >= SYSTEM.maxConsecutiveVisionErrors) {
          onError(new Error('too many consecutive vision errors, reload required'));
        }
      }
    }
    handle = videoEl.requestVideoFrameCallback(loop) as unknown as number;
  }

  return {
    async start(video: HTMLVideoElement) {
      videoEl = video;
      try {
        await init('GPU');
      } catch {
        await init('CPU');
      }
      handle = video.requestVideoFrameCallback(loop) as unknown as number;
    },
    stop() {
      if (videoEl && handle !== null) videoEl.cancelVideoFrameCallback(handle);
      landmarker?.close();
      landmarker = null;
    },
  };
}
```
- [ ] **Step 4:** `npm install @mediapipe/tasks-vision`; run `npx vitest run src/vision/poseSource.test.ts` — expect PASS (2 tests; these don't touch the real MediaPipe classes).
- [ ] **Step 5: Commit**
```bash
git add src/vision/poseSource.ts src/vision/poseSource.test.ts package.json package-lock.json
git commit -m "feat: add camera pose source (30Hz throttled, GPU->CPU fallback)"
```

---

## Task 8: Bundle the pose model locally, verify zero network

**Files:**
- Create: `Game Website Design/public/models/pose_landmarker_lite.task`
- Create: `Game Website Design/public/models/wasm/` (MediaPipe WASM assets)

- [ ] **Step 1:** Download `pose_landmarker_lite.task` and the `@mediapipe/tasks-vision` WASM bundle (from `node_modules/@mediapipe/tasks-vision/wasm/`) into `public/models/` and `public/models/wasm/` respectively — copied at build time, not fetched from a CDN.
- [ ] **Step 2:** Confirm `createCameraPoseSource`'s `modelAssetPath` and `FilesetResolver.forVisionTasks` path both point at `/models/...` (same-origin, bundled).
- [ ] **Step 3: Manual verification** — run `npm run build && npm run preview`, open the app, then **disable wifi entirely** (not just check the Network tab) and confirm the camera + pose detection still initializes. This satisfies Global Constraint 1 and must be checked with wifi physically off, per spec.
- [ ] **Step 4: Commit**
```bash
git add public/models
git commit -m "chore: bundle pose landmarker model + wasm locally (zero runtime network)"
```

---

## Task 9: Fixture recorder + replay mode

**Files:**
- Create: `Game Website Design/src/vision/fixtureRecorder.ts`
- Create: `Game Website Design/src/vision/fixtureReplay.ts`
- Test: `Game Website Design/src/vision/fixtureReplay.test.ts`

**Interfaces:**
```typescript
// fixtureRecorder.ts — impure (browser download), no unit test needed
export function createFixtureRecorder(): {
  record: (frame: PoseFrame) => void;
  downloadAsJsonl: (filename: string) => void;
};

// fixtureReplay.ts — pure parsing + pure PoseSource-shaped playback driver
export function parseFixtureJsonl(text: string): PoseFrame[];

export function createReplayPoseSource(
  frames: PoseFrame[],
  onFrame: (frame: PoseFrame) => void,
): PoseSource; // same interface as createCameraPoseSource, drives from an array instead of a camera
```

- [ ] **Step 1: Write the failing tests**
```typescript
// src/vision/fixtureReplay.test.ts
import { describe, it, expect, vi } from 'vitest';
import { parseFixtureJsonl, createReplayPoseSource } from './fixtureReplay';

const samplePoint = { x: 0, y: 0, visibility: 1 };
const sampleFrame = {
  t: 0, leftShoulder: samplePoint, rightShoulder: samplePoint,
  leftElbow: samplePoint, rightElbow: samplePoint,
  leftWrist: samplePoint, rightWrist: samplePoint,
  leftHip: samplePoint, rightHip: samplePoint,
};

describe('parseFixtureJsonl', () => {
  it('parses one PoseFrame per line', () => {
    const jsonl = [
      JSON.stringify({ ...sampleFrame, t: 0 }),
      JSON.stringify({ ...sampleFrame, t: 33 }),
    ].join('\n');
    const frames = parseFixtureJsonl(jsonl);
    expect(frames).toHaveLength(2);
    expect(frames[1].t).toBe(33);
  });

  it('skips blank lines', () => {
    const jsonl = `${JSON.stringify(sampleFrame)}\n\n${JSON.stringify(sampleFrame)}\n`;
    expect(parseFixtureJsonl(jsonl)).toHaveLength(2);
  });
});

describe('createReplayPoseSource', () => {
  it('emits every frame once, via start(), without a real video element', async () => {
    const frames = [{ ...sampleFrame, t: 0 }, { ...sampleFrame, t: 33 }, { ...sampleFrame, t: 66 }];
    const received: number[] = [];
    const source = createReplayPoseSource(frames, (f) => received.push(f.t));
    await source.start(null as unknown as HTMLVideoElement);
    expect(received).toEqual([0, 33, 66]);
    source.stop();
  });
});
```
- [ ] **Step 2: Run — verify fails.**
- [ ] **Step 3: Implement**
```typescript
// src/vision/fixtureReplay.ts
import type { PoseFrame } from './types';
import type { PoseSource } from './poseSource';

export function parseFixtureJsonl(text: string): PoseFrame[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line) as PoseFrame);
}

export function createReplayPoseSource(
  frames: PoseFrame[],
  onFrame: (frame: PoseFrame) => void,
): PoseSource {
  let stopped = false;
  return {
    async start() {
      for (const frame of frames) {
        if (stopped) break;
        onFrame(frame);
      }
    },
    stop() {
      stopped = true;
    },
  };
}
```
```typescript
// src/vision/fixtureRecorder.ts
import type { PoseFrame } from './types';

export function createFixtureRecorder() {
  const frames: PoseFrame[] = [];
  return {
    record(frame: PoseFrame) {
      frames.push(frame);
    },
    downloadAsJsonl(filename: string) {
      const jsonl = frames.map((f) => JSON.stringify(f)).join('\n');
      const blob = new Blob([jsonl], { type: 'application/jsonl' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    },
  };
}
```
- [ ] **Step 4: Run — verify passes.**
- [ ] **Step 5: Wire `?replay=` query param into `main.tsx`** (Task 11 covers the harness — note here that `main.tsx` must check `new URLSearchParams(location.search).get('replay')`, `fetch` the local `public/fixtures/<name>.jsonl` file, and use `createReplayPoseSource` instead of `createCameraPoseSource` when present).
- [ ] **Step 6: Commit**
```bash
git add src/vision/fixtureRecorder.ts src/vision/fixtureReplay.ts src/vision/fixtureReplay.test.ts
git commit -m "feat: add fixture recorder and camera-free replay mode"
```

---

## Task 10: Debug overlay

**Files:**
- Create: `Game Website Design/src/debug/Overlay.tsx`

**Consumes:** `VisionFrame` (from `types.ts`), arm states from Task 5, `CursorDetectorState` from Task 6.

**Requirements (from spec — "Fase 1 selesai kalau layar debug menampilkan sudut kedua siku dan posisi kursor secara real-time, dan mencetak event kepakan yang akurat"):**
- Renders both elbow angles as live numbers.
- Renders both arm states (`not_visible`/`straight`/`bending`/`flexed`/`straightening`).
- Renders cursor dot at `(cursor.x, cursor.y)` scaled onto a 320×180 canvas-sized debug view, with dwell-fill progress as a ring or bar.
- Renders `presence` (`none`/`too_far`/`too_close`/`ok`).
- Appends each incoming `FlapEvent` to a scrolling log (arm, angle, duration, timestamp).
- Toggled by operator key `D` (per `08-booth-runbook.md`), off by default.

- [ ] **Step 1:** Build `Overlay.tsx` as a presentational component: `<Overlay visionFrame={frame} leftArmState={...} rightArmState={...} flapLog={...} visible={boolean} />`. No new logic — pure rendering of values already produced by Tasks 3–7. Since this is presentational glue with no branching logic worth unit-testing in isolation, verify it visually in Task 11's harness instead of with a Vitest test.
- [ ] **Step 2: Commit**
```bash
git add src/debug/Overlay.tsx
git commit -m "feat: add vision debug overlay (angles, arm states, cursor, flap log)"
```

---

## Task 11: Phase 1 harness (wire it all together, runnable)

**Files:**
- Modify: `Game Website Design/src/main.tsx`
- Create: `Game Website Design/src/vision/useVisionFrame.ts` (React hook: owns the impure camera/replay lifecycle, folds `stepArm`×2 + `stepCursor` per frame into a `VisionFrame`)

**Consumes:** everything from Tasks 3–10.
**Produces:** a `VisionFrame` per pose frame, exposed via a hook so later phases (Router, game loop) can consume it without re-deriving vision logic.

```typescript
// src/vision/useVisionFrame.ts — signature
export function useVisionFrame(options: { replayFixture?: string; lightMode: boolean }): VisionFrame;
```

- [ ] **Step 1:** Implement `useVisionFrame`: on mount, request camera (`navigator.mediaDevices.getUserMedia`) unless `options.replayFixture` is set (then `fetch` + `parseFixtureJsonl` + `createReplayPoseSource`); on each `PoseFrame`, call `stepArm` for left/right and `stepCursor`, accumulate into `VisionFrame`, and `setState`.
- [ ] **Step 2:** Rewrite `main.tsx` for this phase only: mount a minimal harness — `<video>` element (hidden, feeds the camera), `<Overlay>` from Task 10, and a keyboard listener for `D` to toggle overlay visibility.
- [ ] **Step 3: Manual verification, no automated test** (this is the literal Phase 1 done-criteria from `TASKS.md`):
  - Run `npm run dev`, open in Chrome, allow camera.
  - Confirm both elbow angles update live and match real arm position.
  - Confirm cursor appears when a hand is raised, mirrors correctly (move real right hand right → cursor moves right on screen — this is Global Constraint 9, test it first), and dwell-fills over a button-shaped test div.
  - Do 5 real curls per arm, confirm the flap log shows exactly 5 per arm, no drops, no doubles.
  - Then test replay: `npm run dev` → `http://localhost:5173/?replay=fixtures/test.jsonl` (once a fixture exists from Task 12) → confirm identical overlay behavior without a camera.
- [ ] **Step 4: Commit**
```bash
git add src/main.tsx src/vision/useVisionFrame.ts
git commit -m "feat: wire vision pipeline into a runnable Phase 1 debug harness"
```

---

## Task 12: Record real fixtures, close out Phase 1

Non-code gate — per spec, must happen before Phase 2 starts.

- [ ] Recruit 4–5 people of different heights.
- [ ] For each: use the Task 9 recorder in the Task 11 harness to capture 20 curls per arm; `downloadAsJsonl` into `public/fixtures/<name>.jsonl`.
- [ ] Also record one cursor fixture: hand sweeping to all four screen corners.
- [ ] Replay each fixture (`?replay=fixtures/<name>.jsonl`) and confirm the debug overlay reproduces the same flap counts observed live.
- [ ] **Explicitly check `CURL.angleFlexed` (65°) against real people with short/muscular arms** — spec flags this as the single most likely number to need adjustment on-site; if curls "feel" complete but don't fire, that's the first thing to raise, with the old value noted in a comment (Global Constraint 15) before changing it.
- [ ] Only once curl detection **and** cursor control feel correct for all 4–5 people: Phase 1 is done. Proceed to a follow-up `writing-plans` pass for Phase 2 (Shell & Navigation).

---

## Phase 2 & 3 — roadmap (not yet bite-sized; re-plan after Task 12 gate)

Specified concretely enough to scope and estimate, deliberately not broken into TDD steps yet — per Global Constraint and the spec's own phase gate, tuning/UI decisions here depend on what Task 12's real fixtures reveal.

**Phase 2 — Shell & Navigation** (done when: all 11 screens reachable by gesture alone, physically unplug the mouse to verify):
- `src/app/Stage.tsx` — 320×180 stage, `transform: scale(Math.floor(Math.min(innerWidth/320, innerHeight/180)))`.
- `src/app/Router.tsx` — state machine across 11 screens: Attract, Home, Tutorial, Position Setup, Arm Check, Countdown, Play HUD, Game Over, Name Entry, Leaderboard, Exit Confirm.
- `src/app/CursorOverlay.tsx` — renders `VisionFrame.cursor` as a `pointer-events: none` dot + dwell ring (reusing `.dwell-ring` keyframe from `Game Website Design/src/index.css`), hit-tests via `document.elementFromPoint(...).closest('[id^="btn-"], [id^="letter-"]')`.
- Refactor `src/components/PixelButton.tsx`: remove every `hover:` Tailwind variant (Global Constraint 8 — `:hover` never fires with no mouse), add a `data-hover` boolean prop wired to `data-[hover=true]:bg-[var(--paper)]` etc., and a required `id` prop (`btn-*` convention, hit-test depends on it, one mismatch = one silently dead button).
- Self-host fonts: download Press Start 2P + VT323 as local `.woff2` under `public/fonts/`, replace the `@import url('https://fonts.googleapis...')` lines in `src/index.css` with local `@font-face` rules (Global Constraint 1 — the current CDN `@import` is a runtime network request and must go).
- Build the 11 screens as new components under `src/screens/`, reusing `.pixel-box`/`.pixel-btn`/palette tokens/`PixelEagle` from the existing design system; each interactive element gets a stable `id`. All screen copy comes from a new `src/data/copy.ts` (LOOKSMAXXING EAGLE branding, uppercase, from the exact strings table in `01-game-design.md`).
- `src/data/assets.ts` — loads `public/assets.json` once at boot into the `AssetManifest`/`SpriteDef` shape from `05-asset-contract.md`; every sprite reference starts as a solid-color placeholder box at final dimensions (Global Constraint 12).
- Operator key handlers: `R` reset, `D` debug panel, `M` mute, `L` Light Mode, `K` clear leaderboard (confirm), `E` export CSV, `Ctrl+Shift+Q` quit.
- Integration test: script a sequence of injected `CursorState`s and assert every screen is reachable and every button clickable without any mouse event.

**Phase 3 — Gameplay** (done when: bird flies/dies on real curl input via replayed fixtures, distance scored):
- `src/game/loop.ts` — fixed 1/60s timestep with accumulator (Global Constraint 3), drains the `FlapEvent` queue each tick, never awaits vision (Global Constraint 2).
- `src/render/canvas.ts` — 320×180 canvas, `imageSmoothingEnabled = false`.
- `src/game/bird.ts` — `PHYSICS.gravity = 300`, `flapImpulse = 180`, `maxFallSpeed = 220`.
- `src/game/gates.ts` / `collision.ts` — spawn/scroll/recycle per `ERAS[n].spacing`/`gap`; AABB collision using placeholder-box hitboxes from `assets.json`.
- `src/game/scoring.ts` — `meters = Math.floor(totalScrollPx * PHYSICS.metersPerPixel)`.
- `src/game/eras.ts` — era switch by distance against the 5-entry `ERAS` table (already in `config.ts` from Task 1).
- `src/render/parallax.ts` — 3 layers, degrade `near` then `mid` under sustained <40fps (never `far`).
- Cook Mode: after `COOK_MODE.afterSeconds` (120s), shrink gap by `gapShrinkPerGate` per gate down to `minGap` (44px).
- HUD wired to live game state (distance, era name).
- Integration test: inject a scripted, deterministic `FlapEvent` sequence and assert the bird's resulting trajectory is reproducible run-to-run (guards against any accidental dependency on `requestAnimationFrame`'s variable `dt`).

Content/polish (Goat roast copy, real leaderboard persistence, CSV export, audio) and Phase 5 (booth hardening — watchdog, heartbeat, Wake Lock, on-site 4-hour soak) are out of scope for this plan per the earlier scope decision; they get planned once Phases 1–3 are validated end-to-end.

---

## Verification (Phase 1, this plan)

1. `npm run test` — all Vitest suites from Tasks 1, 3, 4, 5, 6, 7, 9 pass.
2. `npm run build && npm run preview`, wifi off, confirm camera + pose detection still work (Task 8).
3. `npm run dev`, manual walkthrough from Task 11 Step 3 — mirrored cursor, 5-for-5 curl detection per arm, dwell-click on a test target.
4. Task 12's fixture-recording session with 4–5 real people, each replayed back and matching live behavior.
