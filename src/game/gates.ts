import { STAGE, GATE } from '../config';

export interface Gate {
  id: number;
  x: number;
  gapCenterY: number;
  gapHeight: number;
  passed: boolean;
}

// Keeps the gap's near edge at least this far from the top/bottom of the
// stage -- without this, a gap could roll all the way to the edge and the
// gate would read as "impossible," not "hard."
const SPAWN_MARGIN = 16;

export function spawnGate(id: number, gapHeight: number, random: () => number = Math.random): Gate {
  const minCenter = gapHeight / 2 + SPAWN_MARGIN;
  const maxCenter = STAGE.height - gapHeight / 2 - SPAWN_MARGIN;
  const gapCenterY = minCenter + random() * (maxCenter - minCenter);
  return { id, x: STAGE.width, gapCenterY, gapHeight, passed: false };
}

export function advanceGates(gates: Gate[], dxPx: number): Gate[] {
  return gates.map((g) => ({ ...g, x: g.x - dxPx })).filter((g) => g.x + GATE.width > 0);
}
