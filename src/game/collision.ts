import { STAGE, GATE } from '../config';
import { BIRD, type BirdState } from './physics';
import type { Gate } from './gates';

export function checkCollision(bird: BirdState, gates: Gate[]): boolean {
  const top = bird.y - BIRD.hitboxH / 2;
  const bottom = bird.y + BIRD.hitboxH / 2;
  if (top <= 0 || bottom >= STAGE.height) return true;

  const left = BIRD.x - BIRD.hitboxW / 2;
  const right = BIRD.x + BIRD.hitboxW / 2;

  for (const gate of gates) {
    const overlapsX = gate.x < right && gate.x + GATE.width > left;
    if (!overlapsX) continue;
    const gapTop = gate.gapCenterY - gate.gapHeight / 2;
    const gapBottom = gate.gapCenterY + gate.gapHeight / 2;
    if (top < gapTop || bottom > gapBottom) return true;
  }
  return false;
}
