export const STAGE = { width: 320, height: 180, minScale: 1 };

export const CURL = {
  angleStraight: 150,
  angleFlexed: 65,
  minDwellStraightMs: 150,
  maxCurlDurationMs: 800,
  minVisibility: 0.6,
  minWristTravelRatio: 0.12,
  minWristTravelRatioLight: 0.08,
  perArmCooldownMs: 220,
};

export const CURSOR = {
  // Lowered from 2.2/1.6 -- tester reported the reach box felt effortful to sweep
  // (had to move the wrist a lot to cross the screen). Per the doc's own tuning
  // guide: "screen corners unreachable -> lower reachBoxWidthRatio/HeightRatio."
  // Smaller box = same physical arm movement covers more screen. If this now feels
  // TOO twitchy/wild, raise both back up partway -- don't jump straight to 2.2/1.6.
  reachBoxWidthRatio: 1.8,
  reachBoxHeightRatio: 1.3,
  reachBoxUpBias: 0.65,
  handRaiseThreshold: 0.15,
  handSwitchHysteresis: 0.25,
  dwellMs: 1200,
  dwellMsLetterGrid: 900,
  dwellRadiusPx: 8,
  handDownGraceMs: 400,
  clickCooldownMs: 600,
  mirrorX: true,
};

export const FILTER = { oneEuroMinCutoff: 1.0, oneEuroBeta: 0.4, oneEuroDCutoff: 1.0 };

export const PRESENCE = {
  torsoLenMinRatio: 0.18,
  torsoLenMaxRatio: 0.45,
  presenceLostMs: 4000,
  presenceLostMsSetup: 6000,
  positionLockMs: 1500,
  armCheckRepsRequired: 3,
};

export const PHYSICS = { gravity: 300, flapImpulse: 180, maxFallSpeed: 220, metersPerPixel: 1 / 8 };

// spawnMargin keeps a spawned gap's near edge at least this far from the
// top/bottom of the stage -- without it, a gap could roll all the way to the
// edge and the gate would read as "impossible," not "hard."
export const GATE = { width: 24, spawnMargin: 16 };

export const ERAS = [
  { n: 1, name: 'STONE AGE',      startMeters: 0,   scroll: 58, gap: 82, spacing: 140 },
  { n: 2, name: 'BRONZE & GOLD',  startMeters: 120, scroll: 66, gap: 76, spacing: 132 },
  { n: 3, name: 'STEAMPUNK',      startMeters: 260, scroll: 74, gap: 70, spacing: 126 },
  { n: 4, name: 'SMART INDUSTRY', startMeters: 420, scroll: 82, gap: 64, spacing: 120 },
  { n: 5, name: 'THE FUTURE',     startMeters: 600, scroll: 90, gap: 60, spacing: 114 },
] as const;

export const COOK_MODE = { afterSeconds: 120, gapShrinkPerGate: 1, minGap: 44 };

export const SYSTEM = {
  targetFps: 60, poseHz: 30, degradeFpsThreshold: 40, degradeAfterMs: 5000,
  heartbeatMs: 2000, memoryCheckMs: 60000, maxConsecutiveVisionErrors: 30,
  scoreScreenMs: 8000, leaderboardScreenMs: 10000,
};

export const AUDIO = {
  /** Where generate-sounds.mjs writes its WAVs. */
  dir: '/sounds/',
  /** Booth volume. Low: these cues fire constantly and the room is noisy
   *  enough already -- loud enough to hear, quiet enough to ignore. */
  volume: 0.35,
  /** Operator mute survives the reload that ends every long shift. */
  muteStorageKey: 'looksmaxxing-eagle.muted.v1',
};

export const LEADERBOARD = {
  /** localStorage key. Namespaced so a shared booth browser can't collide. */
  storageKey: 'looksmaxxing-eagle.leaderboard.v1',
  /** The board shows and keeps this many entries -- guideline-04: TODAY'S TOP 10. */
  size: 10,
  /** lb-highlight blinks this long for a newly-added row (guideline-04). */
  highlightMs: 3000,
};
