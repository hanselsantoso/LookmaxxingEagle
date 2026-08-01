// src/app/dwellClickRouting.test.ts
import { describe, it, expect } from 'vitest';
import { resolveDwellClick } from './dwellClickRouting';

describe('resolveDwellClick', () => {
  it('home: btn-start/btn-tutorial/btn-exit dispatch the right events', () => {
    expect(resolveDwellClick('home', 'btn-start', 0)).toEqual({ kind: 'event', event: { type: 'START' } });
    expect(resolveDwellClick('home', 'btn-tutorial', 0)).toEqual({ kind: 'event', event: { type: 'TUTORIAL' } });
    expect(resolveDwellClick('home', 'btn-exit', 0)).toEqual({ kind: 'event', event: { type: 'EXIT' } });
  });

  it('tutorial and positionSetup: btn-back dispatches BACK', () => {
    expect(resolveDwellClick('tutorial', 'btn-back', 0)).toEqual({ kind: 'event', event: { type: 'BACK' } });
    expect(resolveDwellClick('positionSetup', 'btn-back', 0)).toEqual({ kind: 'event', event: { type: 'BACK' } });
  });

  it('gameOver: btn-retry/btn-home dispatch RETRY/GO_HOME', () => {
    expect(resolveDwellClick('gameOver', 'btn-retry', 0)).toEqual({ kind: 'event', event: { type: 'RETRY' } });
    expect(resolveDwellClick('gameOver', 'btn-home', 0)).toEqual({ kind: 'event', event: { type: 'GO_HOME' } });
  });

  it('nameEntry: a letter cell adds that letter while under 3', () => {
    expect(resolveDwellClick('nameEntry', 'letter-A', 0)).toEqual({ kind: 'addLetter', letter: 'A' });
    expect(resolveDwellClick('nameEntry', 'letter-Z', 2)).toEqual({ kind: 'addLetter', letter: 'Z' });
  });

  it('nameEntry: a letter cell is a no-op once 3 letters are already entered', () => {
    expect(resolveDwellClick('nameEntry', 'letter-A', 3)).toEqual({ kind: 'none' });
  });

  it('nameEntry: btn-del always deletes regardless of current length', () => {
    expect(resolveDwellClick('nameEntry', 'btn-del', 0)).toEqual({ kind: 'deleteLetter' });
    expect(resolveDwellClick('nameEntry', 'btn-del', 3)).toEqual({ kind: 'deleteLetter' });
  });

  it('nameEntry: btn-ok only confirms once exactly 3 letters are entered', () => {
    expect(resolveDwellClick('nameEntry', 'btn-ok', 2)).toEqual({ kind: 'none' });
    expect(resolveDwellClick('nameEntry', 'btn-ok', 3)).toEqual({ kind: 'event', event: { type: 'NAME_CONFIRMED' } });
  });

  it('leaderboard: btn-home dispatches LEADERBOARD_DONE', () => {
    expect(resolveDwellClick('leaderboard', 'btn-home', 0)).toEqual({ kind: 'event', event: { type: 'LEADERBOARD_DONE' } });
  });

  it('exitConfirm: btn-yes/btn-no dispatch CONFIRM_EXIT/CANCEL_EXIT', () => {
    expect(resolveDwellClick('exitConfirm', 'btn-yes', 0)).toEqual({ kind: 'event', event: { type: 'CONFIRM_EXIT' } });
    expect(resolveDwellClick('exitConfirm', 'btn-no', 0)).toEqual({ kind: 'event', event: { type: 'CANCEL_EXIT' } });
  });

  it('screens with no buttons (attract, armCheck, countdown, playHud, noCamera) never produce an action', () => {
    const noButtonScreens = ['attract', 'armCheck', 'countdown', 'playHud', 'noCamera'] as const;
    for (const screen of noButtonScreens) {
      expect(resolveDwellClick(screen, 'btn-start', 0)).toEqual({ kind: 'none' });
    }
  });

  it('an unrecognized id on a real screen is a no-op, not a crash', () => {
    expect(resolveDwellClick('home', 'btn-does-not-exist', 0)).toEqual({ kind: 'none' });
  });
});
