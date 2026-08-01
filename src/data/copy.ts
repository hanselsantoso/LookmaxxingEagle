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
    roastFallback: '',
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

// Operator-facing, not player-facing, so it stays out of COPY's screen sections.
// Shown in the one blocking dialog the app has -- see main.tsx's 'K' handler.
export const OPERATOR_COPY = {
  clearConfirm: "Clear today's leaderboard? This cannot be undone.",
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

// The Goat's roast, keyed to the same distance bands as the rank ladder.
// Budget: #over-roast is VT323 14px in a 160px box, clipped by Phase 4A to
// exactly 2 lines -- 28 chars per line, 56 total. Anything longer is silently
// truncated on screen, so copy.test.ts enforces the budget.
const ROASTS = [
  { minMeters: 0, line: 'MY GRANDMA CURLS HARDER' },
  { minMeters: 50, line: 'BARELY LEFT THE GROUND' },
  { minMeters: 150, line: 'OK, SOMETHING IS COOKING' },
  { minMeters: 300, line: 'THE BARBELL FEARS YOU NOW' },
  { minMeters: 500, line: 'CERTIFIED WING WORK' },
  { minMeters: 800, line: 'THE GOAT BOWS TO YOU' },
] as const;

export function roastForMeters(meters: number): string {
  let line: string = ROASTS[0].line;
  for (const roast of ROASTS) {
    if (meters >= roast.minMeters) line = roast.line;
  }
  return line;
}
