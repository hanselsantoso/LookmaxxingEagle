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
