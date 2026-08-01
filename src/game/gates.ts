import { STAGE, GATE } from '../config';

export interface Gate {
  id: number;
  x: number;
  gapCenterY: number;
  gapHeight: number;
  passed: boolean;
}

export function spawnGate(id: number, gapHeight: number, random: () => number = Math.random): Gate {
  // See GATE.spawnMargin in config.ts for why the gap can't roll all the way
  // to the stage edge.
  const minCenter = gapHeight / 2 + GATE.spawnMargin;
  const maxCenter = STAGE.height - gapHeight / 2 - GATE.spawnMargin;
  const gapCenterY = minCenter + random() * (maxCenter - minCenter);
  return { id, x: STAGE.width, gapCenterY, gapHeight, passed: false };
}

export function advanceGates(gates: Gate[], dxPx: number): Gate[] {
  return gates.map((g) => ({ ...g, x: g.x - dxPx })).filter((g) => g.x + GATE.width > 0);
}
