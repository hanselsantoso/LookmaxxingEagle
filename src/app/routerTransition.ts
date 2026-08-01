// src/app/routerTransition.ts — pure transition table. Router.tsx wraps this with
// the React component. Deliberately NOT named Router.ts: sharing a basename with
// Router.tsx makes './Router' an ambiguous import specifier (Node/TS extension
// resolution picks .ts over .tsx, silently resolving to the wrong file and hiding
// useRouter/the component) -- caught via a real tsc error while wiring main.tsx.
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
