// src/app/dwellClickRouting.ts
//
// Pure mapping from (current screen, dwell-clicked id) to what should happen.
// Extracted out of main.tsx's dwell-click effect specifically so it's unit-testable
// without rendering the whole app -- the prior integration test's headline claim
// ("would have caught the routing bug directly") didn't hold up under re-review
// because the actual routing logic lived inline in an untested effect. This module
// is what main.tsx's effect now calls; the effect itself is just dispatch plumbing.
import type { ScreenName, RouterEvent } from './routerTransition';

export type DwellClickResult =
  | { kind: 'event'; event: RouterEvent }
  | { kind: 'addLetter'; letter: string }
  | { kind: 'deleteLetter' }
  | { kind: 'none' };

const NONE: DwellClickResult = { kind: 'none' };

export function resolveDwellClick(screen: ScreenName, id: string, nameLength: number): DwellClickResult {
  switch (screen) {
    case 'home':
      if (id === 'btn-start') return { kind: 'event', event: { type: 'START' } };
      if (id === 'btn-tutorial') return { kind: 'event', event: { type: 'TUTORIAL' } };
      if (id === 'btn-exit') return { kind: 'event', event: { type: 'EXIT' } };
      return NONE;
    case 'tutorial':
    case 'positionSetup':
      if (id === 'btn-back') return { kind: 'event', event: { type: 'BACK' } };
      return NONE;
    case 'gameOver':
      if (id === 'btn-retry') return { kind: 'event', event: { type: 'RETRY' } };
      if (id === 'btn-home') return { kind: 'event', event: { type: 'GO_HOME' } };
      return NONE;
    case 'nameEntry':
      if (id.startsWith('letter-')) {
        if (nameLength >= 3) return NONE;
        return { kind: 'addLetter', letter: id.slice('letter-'.length) };
      }
      if (id === 'btn-del') return { kind: 'deleteLetter' };
      if (id === 'btn-ok') {
        if (nameLength !== 3) return NONE;
        return { kind: 'event', event: { type: 'NAME_CONFIRMED' } };
      }
      return NONE;
    case 'leaderboard':
      if (id === 'btn-home') return { kind: 'event', event: { type: 'LEADERBOARD_DONE' } };
      return NONE;
    case 'exitConfirm':
      if (id === 'btn-yes') return { kind: 'event', event: { type: 'CONFIRM_EXIT' } };
      if (id === 'btn-no') return { kind: 'event', event: { type: 'CANCEL_EXIT' } };
      return NONE;
    default:
      return NONE;
  }
}
