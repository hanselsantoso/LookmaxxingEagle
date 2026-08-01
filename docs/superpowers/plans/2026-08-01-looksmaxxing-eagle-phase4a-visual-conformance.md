# LOOKSMAXXING EAGLE — Phase 4A (Visual Conformance) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every live kiosk screen obey the project's own stage/style rules — bitmap-grid font sizes, minimum gesture-target spacing, and stage-edge margins — so the booth UI stops rendering between pixels and stops overflowing its own containers, which is what testers reported as "tampilan tidak sesuai."

**Architecture:** No new modules and no behavior change. This is a measured conformance pass over the 12 existing files in `src/screens/` plus the removal of a dead marketing-scaffold component tree that no longer has any importer. Every replacement value in this plan was measured against the real `Press Start 2P` webfont in a browser, not derived from theory — see Measured Evidence below.

**Tech Stack:** Unchanged — Vite 8, React 19, TypeScript 5.7 strict, Tailwind v4, Vitest, pnpm. No new dependencies.

## Context

Testers reported "tampilan tidak sesuai." The first confirmed instance — button labels overflowing their buttons — is already fixed (commit `bbf9a1f`): `PixelButton` rendered at 11px with `px-5` padding while every caller sets an explicit width from the inventory doc, so `TUTORIAL` needed 92px of glyphs inside a 56px content box. Measured against the real font, **6 of 8 button labels overflowed**. That fix dropped the component to 7px with flex centring and no horizontal padding.

That fix closed one symptom. This plan closes the class. Two systemic defects remain:

1. **Off-grid font sizes.** `guideline-01-stage-and-style.md` permits **only 7px, 14px, and 21px** ("These are 1x, 2x, 3x of the bitmap grid. Any other size renders between pixels and looks broken"). An audit of `src/screens/` found **19 of 24 font-size declarations are off-grid** — 8, 9, 10, 12, 20, and 32px all appear. A bitmap font at 10px is exactly the "looks broken" failure the guideline warns about, and it is the most likely remaining cause of the tester complaint.

2. **Gesture-target spacing violations.** `guideline-02-gesture-interaction.md` mandates a **12px minimum gap between interactive elements** and a **6px minimum from any stage edge**, because a hand tracked from 2 metres carries several pixels of jitter. Home's three buttons sit 8px apart; Game Over's two buttons sit 8px apart; four `btn-back`/`btn-home` instances sit 4px from the stage edge. These make dwell-clicking the wrong button easy at booth distance.

A third, unrelated cleanup rides along because it removes noise from every future audit: `src/App.tsx` and nine marketing-scaffold components (`Hero`, `GameStage`, `HowToPlay`, `Eras`, `Characters`, `TopNav`, `PixelEagle`, `Footer`, `components/Leaderboard`) are dead — `src/main.tsx` mounts `KioskApp`, never `App`, and nothing imports any of them. They contain ~40 further off-grid font sizes that pollute any grep-based conformance check. `src/components/PixelButton.tsx` is **not** dead (the screens use it) and must be kept.

## Measured Evidence

Every value below was measured in-browser with `document.fonts.ready` + canvas `measureText` against the loaded `Press Start 2P` face. Press Start 2P advances exactly 1em per character, so width = `chars × px`.

**The inventory doc contains one stale value that must NOT be followed.** `guideline-04-inventory.md` specifies `attract-logo` at **21px**. That was written when the game was called `CURL OR COOKED` (14 chars → 294px, fits the 320px stage). The name is now `LOOKSMAXXING EAGLE` — **18 chars → 378px at 21px, 58px wider than the entire stage.** The logo must be 14px (252px). This is the same failure mode as the button bug: a spec number that silently stopped holding when the copy changed.

Longest strings per size, measured:

| String | 7px | 14px | 21px | Fits 320px stage at 21px? |
| --- | --- | --- | --- | --- |
| `LOOKSMAXXING EAGLE` | 126 | 252 | 378 | **no** |
| `ARMS NOT VISIBLE` | 112 | 224 | 336 | **no** |
| `BEST TODAY 412 M` | 112 | 224 | 336 | **no** |
| `RAISE YOUR HAND` | 105 | 210 | 315 | **no** (315 > 308 usable) |
| `3 REPS TO START` | 105 | 210 | 315 | **no** |
| `CERTIFIED SIGMA` | 105 | 210 | 315 | **no** |
| `TODAY'S TOP 10` | 98 | 196 | 294 | yes |
| `PICK 3 LETTERS` | 98 | 196 | 294 | yes |
| `NO CAMERA` / `CALL STAFF` | 63 / 70 | 126 / 140 | 189 / 210 | yes |
| `COOKED` | 42 | 84 | 126 | yes |
| `888 M` | 35 | 70 | 105 | yes |
| `FLY!` | 28 | 56 | 84 | yes |

Usable stage width after the mandatory 6px edge margins: **308px**.

**Two fonts are in play, and they are not interchangeable at the same px.** `--font-display` is `Press Start 2P` (square, 1em advance); `--font-body` is `VT323` (tall and narrow, roughly **40% of the width** at the same size). Measured:

| String | VT323 @7px | VT323 @14px | Press Start 2P @7px |
| --- | --- | --- | --- |
| `BEST TODAY 412 M` | 45 | 90 | 112 |
| `3 REPS TO START` | 42 | 84 | 105 |
| `CERTIFIED SIGMA` | 42 | 84 | 105 |
| `YOU: #23` | 22 | 45 | 56 |

So **7px VT323 is not the equivalent of 7px Press Start 2P — it is roughly half the apparent size**, and `guideline-02` requires every screen to be read from 4 metres. VT323 elements therefore take **14px**, not 7px, except where a fixed row height forbids it. Applying a display-font size to a body-font element is the same category of error as the stale 21px logo: a number that looks right in the spec and is wrong in the actual font.

## Global Constraints

Carried forward and binding on every task:

1. Zero network requests at runtime.
2. **Only `7`, `14`, or `21` px font sizes.** No other value may appear in `src/screens/` or `src/components/PixelButton.tsx` after this plan.
3. **12px minimum gap between any two interactive elements**; **6px minimum from any stage edge** for interactive elements (`guideline-02`).
4. **48×20px minimum interactive target**, with exactly one documented exception: the Name Entry letter cells at 26×20 (`guideline-04` states this exception explicitly and compensates with a shorter 900ms dwell — already implemented; do not "fix" it).
5. All ids stay **exactly** as they are. This plan changes no id, no copy string, and no behavior — a changed id silently kills a button.
6. All player-facing text stays in `src/data/copy.ts`. This plan adds and edits no copy.
7. `border-radius: 0`, no blur, no gradients, no partial opacity, integer pixel coordinates only.
8. **The Play HUD must not cover the middle third of the stage (y 60–120)** — that is the flight corridor (`guideline-04`).
9. `pnpm run test` **and** `npx tsc --noEmit -p tsconfig.json` must both pass clean before every commit.
10. Behavior is out of scope. If a task reveals a behavioral bug, report it — do not fix it here.

---

## File Structure

```
src/
├── components/
│   ├── PixelButton.tsx          # KEEP — already fixed in bbf9a1f, verified by Task 1's test
│   ├── Hero.tsx                 # DELETE (dead)
│   ├── GameStage.tsx            # DELETE (dead)
│   ├── HowToPlay.tsx            # DELETE (dead)
│   ├── Eras.tsx                 # DELETE (dead)
│   ├── Characters.tsx           # DELETE (dead)
│   ├── TopNav.tsx               # DELETE (dead)
│   ├── PixelEagle.tsx           # DELETE (dead)
│   ├── Footer.tsx               # DELETE (dead)
│   └── Leaderboard.tsx          # DELETE (dead — NOT src/screens/Leaderboard.tsx)
├── App.tsx                      # DELETE (dead — main.tsx mounts KioskApp)
├── screens/                     # MODIFIED — font sizes + geometry, no id/copy/behavior change
│   ├── Attract.tsx  Home.tsx  Tutorial.tsx  PositionSetup.tsx  ArmCheck.tsx
│   ├── Countdown.tsx  PlayHud.tsx  GameOver.tsx  NameEntry.tsx
│   └── Leaderboard.tsx  ExitConfirm.tsx  NoCamera.tsx
└── screens/conformance.test.tsx # NEW — the regression net for all of the above
```

---

### Task 1: The conformance test (write this FIRST — it must fail)

This task builds the regression net before any screen is touched, so the fixes in Tasks 2–4 are proven by a test that demonstrably failed beforehand. Without this, a future edit silently reintroduces a 10px label.

**Files:**
- Create: `src/screens/conformance.test.tsx`

**Interfaces:**
- Consumes: every screen component's existing export and props (unchanged), `@testing-library/react`.
- Produces: nothing importable — this is a leaf test file.

- [ ] **Step 1: Write the failing test**

```tsx
// src/screens/conformance.test.tsx
//
// Guards the two rules the booth UI kept breaking, per the project's own
// guidelines. Both are cheap to violate in a style object and invisible in
// review, so they get a test rather than a code comment:
//   - guideline-01: only 7/14/21px font sizes (the bitmap grid). A bitmap
//     font at 10px renders between pixels and reads as "broken".
//   - guideline-02: interactive elements need >=12px between them and >=6px
//     from the stage edge, because a hand tracked from 2m carries several
//     pixels of jitter.
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';

import { Attract } from './Attract';
import { Home } from './Home';
import { Tutorial } from './Tutorial';
import { PositionSetup } from './PositionSetup';
import { ArmCheck } from './ArmCheck';
import { Countdown } from './Countdown';
import { PlayHud } from './PlayHud';
import { GameOver } from './GameOver';
import { NameEntry } from './NameEntry';
import { Leaderboard } from './Leaderboard';
import { ExitConfirm } from './ExitConfirm';
import { NoCamera } from './NoCamera';

const noop = () => {};
const LEGAL_FONT_SIZES = [7, 14, 21];

// Every screen rendered with representative props. Longest realistic strings
// are used where a screen takes text, so a size that only overflows on the
// worst case still gets caught.
const SCREENS: Array<[string, ReactElement]> = [
  ['Attract', <Attract bestTodayMeters={412} />],
  ['Home', <Home hoveredId={null} onStart={noop} onTutorial={noop} onExit={noop} />],
  ['Tutorial', <Tutorial hoveredId={null} onBack={noop} />],
  ['PositionSetup', <PositionSetup hoveredId={null} dataState="arms" lockProgress={0} onBack={noop} />],
  ['ArmCheck', <ArmCheck reps={1} idleTooLong={true} />],
  ['Countdown', <Countdown onDone={noop} />],
  ['PlayHud', <PlayHud distanceMeters={888} eraName="SMART INDUSTRY" cookModeActive={true} />],
  ['GameOver', <GameOver hoveredId={null} distanceMeters={888} onRetry={noop} onGoHome={noop} />],
  ['NameEntry', <NameEntry hoveredId={null} name={['A']} onLetter={noop} onDelete={noop} onConfirm={noop} />],
  ['Leaderboard', <Leaderboard hoveredId={null} entries={[]} yourRank={null} highlightRow={null} onHome={noop} />],
  ['ExitConfirm', <ExitConfirm hoveredId={null} onYes={noop} onNo={noop} />],
  ['NoCamera', <NoCamera />],
];

describe('screen visual conformance', () => {
  describe('guideline-01: font sizes sit on the 7/14/21 bitmap grid', () => {
    for (const [name, element] of SCREENS) {
      it(`${name} uses only legal font sizes`, () => {
        const { container } = render(element);
        const offGrid: string[] = [];
        for (const el of Array.from(container.querySelectorAll<HTMLElement>('*'))) {
          // Read the inline style rather than getComputedStyle: jsdom resolves
          // unset sizes to a browser default that is not what this rule is
          // about, and every screen sets its sizes inline.
          const raw = el.style.fontSize;
          if (!raw) continue;
          const px = Number.parseFloat(raw);
          if (!LEGAL_FONT_SIZES.includes(px)) {
            offGrid.push(`${el.id || el.tagName.toLowerCase()}: ${raw}`);
          }
        }
        expect(offGrid).toEqual([]);
      });
    }
  });

  describe('guideline-02: interactive elements clear each other and the stage edge', () => {
    // Reads the same inline geometry the screens declare. Elements are
    // absolutely positioned in a 320x180 stage, so left/top/width/height on
    // the style object is the real layout -- jsdom does no layout of its own.
    type Box = { id: string; left: number; top: number; width: number; height: number };

    function boxesFor(element: ReactElement): Box[] {
      const { container } = render(element);
      const boxes: Box[] = [];
      for (const el of Array.from(container.querySelectorAll<HTMLElement>('[id^="btn-"]'))) {
        const s = el.style;
        // Screens position buttons either with an explicit `left` or centred
        // via left:50% + a translate; only explicit-left boxes can be compared
        // numerically here. Centred ones are covered by the vertical checks.
        const width = Number.parseFloat(s.width);
        const height = Number.parseFloat(s.height);
        const left = s.left.endsWith('%') ? Number.NaN : Number.parseFloat(s.left);
        const top = s.bottom
          ? 180 - Number.parseFloat(s.bottom) - height
          : Number.parseFloat(s.top);
        boxes.push({ id: el.id, left, top, width, height });
      }
      return boxes;
    }

    for (const [name, element] of SCREENS) {
      it(`${name} keeps interactive elements >=6px from the stage edge`, () => {
        const violations: string[] = [];
        for (const b of boxesFor(element)) {
          if (!Number.isNaN(b.left)) {
            if (b.left < 6) violations.push(`${b.id}: left ${b.left} < 6`);
            if (b.left + b.width > 314) violations.push(`${b.id}: right edge ${b.left + b.width} > 314`);
          }
          if (!Number.isNaN(b.top)) {
            if (b.top < 6) violations.push(`${b.id}: top ${b.top} < 6`);
            if (b.top + b.height > 174) violations.push(`${b.id}: bottom edge ${b.top + b.height} > 174`);
          }
        }
        expect(violations).toEqual([]);
      });
    }

    it('Home stacks its three buttons at least 12px apart', () => {
      const boxes = boxesFor(<Home hoveredId={null} onStart={noop} onTutorial={noop} onExit={noop} />)
        .sort((a, b) => a.top - b.top);
      expect(boxes).toHaveLength(3);
      const gaps = [
        boxes[1].top - (boxes[0].top + boxes[0].height),
        boxes[2].top - (boxes[1].top + boxes[1].height),
      ];
      for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(12);
    });

    it('every interactive target meets the 48x20 minimum (letter grid excepted)', () => {
      const violations: string[] = [];
      for (const [name, element] of SCREENS) {
        const { container } = render(element);
        for (const el of Array.from(container.querySelectorAll<HTMLElement>('[id^="btn-"]'))) {
          const w = Number.parseFloat(el.style.width);
          const h = Number.parseFloat(el.style.height);
          if (w < 48 || h < 20) violations.push(`${name}/${el.id}: ${w}x${h}`);
        }
      }
      expect(violations).toEqual([]);
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it FAILS**

Run: `pnpm run test -- conformance.test`

Expected: **multiple failures**, and you must confirm the specific ones below before continuing — a test that passes here proves nothing and means the audit is wrong:
- Font-size failures naming off-grid values on `Attract`, `Home`, `ArmCheck`, `GameOver`, `NameEntry`, `Leaderboard`, `NoCamera`, `PlayHud`, `PositionSetup`, `Countdown`.
- The Home 12px-gap assertion failing with a gap of `8`.
- Edge-margin failures naming `btn-back` (Tutorial, PositionSetup) and `btn-home` (Leaderboard) at 4px.

Record the exact failure list in your report — Tasks 2–4 are judged against it.

- [ ] **Step 3: Commit the failing test**

Committing red is deliberate here: it records the defect set in history before the fix, so the fix's value is auditable.

```bash
git add src/screens/conformance.test.tsx
git commit -m "test: add failing visual-conformance guard for font grid and target spacing"
```

---

### Task 2: Bring every screen font size onto the 7/14/21 grid

**Files:**
- Modify: `src/screens/Attract.tsx`, `Home.tsx`, `ArmCheck.tsx`, `Countdown.tsx`, `PlayHud.tsx`, `GameOver.tsx`, `NameEntry.tsx`, `Leaderboard.tsx`, `NoCamera.tsx`, `PositionSetup.tsx`

**Interfaces:**
- Consumes: nothing new.
- Produces: nothing new. Props, ids, copy, and behavior are untouched.

Apply exactly this table. The "why" column is load-bearing — do not substitute your own judgment for a measured value, and do not "restore" the inventory's 21px logo (see Measured Evidence).

The **Font** column is not decoration — read it before picking the size. `D` = `--font-display` (Press Start 2P), `B` = `--font-body` (VT323, ~40% the width at the same px, so it takes 14px to reach a comparable apparent size).

| File | id | Font | Current | **New** | Why |
| --- | --- | --- | --- | --- | --- |
| `Attract.tsx` | `attract-best` | **B** | 10 | **14** | VT323: 90px at 14px. At 7px it measures 45px — unreadable at 4m. |
| `Attract.tsx` | `attract-logo` | D | 12 | **14** | Primary title. 21px (inventory) = 378px, wider than the stage; 14px = 252px. |
| `Attract.tsx` | `attract-cta` | D | 8 | **7** | Two-line CTA. `RAISE YOUR HAND` = 105px at 7px. |
| `Home.tsx` | `home-title` | D | 10 | **14** | Primary title, 252px at 14px, fits 308px usable. |
| `PositionSetup.tsx` | `pos-status` | D | 8 | **7** | `ARMS NOT VISIBLE` = 112px at 7px; 21px would be 336px and overflow. |
| `ArmCheck.tsx` | `arm-instruction` | D | 8 | **7** | Instruction line. |
| `ArmCheck.tsx` | the `<span>` sub-label nested inside `#arm-instruction` | **B** | 10 | **14** | VT323: `3 REPS TO START` = 84px at 14px, 42px at 7px. Note this is a nested span, not its own id. |
| `Countdown.tsx` | `countdown-number` | D | 32 | **21** | "Very large" per inventory; 21px is the largest legal size. `FLY!` = 84px. |
| `PlayHud.tsx` | `hud-cook` | D | 8 | **7** | Badge. `COOK MODE` = 63px at 7px. Leaves the y60–120 corridor clear. |
| `GameOver.tsx` | `over-title` | D | 14 | **21** | Inventory specifies 21px for `COOKED`; 126px, fits. |
| `GameOver.tsx` | `over-distance` | D | 20 | **21** | "Very large" per inventory. `888 M` = 105px. |
| `GameOver.tsx` | `over-rank` | D | 9 | **7** | `CERTIFIED SIGMA` = 105px at 7px; 21px would be 315px and overflow. |
| `GameOver.tsx` | `over-roast` | **B** | 10 | **14** | VT323 in a `width: 160` panel. A 32-char roast measures 179px at 14px, so it wraps to the 2 lines the inventory allows — that is intended, not overflow. |
| `NameEntry.tsx` | title (`PICK 3 LETTERS`) | D | 9 | **7** | 98px at 7px. |
| `NameEntry.tsx` | name slots | D | 12 | **14** | Single glyph in a 20×24 slot; 14px is legible from 4m and fits. |
| `NameEntry.tsx` | letter cells | D | 8 | **14** | Single glyph in a 26×20 cell (14px wide, fits). This is the inventory's flagged highest-risk screen — legibility matters more here than anywhere. |
| `Leaderboard.tsx` | `lb-title` | D | 10 | **14** | `TODAY'S TOP 10` = 196px at 14px. |
| `Leaderboard.tsx` | row text (`Leaderboard.tsx:61`) | **B** | 10 | **7** | **The one VT323 element that stays at 7px:** the inventory fixes row height at 12px, and 14px VT323 would clip vertically in a 12px row. Flagged for manual QA — if it proves unreadable at 4m, the fix is a taller row, which is an inventory change and out of scope here. |
| `Leaderboard.tsx` | `lb-your-rank` | **B** | 10 | **14** | VT323, not row-height constrained. `YOU: #23` = 45px at 14px. |
| `NoCamera.tsx` | `sys-message` | D | 12 | **14** | `CALL STAFF` = 140px at 14px. Must read from across the booth. |

Already legal — **do not touch**: `PlayHud` `hud-distance` (D, 14) and `hud-era` (B, 7 — the inventory specifies 7px for it explicitly), `ExitConfirm` `exit-question` (D, 14), `Tutorial` `tut-step` (B, 14; longest step `1. STAND ON THE MARK` fits comfortably in VT323 at 14px).

- [ ] **Step 1: Apply the table**

Change only the `fontSize` value in each listed inline style. Do not restructure the JSX, rename anything, or adjust positions — positions are Task 3.

- [ ] **Step 2: Run the font-size half of the conformance test**

Run: `pnpm run test -- conformance.test`
Expected: **all "uses only legal font sizes" tests now PASS.** The spacing/edge tests still fail — that is Task 3's job. Confirm the font failures you recorded in Task 1 are gone.

- [ ] **Step 3: Run the full suite and the type check**

Run: `pnpm run test`
Expected: every previously passing test still passes (150 before this plan, plus the new conformance tests), with only the known Task-3 spacing failures outstanding.

Run: `npx tsc --noEmit -p tsconfig.json`
Expected: `No errors found`.

- [ ] **Step 4: Commit**

```bash
git add src/screens/
git commit -m "fix: bring every screen font size onto the 7/14/21 bitmap grid

A bitmap font rendered at 8/9/10/12/20/32px falls between pixels and reads as
broken from booth distance -- guideline-01 permits only 7/14/21 (1x/2x/3x of
the grid). 19 of 24 declarations were off-grid.

attract-logo deliberately does NOT take the inventory's 21px: that value was
written for the old CURL OR COOKED name. LOOKSMAXXING EAGLE measures 378px at
21px against a 320px stage, so the logo is 14px (252px)."
```

---

### Task 3: Fix gesture-target spacing and stage-edge margins

**Files:**
- Modify: `src/screens/Home.tsx`, `GameOver.tsx`, `ExitConfirm.tsx`, `Tutorial.tsx`, `PositionSetup.tsx`, `Leaderboard.tsx`

**Interfaces:**
- Consumes / Produces: nothing new. Positions only.

`guideline-02` requires **≥12px between interactive elements** (a hand tracked from 2m jitters several pixels; 8px apart means dwelling on the wrong button) and **≥6px from any stage edge** ("corners are both the hardest region to reach and the first place tracking degrades").

- [ ] **Step 1: Re-space Home's three buttons**

Currently `top: 70 / 102 / 134` with `height: 24` → gaps of **8px**. Change to `top: 70 / 106 / 142`:

```
btn-start     top: 70   ends 94
btn-tutorial  top: 106  ends 130   gap 12 ✓
btn-exit      top: 142  ends 166   gap 12 ✓, bottom margin 180-166 = 14 ✓
```

In `src/screens/Home.tsx`, change `top: 102` to `top: 106` and `top: 134` to `top: 142`. Leave `btn-start` at `top: 70`.

- [ ] **Step 2: Re-space Game Over's side-by-side buttons**

Currently both at `top: 130`, offset with `transform: 'translate(calc(-100% - 4px), 0)'` and `transform: 'translate(4px, 0)'` → a **8px** horizontal gap. Change both offsets to 6px for a 12px gap:

- `btn-retry`: `translate(calc(-100% - 6px), 0)`
- `btn-home`: `translate(6px, 0)`

Two 72px buttons plus a 12px gap = 156px centred on a 320px stage → 82px clear on each side. Well inside the edge margin.

- [ ] **Step 3: Apply the same 12px gap to Exit Confirm**

`src/screens/ExitConfirm.tsx` positions `btn-yes` and `btn-no` (64×24) side by side at `top: 100` using the same translate pattern. Set the same 6px-per-side offsets so the gap is 12px. Two 64px buttons + 12px = 140px centred → 90px clear each side.

Note `btn-no` carries the default highlight (inventory: "so hesitation resolves to staying") — do not change which button is highlighted.

- [ ] **Step 4: Pull the four edge-hugging buttons in to 6px**

These sit at 4px from the stage edge. Change each `4` to `6`:

| File | id | Current | New |
| --- | --- | --- | --- |
| `Tutorial.tsx` | `btn-back` | `left: 4, bottom: 4` | `left: 6, bottom: 6` |
| `PositionSetup.tsx` | `btn-back` | `left: 4, bottom: 4` | `left: 6, bottom: 6` |
| `Leaderboard.tsx` | `btn-home` | `bottom: 4` | `bottom: 6` |

Leave non-interactive decoration (`goat-sprite`, `hud-goat-bubble`, `hud-light`, `attract-best`) where it is — the 6px rule in `guideline-02` governs interactive elements, and the HUD's corner positions come from `guideline-04`.

- [ ] **Step 5: Run the conformance test — it must now be fully green**

Run: `pnpm run test -- conformance.test`
Expected: **all tests pass**, including the Home 12px-gap assertion and every edge-margin check.

- [ ] **Step 6: Run the full suite and the type check**

Run: `pnpm run test`
Expected: all tests pass.

Run: `npx tsc --noEmit -p tsconfig.json`
Expected: `No errors found`.

**If any pre-existing test broke:** a screen test may assert an old coordinate. Fix the *test's* expectation to the new coordinate only if the new coordinate is the one this plan specifies — never move a button back to satisfy a stale assertion. Report any such change.

- [ ] **Step 7: Commit**

```bash
git add src/screens/
git commit -m "fix: honour the 12px target gap and 6px stage-edge margin

Home's buttons sat 8px apart and Game Over's 8px apart, against guideline-02's
12px minimum; four back/home buttons sat 4px from the stage edge against its
6px minimum. A hand tracked from 2m jitters several pixels, so an 8px gap
means dwelling on the neighbouring button."
```

---

### Task 4: Delete the dead marketing scaffold

**Files:**
- Delete: `src/App.tsx`, `src/components/Hero.tsx`, `GameStage.tsx`, `HowToPlay.tsx`, `Eras.tsx`, `Characters.tsx`, `TopNav.tsx`, `PixelEagle.tsx`, `Footer.tsx`, `Leaderboard.tsx`

**Interfaces:**
- Consumes / Produces: nothing. These files have no importer.

`src/main.tsx` mounts `KioskApp`; `App.tsx` is never imported. `App.tsx` is the only importer of the nine components, so the whole tree is unreachable. They also hold ~40 off-grid font sizes that make any future conformance grep useless.

- [ ] **Step 1: Prove they are dead before deleting anything**

Run each and confirm the stated result. **If any command prints an unexpected importer, stop and report** — do not delete a file something references.

```bash
grep -rn "from ['\"].*\/App['\"]\|from ['\"]\.\/App['\"]" src/ --include=*.ts --include=*.tsx
```
Expected: no output.

```bash
grep -rn "components/\(Hero\|GameStage\|HowToPlay\|Eras\|Characters\|TopNav\|PixelEagle\|Footer\|Leaderboard\)" src/ --include=*.ts --include=*.tsx
```
Expected: only matches inside `src/App.tsx` itself.

```bash
grep -rn "PixelButton" src/ --include=*.tsx | grep -v "^src/components/PixelButton"
```
Expected: **many matches across `src/screens/`.** This confirms `PixelButton.tsx` is live and must be **kept** — it is the one component in that directory the screens depend on.

- [ ] **Step 2: Delete the files**

```bash
git rm src/App.tsx src/components/Hero.tsx src/components/GameStage.tsx \
  src/components/HowToPlay.tsx src/components/Eras.tsx src/components/Characters.tsx \
  src/components/TopNav.tsx src/components/PixelEagle.tsx src/components/Footer.tsx \
  src/components/Leaderboard.tsx
```

- [ ] **Step 3: Verify nothing broke**

Run: `pnpm run test`
Expected: all tests pass, including `src/components/PixelButton.test.tsx`, which must still exist and still pass.

Run: `npx tsc --noEmit -p tsconfig.json`
Expected: `No errors found`.

Run: `pnpm run build`
Expected: a clean production build. This is the real check that nothing imported the deleted tree — the dev server tolerates unreferenced files, a build resolves the whole graph.

- [ ] **Step 4: Confirm the conformance grep is now clean**

```bash
grep -rn "text-\[[0-9]*px\]" src/components/
```
Expected: no output — the only remaining component, `PixelButton.tsx`, uses `text-[7px]`, so this should return just that one line. Record the actual output in your report.

- [ ] **Step 5: Commit**

```bash
git commit -m "chore: delete the dead Figma marketing scaffold

src/main.tsx mounts KioskApp; App.tsx was never imported, and it was the only
importer of these nine components. They also carried ~40 off-grid font sizes
that made any conformance grep over src/components/ useless.

PixelButton.tsx is deliberately kept -- every kiosk screen imports it."
```

---

## Manual QA (booth-realistic — the tester complaint is the acceptance bar)

The automated tests prove the rules hold; only a human at booth distance can confirm the screens actually *look* right. Run `RUN-GAME.command` with a real camera and check:

- [ ] **Attract:** `LOOKSMAXXING EAGLE` sits fully on screen with clear margin on both sides — no clipping at either end. This is the value the inventory doc had wrong.
- [ ] **Home:** all three button labels sit inside their buttons with visible margin, and the three buttons are visibly further apart than before.
- [ ] **Game Over:** `RETRY` and `HOME` each sit inside their own button and no longer touch each other — this is the exact defect in the tester's screenshot.
- [ ] **Every screen:** text looks crisp, not blurry or half-pixel. Blurriness anywhere means an off-grid size survived — report the screen.
- [ ] **Leaderboard rows specifically:** these are the one element forced to stay at 7px VT323 by the inventory's 12px row height, and 7px VT323 is roughly half the apparent size of 7px Press Start 2P. Read the rows from 4m. If they are not legible, say so — the fix is a taller row, which changes the inventory doc and is deliberately out of this plan's scope.
- [ ] **Name Entry** (flagged highest-risk): dwell-select several letters from ~2m. Letters should be readable and selectable without hitting neighbours.
- [ ] **Play HUD:** the HUD still leaves the middle band (y 60–120) visually clear for the bird.
- [ ] Read every screen from **4 metres**. `guideline-02` sets that as the real bar, not desk distance.

## Out of scope (deliberately)

- **Real sprite art and audio** — blocked on Figma PNG/audio exports; `public/assets.json` is still all `PLACEHOLDER`. Covered by the Phase 4C plan.
- **Leaderboard persistence, Goat roast copy, operator keys `K`/`E`** — covered by the Phase 4B plan; `main.tsx` still passes `entries={[]}`.
- **Any behavior change.** If this pass surfaces a behavioral bug, report it rather than fixing it here.
