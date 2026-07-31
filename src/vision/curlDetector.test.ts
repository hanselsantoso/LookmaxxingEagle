import { describe, it, expect } from 'vitest';
import { createArmState, stepArm } from './curlDetector';
import type { Point } from './types';

const torso = 100; // px, arbitrary unit
const sh: Point = { x: 0, y: 0, visibility: 1 };

// wrist position that yields a given elbow angle, elbow fixed below shoulder
//
// NOTE (fixed from the task brief's original version): the brief's formula was
// `y: elbowY + Math.cos(rad) * 50`, which — verified numerically against
// geometry.elbowAngleDeg — actually produces an actual computed elbow angle of
// `180 - deg`, not `deg` (e.g. deg=180 produced wrist=(0,0), coincident with the
// shoulder, i.e. a fully FLEXED arm, not a straight one). That contradicts the
// function's own comment ("place wrist so angle(shoulder-elbow-wrist) = deg") and
// would silently invert every test's intended scenario (angleDeg:180 meant to be
// "straight" would compute as ~0deg = flexed, and vice versa). Fixed by flipping
// the sign on the cos term so the actual computed angle equals `deg` exactly.
function wristForAngle(deg: number): Point {
  const elbowY = 50;
  const rad = (deg * Math.PI) / 180;
  // elbow at (0, elbowY); shoulder above at (0,0) so v1 points up (0,-1)
  // place wrist so angle(shoulder-elbow-wrist) = deg
  return { x: Math.sin(rad) * 50, y: elbowY - Math.cos(rad) * 50, visibility: 1 };
}
const elbow: Point = { x: 0, y: 50, visibility: 1 };

function run(sequence: { angleDeg: number; tMs: number; wrist?: Point; visibility?: number }[], lightMode = false) {
  let state = createArmState();
  const flaps = [];
  for (const step of sequence) {
    const wrist = step.wrist ?? wristForAngle(step.angleDeg);
    if (step.visibility !== undefined) wrist.visibility = step.visibility;
    const { next, flap } = stepArm(state, 'left', sh, elbow, wrist, torso, step.tMs, lightMode);
    state = next;
    if (flap) flaps.push(flap);
  }
  return flaps;
}

describe('curlDetector', () => {
  it('perfect curl over 500ms fires exactly one flap', () => {
    const flaps = run([
      { angleDeg: 180, tMs: 0 },
      { angleDeg: 180, tMs: 200 },   // S1: dwell >=150ms straight
      { angleDeg: 120, tMs: 400 },
      { angleDeg: 60, tMs: 700 },    // reaches <=65 within 800ms of bend start (400->700 = 300ms)
    ]);
    expect(flaps).toHaveLength(1);
    expect(flaps[0].arm).toBe('left');
  });

  it('half curl stopping at 100 degrees fires zero flaps', () => {
    const flaps = run([
      { angleDeg: 180, tMs: 0 },
      { angleDeg: 180, tMs: 200 },
      { angleDeg: 100, tMs: 400 },
      { angleDeg: 105, tMs: 600 }, // never reaches <=65, goes back up
      { angleDeg: 180, tMs: 900 },
    ]);
    expect(flaps).toHaveLength(0);
  });

  it('shaking at 60 degrees without ever going straight fires zero flaps', () => {
    const flaps = run([
      { angleDeg: 60, tMs: 0 },
      { angleDeg: 62, tMs: 100 },
      { angleDeg: 58, tMs: 200 },
      { angleDeg: 61, tMs: 300 },
    ]);
    expect(flaps).toHaveLength(0);
  });

  it('arm drifting down slowly over 3s then bending fails S2 (too slow) — zero flaps', () => {
    const seq = [{ angleDeg: 180, tMs: 0 }, { angleDeg: 180, tMs: 200 }];
    for (let t = 400; t <= 3400; t += 200) {
      seq.push({ angleDeg: 180 - ((t - 400) / 3000) * 115, tMs: t });
    }
    const flaps = run(seq);
    expect(flaps).toHaveLength(0);
  });

  it('both arms simultaneously fire two independent flaps', () => {
    let leftState = createArmState();
    let rightState = createArmState();
    const seq = [
      { angleDeg: 180, tMs: 0 }, { angleDeg: 180, tMs: 200 },
      { angleDeg: 120, tMs: 400 }, { angleDeg: 60, tMs: 700 },
    ];
    const flaps = [];
    for (const step of seq) {
      const wrist = wristForAngle(step.angleDeg);
      const l = stepArm(leftState, 'left', sh, elbow, wrist, torso, step.tMs, false);
      const r = stepArm(rightState, 'right', sh, elbow, wrist, torso, step.tMs, false);
      leftState = l.next; rightState = r.next;
      if (l.flap) flaps.push(l.flap);
      if (r.flap) flaps.push(r.flap);
    }
    expect(flaps).toHaveLength(2);
    expect(flaps.map(f => f.arm).sort()).toEqual(['left', 'right']);
  });

  it('rapid alternating left-right-left fires three flaps in order', () => {
    // Each arm must independently pass Straight -> Bend -> Flexed -> Straightening -> Straight
    // to be eligible again (S5 debounce + full state cycle), so drive them on offset schedules.
    let l = createArmState();
    let r = createArmState();
    const flaps: { arm: string; t: number }[] = [];
    const drive = (state: typeof l, arm: 'left' | 'right', tStraightEnd: number, tBendStart: number, tFlex: number, tStraightAgain: number) => {
      let s = state;
      let out;
      out = stepArm(s, arm, sh, elbow, wristForAngle(180), torso, tStraightEnd - 200, false); s = out.next;
      out = stepArm(s, arm, sh, elbow, wristForAngle(180), torso, tStraightEnd, false); s = out.next;
      out = stepArm(s, arm, sh, elbow, wristForAngle(120), torso, tBendStart, false); s = out.next;
      out = stepArm(s, arm, sh, elbow, wristForAngle(60), torso, tFlex, false); s = out.next;
      if (out.flap) flaps.push({ arm, t: tFlex });
      out = stepArm(s, arm, sh, elbow, wristForAngle(180), torso, tStraightAgain, false); s = out.next;
      return s;
    };
    l = drive(l, 'left', 0, 200, 500, 800);
    r = drive(r, 'right', 900, 1100, 1400, 1700);
    l = drive(l, 'left', 1800, 2000, 2300, 2600);
    expect(flaps.map(f => f.arm)).toEqual(['left', 'right', 'left']);
  });

  it('wrist visibility below 0.6 at flex point yields zero flaps (S3)', () => {
    const flaps = run([
      { angleDeg: 180, tMs: 0 },
      { angleDeg: 180, tMs: 200 },
      { angleDeg: 120, tMs: 400 },
      { angleDeg: 60, tMs: 700, visibility: 0.3 },
    ]);
    expect(flaps).toHaveLength(0);
  });

  it('player leaves frame mid-curl resets state, no flap follows', () => {
    let state = createArmState();
    let out = stepArm(state, 'left', sh, elbow, wristForAngle(180), torso, 0, false); state = out.next;
    out = stepArm(state, 'left', sh, elbow, wristForAngle(180), torso, 200, false); state = out.next;
    out = stepArm(state, 'left', sh, elbow, wristForAngle(120), torso, 400, false); state = out.next;
    // occluded (all visibility 0) mid-bend
    const occluded: Point = { x: 0, y: 0, visibility: 0 };
    out = stepArm(state, 'left', occluded, occluded, occluded, torso, 500, false); state = out.next;
    expect(state.state).toBe('not_visible');
    out = stepArm(state, 'left', sh, elbow, wristForAngle(60), torso, 700, false);
    expect(out.flap).toBeNull();
  });

  it('torsoLen of 0 never divides by zero and produces no flap', () => {
    const state = createArmState();
    expect(() => stepArm(state, 'left', sh, elbow, wristForAngle(60), 0, 0, false)).not.toThrow();
  });

  it('Light Mode lowers the wrist-travel requirement (S4) from 0.12 to 0.08 of torso', () => {
    // Construct a curl whose wrist barely moves (~0.10 * torso) — should fail
    // standard mode, pass light mode.
    //
    // NOTE (fixed from the task brief's original version): the brief clamped
    // `y` to a constant (`elbow.y - 10`) for every angleDeg, which (a) collided
    // the bend-start (120deg) and flex (60deg) wrist positions into the exact
    // same point, since sin(60deg) === sin(120deg) — giving ~zero travel
    // regardless of mode, not the intended ~0.10 ratio — and (b) broke the
    // straight-state entry entirely, since discarding the y computed from `deg`
    // made angleDeg:180 compute to an actual elbow angle of ~0deg (flexed)
    // instead of 180deg (straight). Fixed by shrinking the radius from the
    // elbow instead of clamping y: angle is scale-invariant from the vertex, so
    // a smaller radius preserves the intended angle at each step while
    // shrinking wrist travel proportionally (radius 10 against torso 100
    // yields exactly the target ~0.10 travel ratio).
    const smallTravelWrist = (deg: number): Point => {
      const rad = (deg * Math.PI) / 180;
      const R = 10; // px; with torso=100 this yields travel ratio ~0.10
      return { x: Math.sin(rad) * R, y: elbow.y - Math.cos(rad) * R, visibility: 1 };
    };
    const seqFor = (light: boolean) => [
      { angleDeg: 180, tMs: 0, wrist: smallTravelWrist(180) },
      { angleDeg: 180, tMs: 200, wrist: smallTravelWrist(180) },
      { angleDeg: 120, tMs: 400, wrist: smallTravelWrist(120) },
      { angleDeg: 60, tMs: 700, wrist: smallTravelWrist(60) },
    ];
    expect(run(seqFor(false), false)).toHaveLength(0);
    expect(run(seqFor(true), true)).toHaveLength(1);
  });
});
