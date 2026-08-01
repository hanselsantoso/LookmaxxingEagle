// src/data/copy.test.ts
import { describe, it, expect } from 'vitest';
import { COPY, RANK_TITLES, rankTitleForMeters, roastForMeters, APP_TITLE } from './copy';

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
