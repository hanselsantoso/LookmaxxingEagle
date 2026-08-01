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

/**
 * 1-based placement, counting everyone who beat this score.
 *
 * CALLER BEWARE: this counts every entry scoring >= `meters`, so passing a
 * board that already contains this player's own entry counts them as beating
 * themselves and returns one too many. Ask it only about a score that is NOT
 * on the board -- main.tsx uses `highlightRow` to know the difference.
 */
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
  let s = String(value);
  // Spreadsheet formula injection: a field starting with = + - or @ is
  // executed as a formula on open. No real input path can produce one today
  // (names are 3 letters from a fixed A-Z grid, titles are fixed, meters is a
  // non-negative number), but loadBoard validates types only -- anything
  // written into storage out-of-band flows straight through here.
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(entries: LeaderboardEntry[]): string {
  const header = 'rank,name,meters,title';
  const rows = entries.map((x, i) => [i + 1, x.name, x.meters, x.rank].map(csvField).join(','));
  return [header, ...rows].join('\n');
}
