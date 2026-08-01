import { ERAS } from '../config';

export function eraForDistance(distanceMeters: number) {
  let current: (typeof ERAS)[number] = ERAS[0];
  for (const era of ERAS) {
    if (distanceMeters >= era.startMeters) current = era;
  }
  return current;
}
