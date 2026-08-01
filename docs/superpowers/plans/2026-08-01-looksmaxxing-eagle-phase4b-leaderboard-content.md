# LOOKSMAXXING EAGLE — Phase 4B (Leaderboard & Content) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the leaderboard real — scores that persist across sessions, reset daily, place the player, and can be cleared or exported by an operator — and fill the Goat's roast panel, which currently renders a non-breaking space.

**Architecture:** A pure, directly-tested `src/data/leaderboard.ts` owns all record logic (insert, sort, top-10, rank lookup, day-boundary reset, CSV serialisation) with `localStorage` reached only through a thin injected storage port, so every rule is unit-testable without a browser. `main.tsx` wires it to the four sites that currently pass placeholder literals. Roast lines are copy, not art, so they live in `src/data/copy.ts` alongside the existing rank ladder.

**Tech Stack:** Unchanged — Vite 8, React 19, TypeScript 5.7 strict, Tailwind v4, Vitest, pnpm. No new dependencies.

## Context

Phase 2 built the Leaderboard and Name Entry screens; Phase 3 made the score real; Phase 4A made every screen visually conformant. The leaderboard itself is still a shell. In `src/main.tsx` today:

- `<Leaderboard entries={[]} yourRank={null} highlightRow={null} …/>` (~line 342) — always an empty table.
- `<Attract bestTodayMeters={0} />` (~line 295) — always zero.
- `#over-roast` in `GameOver.tsx` renders `&nbsp;`.
- Operator keys `K` (clear leaderboard) and `E` (export CSV) are documented no-ops in `main.tsx`'s key handler.

The screen's own comment says it: *"Placeholder empty array is fine for Phase 2 — real persistence is Phase 4's `data/leaderboard.ts`."* This plan is that file.

The contract already exists and does not change: `LeaderboardEntry = { name: string; meters: number; rank: string }`, exported from `src/screens/Leaderboard.tsx`. Rank titles already exist as `RANK_TITLES` + `rankTitleForMeters()` in `src/data/copy.ts` and are the real spec, not placeholders — reuse them, do not restate the ladder.

**Global Constraint 1 forbids network requests at runtime**, so persistence is `localStorage`. That is also the right call for a booth machine that may be offline.

## Measured / Verified Facts

- `guideline-04-inventory.md:141-149` fixes the Leaderboard contract: title `TODAY'S TOP 10`; rows `lb-row-0` … `lb-row-9` showing rank · name · meters · rank title at **12px row height**; `lb-highlight` **blinks for 3 seconds**; `lb-your-rank` is shown **only when the player is outside the top 10**, formatted `YOU: #23`.
- `guideline-04-inventory.md:120` fixes the roast: `over-roast`, **2 lines maximum**.
- Phase 4A gave `#over-roast` `height: 28`, `lineHeight: '14px'`, `overflow: hidden` — exactly two 14px lines. **A third line is clipped, by design.** Roast copy must fit two lines.
- `#over-roast` is VT323 at 14px in a **160px-wide** box. VT323 advances 0.400 em/char, so 14px gives 5.6px/char → **28 characters per line, 56 per roast**. This was measured against the shipped `vt323.woff2`, not estimated.
- `SYSTEM.leaderboardScreenMs = 10000` and `SYSTEM.scoreScreenMs = 8000` already exist in `src/config.ts`.
- Name Entry produces a 3-character name (`enteredName: string[]`, length 3).
- `main.tsx`'s `gameOver` effect already routes on a top-10 threshold: `distanceMeters >= 200 ? 'MADE_TOP_10' : 'DID_NOT_MAKE_TOP_10'`. **That hardcoded 200 is a Phase 2 stand-in and this plan replaces it** with a real "does this beat the current 10th place?" query.

## Global Constraints

Binding on every task:

1. **Zero network requests at runtime.** Persistence is `localStorage` only; CSV export is a local `Blob` download, never an upload.
2. All tuning numbers in `src/config.ts` — no new magic numbers in screen or data code.
3. All player-facing text in `src/data/copy.ts`.
4. Only `7`, `14`, or `21` px font sizes (Phase 4A's conformance test enforces this and must stay green).
5. **12px minimum gap between interactive elements; 6px minimum from any stage edge; 48×20 minimum target** (letter-grid exception only).
6. No partial opacity; `border-radius: 0`; no gradients; integer pixel coordinates.
7. **Every id stays exactly as specified** in `guideline-04-inventory.md`. `lb-row-0` … `lb-row-9`, `lb-highlight`, `lb-your-rank`, `over-roast`.
8. **Never draw or generate art.** Roast lines are text; that is copy, not art.
9. **A corrupt or unreadable store must never crash the kiosk.** Any parse failure degrades to an empty leaderboard, because a booth machine cannot show a stack trace to the public.
10. `pnpm run test`, `npx tsc --noEmit -p tsconfig.json`, and `pnpm run build` must all pass clean before every commit.

---

## File Structure

```
src/
├── config.ts                     # MODIFIED — add LEADERBOARD tuning block
├── data/
│   ├── leaderboard.ts            # NEW — pure record logic + storage port
│   ├── leaderboard.test.ts       # NEW
│   ├── copy.ts                   # MODIFIED — add roast lines + operator confirm copy
│   └── copy.test.ts              # MODIFIED — assert roast lines fit the 2x28 budget
├── screens/
│   └── GameOver.tsx              # MODIFIED — render the roast prop
└── main.tsx                      # MODIFIED — wire persistence, K/E keys, real top-10 test
    main.wiring.test.tsx          # MODIFIED — end-to-end: score -> name -> stored -> displayed
```

---

### Task 1: Config + the pure leaderboard core

**Files:**
- Modify: `src/config.ts`
- Create: `src/data/leaderboard.ts`
- Test: `src/data/leaderboard.test.ts`

**Interfaces:**
- Consumes: `LeaderboardEntry` from `../screens/Leaderboard`; `rankTitleForMeters` from `./copy`.
- Produces:
  ```ts
  interface StoredBoard { day: string; entries: LeaderboardEntry[] }
  interface StoragePort { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
  function todayKey(now: Date): string                                    // 'YYYY-MM-DD' local time
  function loadBoard(store: StoragePort, now: Date): LeaderboardEntry[]
  function saveBoard(store: StoragePort, now: Date, entries: LeaderboardEntry[]): void
  function insertScore(entries: LeaderboardEntry[], name: string, meters: number): { entries: LeaderboardEntry[]; index: number }
  function qualifiesForTop10(entries: LeaderboardEntry[], meters: number): boolean
  function placementFor(entries: LeaderboardEntry[], meters: number): number   // 1-based
  function bestToday(entries: LeaderboardEntry[]): number
  function clearBoard(store: StoragePort): void
  function toCsv(entries: LeaderboardEntry[]): string
  ```
  Consumed by Tasks 3 and 4.

- [ ] **Step 1: Add the config block**

In `src/config.ts`, after the existing `SYSTEM` export:

```ts
export const LEADERBOARD = {
  /** localStorage key. Namespaced so a shared booth browser can't collide. */
  storageKey: 'looksmaxxing-eagle.leaderboard.v1',
  /** The board shows and keeps this many entries -- guideline-04: TODAY'S TOP 10. */
  size: 10,
  /** lb-highlight blinks this long for a newly-added row (guideline-04). */
  highlightMs: 3000,
};
```

- [ ] **Step 2: Write the failing test**

```ts
// src/data/leaderboard.test.ts
import { describe, it, expect } from 'vitest';
import {
  todayKey, loadBoard, saveBoard, insertScore, qualifiesForTop10,
  placementFor, bestToday, clearBoard, toCsv, type StoragePort,
} from './leaderboard';
import { LEADERBOARD } from '../config';
import type { LeaderboardEntry } from '../screens/Leaderboard';

// In-memory StoragePort. The point of injecting the port is that none of these
// rules need a browser to be proven.
function memoryStore(initial: Record<string, string> = {}): StoragePort & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
    removeItem: (k) => { delete data[k]; },
  };
}

const e = (name: string, meters: number, rank = 'MID'): LeaderboardEntry => ({ name, meters, rank });
const DAY1 = new Date('2026-08-01T10:00:00');
const DAY2 = new Date('2026-08-02T10:00:00');

describe('todayKey', () => {
  it('is a local-time YYYY-MM-DD stamp', () => {
    expect(todayKey(new Date('2026-08-01T10:00:00'))).toBe('2026-08-01');
  });
  it('does not roll over at 23:59 local time', () => {
    expect(todayKey(new Date('2026-08-01T23:59:00'))).toBe('2026-08-01');
  });
});

describe('loadBoard', () => {
  it('is empty when nothing is stored', () => {
    expect(loadBoard(memoryStore(), DAY1)).toEqual([]);
  });

  it('returns entries saved on the same day', () => {
    const store = memoryStore();
    saveBoard(store, DAY1, [e('ABC', 300)]);
    expect(loadBoard(store, DAY1)).toEqual([e('ABC', 300)]);
  });

  it("drops yesterday's entries -- the board is TODAY'S top 10", () => {
    const store = memoryStore();
    saveBoard(store, DAY1, [e('ABC', 300)]);
    expect(loadBoard(store, DAY2)).toEqual([]);
  });

  it('degrades to empty on malformed JSON rather than throwing', () => {
    const store = memoryStore({ [LEADERBOARD.storageKey]: '{not json' });
    expect(() => loadBoard(store, DAY1)).not.toThrow();
    expect(loadBoard(store, DAY1)).toEqual([]);
  });

  it('degrades to empty when the stored shape is wrong', () => {
    const store = memoryStore({ [LEADERBOARD.storageKey]: '{"day":"2026-08-01","entries":"nope"}' });
    expect(loadBoard(store, DAY1)).toEqual([]);
  });

  it('drops individual entries that are not well-formed', () => {
    const store = memoryStore({
      [LEADERBOARD.storageKey]: JSON.stringify({
        day: '2026-08-01',
        entries: [{ name: 'ABC', meters: 300, rank: 'BIG W' }, { name: 'BAD' }, null],
      }),
    });
    expect(loadBoard(store, DAY1)).toEqual([e('ABC', 300, 'BIG W')]);
  });

  it('survives a storage port that throws (private mode / quota)', () => {
    const hostile: StoragePort = {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
      removeItem: () => { throw new Error('denied'); },
    };
    expect(() => loadBoard(hostile, DAY1)).not.toThrow();
    expect(loadBoard(hostile, DAY1)).toEqual([]);
    expect(() => saveBoard(hostile, DAY1, [e('ABC', 1)])).not.toThrow();
  });
});

describe('insertScore', () => {
  it('sorts by meters descending and reports the new index', () => {
    const { entries, index } = insertScore([e('AAA', 100), e('CCC', 50)], 'BBB', 75);
    expect(entries.map((x) => x.name)).toEqual(['AAA', 'BBB', 'CCC']);
    expect(index).toBe(1);
  });

  it('stamps the rank title from the distance', () => {
    const { entries } = insertScore([], 'ABC', 500);
    expect(entries[0].rank).toBe('GOATED');
  });

  it('truncates to LEADERBOARD.size', () => {
    const full = Array.from({ length: 10 }, (_, i) => e(`P${i}`, 1000 - i * 10));
    const { entries } = insertScore(full, 'NEW', 5);
    expect(entries).toHaveLength(LEADERBOARD.size);
    expect(entries.some((x) => x.name === 'NEW')).toBe(false);
  });

  it('a tie places the newcomer BELOW the incumbent (first to set it keeps the higher slot)', () => {
    const { entries, index } = insertScore([e('OLD', 200)], 'NEW', 200);
    expect(entries.map((x) => x.name)).toEqual(['OLD', 'NEW']);
    expect(index).toBe(1);
  });

  it('returns -1 as the index when the score did not make the board', () => {
    const full = Array.from({ length: 10 }, (_, i) => e(`P${i}`, 1000 - i * 10));
    const { index } = insertScore(full, 'NEW', 5);
    expect(index).toBe(-1);
  });
});

describe('qualifiesForTop10', () => {
  it('is true while the board has room', () => {
    expect(qualifiesForTop10([e('AAA', 900)], 1)).toBe(true);
  });
  it('is true when the score beats the current last place', () => {
    const full = Array.from({ length: 10 }, (_, i) => e(`P${i}`, 1000 - i * 10));
    expect(qualifiesForTop10(full, 950)).toBe(true);
  });
  it('is false when the score only ties last place (incumbent keeps the slot)', () => {
    const full = Array.from({ length: 10 }, (_, i) => e(`P${i}`, 1000 - i * 10));
    expect(qualifiesForTop10(full, 910)).toBe(false);
  });
});

describe('placementFor', () => {
  it('is 1-based', () => {
    expect(placementFor([e('AAA', 100)], 200)).toBe(1);
    expect(placementFor([e('AAA', 100)], 50)).toBe(2);
  });
  it('counts every entry that beat you, even beyond the stored top 10', () => {
    const full = Array.from({ length: 10 }, (_, i) => e(`P${i}`, 1000 - i * 10));
    expect(placementFor(full, 5)).toBe(11);
  });
});

describe('bestToday', () => {
  it('is 0 for an empty board', () => {
    expect(bestToday([])).toBe(0);
  });
  it('is the top score', () => {
    expect(bestToday([e('AAA', 412), e('BBB', 100)])).toBe(412);
  });
});

describe('clearBoard', () => {
  it('removes the stored board', () => {
    const store = memoryStore();
    saveBoard(store, DAY1, [e('ABC', 300)]);
    clearBoard(store);
    expect(loadBoard(store, DAY1)).toEqual([]);
  });
});

describe('toCsv', () => {
  it('emits a header plus one row per entry', () => {
    const csv = toCsv([e('ABC', 300, 'BIG W'), e('XYZ', 100, 'MID')]);
    expect(csv.split('\n')).toEqual([
      'rank,name,meters,title',
      '1,ABC,300,BIG W',
      '2,XYZ,100,MID',
    ]);
  });
  it('is header-only for an empty board', () => {
    expect(toCsv([])).toBe('rank,name,meters,title');
  });
  it('quotes any field containing a comma so the CSV cannot be broken by copy', () => {
    expect(toCsv([e('ABC', 1, 'BIG, W')])).toContain('"BIG, W"');
  });
});
```

- [ ] **Step 3: Run to verify it fails**

Run: `pnpm run test -- leaderboard.test`
Expected: FAIL — `./leaderboard` does not exist.

- [ ] **Step 4: Implement**

```ts
// src/data/leaderboard.ts
//
// Pure leaderboard record logic. localStorage is reached only through an
// injected StoragePort, so every rule here is provable without a browser --
// the same reasoning behind src/vision/'s pure step functions.
//
// Global Constraint 9: a booth kiosk cannot show a stack trace to the public,
// so every read path degrades to an empty board rather than throwing. That
// includes a storage port that throws outright (Safari private mode, quota).
import { LEADERBOARD } from '../config';
import { rankTitleForMeters } from './copy';
import type { LeaderboardEntry } from '../screens/Leaderboard';

export interface StoredBoard {
  day: string;
  entries: LeaderboardEntry[];
}

/** The slice of the Storage interface this module uses. */
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Local-time YYYY-MM-DD. Deliberately NOT toISOString(), which is UTC and
 *  would roll the board over mid-evening for booths west of Greenwich. */
export function todayKey(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isEntry(value: unknown): value is LeaderboardEntry {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.name === 'string' && typeof v.meters === 'number' && typeof v.rank === 'string';
}

export function loadBoard(store: StoragePort, now: Date): LeaderboardEntry[] {
  let raw: string | null;
  try {
    raw = store.getItem(LEADERBOARD.storageKey);
  } catch {
    return [];
  }
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (typeof parsed !== 'object' || parsed === null) return [];

  const board = parsed as Partial<StoredBoard>;
  if (board.day !== todayKey(now)) return [];
  if (!Array.isArray(board.entries)) return [];

  return board.entries.filter(isEntry).slice(0, LEADERBOARD.size);
}

export function saveBoard(store: StoragePort, now: Date, entries: LeaderboardEntry[]): void {
  const board: StoredBoard = { day: todayKey(now), entries: entries.slice(0, LEADERBOARD.size) };
  try {
    store.setItem(LEADERBOARD.storageKey, JSON.stringify(board));
  } catch {
    // Full or denied storage must not take the booth down; the round still
    // played and the score is still on screen. Nothing to recover here.
  }
}

export function insertScore(
  entries: LeaderboardEntry[],
  name: string,
  meters: number,
): { entries: LeaderboardEntry[]; index: number } {
  const fresh: LeaderboardEntry = { name, meters, rank: rankTitleForMeters(meters) };
  // Strictly-greater keeps an incumbent above a tie: the first player to reach
  // a score keeps the better slot, which is the fair reading of a shared board.
  const insertAt = entries.findIndex((x) => fresh.meters > x.meters);
  const next = [...entries];
  next.splice(insertAt === -1 ? next.length : insertAt, 0, fresh);

  const trimmed = next.slice(0, LEADERBOARD.size);
  const index = trimmed.indexOf(fresh);
  return { entries: trimmed, index };
}

export function qualifiesForTop10(entries: LeaderboardEntry[], meters: number): boolean {
  if (entries.length < LEADERBOARD.size) return true;
  return meters > entries[entries.length - 1].meters;
}

/** 1-based placement, counting everyone who beat this score. */
export function placementFor(entries: LeaderboardEntry[], meters: number): number {
  return entries.filter((x) => x.meters >= meters).length + 1;
}

export function bestToday(entries: LeaderboardEntry[]): number {
  return entries.length === 0 ? 0 : Math.max(...entries.map((x) => x.meters));
}

export function clearBoard(store: StoragePort): void {
  try {
    store.removeItem(LEADERBOARD.storageKey);
  } catch {
    // Same reasoning as saveBoard.
  }
}

function csvField(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(entries: LeaderboardEntry[]): string {
  const header = 'rank,name,meters,title';
  const rows = entries.map((x, i) => [i + 1, x.name, x.meters, x.rank].map(csvField).join(','));
  return [header, ...rows].join('\n');
}
```

- [ ] **Step 5: Run to verify it passes**

Run: `pnpm run test -- leaderboard.test`
Expected: PASS, all assertions.

- [ ] **Step 6: Full suite + type check**

Run: `pnpm run test` — everything green (193 before this task).
Run: `npx tsc --noEmit -p tsconfig.json` — clean.

- [ ] **Step 7: Commit**

```bash
git add src/config.ts src/data/leaderboard.ts src/data/leaderboard.test.ts
git commit -m "feat: add pure leaderboard record logic with an injected storage port"
```

---

### Task 2: Goat roast copy

**Files:**
- Modify: `src/data/copy.ts`
- Modify: `src/data/copy.test.ts`
- Modify: `src/screens/GameOver.tsx`

**Interfaces:**
- Consumes: `RANK_TITLES` from `./copy`.
- Produces: `function roastForMeters(meters: number): string` and `COPY.gameOver.roastFallback`. Consumed by Task 3.

The Goat is the game's voice. Its roast is the last thing a player reads, so it must land in **two lines of 28 characters** — Phase 4A clipped `#over-roast` to exactly that (`height: 28`, `lineHeight: '14px'`, `overflow: hidden`). A longer line is silently truncated, so the test below enforces the budget rather than trusting the author.

- [ ] **Step 1: Write the failing test**

Add to `src/data/copy.test.ts`:

```ts
import { roastForMeters, RANK_TITLES, COPY } from './copy';

describe('roastForMeters', () => {
  // #over-roast is VT323 14px in a 160px box. VT323 advances 0.400 em/char,
  // so 14px => 5.6px/char => 28 chars per line, and Phase 4A clipped the box
  // to exactly 2 lines. A roast over 56 chars is silently truncated on screen.
  const MAX_CHARS = 56;

  it('returns a roast for every rank band', () => {
    for (const rank of RANK_TITLES) {
      expect(roastForMeters(rank.minMeters).length).toBeGreaterThan(0);
    }
  });

  it('every roast fits the 2 x 28 character budget', () => {
    for (const rank of RANK_TITLES) {
      const roast = roastForMeters(rank.minMeters);
      expect(roast.length, `roast for ${rank.title}: "${roast}"`).toBeLessThanOrEqual(MAX_CHARS);
    }
  });

  it('no single word is longer than one line, which would break wrapping', () => {
    for (const rank of RANK_TITLES) {
      for (const word of roastForMeters(rank.minMeters).split(' ')) {
        expect(word.length, `word "${word}"`).toBeLessThanOrEqual(28);
      }
    }
  });

  it('is uppercase -- all interface copy is uppercase (guideline-01)', () => {
    for (const rank of RANK_TITLES) {
      const roast = roastForMeters(rank.minMeters);
      expect(roast).toBe(roast.toUpperCase());
    }
  });

  it('gives a different roast to the bottom and top bands', () => {
    expect(roastForMeters(0)).not.toBe(roastForMeters(800));
  });

  it('is stable for a given distance (no randomness -- the same run roasts the same)', () => {
    expect(roastForMeters(275)).toBe(roastForMeters(275));
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm run test -- copy.test`
Expected: FAIL — `roastForMeters` is not exported.

- [ ] **Step 3: Add the copy**

In `src/data/copy.ts`, after `rankTitleForMeters`:

```ts
// The Goat's roast, keyed to the same distance bands as the rank ladder.
// Budget: #over-roast is VT323 14px in a 160px box, clipped by Phase 4A to
// exactly 2 lines -- 28 chars per line, 56 total. Anything longer is silently
// truncated on screen, so copy.test.ts enforces the budget.
const ROASTS = [
  { minMeters: 0,   line: 'MY GRANDMA CURLS HARDER' },
  { minMeters: 50,  line: 'BARELY LEFT THE GROUND' },
  { minMeters: 150, line: 'OK, SOMETHING IS COOKING' },
  { minMeters: 300, line: 'THE BARBELL FEARS YOU NOW' },
  { minMeters: 500, line: 'CERTIFIED WING WORK' },
  { minMeters: 800, line: 'THE GOAT BOWS TO YOU' },
] as const;

export function roastForMeters(meters: number): string {
  let line: string = ROASTS[0].line;
  for (const roast of ROASTS) {
    if (meters >= roast.minMeters) line = roast.line;
  }
  return line;
}
```

And add to `COPY.gameOver`:

```ts
  gameOver: {
    title: 'COOKED',
    retry: 'RETRY',
    home: 'HOME',
    roastFallback: '',
  },
```

- [ ] **Step 4: Render the roast**

`GameOver.tsx` currently renders `&nbsp;` in `#over-roast`. Add a `roast` prop and render it, keeping every existing style property Phase 4A set (`top: 100`, `width: 160`, `height: 28`, `lineHeight: '14px'`, `overflow: 'hidden'`, `fontSize: 14`) — those are load-bearing and a conformance test asserts them.

```tsx
export function GameOver({
  hoveredId,
  distanceMeters,
  roast,
  onRetry,
  onGoHome,
}: {
  hoveredId: string | null;
  distanceMeters: number;
  roast: string;
  onRetry: () => void;
  onGoHome: () => void;
}) {
```

and in the `#over-roast` div, replace `&nbsp;` with `{roast}`.

- [ ] **Step 5: Run tests**

Run: `pnpm run test`
Expected: `copy.test` passes. A TypeScript error will appear in `main.tsx` because it does not yet pass `roast` — **that is expected**, Task 3 closes it. Confirm the error is only that missing prop.

- [ ] **Step 6: Commit**

```bash
git add src/data/copy.ts src/data/copy.test.ts src/screens/GameOver.tsx
git commit -m "feat: give the Goat real roast lines, budgeted to the 2x28 char panel"
```

---

### Task 3: Wire persistence into the app

**Files:**
- Modify: `src/main.tsx`
- Modify: `src/main.wiring.test.tsx`

**Interfaces:**
- Consumes: everything from Tasks 1 and 2.
- Produces: no new exports.

- [ ] **Step 1: Hold the board in state, seeded from storage**

Add near the other session state in `KioskApp`:

```tsx
  // The board is read once at mount and kept in state; every write goes through
  // saveBoard so storage and state can never disagree. `window.localStorage` is
  // passed as the StoragePort -- the pure module never reaches for a global.
  const [board, setBoard] = useState<LeaderboardEntry[]>(() =>
    loadBoard(window.localStorage, new Date()),
  );
  const [highlightRow, setHighlightRow] = useState<number | null>(null);
```

- [ ] **Step 2: Replace the hardcoded top-10 threshold**

The `gameOver` effect currently reads `distanceMeters >= 200`, a Phase 2 stand-in. Replace it with the real question:

```tsx
  useEffect(() => {
    if (screen !== 'gameOver') return;
    const timer = setTimeout(() => {
      dispatch({ type: qualifiesForTop10(board, distanceMeters) ? 'MADE_TOP_10' : 'DID_NOT_MAKE_TOP_10' });
    }, SYSTEM.scoreScreenMs);
    return () => clearTimeout(timer);
  }, [screen, distanceMeters, board, dispatch]);
```

- [ ] **Step 3: Commit the score when the name is confirmed**

`onNameConfirm` currently only dispatches. It must also record the score. Note the ordering: insert, persist, remember the highlight row, then navigate.

```tsx
  const onNameConfirm = useCallback(() => {
    const { entries, index } = insertScore(board, enteredName.join(''), distanceMeters);
    saveBoard(window.localStorage, new Date(), entries);
    setBoard(entries);
    setHighlightRow(index === -1 ? null : index);
    dispatch({ type: 'NAME_CONFIRMED' });
  }, [board, enteredName, distanceMeters, dispatch]);
```

- [ ] **Step 4: Clear the highlight after its 3 seconds**

`guideline-04` says `lb-highlight` blinks for 3 seconds, and `LEADERBOARD.highlightMs` holds that value:

```tsx
  useEffect(() => {
    if (screen !== 'leaderboard' || highlightRow === null) return;
    const timer = setTimeout(() => setHighlightRow(null), LEADERBOARD.highlightMs);
    return () => clearTimeout(timer);
  }, [screen, highlightRow]);
```

- [ ] **Step 5: Feed the three screens**

```tsx
      case 'attract':
        return <Attract bestTodayMeters={bestToday(board)} />;
```

```tsx
      case 'gameOver':
        return (
          <GameOver
            hoveredId={hoveredId}
            distanceMeters={distanceMeters}
            roast={roastForMeters(distanceMeters)}
            onRetry={onRetry}
            onGoHome={onGoHome}
          />
        );
```

```tsx
      case 'leaderboard': {
        // yourRank is shown only when the player is outside the top 10
        // (guideline-04). Inside it, the highlighted row already says it.
        const placement = placementFor(board, distanceMeters);
        return (
          <Leaderboard
            hoveredId={hoveredId}
            entries={board}
            yourRank={placement > LEADERBOARD.size ? placement : null}
            highlightRow={highlightRow}
            onHome={onLeaderboardDone}
          />
        );
      }
```

- [ ] **Step 6: Add the imports**

```tsx
import { loadBoard, saveBoard, insertScore, qualifiesForTop10, placementFor, bestToday } from './data/leaderboard';
import { roastForMeters } from './data/copy';
import type { LeaderboardEntry } from './screens/Leaderboard';
```

and add `LEADERBOARD` to the existing `./config` import.

- [ ] **Step 7: Write the integration test**

Add to `src/main.wiring.test.tsx`. This is the test that proves the whole chain, so it must assert on real stored bytes, not on a mock:

```tsx
  it('a completed run is written to localStorage and shows up on the leaderboard', () => {
    window.localStorage.clear();

    // Drive the router to Name Entry the way the existing tests in this file
    // do, confirm a 3-letter name, then assert the board was persisted.
    // (Follow the navigation helper already established in this file rather
    // than inventing a second one.)
    // ... navigate to nameEntry, enter 'ABC', confirm ...

    const raw = window.localStorage.getItem('looksmaxxing-eagle.leaderboard.v1');
    expect(raw).not.toBeNull();
    const stored = JSON.parse(raw!);
    expect(stored.entries[0].name).toBe('ABC');
    expect(typeof stored.entries[0].meters).toBe('number');
  });

  it('a board stored under an earlier day does not appear', () => {
    window.localStorage.setItem(
      'looksmaxxing-eagle.leaderboard.v1',
      JSON.stringify({ day: '2000-01-01', entries: [{ name: 'OLD', meters: 999, rank: 'GOATED' }] }),
    );
    const { container } = render(<KioskApp />);
    expect(container.textContent).not.toContain('OLD');
  });
```

Fill in the navigation using the helper this file already established in Phase 3 — do not write a second navigation harness.

- [ ] **Step 8: Verify**

Run: `pnpm run test` — all green.
Run: `npx tsc --noEmit -p tsconfig.json` — clean. Confirm zero remaining references to the old `>= 200` threshold and to `entries={[]}` / `yourRank={null}` / `bestTodayMeters={0}`.
Run: `pnpm run build` — clean.

- [ ] **Step 9: Commit**

```bash
git add src/main.tsx src/main.wiring.test.tsx
git commit -m "feat: persist real scores and place the player on the leaderboard"
```

---

### Task 4: Operator keys — clear board (K) and export CSV (E)

**Files:**
- Modify: `src/main.tsx`
- Modify: `src/data/copy.ts`
- Modify: `src/main.wiring.test.tsx`

**Interfaces:**
- Consumes: `clearBoard`, `toCsv` from `./data/leaderboard`.
- Produces: no new exports.

Both keys are currently documented no-ops. `K` is **destructive and irreversible** — it wipes the day's scores in front of a queue of players — so it must confirm first. `E` writes a file locally; Global Constraint 1 means it must never upload.

- [ ] **Step 1: Add operator copy**

In `src/data/copy.ts`, add a top-level entry (this is operator-facing, not player-facing, so keep it out of `COPY`'s screen sections):

```ts
export const OPERATOR_COPY = {
  clearConfirm: 'Clear today\'s leaderboard? This cannot be undone.',
} as const;
```

- [ ] **Step 2: Implement K with a confirmation**

Replace the `case 'k': case 'K':` no-op:

```tsx
        case 'k':
        case 'K':
          // Destructive and irreversible in front of a live queue, so it asks
          // first. window.confirm is the one blocking dialog in the app and is
          // deliberate: an operator-only action should not be a single stray
          // keypress away from wiping the day's scores.
          if (window.confirm(OPERATOR_COPY.clearConfirm)) {
            clearBoard(window.localStorage);
            setBoard([]);
            setHighlightRow(null);
          }
          break;
```

- [ ] **Step 3: Implement E as a local download**

```tsx
        case 'e':
        case 'E': {
          // Local Blob download only -- Global Constraint 1 forbids any network
          // request, so this must never become an upload.
          const csv = toCsv(board);
          const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
          const a = document.createElement('a');
          a.href = url;
          a.download = `leaderboard-${todayKey(new Date())}.csv`;
          a.click();
          URL.revokeObjectURL(url);
          break;
        }
```

Add `clearBoard`, `toCsv`, `todayKey` to the leaderboard import and `OPERATOR_COPY` to the copy import.

**Note on the key handler's dependencies:** it currently closes over `dispatch` only. It now reads `board`, so either add `board` to the effect's dependency array or read it through a ref. Prefer a ref (`boardRef.current = board`) — `main.tsx`'s own comments record a real bug where re-subscribing an effect on every change caused a regression, and re-binding a global `keydown` listener on every score change is the same hazard. **State your choice and reasoning in the report.**

- [ ] **Step 4: Test both keys**

```tsx
  it('K clears the board only after the operator confirms', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    // ... seed a board, render, fire keydown 'k' ...
    expect(window.localStorage.getItem('looksmaxxing-eagle.leaderboard.v1')).not.toBeNull();

    confirmSpy.mockReturnValue(true);
    // ... fire keydown 'k' again ...
    expect(window.localStorage.getItem('looksmaxxing-eagle.leaderboard.v1')).toBeNull();
    confirmSpy.mockRestore();
  });

  it('E builds a CSV blob and never issues a network request', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    // ... seed a board, render, fire keydown 'e' ...
    expect(createUrl).toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    createUrl.mockRestore();
  });
```

- [ ] **Step 5: Verify**

Run: `pnpm run test`, `npx tsc --noEmit -p tsconfig.json`, `pnpm run build` — all clean.

- [ ] **Step 6: Commit**

```bash
git add src/main.tsx src/data/copy.ts src/main.wiring.test.tsx
git commit -m "feat: wire operator keys K (clear board, confirmed) and E (export CSV)"
```

---

## Manual QA (booth-realistic)

- [ ] Play a full round, enter a name, confirm: the score appears on the leaderboard with the correct rank title, and its row blinks for about 3 seconds then stops.
- [ ] Reload the page: the score is still there. This is the whole point of the phase.
- [ ] Play a run that does **not** beat the 10th place: it should skip Name Entry and go straight to the leaderboard, with `YOU: #n` shown.
- [ ] Play a run that **does** beat 10th: Name Entry appears.
- [ ] Attract screen shows the real `BEST TODAY` figure, not 0.
- [ ] Game Over shows a roast, and it fits — **read it from 4 metres and confirm no line is cut off mid-word**. The panel clips silently, so this is the only way to catch an over-budget line.
- [ ] Press `E`: a CSV downloads and opens correctly in a spreadsheet.
- [ ] Press `K`: a confirmation appears; cancelling changes nothing; accepting empties the board.
- [ ] **Day rollover:** temporarily set the machine's date forward a day and reload. The board should be empty, and yesterday's scores must not return when the date is set back.

## Out of scope

- **Sprite art and audio** — Phase 4C.
- **All-time (non-daily) records**, name profanity filtering, and multi-booth score sync. None are specified; raise them if the booth needs them.
