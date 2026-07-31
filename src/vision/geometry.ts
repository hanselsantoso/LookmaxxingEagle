import type { Point } from './types';

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, visibility: Math.min(a.visibility, b.visibility) };
}

export function elbowAngleDeg(shoulder: Point, elbow: Point, wrist: Point): number {
  const v1 = { x: shoulder.x - elbow.x, y: shoulder.y - elbow.y };
  const v2 = { x: wrist.x - elbow.x, y: wrist.y - elbow.y };
  const cross = v1.x * v2.y - v1.y * v2.x;
  const dot = v1.x * v2.x + v1.y * v2.y;
  const rad = Math.atan2(Math.abs(cross), dot);
  return (rad * 180) / Math.PI;
}

export function torsoLength(shoulderMid: Point, hipMid: Point): number {
  return distance(shoulderMid, hipMid);
}
