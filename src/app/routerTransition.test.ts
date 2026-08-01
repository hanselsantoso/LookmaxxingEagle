// src/app/Router.test.ts
import { describe, it, expect } from 'vitest';
import { transition } from './routerTransition';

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

type ScreenNameForTest = import('./routerTransition').ScreenName;
