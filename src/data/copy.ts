// src/data/copy.ts
// Every player-facing string in the app lives here (Global Constraint 6) — no
// hardcoded text in screen components. Rank titles and Goat roast lines are
// Phase 4 content-polish scope; the values below are structural placeholders
// copied verbatim from guideline-04-inventory.md's copy table.

export const APP_TITLE = 'LOOKSMAXXING EAGLE';

export const COPY = {
  attract: {
    title: APP_TITLE,
    ctaLine1: 'RAISE YOUR HAND',
    ctaLine2: 'TO START',
    bestTodayPrefix: 'BEST TODAY',
  },
  home: {
    title: APP_TITLE,
    start: 'START',
    tutorial: 'TUTORIAL',
    exit: 'EXIT',
  },
  tutorial: {
    steps: ['1. STAND ON THE MARK', '2. GRAB THE BARBELL', '3. CURL TO FLAP'],
    back: 'BACK',
  },
  positionSetup: {
    far: 'MOVE CLOSER',
    close: 'MOVE BACK',
    armsHidden: 'ARMS NOT VISIBLE',
    ok: 'HOLD STILL',
    back: 'BACK',
  },
  armCheck: {
    instruction: 'SWING YOUR ARM',
    subInstruction: '3 REPS TO START',
  },
  countdown: {
    sequence: ['3', '2', '1', 'FLY!'],
  },
  playHud: {
    cookMode: 'COOK MODE',
  },
  gameOver: {
    title: 'COOKED',
    retry: 'RETRY',
    home: 'HOME',
  },
  nameEntry: {
    title: 'PICK 3 LETTERS',
    delete: 'DEL',
    confirm: 'OK',
  },
  leaderboard: {
    title: "TODAY'S TOP 10",
    yourRankPrefix: 'YOU: #',
    home: 'HOME',
  },
  exitConfirm: {
    question: 'LEAVE?',
    yes: 'YES',
    no: 'NO',
  },
  noCamera: {
    line1: 'NO CAMERA',
    line2: 'CALL STAFF',
  },
} as const;

// Distance -> rank title, per the inventory's rank ladder. Placeholder-tier
// content (Phase 4 owns the roast/voice); values themselves are the real spec.
export const RANK_TITLES = [
  { minMeters: 0, title: 'NPC' },
  { minMeters: 50, title: 'MID' },
  { minMeters: 150, title: 'LOWKEY COOKING' },
  { minMeters: 300, title: 'BIG W' },
  { minMeters: 500, title: 'GOATED' },
  { minMeters: 800, title: 'CERTIFIED SIGMA' },
] as const;

export function rankTitleForMeters(meters: number): string {
  let title: string = RANK_TITLES[0].title;
  for (const rank of RANK_TITLES) {
    if (meters >= rank.minMeters) title = rank.title;
  }
  return title;
}
