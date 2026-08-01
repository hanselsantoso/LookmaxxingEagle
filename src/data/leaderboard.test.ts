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

describe('placementFor with the score already on the board', () => {
  it('counts the players own entry -- which is why callers must not ask about a score already inserted', () => {
    // Documents the trap that produced a "YOU: #11" for a rank-10 finisher.
    // main.tsx now uses highlightRow to know the player is on the board and
    // skips this call entirely; this test pins the behaviour so the next
    // caller sees it.
    const full = Array.from({ length: 10 }, (_, i) => e(`P${i}`, 1000 - i * 10));
    const { entries, index } = insertScore(full, 'NEW', 915);
    expect(index).toBe(9); // landed at rank 10
    expect(placementFor(entries, 915)).toBe(11); // NOT the player's real rank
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

  it('neutralises a field that would open as a spreadsheet formula', () => {
    // No real input path produces these -- loadBoard validates types only, so
    // anything written into storage out-of-band would otherwise land in a
    // spreadsheet as an executable formula.
    for (const hostile of ['=1+1', '+1', '-1', '@SUM(A1)']) {
      expect(toCsv([e(hostile, 1, 'MID')])).toContain(`'${hostile}`);
    }
  });
});
