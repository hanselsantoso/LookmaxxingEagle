import { ERAS } from '../config';

export function eraForDistance(distanceMeters: number) {
  let current = ERAS[0];
  for (const era of ERAS) {
    if (distanceMeters >= era.startMeters) current = era;
  }
  return current;
}
