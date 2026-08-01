# LOOKSMAXXING EAGLE — Phase 4C (Sprite & Animation Pipeline) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the pipeline that turns the artwork inventory into what the player sees — a manifest describing every sprite, a loader, a pure frame-stepper, and a canvas renderer that draws sprites when they exist and keeps today's solid placeholder rectangles when they do not — so that dropping the exported PNGs into `public/` is the *only* remaining step, with no code change.

**Architecture:** Three layers, mirroring the pure-core pattern the codebase already uses. `src/game/animation.ts` is pure frame arithmetic (elapsed ms → frame index), unit-tested with no browser. `src/game/spriteLoader.ts` performs the one impure act — decoding images — behind a registry keyed by the manifest, resolving `PLACEHOLDER` entries to `null` rather than attempting a load. `src/screens/GameCanvas.tsx` asks the registry for a sprite and draws it, falling back to the exact rectangles it draws today when the answer is `null`.

**Tech Stack:** Unchanged — Vite 8, React 19, TypeScript 5.7 strict, Vitest, pnpm. Canvas 2D only. No new dependencies, no sprite-sheet library.

## Context

`public/assets.json` today describes exactly one sprite (`goat`) with three animations, every one of them `"file": "PLACEHOLDER"`, plus empty `accessories` and a bare `eras` list. `src/data/assets.ts` already ships the manifest types and an `isPlaceholder(file)` helper whose doc comment states the intent: *"marks an entry as not-yet-delivered by Figma, so callers know to render a solid-color placeholder box instead of trying (and failing) to load an image."* That helper is currently called by nothing.

`GameCanvas.tsx` (Phase 3) draws the bird as one `--accent` rectangle and each gate as two `--panel-edge` rectangles. It works and is under test. **This plan does not replace that code — it makes it the fallback branch**, so the game stays playable and visually identical for as long as the artwork is outstanding.

**The artwork itself is blocked on Figma PNG exports and this plan does not unblock it.** What it removes is the *code* dependency: after this lands, art arrives by writing filenames into `assets.json` and copying PNGs into `public/sprites/`. That is why the plan is worth executing before the art exists.

### Audio is deliberately excluded

`main.tsx` stubs the `M` key with "Mute — Phase 4 audio", which is the only mention of sound anywhere in the repo. A search of all four guideline documents found **no audio specification at all** — no cue list, no format, no mixing or volume rules, no files. Inventing a sound design would be inventing product, not implementing it. Audio therefore stays out of this plan; see "Open question for the human" at the end.

## Verified Facts (from `guideline-04-inventory.md`)

The artwork inventory is complete and precise, which is what makes this plan buildable now. Copy these values verbatim; do not round or re-derive them.

**Nugget — 32×32 canvas, anchor at centre, hitbox 10×8** (the hitbox already lives in `src/game/physics.ts` as `BIRD` and must not be duplicated):

| Animation | Frames | ms/frame | Loop |
| --- | --- | --- | --- |
| `idle` | 2 | 400 | yes |
| `glide` | 2 | 500 | yes |
| `flap` | 4 | 60 | **no** |
| `fall` | 2 | 200 | yes |
| `cooked` | 4 | 120 | **no** |

> *"`flap` is the most important animation in the game. It must read clearly in 240ms — if the player cannot see the wings move, they will not believe the system is reading their body."* 4 frames × 60ms = exactly 240ms.

**The Goat — 32×32:** `idle` 2f/600ms · `talk` 4f/150ms · `smug` 2f/400ms.

**Accessories — 32×32, same anchor as Nugget:** `sweatband` (era 1, 2f) · `shades` (era 2, 1f) · `goggles` (era 3, 2f) · `visor` (era 4, 2f) · `aura` (era 5, 4f).

**Eras — background 320×180 in 3 layers; gates 24px wide.** Gate pieces per era: `shaft` 24×16 (tiles vertically), `cap_top` 24×12, `cap_bottom` 24×12. Era names and start distances already exist in `config.ts`'s `ERAS` and must be read from there, never restated.

**Effects:** `flap_dust` 16×16 5f · `gate_pass` 24×24 4f · `era_burst` 64×64 8f · `cooked_poof` 32×32 6f · `cook_mode_flame` 320×24 4f · `dwell_ring` 20×20 12f · `cursor` 11×11 2f.

**Two rules that override any artistic decision:**
1. Gate contrast against the background must be at least **4.5:1**.
2. The middle third of every background (**y 60–120**) stays visually quiet — that is the flight corridor.

## Global Constraints

1. **No external network requests at runtime.** Same-origin static assets are how the app already loads `assets.json` and vision fixtures; that stays. Nothing may be fetched from another origin, and no CDN.
2. All tuning numbers in `src/config.ts`; all animation timings in `assets.json`. No magic numbers in renderer code.
3. **Never draw or generate art.** This plan builds the pipeline that *consumes* artwork. Placeholder geometry stays solid palette rectangles. If a task seems to require inventing a sprite, stop and report.
4. **A missing, corrupt, or slow asset must never break the game.** Every draw path falls back to the Phase 3 rectangle. A booth machine cannot show a broken-image icon to the public.
5. Animations **step**, never interpolate (`guideline-01`). Frame arithmetic is integer; there is no tweening between frames.
6. `image-rendering: pixelated` on every drawn image; canvas smoothing (`imageSmoothingEnabled`) must be **off**.
7. Only the nine palette colours. The canvas may hardcode their hex values — `GameCanvas.tsx` already documents why (canvas `fillStyle` cannot read a CSS custom property).
8. **The 60Hz draw loop must not trigger React re-renders.** `GameCanvas` reads game state through a ref; the sprite registry must be reachable the same way.
9. Ids and existing behaviour unchanged. Phase 4A's conformance test and Phase 3's physics tests must stay green.
10. `pnpm run test`, `npx tsc --noEmit -p tsconfig.json`, and `pnpm run build` must all pass clean before every commit.

---

## File Structure

```
public/
├── assets.json                  # MODIFIED — full inventory, every file still PLACEHOLDER
└── sprites/                     # NEW (empty) — where the exported PNGs will land
src/
├── data/
│   ├── assets.ts                # MODIFIED — types for accessories/eras/effects; keep isPlaceholder
│   └── assets.test.ts           # MODIFIED — manifest matches the inventory exactly
├── game/
│   ├── animation.ts             # NEW — pure frame-index arithmetic
│   ├── animation.test.ts        # NEW
│   ├── spriteRegistry.ts        # NEW — image decode + lookup, PLACEHOLDER-aware
│   ├── spriteRegistry.test.ts   # NEW
│   ├── birdAnimation.ts         # NEW — pure GameState -> which Nugget animation
│   └── birdAnimation.test.ts    # NEW
├── screens/
│   ├── GameCanvas.tsx           # MODIFIED — draw sprite, else the existing rectangle
│   └── GameCanvas.test.tsx      # MODIFIED
└── main.tsx                     # MODIFIED — load the registry once, pass it down
```

---

### Task 1: Expand the manifest to the full inventory

**Files:**
- Modify: `public/assets.json`
- Modify: `src/data/assets.ts`
- Modify: `src/data/assets.test.ts`
- Create: `public/sprites/.gitkeep`

**Interfaces:**
- Produces: the extended `AssetManifest` type plus `SPRITE_DIR = '/sprites/'`. Consumed by Tasks 2–5.

Every `file` stays `"PLACEHOLDER"`. This task writes down *what art is owed*, in the shape the loader will read, so the art drop is a data edit.

- [ ] **Step 1: Write the failing test**

Extend `src/data/assets.test.ts`. This test is the contract between the plan and the artist — it fails if the manifest and the inventory doc ever disagree:

```ts
import { describe, it, expect } from 'vitest';
import manifest from '../../public/assets.json';
import { isPlaceholder } from './assets';
import { ERAS } from '../config';

describe('asset manifest matches guideline-04-inventory.md', () => {
  it('declares the stage size and gate width', () => {
    expect(manifest.virtualSize).toEqual([320, 180]);
    expect(manifest.gateWidth).toBe(24);
  });

  it("has all five of Nugget's animations with the documented frames and timing", () => {
    const n = manifest.sprites.nugget;
    expect(n.frameSize).toEqual([32, 32]);
    expect(n.anchor).toEqual([16, 16]);
    expect(n.hitbox).toEqual([10, 8]);
    expect(n.animations.idle).toMatchObject({ frames: 2, ms: 400, loop: true });
    expect(n.animations.glide).toMatchObject({ frames: 2, ms: 500, loop: true });
    expect(n.animations.flap).toMatchObject({ frames: 4, ms: 60, loop: false });
    expect(n.animations.fall).toMatchObject({ frames: 2, ms: 200, loop: true });
    expect(n.animations.cooked).toMatchObject({ frames: 4, ms: 120, loop: false });
  });

  it('flap reads in exactly 240ms -- the inventory calls this the most important animation', () => {
    const flap = manifest.sprites.nugget.animations.flap;
    expect(flap.frames * flap.ms).toBe(240);
  });

  it("has the Goat's three animations", () => {
    const g = manifest.sprites.goat;
    expect(g.animations.idle).toMatchObject({ frames: 2, ms: 600 });
    expect(g.animations.talk).toMatchObject({ frames: 4, ms: 150 });
    expect(g.animations.smug).toMatchObject({ frames: 2, ms: 400 });
  });

  it('has one accessory per era, each mapped to its era number', () => {
    const acc = manifest.accessories;
    expect(Object.keys(acc).sort()).toEqual(['aura', 'goggles', 'shades', 'sweatband', 'visor']);
    expect(acc.sweatband).toMatchObject({ era: 1, frames: 2 });
    expect(acc.shades).toMatchObject({ era: 2, frames: 1 });
    expect(acc.goggles).toMatchObject({ era: 3, frames: 2 });
    expect(acc.visor).toMatchObject({ era: 4, frames: 2 });
    expect(acc.aura).toMatchObject({ era: 5, frames: 4 });
  });

  it('era art lines up with config.ts ERAS -- one source of truth for names and distances', () => {
    expect(manifest.eras).toHaveLength(ERAS.length);
    manifest.eras.forEach((era, i) => {
      expect(era.name).toBe(ERAS[i].name);
      expect(era.startMeters).toBe(ERAS[i].startMeters);
      expect(era.layers).toHaveLength(3);
      expect(era.gate.shaft.size).toEqual([24, 16]);
      expect(era.gate.capTop.size).toEqual([24, 12]);
      expect(era.gate.capBottom.size).toEqual([24, 12]);
    });
  });

  it('has all seven effects at the documented sizes', () => {
    const fx = manifest.effects;
    expect(fx.flap_dust).toMatchObject({ frameSize: [16, 16], frames: 5 });
    expect(fx.gate_pass).toMatchObject({ frameSize: [24, 24], frames: 4 });
    expect(fx.era_burst).toMatchObject({ frameSize: [64, 64], frames: 8 });
    expect(fx.cooked_poof).toMatchObject({ frameSize: [32, 32], frames: 6 });
    expect(fx.cook_mode_flame).toMatchObject({ frameSize: [320, 24], frames: 4 });
    expect(fx.dwell_ring).toMatchObject({ frameSize: [20, 20], frames: 12 });
    expect(fx.cursor).toMatchObject({ frameSize: [11, 11], frames: 2 });
  });

  it('every file is still PLACEHOLDER -- art has not been delivered yet', () => {
    // When the PNGs land this test is the one to update, deliberately: it
    // forces a conscious decision rather than a silent half-migration.
    const files: string[] = [];
    const walk = (node: unknown): void => {
      if (typeof node !== 'object' || node === null) return;
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (k === 'file' && typeof v === 'string') files.push(v);
        else walk(v);
      }
    };
    walk(manifest);
    expect(files.length).toBeGreaterThan(20);
    expect(files.every(isPlaceholder)).toBe(true);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm run test -- assets.test`
Expected: FAIL — `nugget`, `accessories`, `effects`, and the era `layers`/`gate` structures do not exist yet.

- [ ] **Step 3: Rewrite `public/assets.json`**

Write the full inventory. Every `file` is `"PLACEHOLDER"`. Era names and `startMeters` must match `config.ts`'s `ERAS` exactly (`STONE AGE` 0, `BRONZE & GOLD` 120, `STEAMPUNK` 260, `SMART INDUSTRY` 420, `THE FUTURE` 600). Structure:

```json
{
  "virtualSize": [320, 180],
  "gateWidth": 24,
  "sprites": {
    "nugget": {
      "frameSize": [32, 32], "anchor": [16, 16], "hitbox": [10, 8],
      "animations": {
        "idle":   { "file": "PLACEHOLDER", "frames": 2, "ms": 400, "loop": true },
        "glide":  { "file": "PLACEHOLDER", "frames": 2, "ms": 500, "loop": true },
        "flap":   { "file": "PLACEHOLDER", "frames": 4, "ms": 60,  "loop": false },
        "fall":   { "file": "PLACEHOLDER", "frames": 2, "ms": 200, "loop": true },
        "cooked": { "file": "PLACEHOLDER", "frames": 4, "ms": 120, "loop": false }
      }
    },
    "goat": {
      "frameSize": [32, 32], "anchor": [16, 16],
      "animations": {
        "idle": { "file": "PLACEHOLDER", "frames": 2, "ms": 600, "loop": true },
        "talk": { "file": "PLACEHOLDER", "frames": 4, "ms": 150, "loop": true },
        "smug": { "file": "PLACEHOLDER", "frames": 2, "ms": 400, "loop": true }
      }
    }
  },
  "accessories": {
    "sweatband": { "file": "PLACEHOLDER", "frameSize": [32, 32], "frames": 2, "ms": 400, "era": 1 },
    "shades":    { "file": "PLACEHOLDER", "frameSize": [32, 32], "frames": 1, "ms": 0,   "era": 2 },
    "goggles":   { "file": "PLACEHOLDER", "frameSize": [32, 32], "frames": 2, "ms": 400, "era": 3 },
    "visor":     { "file": "PLACEHOLDER", "frameSize": [32, 32], "frames": 2, "ms": 400, "era": 4 },
    "aura":      { "file": "PLACEHOLDER", "frameSize": [32, 32], "frames": 4, "ms": 120, "era": 5 }
  },
  "eras": [
    {
      "name": "STONE AGE", "startMeters": 0,
      "layers": [
        { "file": "PLACEHOLDER", "size": [320, 180], "parallax": 0.25 },
        { "file": "PLACEHOLDER", "size": [320, 180], "parallax": 0.5 },
        { "file": "PLACEHOLDER", "size": [320, 180], "parallax": 1 }
      ],
      "gate": {
        "shaft":     { "file": "PLACEHOLDER", "size": [24, 16] },
        "capTop":    { "file": "PLACEHOLDER", "size": [24, 12] },
        "capBottom": { "file": "PLACEHOLDER", "size": [24, 12] }
      }
    }
    // ... the same block for BRONZE & GOLD 120, STEAMPUNK 260,
    //     SMART INDUSTRY 420, THE FUTURE 600
  ],
  "effects": {
    "flap_dust":       { "file": "PLACEHOLDER", "frameSize": [16, 16],  "frames": 5,  "ms": 40 },
    "gate_pass":       { "file": "PLACEHOLDER", "frameSize": [24, 24],  "frames": 4,  "ms": 50 },
    "era_burst":       { "file": "PLACEHOLDER", "frameSize": [64, 64],  "frames": 8,  "ms": 60 },
    "cooked_poof":     { "file": "PLACEHOLDER", "frameSize": [32, 32],  "frames": 6,  "ms": 60 },
    "cook_mode_flame": { "file": "PLACEHOLDER", "frameSize": [320, 24], "frames": 4,  "ms": 100 },
    "dwell_ring":      { "file": "PLACEHOLDER", "frameSize": [20, 20],  "frames": 12, "ms": 100 },
    "cursor":          { "file": "PLACEHOLDER", "frameSize": [11, 11],  "frames": 2,  "ms": 200 }
  }
}
```

The `parallax` values and effect `ms` values are **not** in the inventory doc — they are this plan's choices, needed to make the data well-formed. Mark them with a comment in `assets.ts` as tunable, and mention them in your report so they can be reviewed as decisions rather than assumed to be spec.

`dwell_ring` at 12 frames × 100ms = 1200ms matches `CURSOR.dwellMs` exactly; that alignment is intentional, not coincidence.

- [ ] **Step 4: Extend the types in `src/data/assets.ts`**

Add `AccessoryDef` (with `era`), `EraLayerDef`, `GatePieceDef`, `EraDef` (with `layers` and `gate`), and `EffectDef`; extend `AssetManifest` with `effects`. Add `hitbox` to `SpriteDef` as `[number, number]`. Keep `isPlaceholder` exactly as it is. Add:

```ts
/** Where exported PNGs live. Kept next to the manifest types so the loader and
 *  the art drop agree on one directory. */
export const SPRITE_DIR = '/sprites/';
```

- [ ] **Step 5: Create the directory**

```bash
mkdir -p public/sprites && touch public/sprites/.gitkeep
```

- [ ] **Step 6: Verify and commit**

Run: `pnpm run test -- assets.test` (pass), `pnpm run test` (all green), `npx tsc --noEmit -p tsconfig.json` (clean).

```bash
git add public/assets.json public/sprites/.gitkeep src/data/assets.ts src/data/assets.test.ts
git commit -m "feat: expand the asset manifest to the full artwork inventory"
```

---

### Task 2: Pure frame arithmetic

**Files:**
- Create: `src/game/animation.ts`
- Test: `src/game/animation.test.ts`

**Interfaces:**
- Consumes: `AnimationDef` from `../data/assets`.
- Produces: `function frameIndex(def: { frames: number; ms: number; loop: boolean }, elapsedMs: number): number` and `function isFinished(def, elapsedMs): boolean`. Consumed by Tasks 4 and 5.

- [ ] **Step 1: Write the failing test**

```ts
// src/game/animation.test.ts
import { describe, it, expect } from 'vitest';
import { frameIndex, isFinished } from './animation';

const loopA = { frames: 2, ms: 400, loop: true };    // Nugget idle
const flap = { frames: 4, ms: 60, loop: false };      // Nugget flap, 240ms total
const still = { frames: 1, ms: 0, loop: false };      // shades -- single frame

describe('frameIndex', () => {
  it('starts on frame 0', () => {
    expect(frameIndex(loopA, 0)).toBe(0);
  });
  it('advances one frame per ms budget', () => {
    expect(frameIndex(loopA, 399)).toBe(0);
    expect(frameIndex(loopA, 400)).toBe(1);
  });
  it('wraps a looping animation', () => {
    expect(frameIndex(loopA, 800)).toBe(0);
    expect(frameIndex(loopA, 1200)).toBe(1);
  });
  it('holds the last frame of a one-shot animation instead of wrapping', () => {
    expect(frameIndex(flap, 180)).toBe(3);
    expect(frameIndex(flap, 240)).toBe(3);
    expect(frameIndex(flap, 100000)).toBe(3);
  });
  it('walks flap through all four frames inside its 240ms budget', () => {
    expect([0, 60, 120, 180].map((t) => frameIndex(flap, t))).toEqual([0, 1, 2, 3]);
  });
  it('never divides by zero on a single-frame animation', () => {
    expect(frameIndex(still, 0)).toBe(0);
    expect(frameIndex(still, 99999)).toBe(0);
  });
  it('clamps negative elapsed time to frame 0 rather than returning a negative index', () => {
    expect(frameIndex(loopA, -50)).toBe(0);
  });
  it('returns an integer -- frames never interpolate (guideline-01)', () => {
    for (const t of [0, 33, 150, 470, 999]) {
      expect(Number.isInteger(frameIndex(loopA, t))).toBe(true);
    }
  });
});

describe('isFinished', () => {
  it('is never true for a looping animation', () => {
    expect(isFinished(loopA, 100000)).toBe(false);
  });
  it('is true once a one-shot has played its full length', () => {
    expect(isFinished(flap, 239)).toBe(false);
    expect(isFinished(flap, 240)).toBe(true);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm run test -- animation.test` — FAIL, module missing.

- [ ] **Step 3: Implement**

```ts
// src/game/animation.ts
//
// Pure frame arithmetic -- the same shape as the vision layer's step
// functions. guideline-01: animations step, never interpolate, so every
// result here is an integer index into a sprite sheet.

export interface FrameTiming {
  frames: number;
  ms: number;
  loop: boolean;
}

export function frameIndex(def: FrameTiming, elapsedMs: number): number {
  // A single-frame animation (shades) has ms: 0 -- guard before dividing.
  if (def.frames <= 1 || def.ms <= 0) return 0;
  const raw = Math.floor(Math.max(0, elapsedMs) / def.ms);
  return def.loop ? raw % def.frames : Math.min(raw, def.frames - 1);
}

export function isFinished(def: FrameTiming, elapsedMs: number): boolean {
  if (def.loop) return false;
  if (def.frames <= 1 || def.ms <= 0) return true;
  return elapsedMs >= def.frames * def.ms;
}
```

- [ ] **Step 4: Verify and commit**

Run: `pnpm run test -- animation.test` (pass), `pnpm run test`, `npx tsc --noEmit -p tsconfig.json`.

```bash
git add src/game/animation.ts src/game/animation.test.ts
git commit -m "feat: add pure sprite frame-index arithmetic"
```

---

### Task 3: The sprite registry

**Files:**
- Create: `src/game/spriteRegistry.ts`
- Test: `src/game/spriteRegistry.test.ts`

**Interfaces:**
- Consumes: `AssetManifest`, `isPlaceholder`, `SPRITE_DIR` from `../data/assets`.
- Produces:
  ```ts
  interface SpriteRegistry { get(key: string): HTMLImageElement | null; readonly ready: boolean }
  function createRegistry(): SpriteRegistry                       // empty; every get() is null
  async function loadRegistry(manifest: AssetManifest, decode?: ImageDecoder): Promise<SpriteRegistry>
  type ImageDecoder = (src: string) => Promise<HTMLImageElement>
  ```
  Consumed by Tasks 4 and 5.

Registry keys are dotted paths into the manifest: `sprites.nugget.flap`, `accessories.aura`, `eras.0.gate.shaft`, `effects.dwell_ring`. The decoder is injected so the whole module is testable in jsdom, which cannot decode a real PNG.

- [ ] **Step 1: Write the failing test**

```ts
// src/game/spriteRegistry.test.ts
import { describe, it, expect, vi } from 'vitest';
import { createRegistry, loadRegistry } from './spriteRegistry';
import type { AssetManifest } from '../data/assets';

const fakeImage = () => ({ width: 64, height: 32 }) as HTMLImageElement;

function manifestWith(nuggetIdleFile: string): AssetManifest {
  return {
    virtualSize: [320, 180],
    gateWidth: 24,
    sprites: {
      nugget: {
        frameSize: [32, 32], anchor: [16, 16],
        animations: { idle: { file: nuggetIdleFile, frames: 2, ms: 400, loop: true } },
      },
    },
    accessories: {},
    eras: [],
    effects: {},
  } as unknown as AssetManifest;
}

describe('createRegistry', () => {
  it('answers null for everything and reports not ready', () => {
    const reg = createRegistry();
    expect(reg.get('sprites.nugget.idle')).toBeNull();
    expect(reg.ready).toBe(false);
  });
});

describe('loadRegistry', () => {
  it('never attempts to decode a PLACEHOLDER entry', async () => {
    const decode = vi.fn(async () => fakeImage());
    const reg = await loadRegistry(manifestWith('PLACEHOLDER'), decode);
    expect(decode).not.toHaveBeenCalled();
    expect(reg.get('sprites.nugget.idle')).toBeNull();
  });

  it('decodes a real filename and serves it under its dotted key', async () => {
    const img = fakeImage();
    const decode = vi.fn(async () => img);
    const reg = await loadRegistry(manifestWith('nugget-idle.png'), decode);
    expect(decode).toHaveBeenCalledWith('/sprites/nugget-idle.png');
    expect(reg.get('sprites.nugget.idle')).toBe(img);
  });

  it('a failed decode degrades to null instead of rejecting -- a booth must not crash on a bad file', async () => {
    const decode = vi.fn(async () => { throw new Error('404'); });
    const reg = await loadRegistry(manifestWith('missing.png'), decode);
    await expect(Promise.resolve(reg.get('sprites.nugget.idle'))).resolves.toBeNull();
    expect(reg.ready).toBe(true);
  });

  it('one bad file does not prevent the good ones loading', async () => {
    const good = fakeImage();
    const m = manifestWith('nugget-idle.png');
    (m.sprites as Record<string, unknown>).goat = {
      frameSize: [32, 32], anchor: [16, 16],
      animations: { idle: { file: 'broken.png', frames: 2, ms: 600, loop: true } },
    };
    const decode = vi.fn(async (src: string) => {
      if (src.includes('broken')) throw new Error('404');
      return good;
    });
    const reg = await loadRegistry(m, decode);
    expect(reg.get('sprites.nugget.idle')).toBe(good);
    expect(reg.get('sprites.goat.idle')).toBeNull();
  });

  it('returns null for an unknown key rather than throwing', async () => {
    const reg = await loadRegistry(manifestWith('PLACEHOLDER'), vi.fn());
    expect(reg.get('sprites.nope.nope')).toBeNull();
  });
});
```

- [ ] **Step 2: Run to verify it fails.** `pnpm run test -- spriteRegistry.test`

- [ ] **Step 3: Implement**

Walk the manifest collecting every `{ key, file }` pair, skip `isPlaceholder(file)` entries, decode the rest **in parallel** with `Promise.allSettled` so one failure cannot block the others, and store only fulfilled results. `ready` is true once the walk has settled — including when everything was a placeholder, since "we asked and there is nothing" is a finished state.

Default decoder:

```ts
const defaultDecoder: ImageDecoder = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });
```

- [ ] **Step 4: Verify and commit**

```bash
git add src/game/spriteRegistry.ts src/game/spriteRegistry.test.ts
git commit -m "feat: add a PLACEHOLDER-aware sprite registry with per-asset failure isolation"
```

---

### Task 4: Choose the bird's animation from game state

**Files:**
- Create: `src/game/birdAnimation.ts`
- Test: `src/game/birdAnimation.test.ts`

**Interfaces:**
- Consumes: `GameState` from `./gameLoop`.
- Produces: `type NuggetAnim = 'idle' | 'glide' | 'flap' | 'fall' | 'cooked'` and `function nuggetAnimFor(state: GameState, flapStartedAtMs: number | null): { anim: NuggetAnim; elapsedMs: number }`. Consumed by Task 5.

Pure selection logic, kept out of the renderer so it is testable without a canvas. Rules, in priority order:

1. `state.collided` → `cooked`, elapsed from the moment of collision.
2. A flap fired within the last 240ms → `flap` (the one-shot must always be allowed to finish; the inventory says it is the most important animation).
3. `state.bird.vy > 0` (falling) → `fall`.
4. Otherwise → `glide`.
5. `idle` is for a bird that has not started moving — `elapsedMs === 0` and `vy === 0`.

- [ ] **Step 1: Write the failing test** covering each rule, plus these two specifically:

```ts
  it('a flap in progress beats falling -- the 240ms one-shot must finish', () => {
    const state = { ...base, bird: { y: 90, vy: 120 }, elapsedMs: 1000 };
    expect(nuggetAnimFor(state, 900).anim).toBe('flap');   // 100ms in
  });

  it('falls back to fall once the flap one-shot has played out', () => {
    const state = { ...base, bird: { y: 90, vy: 120 }, elapsedMs: 1000 };
    expect(nuggetAnimFor(state, 700).anim).toBe('fall');   // 300ms > 240ms
  });

  it('cooked overrides everything, including a flap that just fired', () => {
    const state = { ...base, collided: true, elapsedMs: 1000 };
    expect(nuggetAnimFor(state, 990).anim).toBe('cooked');
  });
```

- [ ] **Step 2-4:** Run red, implement, run green, then commit.

```bash
git add src/game/birdAnimation.ts src/game/birdAnimation.test.ts
git commit -m "feat: derive the Nugget's animation state from the game state"
```

---

### Task 5: Draw sprites, falling back to the Phase 3 rectangles

**Files:**
- Modify: `src/screens/GameCanvas.tsx`
- Modify: `src/screens/GameCanvas.test.tsx`
- Modify: `src/main.tsx`

**Interfaces:**
- Consumes: `SpriteRegistry`, `frameIndex`, `nuggetAnimFor`, the manifest.
- Produces: `GameCanvas` gains a `registry` prop.

**This is the task where the fallback discipline earns its keep.** Every draw is: ask the registry; if it returns an image, blit the frame; if it returns `null`, draw exactly the rectangle Phase 3 draws today. With an all-`PLACEHOLDER` manifest the rendered output must be **pixel-identical to today's**.

- [ ] **Step 1: Extend the test first**

```tsx
  it('renders without throwing when the registry is empty (all art still PLACEHOLDER)', () => {
    const stateRef = { current: createInitialGameState() };
    expect(() => render(<GameCanvas stateRef={stateRef} registry={createRegistry()} />)).not.toThrow();
  });

  it('turns off canvas smoothing -- sprites are pixel art (Global Constraint 6)', () => {
    // Assert against a stub 2D context, since jsdom provides none.
  });
```

- [ ] **Step 2: Add the drawing helper**

```tsx
  // One place decides sprite-or-rectangle, so the fallback can never be
  // half-applied. Returns true if a sprite was drawn, letting the caller fall
  // through to its Phase 3 rectangle when it was not.
  function drawSprite(
    ctx: CanvasRenderingContext2D,
    registry: SpriteRegistry,
    key: string,
    frame: number,
    frameW: number,
    frameH: number,
    dx: number,
    dy: number,
  ): boolean {
    const img = registry.get(key);
    if (!img) return false;
    ctx.drawImage(img, frame * frameW, 0, frameW, frameH, Math.round(dx), Math.round(dy), frameW, frameH);
    return true;
  }
```

Frames are laid out horizontally in one strip. State that assumption in the report — the artist must export strips, not grids.

- [ ] **Step 3: Set `ctx.imageSmoothingEnabled = false`** once after acquiring the context.

- [ ] **Step 4: Route each draw through the helper** — background layers, gates (shaft tiled vertically with caps), the bird, the era accessory — each falling back to today's rectangle.

`Math.round` on destination coordinates keeps sprites on integer pixels (`guideline-01`). Physics keeps its float precision; only the draw is rounded.

- [ ] **Step 5: Load the registry once in `main.tsx`**

```tsx
  const [registry, setRegistry] = useState<SpriteRegistry>(() => createRegistry());
  useEffect(() => {
    let cancelled = false;
    loadAssetManifest()
      .then((m) => loadRegistry(m))
      .then((r) => { if (!cancelled) setRegistry(r); })
      .catch(() => { /* Constraint 4: keep the placeholder registry, keep playing. */ });
    return () => { cancelled = true; };
  }, []);
```

Pass `registry` to `GameCanvas`. This `setState` runs **once**, not per frame, so Constraint 8 holds.

- [ ] **Step 6: Verify**

`pnpm run test`, `npx tsc --noEmit -p tsconfig.json`, `pnpm run build` — all clean. Phase 3's and Phase 4A's tests must be untouched and green.

- [ ] **Step 7: Confirm no visual regression**

Run the dev server and reach Play HUD. With every asset still `PLACEHOLDER`, the screen must look exactly as it did before this task. Capture a screenshot and say so explicitly in your report. **If anything moved or changed colour, the fallback is wrong** — that is a defect, not a cosmetic difference.

- [ ] **Step 8: Commit**

```bash
git add src/screens/GameCanvas.tsx src/screens/GameCanvas.test.tsx src/main.tsx
git commit -m "feat: draw sprites when present, falling back to placeholder rectangles"
```

---

## The art drop (no code change required)

Once Figma exports land, this is the whole procedure:

1. Copy the PNGs into `public/sprites/`. Each animation is **one horizontal strip**: width = `frames × frameWidth`, height = `frameHeight`.
2. Replace that entry's `"PLACEHOLDER"` in `public/assets.json` with the filename.
3. Update the `assets.test.ts` "every file is still PLACEHOLDER" assertion — it is written to force a deliberate decision at this moment rather than let a half-migration pass silently.
4. Run `pnpm run test` and reload the booth.

Check on arrival: gate contrast against the background is at least **4.5:1**, and the middle third (**y 60–120**) stays visually quiet. The inventory says these override any artistic decision, and both are judgement calls no test can make.

## Open question for the human

**Audio has no specification anywhere in this repo.** `main.tsx`'s `M` key is stubbed "Phase 4 audio", but no guideline document names a single sound, format, or mixing rule. To plan it, three answers are needed:

1. Which cues? (Likely: flap, gate pass, era change, cooked, dwell-select, cook-mode start.)
2. Who supplies the files, and in what format?
3. Does the booth run with sound on by default, and does `M` need to persist across sessions?

Until then `M` stays a documented no-op. Say the word and I will write Phase 4D against those answers.

## Out of scope

- **Drawing or generating any artwork** (Global Constraint 3) — this plan builds the pipeline only.
- **Audio** — see above.
- **Light Mode (`L`)** — a Phase 3 physics concern still stubbed in `main.tsx`.
- **Parallax scrolling behaviour.** The manifest carries a `parallax` value per layer so the data is complete, but the scrolling implementation is a follow-up; Task 5 draws layers statically.
