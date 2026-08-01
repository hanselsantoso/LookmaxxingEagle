# LOOKSMAXXING EAGLE — Phase 2 (Shell & Navigation) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## Context

Phase 1 (vision pipeline) is done: `curlDetector.ts` and `handCursor.ts` are pure, tested, twice-reviewed, and validated against 5 real fixture recordings from one person (bodyweight + barbell) — curl detection triggers reliably with healthy margin below the 65° flex threshold. One deviation from the original Phase 1 plan happened live, at the tester's explicit request: the cursor now tracks the **index fingertip** (via a second MediaPipe model, Hand Landmarker) instead of the wrist, because wrist-only felt like too much physical effort to be a natural "pointing" gesture. `handCursor.ts` itself is unchanged — `useVisionFrame.ts` just feeds it a different input point. Multi-height validation (the actual point of the spec's "4-5 people" requirement) is still **unverified** — flagged to close before the real booth day, not before further dev work, per explicit user decision.

This plan builds Phase 2: the real 11 screens, replacing the Phase 1 debug harness (`main.tsx`'s `DebugHarness`) as the app's root. Done-criteria, verbatim from the project's own `docs/TASKS.md`: **all 11 screens reachable by gesture alone — test by physically unplugging the mouse.**

The screen/id/copy contract comes from `src/imports/guideline-04-inventory.md`, already present in this repo (the Figma Make inventory doc referenced throughout the architecture docs) — every id, size, and copy string in this plan is copied from there, not invented. One deviation: the inventory's `attract-logo` text is `CURL OR COOKED` (the game's old name) — per the branding decision already locked in for Phase 1, this becomes `LOOKSMAXXING EAGLE` everywhere player-facing. Rank-title slang (`NPC`, `GOATED`, etc.) and Goat roast copy stay as literal placeholders for now — that's Phase 4 content-polish scope, not this plan's.

**Where sprites aren't ready:** per Global Constraint 12 (never draw/generate art), every screen element that would normally be a Figma-exported sprite (`goat-sprite`, `attract-demo`, `arm-demo`, `tut-step` images) renders as a solid-color placeholder box at the inventory's stated dimensions, sourced through the same `assets.json`/`AssetManifest` pipeline the real art will slot into later — swapping in real art should be a zero-code-change asset replacement, not a rebuild.

## Goal

Ship all 11 screens (+ the "No Camera" system screen) navigable end-to-end by gesture alone — dwell-click only, zero mouse, zero keyboard for the visitor — wired to the real fingertip-driven cursor from Phase 1.

## Architecture

`Stage.tsx` (320×180, integer-scaled) wraps a `Router.tsx` state machine that swaps between screen components (plain React DOM, Figma-Make-style presentational components). `CursorOverlay.tsx` renders on top of everything, `pointer-events: none`, and does the real `document.elementFromPoint` + `.closest('[id^="btn-"], [id^="letter-"]')` hit-test the Phase 1 harness's single-button stub was standing in for. Every interactive element carries a stable `id` exactly matching the inventory doc — one mismatch silently kills one button, per the project's own "three most expensive traps."

## Tech Stack

Same as Phase 1: Vite 8, React 19, TypeScript 5.7 strict, Tailwind v4, Vitest. No new runtime dependencies.

## Global Constraints

Carried forward from the Phase 1 plan, plus what's newly load-bearing in Phase 2:

1. Zero network requests at runtime — this phase's new violation risk is fonts (see Task 1) and any sprite `<img src>` that might accidentally point at an external URL; both must be same-origin.
4. `Math.floor` on stage scale.
5. All tuning numbers in `src/config.ts` — Phase 2 adds `SYSTEM.presenceLostMs`/`presenceLostMsSetup` (already defined) as the auto-return-to-Attract timers; no new magic numbers in screen components.
6. All text in `src/data/copy.ts` — **no hardcoded strings in any screen component.**
8. **`:hover` CSS never fires.** `PixelButton.tsx`'s Tailwind `hover:` classes and `index.css`'s `.pixel-btn:hover` rule are both currently real bugs sitting in the codebase — Task 2 fixes both.
9. Cursor x-axis mirroring — already correct and tested in `handCursor.ts` (Phase 1); Phase 2 must not introduce a second, competing transform anywhere in the DOM layer.
11. Zero touch — every screen must be fully operable via dwell-click only.
12. Never draw/generate art — solid-color placeholder boxes at final `assets.json` dimensions only.
13. Every id below is copied verbatim from `src/imports/guideline-04-inventory.md` — do not paraphrase, abbreviate, or "improve" an id.
14. `pnpm run test` must pass before every commit (project uses pnpm, not npm — see Phase 1 plan's own note on this).

## Known conflict to resolve (Task 11): operator keys

The real spec's operator keys (`docs/08-booth-runbook.md`): `R` reset-to-Attract, `D` debug panel, `M` mute, `L` Light Mode, `K` clear leaderboard, `E` export CSV, `Ctrl+Shift+Q` quit. The Phase 1 debug harness currently binds `R` to "toggle fixture recording" and `S` to "download fixture" — those collide with (or are irrelevant to) the real scheme. Task 11 removes the Phase 1-only `R`/`S` fixture-recorder bindings from the production shell (that tooling did its job; Phase 1 is closed) and wires the real `R` (reset to Attract) and `D` (debug panel — reuses the existing `Overlay` component). `M`/`L`/`K`/`E`/`Ctrl+Shift+Q` are stubbed as documented no-ops with a comment pointing at the phase that gives them real behavior (`L`→Phase 3 physics, `M`→Phase 4 audio, `K`/`E`→Phase 4 leaderboard).

---

## File Structure

```
Game Website Design/
├── public/
│   └── fonts/                        # NEW — self-hosted Press Start 2P + VT323 woff2
├── src/
│   ├── index.css                     # MODIFIED — local @font-face, .pixel-btn [data-hover] instead of :hover
│   ├── components/
│   │   └── PixelButton.tsx           # MODIFIED — data-hover prop, required id prop, no hover: classes
│   ├── data/
│   │   ├── copy.ts                   # NEW — every screen string + rank titles, from the inventory's copy table
│   │   └── assets.ts                 # NEW — AssetManifest type + loader, placeholder assets.json
│   ├── app/
│   │   ├── Stage.tsx                 # NEW — 320x180 integer-scaled stage
│   │   ├── Router.tsx                # NEW — screen state machine + auto-return-to-Attract timeout
│   │   └── CursorOverlay.tsx         # NEW — production hit-test cursor (replaces Phase 1's single-button stub)
│   ├── screens/
│   │   ├── Attract.tsx               # NEW
│   │   ├── Home.tsx                  # NEW
│   │   ├── Tutorial.tsx              # NEW
│   │   ├── PositionSetup.tsx         # NEW
│   │   ├── ArmCheck.tsx              # NEW
│   │   ├── Countdown.tsx             # NEW
│   │   ├── PlayHud.tsx               # NEW — HUD shell only; real gameplay canvas is Phase 3
│   │   ├── GameOver.tsx              # NEW
│   │   ├── NameEntry.tsx             # NEW
│   │   ├── Leaderboard.tsx           # NEW
│   │   ├── ExitConfirm.tsx           # NEW
│   │   └── NoCamera.tsx              # NEW — system screen, shown on camera failure
│   └── main.tsx                      # MODIFIED — mounts <Stage><Router/></Stage>, retires DebugHarness
public/assets.json                    # NEW — placeholder AssetManifest data
```

---

## Task 1: Self-host fonts

**Files:**
- Create: `public/fonts/press-start-2p.woff2`, `public/fonts/vt323.woff2`
- Modify: `src/index.css`

**Why:** `index.css`'s current `@import url('https://fonts.googleapis.com/...')` lines are a live Global Constraint 1 violation — a real runtime network request every time the app loads, in an app that must run with zero network at a booth.

- [ ] **Step 1:** Fetch the actual woff2 URLs Google Fonts serves for a modern browser user-agent (the `@import` URL itself returns a small CSS file containing the real font file URLs — fetch `https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap` and `https://fonts.googleapis.com/css2?family=VT323&display=swap` with a `User-Agent` header that gets woff2 back, e.g. a recent Chrome UA string, then parse out the `src: url(...)` woff2 links from the response).
- [ ] **Step 2:** Download both woff2 files into `public/fonts/`.
- [ ] **Step 3:** Replace the top of `src/index.css`:
```css
@font-face {
  font-family: "Press Start 2P";
  src: url("/fonts/press-start-2p.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "VT323";
  src: url("/fonts/vt323.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@import 'tailwindcss';
```
(Delete the two `@import url('https://fonts.googleapis.com/...')` lines entirely.)
- [ ] **Step 4: Verify** — `pnpm run build && pnpm run preview`, load the page, open DevTools Network tab filtered to `fonts.googleapis.com`/`fonts.gstatic.com` — must show zero requests. Then confirm the fonts still render correctly (headings in Press Start 2P, body in VT323 — visually distinct pixel fonts, not a fallback serif/sans).
- [ ] **Step 5: Commit**
```bash
git add public/fonts src/index.css
git commit -m "fix: self-host fonts, remove Google Fonts CDN dependency"
```

---

## Task 2: PixelButton `data-hover` refactor

**Files:**
- Modify: `src/components/PixelButton.tsx`
- Modify: `src/index.css` (`.pixel-btn` rule)
- Test: `src/components/PixelButton.test.tsx`

**Why:** `:hover` and `:focus-visible` never fire for a visitor with no mouse — the button's current "pressed" visual feedback (the whole reason `.pixel-btn` has an offset shadow that collapses on interaction) is currently unreachable in the real kiosk. `CursorOverlay.tsx` (Task 7) will set a `data-hover="true"` attribute on whatever the cursor is currently dwelling over; buttons must react to that instead.

**Current buggy code (for reference, being replaced):**
```tsx
// src/index.css, lines 63-68 — DELETE
.pixel-btn:hover,
.pixel-btn:focus-visible {
  transform: translate(3px, 3px);
  box-shadow: 0 0 0 0 var(--ink);
  outline: none;
}
```
```tsx
// src/components/PixelButton.tsx variants — the hover: classes below are dead code
accent: "bg-[var(--accent)] text-[var(--ink)] border-[var(--paper)] hover:bg-[var(--paper)]",
```

**New interface:**
```typescript
interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "accent" | "magenta" | "ghost";
  size?: "sm" | "md";
  id: string;          // now REQUIRED, not optional — CursorOverlay's hit-test depends on it
  hovered?: boolean;    // set by the parent screen from cursor.hoverTarget === id, drives data-hover
}
```

- [ ] **Step 1: Write the failing test**
```tsx
// src/components/PixelButton.test.tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import PixelButton from './PixelButton';

describe('PixelButton', () => {
  it('renders with the given id', () => {
    render(<PixelButton id="btn-start">START</PixelButton>);
    expect(screen.getByText('START').closest('button')).toHaveAttribute('id', 'btn-start');
  });

  it('sets data-hover="true" when hovered prop is true', () => {
    render(<PixelButton id="btn-start" hovered>START</PixelButton>);
    expect(screen.getByText('START').closest('button')).toHaveAttribute('data-hover', 'true');
  });

  it('sets data-hover="false" when hovered prop is false or omitted', () => {
    render(<PixelButton id="btn-start">START</PixelButton>);
    expect(screen.getByText('START').closest('button')).toHaveAttribute('data-hover', 'false');
  });

  it('className contains no hover: variants (they can never fire with no mouse)', () => {
    render(<PixelButton id="btn-start">START</PixelButton>);
    const className = screen.getByText('START').closest('button')!.className;
    expect(className).not.toMatch(/(?<!data-)hover:/);
  });
});
```
- [ ] **Step 2:** Install test deps if not already present: `pnpm add -D @testing-library/react @testing-library/jest-dom jsdom`. Add to `vitest.config.ts`: `test: { environment: 'jsdom', ... }` — note this changes the GLOBAL vitest environment from `'node'` to `'jsdom'`; confirm this doesn't break Phase 1's existing pure-function tests (it shouldn't — jsdom is a superset environment, `node:fs`-style Node built-ins used in geometry/filters/curlDetector tests are unaffected, but run the full suite to be sure, not just this file).
- [ ] **Step 3: Run test to verify it fails** (module doesn't export `id`/`hovered` yet, or jsdom/testing-library not configured).
- [ ] **Step 4: Implement**
```tsx
// src/components/PixelButton.tsx
import type { ButtonHTMLAttributes } from "react"

type Variant = "accent" | "magenta" | "ghost"

interface PixelButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "id"> {
  variant?: Variant
  size?: "sm" | "md"
  id: string
  hovered?: boolean
}

const variants: Record<Variant, string> = {
  accent:
    "bg-[var(--accent)] text-[var(--ink)] border-[var(--paper)] data-[hover=true]:bg-[var(--paper)]",
  magenta:
    "bg-[var(--accent-2)] text-[var(--ink)] border-[var(--paper)] data-[hover=true]:bg-[var(--paper)]",
  ghost:
    "bg-transparent text-[var(--paper)] border-[var(--panel-edge)] data-[hover=true]:bg-[var(--panel)] data-[hover=true]:border-[var(--accent)]",
}

export default function PixelButton({
  variant = "accent",
  size = "md",
  id,
  hovered = false,
  className = "",
  ...props
}: PixelButtonProps) {
  const sizing = size === "sm" ? "text-[10px] px-3 py-2" : "text-[11px] px-5 py-3"
  return (
    <button
      id={id}
      data-hover={hovered}
      className={`pixel-btn uppercase leading-none tracking-wider ${variants[variant]} ${sizing} ${className}`}
      {...props}
    />
  )
}
```
```css
/* src/index.css — replace the deleted :hover rule with: */
.pixel-btn[data-hover="true"] {
  transform: translate(3px, 3px);
  box-shadow: 0 0 0 0 var(--ink);
}
```
(Keep `focus-visible` removed entirely — there is no keyboard focus in this app, per Global Constraint 11.)
- [ ] **Step 5: Run tests, confirm pass. Run full suite** (`pnpm run test`), confirm all Phase 1 tests still pass under the jsdom environment change.
- [ ] **Step 6: Commit**
```bash
git add src/components/PixelButton.tsx src/components/PixelButton.test.tsx src/index.css vitest.config.ts package.json pnpm-lock.yaml
git commit -m "fix: replace unreachable :hover with data-hover attribute (Global Constraint 8)"
```

---

## Task 3: `src/data/copy.ts`

**Files:**
- Create: `src/data/copy.ts`
- Test: `src/data/copy.test.ts`

**Exact content** (from `guideline-04-inventory.md`'s copy table, `CURL OR COOKED` → `LOOKSMAXXING EAGLE` per the branding decision):

```typescript
// src/data/copy.ts
// Every player-facing string in the app lives here (Global Constraint 6) — no
// hardcoded text in screen components. Rank titles and Goat roast lines are
// Phase 4 content-polish scope; the values below are structural placeholders
// copied verbatim from guideline-04-inventory.md's copy table.

export const APP_TITLE = 'LOOKSMAXXING EAGLE';

export const COPY = {
  attract: {
    title: APP_TITLE,
    ctaLine1: 'RAISE YOUR HAND',
    ctaLine2: 'TO START',
    bestTodayPrefix: 'BEST TODAY',
  },
  home: {
    title: APP_TITLE,
    start: 'START',
    tutorial: 'TUTORIAL',
    exit: 'EXIT',
  },
  tutorial: {
    steps: ['1. STAND ON THE MARK', '2. GRAB THE BARBELL', '3. CURL TO FLAP'],
    back: 'BACK',
  },
  positionSetup: {
    far: 'MOVE CLOSER',
    close: 'MOVE BACK',
    armsHidden: 'ARMS NOT VISIBLE',
    ok: 'HOLD STILL',
    back: 'BACK',
  },
  armCheck: {
    instruction: 'SWING YOUR ARM',
    subInstruction: '3 REPS TO START',
  },
  countdown: {
    sequence: ['3', '2', '1', 'FLY!'],
  },
  playHud: {
    cookMode: 'COOK MODE',
  },
  gameOver: {
    title: 'COOKED',
    retry: 'RETRY',
    home: 'HOME',
  },
  nameEntry: {
    title: 'PICK 3 LETTERS',
    delete: 'DEL',
    confirm: 'OK',
  },
  leaderboard: {
    title: "TODAY'S TOP 10",
    yourRankPrefix: 'YOU: #',
    home: 'HOME',
  },
  exitConfirm: {
    question: 'LEAVE?',
    yes: 'YES',
    no: 'NO',
  },
  noCamera: {
    line1: 'NO CAMERA',
    line2: 'CALL STAFF',
  },
} as const;

// Distance -> rank title, per the inventory's rank ladder. Placeholder-tier
// content (Phase 4 owns the roast/voice); values themselves are the real spec.
export const RANK_TITLES = [
  { minMeters: 0, title: 'NPC' },
  { minMeters: 50, title: 'MID' },
  { minMeters: 150, title: 'LOWKEY COOKING' },
  { minMeters: 300, title: 'BIG W' },
  { minMeters: 500, title: 'GOATED' },
  { minMeters: 800, title: 'CERTIFIED SIGMA' },
] as const;

export function rankTitleForMeters(meters: number): string {
  let title = RANK_TITLES[0].title;
  for (const rank of RANK_TITLES) {
    if (meters >= rank.minMeters) title = rank.title;
  }
  return title;
}
```

- [ ] **Step 1: Write the failing test**
```typescript
// src/data/copy.test.ts
import { describe, it, expect } from 'vitest';
import { COPY, RANK_TITLES, rankTitleForMeters, APP_TITLE } from './copy';

describe('copy', () => {
  it('uses the current app title, not the old game name', () => {
    expect(APP_TITLE).toBe('LOOKSMAXXING EAGLE');
    expect(COPY.attract.title).toBe(APP_TITLE);
    expect(COPY.home.title).toBe(APP_TITLE);
  });
  it('all screen copy is uppercase (per game-design.md: readable from 4 meters)', () => {
    const strings: string[] = [
      COPY.attract.ctaLine1, COPY.attract.ctaLine2,
      COPY.home.start, COPY.home.tutorial, COPY.home.exit,
      ...COPY.tutorial.steps,
      COPY.positionSetup.far, COPY.positionSetup.close, COPY.positionSetup.armsHidden, COPY.positionSetup.ok,
      COPY.armCheck.instruction, COPY.armCheck.subInstruction,
      COPY.gameOver.title, COPY.nameEntry.title, COPY.leaderboard.title,
      COPY.exitConfirm.question, COPY.exitConfirm.yes, COPY.exitConfirm.no,
      COPY.noCamera.line1, COPY.noCamera.line2,
    ];
    for (const s of strings) {
      expect(s).toBe(s.toUpperCase());
    }
  });
  it('rankTitleForMeters picks the correct tier at boundaries', () => {
    expect(rankTitleForMeters(0)).toBe('NPC');
    expect(rankTitleForMeters(49)).toBe('NPC');
    expect(rankTitleForMeters(50)).toBe('MID');
    expect(rankTitleForMeters(799)).toBe('GOATED');
    expect(rankTitleForMeters(800)).toBe('CERTIFIED SIGMA');
    expect(rankTitleForMeters(5000)).toBe('CERTIFIED SIGMA');
  });
  it('has exactly 6 rank tiers matching the inventory ladder', () => {
    expect(RANK_TITLES.map(r => r.title)).toEqual([
      'NPC', 'MID', 'LOWKEY COOKING', 'BIG W', 'GOATED', 'CERTIFIED SIGMA',
    ]);
  });
});
```
- [ ] **Step 2: Run — verify fails.**
- [ ] **Step 3:** Implement exactly the `copy.ts` content above.
- [ ] **Step 4: Run — verify passes.**
- [ ] **Step 5: Commit**
```bash
git add src/data/copy.ts src/data/copy.test.ts
git commit -m "feat: add centralized screen copy (Global Constraint 6)"
```

---

## Task 4: `src/data/assets.ts` + placeholder `assets.json`

**Files:**
- Create: `public/assets.json`
- Create: `src/data/assets.ts`
- Test: `src/data/assets.test.ts`

**Interfaces** (exact shape from `claude-code-instructions/docs/05-asset-contract.md`):
```typescript
export interface AssetManifest {
  virtualSize: [number, number];
  gateWidth: number;
  sprites: Record<string, SpriteDef>;
  accessories: Record<string, AccessoryDef>;
  eras: EraDef[];
}
export interface SpriteDef {
  frameSize: [number, number];
  anchor: [number, number];
  hitbox?: [number, number, number, number];
  animations: Record<string, AnimationDef>;
}
export interface AnimationDef {
  file: string;
  frames: number;
  ms: number;
  loop: boolean;
}
export interface AccessoryDef {
  frameSize: [number, number];
  file: string;
  frames: number;
  ms: number;
}
export interface EraDef {
  name: string;
  startMeters: number;
}
```

**Placeholder `public/assets.json`** — only the entries Phase 2's DOM screens actually reference (`goat`); Nugget/gates/eras/effects are Phase 3/4 additions to this same file, not built now:
```json
{
  "virtualSize": [320, 180],
  "gateWidth": 24,
  "sprites": {
    "goat": {
      "frameSize": [32, 32],
      "anchor": [16, 16],
      "animations": {
        "idle": { "file": "PLACEHOLDER", "frames": 2, "ms": 600, "loop": true },
        "talk": { "file": "PLACEHOLDER", "frames": 4, "ms": 150, "loop": true },
        "smug": { "file": "PLACEHOLDER", "frames": 2, "ms": 400, "loop": true }
      }
    }
  },
  "accessories": {},
  "eras": [
    { "name": "STONE AGE", "startMeters": 0 },
    { "name": "BRONZE & GOLD", "startMeters": 120 },
    { "name": "STEAMPUNK", "startMeters": 260 },
    { "name": "SMART INDUSTRY", "startMeters": 420 },
    { "name": "THE FUTURE", "startMeters": 600 }
  ]
}
```

- [ ] **Step 1: Write the failing test**
```typescript
// src/data/assets.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loadAssetManifest, isPlaceholder } from './assets';

describe('assets', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      json: async () => ({
        virtualSize: [320, 180],
        gateWidth: 24,
        sprites: { goat: { frameSize: [32, 32], anchor: [16, 16], animations: {
          idle: { file: 'PLACEHOLDER', frames: 2, ms: 600, loop: true },
        } } },
        accessories: {},
        eras: [{ name: 'STONE AGE', startMeters: 0 }],
      }),
    })));
  });

  it('loads and parses the manifest from /assets.json', async () => {
    const manifest = await loadAssetManifest();
    expect(manifest.virtualSize).toEqual([320, 180]);
    expect(manifest.sprites.goat.frameSize).toEqual([32, 32]);
  });

  it('isPlaceholder identifies the PLACEHOLDER sentinel file value', () => {
    expect(isPlaceholder('PLACEHOLDER')).toBe(true);
    expect(isPlaceholder('sprites/goat_idle.png')).toBe(false);
  });
});
```
- [ ] **Step 2: Run — verify fails.**
- [ ] **Step 3: Implement**
```typescript
// src/data/assets.ts
export interface AnimationDef { file: string; frames: number; ms: number; loop: boolean; }
export interface SpriteDef {
  frameSize: [number, number];
  anchor: [number, number];
  hitbox?: [number, number, number, number];
  animations: Record<string, AnimationDef>;
}
export interface AccessoryDef { frameSize: [number, number]; file: string; frames: number; ms: number; }
export interface EraDef { name: string; startMeters: number; }
export interface AssetManifest {
  virtualSize: [number, number];
  gateWidth: number;
  sprites: Record<string, SpriteDef>;
  accessories: Record<string, AccessoryDef>;
  eras: EraDef[];
}

export async function loadAssetManifest(): Promise<AssetManifest> {
  const res = await fetch('/assets.json');
  return res.json();
}

// The sentinel value real asset filenames will never equal — marks an entry as
// not-yet-delivered by Figma, so callers know to render a solid-color placeholder
// box instead of trying (and failing) to load an image.
export function isPlaceholder(file: string): boolean {
  return file === 'PLACEHOLDER';
}
```
- [ ] **Step 4: Run — verify passes.**
- [ ] **Step 5: Commit**
```bash
git add public/assets.json src/data/assets.ts src/data/assets.test.ts
git commit -m "feat: add AssetManifest loader + placeholder assets.json"
```

---

## Task 5: `Stage.tsx`

**Files:**
- Create: `src/app/Stage.tsx`
- Test: `src/app/Stage.test.ts` (pure scale-math function only; the component itself is a thin DOM wrapper, verified visually)

**Consumes:** `STAGE` from `src/config.ts` (`{ width: 320, height: 180, minScale: 1 }`).

```typescript
// src/app/Stage.tsx — exported pure function, testable without DOM
export function computeStageScale(innerWidth: number, innerHeight: number): number {
  return Math.max(STAGE.minScale, Math.floor(Math.min(innerWidth / STAGE.width, innerHeight / STAGE.height)));
}
```

- [ ] **Step 1: Write the failing test**
```typescript
// src/app/Stage.test.ts
import { describe, it, expect } from 'vitest';
import { computeStageScale } from './Stage';

describe('computeStageScale', () => {
  it('scales to fit exactly at 1920x1080 (6x, per game-design.md)', () => {
    expect(computeStageScale(1920, 1080)).toBe(6);
  });
  it('scales to fit exactly at 2560x1440 (8x, per game-design.md)', () => {
    expect(computeStageScale(2560, 1440)).toBe(8);
  });
  it('always floors — never returns a fractional scale', () => {
    // 1000x600 -> min(1000/320, 600/180) = min(3.125, 3.33) = 3.125 -> floor 3
    expect(computeStageScale(1000, 600)).toBe(3);
    expect(Number.isInteger(computeStageScale(1000, 600))).toBe(true);
  });
  it('never returns less than minScale even on a tiny window', () => {
    expect(computeStageScale(100, 100)).toBeGreaterThanOrEqual(1);
  });
});
```
- [ ] **Step 2: Run — verify fails.**
- [ ] **Step 3: Implement**
```tsx
// src/app/Stage.tsx
import { useEffect, useState, type ReactNode } from 'react';
import { STAGE } from '../config';

export function computeStageScale(innerWidth: number, innerHeight: number): number {
  return Math.max(STAGE.minScale, Math.floor(Math.min(innerWidth / STAGE.width, innerHeight / STAGE.height)));
}

export function Stage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(() => computeStageScale(window.innerWidth, window.innerHeight));

  useEffect(() => {
    function onResize() {
      setScale(computeStageScale(window.innerWidth, window.innerHeight));
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#000',
        overflow: 'hidden',
      }}
    >
      <div
        id="stage"
        style={{
          width: STAGE.width,
          height: STAGE.height,
          transform: `scale(${scale})`,
          transformOrigin: 'center',
          position: 'relative',
        }}
      >
        {children}
      </div>
    </div>
  );
}
```
- [ ] **Step 4: Run — verify passes.**
- [ ] **Step 5: Commit**
```bash
git add src/app/Stage.tsx src/app/Stage.test.ts
git commit -m "feat: add 320x180 integer-scaled Stage (Global Constraint 4)"
```

---

## Task 6: `Router.tsx`

**Files:**
- Create: `src/app/Router.tsx`
- Test: `src/app/Router.test.ts` (pure transition-table function; the component itself is thin)

**Screen flow** (from `guideline-04-inventory.md`, verbatim):
```
Attract → Home → ┬ Start → PositionSetup → ArmCheck → Countdown → Play(PlayHud)
                 │                                                    ↓
                 ├ Tutorial → Home                          GameOver → NameEntry → Leaderboard → Home
                 └ Exit → ExitConfirm → Attract
```
Plus: every screen (except Attract itself) auto-returns to Attract if the player is gone for a few seconds (`SYSTEM`-adjacent timing — reuse `PRESENCE.presenceLostMs`/`presenceLostMsSetup` from `config.ts`, already defined in Phase 1). `NoCamera` is entered from ANY screen the moment `VisionFrame` reports a camera-source error (see `useVisionFrame`'s `error` field, already built in Phase 1), and only leaves back to `Attract` once the error clears.

**Screen name type + pure transition table:**
```typescript
export type ScreenName =
  | 'attract' | 'home' | 'tutorial' | 'positionSetup' | 'armCheck' | 'countdown'
  | 'playHud' | 'gameOver' | 'nameEntry' | 'leaderboard' | 'exitConfirm' | 'noCamera';

export type RouterEvent =
  | { type: 'PERSON_DETECTED' }
  | { type: 'START' } | { type: 'TUTORIAL' } | { type: 'EXIT' }
  | { type: 'BACK' }
  | { type: 'POSITION_LOCKED' }
  | { type: 'ARM_CHECK_PASSED' }
  | { type: 'COUNTDOWN_DONE' }
  | { type: 'GAME_OVER' }
  | { type: 'MADE_TOP_10' } | { type: 'DID_NOT_MAKE_TOP_10' }
  | { type: 'RETRY' } | { type: 'GO_HOME' }
  | { type: 'NAME_CONFIRMED' }
  | { type: 'LEADERBOARD_DONE' }
  | { type: 'CONFIRM_EXIT' } | { type: 'CANCEL_EXIT' }
  | { type: 'PRESENCE_TIMEOUT' }
  | { type: 'CAMERA_ERROR' } | { type: 'CAMERA_RECOVERED' }
  | { type: 'OPERATOR_RESET' };

export function transition(current: ScreenName, event: RouterEvent): ScreenName;
```
`RETRY` and `GO_HOME` are `GameOver`'s two buttons (`btn-retry`/`btn-home`, Task 10f) — added here rather than left as a gap for Task 10f to patch in later, since the need was obvious once the screen's two buttons were specified. `Leaderboard`'s own `btn-home` (Task 10h) keeps using the existing `LEADERBOARD_DONE` event, not `GO_HOME` — they're semantically different triggers (one screen's explicit "go home" button vs. another screen's "I'm done showing you the board" signal) that happen to both target `'home'`; no need to force them into one event name.

- [ ] **Step 1: Write the failing tests** — cover the full flow diagram plus the two global overrides (camera error, operator reset):
```typescript
// src/app/Router.test.ts
import { describe, it, expect } from 'vitest';
import { transition } from './Router';

describe('Router transition', () => {
  it('Attract -> Home on PERSON_DETECTED', () => {
    expect(transition('attract', { type: 'PERSON_DETECTED' })).toBe('home');
  });
  it('Home -> PositionSetup on START', () => {
    expect(transition('home', { type: 'START' })).toBe('positionSetup');
  });
  it('Home -> Tutorial on TUTORIAL, Tutorial -> Home on BACK', () => {
    expect(transition('home', { type: 'TUTORIAL' })).toBe('tutorial');
    expect(transition('tutorial', { type: 'BACK' })).toBe('home');
  });
  it('Home -> ExitConfirm on EXIT; YES -> Attract, NO -> Home', () => {
    expect(transition('home', { type: 'EXIT' })).toBe('exitConfirm');
    expect(transition('exitConfirm', { type: 'CONFIRM_EXIT' })).toBe('attract');
    expect(transition('exitConfirm', { type: 'CANCEL_EXIT' })).toBe('home');
  });
  it('full play path: PositionSetup -> ArmCheck -> Countdown -> PlayHud', () => {
    expect(transition('positionSetup', { type: 'POSITION_LOCKED' })).toBe('armCheck');
    expect(transition('armCheck', { type: 'ARM_CHECK_PASSED' })).toBe('countdown');
    expect(transition('countdown', { type: 'COUNTDOWN_DONE' })).toBe('playHud');
  });
  it('GameOver branches on leaderboard placement', () => {
    expect(transition('playHud', { type: 'GAME_OVER' })).toBe('gameOver');
    expect(transition('gameOver', { type: 'MADE_TOP_10' })).toBe('nameEntry');
    expect(transition('gameOver', { type: 'DID_NOT_MAKE_TOP_10' })).toBe('leaderboard');
    expect(transition('nameEntry', { type: 'NAME_CONFIRMED' })).toBe('leaderboard');
    expect(transition('leaderboard', { type: 'LEADERBOARD_DONE' })).toBe('home');
  });
  it('GameOver btn-retry/btn-home dispatch RETRY/GO_HOME', () => {
    expect(transition('gameOver', { type: 'RETRY' })).toBe('positionSetup');
    expect(transition('gameOver', { type: 'GO_HOME' })).toBe('home');
  });
  it('PRESENCE_TIMEOUT returns to Attract from any screen where it is meaningful, including mid-game (per game-design.md: player leaves during play -> cancel session, return to Attract, do not record score)', () => {
    const screens: ScreenNameForTest[] = ['home', 'tutorial', 'positionSetup', 'armCheck', 'countdown', 'playHud', 'gameOver', 'nameEntry', 'leaderboard', 'exitConfirm'];
    for (const s of screens) {
      expect(transition(s, { type: 'PRESENCE_TIMEOUT' })).toBe('attract');
    }
  });
  it('PRESENCE_TIMEOUT is a no-op on noCamera -- presence detection is meaningless with no camera, that screen only leaves via CAMERA_RECOVERED', () => {
    expect(transition('noCamera', { type: 'PRESENCE_TIMEOUT' })).toBe('noCamera');
  });
  it('CAMERA_ERROR overrides to noCamera from ANY screen, including mid-game', () => {
    expect(transition('playHud', { type: 'CAMERA_ERROR' })).toBe('noCamera');
    expect(transition('attract', { type: 'CAMERA_ERROR' })).toBe('noCamera');
  });
  it('CAMERA_RECOVERED from noCamera goes back to attract, never mid-game', () => {
    expect(transition('noCamera', { type: 'CAMERA_RECOVERED' })).toBe('attract');
  });
  it('OPERATOR_RESET returns to attract from any screen', () => {
    expect(transition('nameEntry', { type: 'OPERATOR_RESET' })).toBe('attract');
    expect(transition('playHud', { type: 'OPERATOR_RESET' })).toBe('attract');
  });
  it('an event with no defined transition for the current screen is a no-op', () => {
    expect(transition('attract', { type: 'START' })).toBe('attract');
  });
});

type ScreenNameForTest = import('./Router').ScreenName;
```
- [ ] **Step 2: Run — verify fails.**
- [ ] **Step 3: Implement** — a plain `switch`/lookup, no external state:
```typescript
// src/app/Router.ts (logic) — Router.tsx wraps this with the React component
export type ScreenName =
  | 'attract' | 'home' | 'tutorial' | 'positionSetup' | 'armCheck' | 'countdown'
  | 'playHud' | 'gameOver' | 'nameEntry' | 'leaderboard' | 'exitConfirm' | 'noCamera';

export type RouterEvent =
  | { type: 'PERSON_DETECTED' }
  | { type: 'START' } | { type: 'TUTORIAL' } | { type: 'EXIT' }
  | { type: 'BACK' }
  | { type: 'POSITION_LOCKED' }
  | { type: 'ARM_CHECK_PASSED' }
  | { type: 'COUNTDOWN_DONE' }
  | { type: 'GAME_OVER' }
  | { type: 'MADE_TOP_10' } | { type: 'DID_NOT_MAKE_TOP_10' }
  | { type: 'RETRY' } | { type: 'GO_HOME' }
  | { type: 'NAME_CONFIRMED' }
  | { type: 'LEADERBOARD_DONE' }
  | { type: 'CONFIRM_EXIT' } | { type: 'CANCEL_EXIT' }
  | { type: 'PRESENCE_TIMEOUT' }
  | { type: 'CAMERA_ERROR' } | { type: 'CAMERA_RECOVERED' }
  | { type: 'OPERATOR_RESET' };

export function transition(current: ScreenName, event: RouterEvent): ScreenName {
  // Global overrides, checked before the per-screen table.
  if (event.type === 'CAMERA_ERROR') return 'noCamera';
  if (event.type === 'OPERATOR_RESET') return 'attract';
  if (event.type === 'PRESENCE_TIMEOUT' && current !== 'attract' && current !== 'noCamera') return 'attract';

  switch (current) {
    case 'attract':
      return event.type === 'PERSON_DETECTED' ? 'home' : current;
    case 'home':
      if (event.type === 'START') return 'positionSetup';
      if (event.type === 'TUTORIAL') return 'tutorial';
      if (event.type === 'EXIT') return 'exitConfirm';
      return current;
    case 'tutorial':
      return event.type === 'BACK' ? 'home' : current;
    case 'positionSetup':
      if (event.type === 'POSITION_LOCKED') return 'armCheck';
      if (event.type === 'BACK') return 'home';
      return current;
    case 'armCheck':
      return event.type === 'ARM_CHECK_PASSED' ? 'countdown' : current;
    case 'countdown':
      return event.type === 'COUNTDOWN_DONE' ? 'playHud' : current;
    case 'playHud':
      return event.type === 'GAME_OVER' ? 'gameOver' : current;
    case 'gameOver':
      if (event.type === 'MADE_TOP_10') return 'nameEntry';
      if (event.type === 'DID_NOT_MAKE_TOP_10') return 'leaderboard';
      if (event.type === 'RETRY') return 'positionSetup';
      if (event.type === 'GO_HOME') return 'home';
      return current;
    case 'nameEntry':
      return event.type === 'NAME_CONFIRMED' ? 'leaderboard' : current;
    case 'leaderboard':
      return event.type === 'LEADERBOARD_DONE' ? 'home' : current;
    case 'exitConfirm':
      if (event.type === 'CONFIRM_EXIT') return 'attract';
      if (event.type === 'CANCEL_EXIT') return 'home';
      return current;
    case 'noCamera':
      return event.type === 'CAMERA_RECOVERED' ? 'attract' : current;
    default:
      return current;
  }
}
```
Then `Router.tsx` (the React wrapper — not unit-tested itself, exercised by Task 12's integration test): holds `useState<ScreenName>('attract')`, dispatches events from screen callbacks and from a presence-timeout `useEffect` watching `VisionFrame.presence`/`armsVisible` against `PRESENCE.presenceLostMs`, watches `useVisionFrame`'s `error` field to fire `CAMERA_ERROR`/`CAMERA_RECOVERED`, and renders the screen component matching the current `ScreenName` (a simple `Record<ScreenName, ComponentType<ScreenProps>>` lookup — no more logic than that; behavior lives in `transition`, already tested above).
- [ ] **Step 4: Run — verify passes, all 11 tests.**
- [ ] **Step 5: Commit**
```bash
git add src/app/Router.ts src/app/Router.tsx src/app/Router.test.ts
git commit -m "feat: add screen router state machine (11 screens + no-camera + global overrides)"
```

---

## Task 7: `CursorOverlay.tsx`

**Files:**
- Create: `src/app/CursorOverlay.tsx`
- Test: `src/app/CursorOverlay.test.ts` (pure hit-test function only)

**Consumes:** `CursorState` from `src/vision/types.ts` (`{ visible, x, y, hand, dwellProgress, hoverTarget }`, already produced by Phase 1's `useVisionFrame`), `STAGE` from `config.ts`.

**Replaces** the Phase 1 debug harness's `hoverTargetAt` (hardcoded to a single `#test-target`) with the real production hit-test from `docs/03-architecture.md`:
```typescript
export function hitTestId(stageX: number, stageY: number, stageEl: HTMLElement | null): string | null {
  if (!stageEl) return null;
  const rect = stageEl.getBoundingClientRect();
  const scale = rect.width / STAGE.width; // stage is uniformly scaled, x and y scale factors are identical
  const px = rect.left + stageX * scale;
  const py = rect.top + stageY * scale;
  const el = document.elementFromPoint(px, py);
  const target = el?.closest('[id^="btn-"], [id^="letter-"]');
  return target ? (target as HTMLElement).id : null;
}
```
Note the deliberate change from Phase 1's `hoverTargetAt` (which stretched the stage across the FULL viewport, ignoring letterboxing): this version reads the real `#stage` element's `getBoundingClientRect()`, correctly accounting for the black letterbox bars Task 5's `Stage.tsx` introduces around a non-16:9-perfect window — the Phase 1 stub's simplification is no longer valid once a real letterboxed stage exists.

- [ ] **Step 1: Write the failing test**
```typescript
// src/app/CursorOverlay.test.ts
import { describe, it, expect, vi } from 'vitest';
import { hitTestId } from './CursorOverlay';

// jsdom doesn't implement elementFromPoint at all (no layout engine) -- vi.spyOn
// requires the property to already exist to spy on it, so it needs a stub first.
if (!document.elementFromPoint) {
  document.elementFromPoint = () => null;
}

function fakeStageEl(rect: Partial<DOMRect>): HTMLElement {
  return { getBoundingClientRect: () => rect as DOMRect } as unknown as HTMLElement;
}

describe('hitTestId', () => {
  it('returns null when stageEl is null', () => {
    expect(hitTestId(0, 0, null)).toBeNull();
  });
  it('maps stage coords through the real element rect (accounting for letterboxing), not the raw viewport', () => {
    // stage rendered at 640x360 (2x scale), offset by a 100px left letterbox bar
    const stageEl = fakeStageEl({ left: 100, top: 0, width: 640, height: 360 });
    const spy = vi.spyOn(document, 'elementFromPoint').mockReturnValue(null);
    hitTestId(160, 90, stageEl); // stage-center-ish point
    // 160/320 * 640 + 100 = 420; 90/180 * 360 + 0 = 180
    expect(spy).toHaveBeenCalledWith(420, 180);
    spy.mockRestore();
  });
  it('walks up to the nearest [id^="btn-"] ancestor', () => {
    const stageEl = fakeStageEl({ left: 0, top: 0, width: 320, height: 180 });
    const target = document.createElement('span');
    const button = document.createElement('button');
    button.id = 'btn-start';
    button.appendChild(target);
    vi.spyOn(document, 'elementFromPoint').mockReturnValue(target);
    expect(hitTestId(10, 10, stageEl)).toBe('btn-start');
  });
  it('also matches [id^="letter-"] for the Name Entry grid', () => {
    const stageEl = fakeStageEl({ left: 0, top: 0, width: 320, height: 180 });
    const cell = document.createElement('div');
    cell.id = 'letter-A';
    vi.spyOn(document, 'elementFromPoint').mockReturnValue(cell);
    expect(hitTestId(10, 10, stageEl)).toBe('letter-A');
  });
  it('returns null when nothing matches either prefix', () => {
    const stageEl = fakeStageEl({ left: 0, top: 0, width: 320, height: 180 });
    const div = document.createElement('div');
    div.id = 'not-a-button';
    vi.spyOn(document, 'elementFromPoint').mockReturnValue(div);
    expect(hitTestId(10, 10, stageEl)).toBeNull();
  });
});
```
- [ ] **Step 2: Run — verify fails.**
- [ ] **Step 3:** Implement `hitTestId` exactly as above, then wrap it in a `CursorOverlay` component: renders a `pointer-events: none` dot at `(cursor.x, cursor.y)` in stage coordinates (same 320×180 space everything else lives in — no extra transform needed since it's a child of `#stage`, which is already scaled by `Stage.tsx`), plus the `.dwell-ring` keyframe class from `index.css` sized/masked by `cursor.dwellProgress` (reuse the exact pattern from Phase 1's `src/debug/CursorDot.tsx`, which already solved this — port its ring-fill approach rather than re-deriving it).
- [ ] **Step 4: Run — verify passes, all 5 tests.**
- [ ] **Step 5: Commit**
```bash
git add src/app/CursorOverlay.tsx src/app/CursorOverlay.test.ts
git commit -m "feat: add production cursor hit-test (letterbox-aware, btn-/letter- ids)"
```

---

## Task 8: `Attract.tsx`

**Files:**
- Create: `src/screens/Attract.tsx`

**From `guideline-04-inventory.md`, Screen 1 — exact ids/positions:**

| Element | id | Position | Content |
| --- | --- | --- | --- |
| Title logo | `attract-logo` | centered, y≈32 | `APP_TITLE` (LOOKSMAXXING EAGLE), 21px, `--font-display` |
| Demo animation | `attract-demo` | centered, y≈80 | Placeholder box (no sprite yet) |
| Call to action | `attract-cta` | centered, y≈146 | `RAISE YOUR HAND` / `TO START`, blinks 800ms |
| Best today | `attract-best` | top right | `BEST TODAY {n} M` |

No buttons on this screen — it advances automatically (`Router` dispatches `PERSON_DETECTED` when `VisionFrame.presence === 'ok'`), so nothing here needs `id^="btn-"` or dwell-click wiring.

- [ ] **Step 1:** Build the component:
```tsx
// src/screens/Attract.tsx
import { COPY } from '../data/copy';

export function Attract({ bestTodayMeters }: { bestTodayMeters: number }) {
  return (
    <>
      <div id="attract-best" style={{ position: 'absolute', top: 4, right: 4, fontFamily: 'var(--font-body)', fontSize: 10, color: 'var(--muted)' }}>
        {COPY.attract.bestTodayPrefix} {bestTodayMeters} M
      </div>
      <div id="attract-logo" style={{ position: 'absolute', left: '50%', top: 32, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 12, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
        {COPY.attract.title}
      </div>
      {/* Placeholder box, final dims TBD by real sprite — Global Constraint 12 */}
      <div id="attract-demo" style={{ position: 'absolute', left: '50%', top: 80, transform: 'translateX(-50%)', width: 64, height: 48, backgroundColor: 'var(--panel)', border: '2px solid var(--panel-edge)' }} />
      <div id="attract-cta" className="blink" style={{ position: 'absolute', left: '50%', top: 146, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 8, color: 'var(--accent)', textAlign: 'center', whiteSpace: 'nowrap' }}>
        {COPY.attract.ctaLine1}<br />{COPY.attract.ctaLine2}
      </div>
    </>
  );
}
```
- [ ] **Step 2: Verify** — `pnpm exec tsc --noEmit` clean, then visually via `pnpm run dev` once `Router.tsx`/`main.tsx` (Tasks 6/13) mount it.
- [ ] **Step 3: Commit**
```bash
git add src/screens/Attract.tsx
git commit -m "feat: add Attract screen"
```

---

## Task 9: `Home.tsx`

**Files:**
- Create: `src/screens/Home.tsx`

**From the inventory, Screen 2:**

| Element | id | Size | Position |
| --- | --- | --- | --- |
| Title | `home-title` | — | centered, y≈24 |
| Start button | `btn-start` | 96 x 24 | centered, y≈70 |
| Tutorial button | `btn-tutorial` | 96 x 24 | centered, y≈102 |
| Exit button | `btn-exit` | 96 x 24 | centered, y≈134 |
| The Goat | `goat-sprite` | 24 x 24 | bottom right |

**This is the reference pattern every remaining button-bearing screen follows** (Tasks 10a–10h below): a `hoveredId: string | null` prop (`= frame.cursor.hoverTarget`, passed down from `Router.tsx`) decides each `PixelButton`'s `hovered` prop, and `onClick` callbacks are wired from `Router.tsx`'s dispatch, triggered when `CursorOverlay`'s dwell-click fires with a matching id — **not** from the button's native `onClick` (that only fires for a real mouse click, which never happens in this app; the actual trigger path is `cursor.hoverTarget === id && dwellProgress reaches 1.0`, already implemented inside `handCursor.ts`'s `stepCursor`, surfaced as `cursorResult.clicked` in `useVisionFrame.ts`). Screens still declare `onClick` handlers for semantic clarity and because `PixelButton` renders a real `<button>`, but `Router.tsx` is what actually calls them, keyed off `clicked === id`.

- [ ] **Step 1:** Build the component:
```tsx
// src/screens/Home.tsx
import PixelButton from '../components/PixelButton';
import { COPY } from '../data/copy';

export function Home({
  hoveredId,
  onStart,
  onTutorial,
  onExit,
}: {
  hoveredId: string | null;
  onStart: () => void;
  onTutorial: () => void;
  onExit: () => void;
}) {
  return (
    <>
      <div id="home-title" style={{ position: 'absolute', left: '50%', top: 24, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 10, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
        {COPY.home.title}
      </div>
      <PixelButton id="btn-start" hovered={hoveredId === 'btn-start'} onClick={onStart}
        style={{ position: 'absolute', left: '50%', top: 70, transform: 'translateX(-50%)', width: 96, height: 24 }}>
        {COPY.home.start}
      </PixelButton>
      <PixelButton id="btn-tutorial" variant="ghost" hovered={hoveredId === 'btn-tutorial'} onClick={onTutorial}
        style={{ position: 'absolute', left: '50%', top: 102, transform: 'translateX(-50%)', width: 96, height: 24 }}>
        {COPY.home.tutorial}
      </PixelButton>
      <PixelButton id="btn-exit" variant="ghost" hovered={hoveredId === 'btn-exit'} onClick={onExit}
        style={{ position: 'absolute', left: '50%', top: 134, transform: 'translateX(-50%)', width: 96, height: 24 }}>
        {COPY.home.exit}
      </PixelButton>
      {/* Placeholder box, final sprite from assets.json later — Global Constraint 12 */}
      <div id="goat-sprite" style={{ position: 'absolute', right: 4, bottom: 4, width: 24, height: 24, backgroundColor: 'var(--panel)', border: '2px solid var(--panel-edge)' }} />
    </>
  );
}
```
- [ ] **Step 2: Verify** — `tsc --noEmit` clean.
- [ ] **Step 3: Commit**
```bash
git add src/screens/Home.tsx
git commit -m "feat: add Home screen (reference pattern for remaining button screens)"
```

---

## Task 10: Remaining 9 screens

Same pattern as Task 9 (props: relevant state + `hoveredId` + callbacks; `PixelButton` for every `btn-*`/`letter-*` element; placeholder `<div>` boxes for anything sprite-shaped; every string from `COPY`). One task per screen below — files, exact ids/sizes/copy from the inventory, and what's screen-specific about its behavior. No screen needs its own test file (presentational, verified by Task 12's integration test); each gets a `tsc --noEmit` check and its own commit.

**10a. `src/screens/Tutorial.tsx`** — `tut-step` (demo placeholder + one of `COPY.tutorial.steps`, auto-advances every 4000ms via `setInterval`, cycling 3 steps), `tut-dots` (3 dots, active one styled with `--accent`), `btn-back` (64×20, bottom left) → `Router` dispatches `BACK`.

**10b. `src/screens/PositionSetup.tsx`** — `pos-silhouette` (placeholder ~60×110 dashed outline, `--muted`), `pos-status` text driven by a `data-state` prop (`'far' | 'close' | 'arms' | 'ok'`, computed by `Router.tsx` from `VisionFrame.presence`/`armsVisible` — `far`→`COPY.positionSetup.far`, `close`→`.close`, `arms`→`.armsHidden`, `ok`→`.ok`), `pos-lock-ring` (fills over `PRESENCE.positionLockMs` = 1500ms once `data-state === 'ok'`, reuse the same conic-gradient ring technique as `CursorOverlay`'s dwell ring), `btn-back` → `BACK`. `Router` dispatches `POSITION_LOCKED` when the lock ring completes.

**10c. `src/screens/ArmCheck.tsx`** — `arm-demo` (placeholder), `arm-instruction` (`COPY.armCheck.instruction`), `arm-reps` (3 boxes, filled left-to-right as valid curls land — count sourced from `VisionFrame.flaps` accumulated by `Router.tsx` against `PRESENCE.armCheckRepsRequired` = 3), `goat-bubble` (placeholder, shown after `PRESENCE`-style 4s idle — reuse the general idle-timeout pattern, not a new config value). `Router` dispatches `ARM_CHECK_PASSED` at 3 reps.

**10d. `src/screens/Countdown.tsx`** — `countdown-number`, very large centered text cycling `COPY.countdown.sequence` (`['3','2','1','FLY!']`) at 800ms/step (`steps(4)` per the inventory — reuse `index.css`'s stepped-transition convention, don't invent a new easing). `Router` dispatches `COUNTDOWN_DONE` after the sequence completes.

**10e. `src/screens/PlayHud.tsx`** — HUD-only shell (`hud-distance`, `hud-era`, `hud-cook` hidden by default, `hud-goat-bubble` placeholder, `hud-light` icon placeholder), no gameplay canvas — that's Phase 3. For Phase 2, this screen can be entered/exited (proving the Router path end-to-end) but has no way to trigger `GAME_OVER` yet; wire a **temporary, clearly-commented** debug-only button or key to fire it manually for Task 12's integration test, removed when Phase 3 adds the real canvas/collision-triggered game-over.

**10f. `src/screens/GameOver.tsx`** — `over-title` (`COPY.gameOver.title`, `--danger`), `over-distance` (placeholder number, real value from Phase 3), `over-rank` (`--accent-2`, via `rankTitleForMeters` from `copy.ts`), `over-roast` (placeholder text panel — Phase 4 Goat content), `btn-retry` (72×24) → dispatches `RETRY` (→ `positionSetup`, re-runs the play loop), `btn-home` (72×24) → dispatches `GO_HOME` (→ `home`). Both events and their `transition` cases already added in Task 6 — this task just wires the two buttons to them.

**10g. `src/screens/NameEntry.tsx`** — the inventory's own flagged **highest-risk screen**. `name-slot-0/1/2` (20×24 each, active slot blinks), `letter-A` through `letter-Z` (7 cols × 4 rows, 26×20 cells, 4px gap — below the general 48×20 minimum target size, a **deliberate, documented exception**: compensate with a larger visual hover-enlarge effect and `CURSOR.dwellMsLetterGrid` = 900 (already defined in `config.ts`) instead of the standard 1200ms for this screen only — this requires `CursorOverlay`/`handCursor.ts`'s dwell timing to be screen-aware, which Phase 1's `stepCursor` signature does NOT currently support (it takes a single hardcoded `CURSOR.dwellMs`). This is a real, load-bearing gap: **flag it, don't route around it** — the cleanest fix is adding a `dwellMs: number` parameter to `stepCursor` (defaulting call sites to `CURSOR.dwellMs`, this screen passing `CURSOR.dwellMsLetterGrid`), which means touching the already-twice-reviewed `handCursor.ts` again. Do this as part of this task, with a fresh test added to `handCursor.test.ts` covering the custom-dwell-time case, and get it reviewed with the same rigor as the original Task 6 (Phase 1) — this is exactly the kind of change to that file that warrants care. `btn-del` (48×20), `btn-ok` (48×20, enabled only once all 3 slots filled). `Router` dispatches `NAME_CONFIRMED` on `btn-ok`.

**10h. `src/screens/Leaderboard.tsx`** — `lb-title`, `lb-row-0` through `lb-row-9` (rank/name/meters/rank-title columns, 12px row height — placeholder empty array is fine for Phase 2, real persistence is Phase 4's `data/leaderboard.ts`), `lb-highlight` (blink animation class, unused until Phase 4 has real entries to highlight), `lb-your-rank` (`COPY.leaderboard.yourRankPrefix` + placeholder), `btn-home` → dispatches `LEADERBOARD_DONE`.

**10i. `src/screens/ExitConfirm.tsx`** — `exit-question` (`COPY.exitConfirm.question`), `btn-yes` (64×24) → `CONFIRM_EXIT`, `btn-no` (64×24, carries the default/pre-hovered visual per the inventory's "hesitation resolves to staying" note — this is a content/UX detail, not a code requirement: just make sure `btn-no` isn't styled identically-recessive to `btn-yes`) → `CANCEL_EXIT`.

**10j. `src/screens/NoCamera.tsx`** — `sys-message` (`COPY.noCamera.line1` / `.line2`, `--danger`). No buttons — this screen is un-navigable by design (a visitor can't dismiss a real camera failure; only `CAMERA_RECOVERED`, dispatched automatically when `useVisionFrame`'s `error` clears, leaves this screen).

- [ ] For each of 10a–10j: implement the component, `tsc --noEmit` clean, individual commit (`feat: add <Screen> screen`). 10f and 10g each also require the `Router.ts`/`handCursor.ts` fixes called out above — commit those as their own focused commits (`fix: add missing RETRY/HOME router events`, `feat: support per-screen dwell time in stepCursor (Name Entry)`), each with their own test coverage, not folded silently into the screen's commit.

---

## Task 11: Operator keys + retire Phase 1 harness bindings

**Files:**
- Modify: `src/main.tsx` (or wherever the keydown listener ends up after Task 13's rewrite)

- [ ] Remove the Phase 1 debug harness's `R` (toggle recording) / `S` (download fixture) bindings — that tooling's job is done; Phase 1 is closed.
- [ ] Wire real `R` → `Router` dispatches `OPERATOR_RESET`.
- [ ] Keep `D` → toggles the existing debug `Overlay` component (semantically the same key, real meaning now).
- [ ] Add stubs with clear comments, no behavior yet: `M` (mute — Phase 4 audio), `L` (Light Mode — Phase 3 physics), `K` (clear leaderboard — Phase 4), `E` (export CSV — Phase 4), `Ctrl+Shift+Q` (quit — Phase 5 booth hardening).
- [ ] **Verify:** `tsc --noEmit` clean, manual check that `R` returns to Attract from any screen, `D` still toggles the overlay.
- [ ] **Commit**
```bash
git add src/main.tsx
git commit -m "feat: wire real operator keys (R reset, D debug), retire Phase 1 recording keys"
```

---

## Task 12: Integration test — every screen reachable without a mouse

**Files:**
- Create: `src/app/navigation.integration.test.ts`

Scripts a sequence of injected `CursorState`s (synthetic, not a real camera) through `Router`'s dispatch logic and asserts every one of the 11 screens (+ noCamera) is reachable and every button on it is the one that gets clicked — proving the whole chain (`hitTestId` → `dwellProgress` → `clicked` → `Router.transition`) works end to end, not just each piece in isolation. This is explicitly called out in `03-architecture.md` as "the most easily forgotten, most painful to discover late" test in the whole project.

- [ ] **Step 1:** Write the test — drive `Router`'s exported `transition` function (Task 6) through the full flow diagram from `guideline-04-inventory.md`, asserting the final screen after each scripted event sequence matches, covering: the Start path (Attract→Home→PositionSetup→ArmCheck→Countdown→PlayHud→GameOver→NameEntry→Leaderboard→Home), the Tutorial detour, the Exit detour (both Yes and No), and the two global overrides (camera error mid-flow, operator reset mid-flow) each interrupting a different point in the main path.
- [ ] **Step 2: Run — verify passes** (this exercises `transition`, already unit-tested in Task 6 — this test's value is the END-TO-END sequence, not new logic, so if Task 6's tests are correct this should pass immediately; if it doesn't, that's a sign Task 6's individual-transition tests missed an interaction between two transitions, worth investigating rather than just fixing the symptom).
- [ ] **Step 3: Manual verification, no automated test possible for this part** — physically unplug the mouse (or otherwise disable it at the OS level), run `pnpm run dev`, and walk all 11 screens + NoCamera using only the gesture cursor built in Phase 1 (now fingertip-driven). This is the plan's actual Phase 2 done-criteria, per `docs/TASKS.md` — the automated test above proves the state machine is correct; this proves the real hit-testing/dwell-click/hardware chain is too.
- [ ] **Step 4: Commit**
```bash
git add src/app/navigation.integration.test.ts
git commit -m "test: add end-to-end screen navigation coverage (no-mouse done-criteria)"
```

---

## Task 13: `main.tsx` — mount the real shell, retire `DebugHarness`

**Files:**
- Modify: `src/main.tsx`

Replaces the Phase 1 `DebugHarness` root with `<Stage><Router /></Stage>`. Worth explicitly deciding what to keep from the Phase 1 harness rather than deleting wholesale — some of it earned its place as real booth-troubleshooting tooling, not just dev scaffolding:
- **Keep, relocate into the real shell:** `CameraPreview` (small always-visible preview + skeleton) and the plain-language error banner — both proved genuinely useful for a non-technical operator diagnosing "why isn't this working," which is exactly `08-booth-runbook.md`'s NO CAMERA troubleshooting scenario, not just a Phase 1 dev convenience. Gate `CameraPreview` behind the `D` debug toggle now that there's a real UI underneath it to not obscure (Phase 1 had nothing else on screen; Phase 2 has real menus).
- **Drop:** the `#test-target` stub button (Task 7's `CursorOverlay` + the real screens replace its entire purpose), the Task 9 fixture-recorder UI/bindings (superseded by Task 11).
- **Keep as-is:** `useVisionFrame` itself, unchanged — Phase 2 is a consumer of Phase 1's output, not a modification of it.

- [ ] Implement the rewrite per the above.
- [ ] **Verify:** `pnpm run build && pnpm run preview`, confirm the app boots to the Attract screen, `pnpm run test` full suite green, `tsc --noEmit` clean.
- [ ] **Commit**
```bash
git add src/main.tsx
git commit -m "feat: mount real Stage/Router shell, retire Phase 1 debug harness"
```

---

## Verification (Phase 2, this plan)

1. `pnpm run test` — every suite from Tasks 2–7, 10f, 10g, 12 passes.
2. `pnpm exec tsc --noEmit` clean.
3. `pnpm run build`, DevTools Network tab shows zero `fonts.googleapis.com`/`fonts.gstatic.com` requests (Task 1).
4. Task 12 Step 3's manual mouse-unplugged walkthrough of all 11 screens + NoCamera.
5. Spot-check the Name Entry screen (Task 10g) specifically — the inventory doc's own flagged highest-risk screen — with a real person, not just the automated test.
