import { COOK_MODE } from '../config';

export function isCookModeActive(elapsedMs: number): boolean {
  return elapsedMs >= COOK_MODE.afterSeconds * 1000;
}

export function cookModeGapHeight(baseGap: number, gatesPassedInCookMode: number): number {
  return Math.max(COOK_MODE.minGap, baseGap - gatesPassedInCookMode * COOK_MODE.gapShrinkPerGate);
}
