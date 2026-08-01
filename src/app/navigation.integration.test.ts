// src/app/navigation.integration.test.ts
//
// Drives Router's transition() through full scripted sequences matching
// guideline-04-inventory.md's screen flow diagram, one assertion per hop. This
// proves the STATE MACHINE reaches and passes through every one of the 11 screens
// (+ noCamera) in a real session shape, not just that each individual transition is
// correct in isolation (already covered by Router.test.ts) -- per 03-architecture.md,
// missing an interaction between two transitions is "the most easily forgotten, most
// painful to discover late" bug in the whole project.
//
// What this CANNOT prove (Task 12 Step 3, manual, no automated substitute): that the
// real hitTestId -> dwellProgress -> clicked chain actually drives these same
// transitions end to end on real hardware. That requires a human, a camera, and an
// unplugged mouse.
import { describe, it, expect } from 'vitest';
import { transition, type ScreenName, type RouterEvent } from './routerTransition';

function run(start: ScreenName, events: RouterEvent[]): ScreenName {
  return events.reduce((screen, event) => transition(screen, event), start);
}

describe('navigation integration: full session sequences', () => {
  it('the Start path: Attract -> Home -> PositionSetup -> ArmCheck -> Countdown -> PlayHud -> GameOver -> NameEntry -> Leaderboard -> Home', () => {
    let screen: ScreenName = 'attract';

    screen = transition(screen, { type: 'PERSON_DETECTED' });
    expect(screen).toBe('home');

    screen = transition(screen, { type: 'START' });
    expect(screen).toBe('positionSetup');

    screen = transition(screen, { type: 'POSITION_LOCKED' });
    expect(screen).toBe('armCheck');

    screen = transition(screen, { type: 'ARM_CHECK_PASSED' });
    expect(screen).toBe('countdown');

    screen = transition(screen, { type: 'COUNTDOWN_DONE' });
    expect(screen).toBe('playHud');

    screen = transition(screen, { type: 'GAME_OVER' });
    expect(screen).toBe('gameOver');

    screen = transition(screen, { type: 'MADE_TOP_10' });
    expect(screen).toBe('nameEntry');

    screen = transition(screen, { type: 'NAME_CONFIRMED' });
    expect(screen).toBe('leaderboard');

    screen = transition(screen, { type: 'LEADERBOARD_DONE' });
    expect(screen).toBe('home');
  });

  it('the Start path, not making the top 10: GameOver -> Leaderboard directly (skips NameEntry)', () => {
    const screen = run('gameOver', [{ type: 'DID_NOT_MAKE_TOP_10' }]);
    expect(screen).toBe('leaderboard');
  });

  it('GameOver Retry loops back into PositionSetup, not through Home', () => {
    const screen = run('attract', [
      { type: 'PERSON_DETECTED' }, { type: 'START' }, { type: 'POSITION_LOCKED' },
      { type: 'ARM_CHECK_PASSED' }, { type: 'COUNTDOWN_DONE' }, { type: 'GAME_OVER' },
      { type: 'RETRY' },
    ]);
    expect(screen).toBe('positionSetup');
  });

  it('the Tutorial detour: Home -> Tutorial -> Home', () => {
    const screen = run('attract', [
      { type: 'PERSON_DETECTED' }, { type: 'TUTORIAL' }, { type: 'BACK' },
    ]);
    expect(screen).toBe('home');
  });

  it('the Exit detour, YES: Home -> ExitConfirm -> Attract', () => {
    const screen = run('attract', [
      { type: 'PERSON_DETECTED' }, { type: 'EXIT' }, { type: 'CONFIRM_EXIT' },
    ]);
    expect(screen).toBe('attract');
  });

  it('the Exit detour, NO: Home -> ExitConfirm -> Home (visitor stays)', () => {
    const screen = run('attract', [
      { type: 'PERSON_DETECTED' }, { type: 'EXIT' }, { type: 'CANCEL_EXIT' },
    ]);
    expect(screen).toBe('home');
  });

  it('CAMERA_ERROR interrupts mid-Start-path (during ArmCheck) and overrides everything queued after it', () => {
    const screen = run('attract', [
      { type: 'PERSON_DETECTED' }, { type: 'START' }, { type: 'POSITION_LOCKED' },
      { type: 'CAMERA_ERROR' },
      // Even a "valid for armCheck" event arriving after the camera dies must not
      // move the screen -- noCamera only responds to CAMERA_RECOVERED.
      { type: 'ARM_CHECK_PASSED' },
    ]);
    expect(screen).toBe('noCamera');
  });

  it('CAMERA_ERROR then CAMERA_RECOVERED returns to Attract, never resumes mid-game', () => {
    const screen = run('attract', [
      { type: 'PERSON_DETECTED' }, { type: 'START' }, { type: 'POSITION_LOCKED' },
      { type: 'ARM_CHECK_PASSED' }, { type: 'COUNTDOWN_DONE' },
      { type: 'CAMERA_ERROR' }, { type: 'CAMERA_RECOVERED' },
    ]);
    expect(screen).toBe('attract');
  });

  it('OPERATOR_RESET interrupts mid-Start-path (during Countdown) and returns straight to Attract', () => {
    const screen = run('attract', [
      { type: 'PERSON_DETECTED' }, { type: 'START' }, { type: 'POSITION_LOCKED' },
      { type: 'ARM_CHECK_PASSED' }, { type: 'COUNTDOWN_DONE' },
      { type: 'OPERATOR_RESET' },
    ]);
    expect(screen).toBe('attract'); // OPERATOR_RESET overrides regardless of what screen it interrupts
  });

  it('every one of the 11 screens plus noCamera is reachable from Attract via some scripted path', () => {
    const reached = new Set<ScreenName>();
    reached.add('attract');

    let s: ScreenName = run('attract', [{ type: 'PERSON_DETECTED' }]);
    reached.add(s);
    s = run(s, [{ type: 'TUTORIAL' }]); reached.add(s);
    s = run(s, [{ type: 'BACK' }]); reached.add(s);
    s = run(s, [{ type: 'EXIT' }]); reached.add(s);
    s = run(s, [{ type: 'CANCEL_EXIT' }]); reached.add(s);
    s = run(s, [{ type: 'START' }]); reached.add(s);
    s = run(s, [{ type: 'POSITION_LOCKED' }]); reached.add(s);
    s = run(s, [{ type: 'ARM_CHECK_PASSED' }]); reached.add(s);
    s = run(s, [{ type: 'COUNTDOWN_DONE' }]); reached.add(s);
    s = run(s, [{ type: 'GAME_OVER' }]); reached.add(s);
    s = run(s, [{ type: 'MADE_TOP_10' }]); reached.add(s);
    s = run(s, [{ type: 'NAME_CONFIRMED' }]); reached.add(s);
    reached.add(run(s, [{ type: 'CAMERA_ERROR' }]));

    const allScreens: ScreenName[] = [
      'attract', 'home', 'tutorial', 'positionSetup', 'armCheck', 'countdown',
      'playHud', 'gameOver', 'nameEntry', 'leaderboard', 'exitConfirm', 'noCamera',
    ];
    for (const screen of allScreens) {
      expect(reached.has(screen)).toBe(true);
    }
  });
});
