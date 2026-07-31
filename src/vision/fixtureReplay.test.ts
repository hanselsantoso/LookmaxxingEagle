import { describe, it, expect, vi } from 'vitest';
import { parseFixtureJsonl, createReplayPoseSource } from './fixtureReplay';

const samplePoint = { x: 0, y: 0, visibility: 1 };
const sampleFrame = {
  t: 0, leftShoulder: samplePoint, rightShoulder: samplePoint,
  leftElbow: samplePoint, rightElbow: samplePoint,
  leftWrist: samplePoint, rightWrist: samplePoint,
  leftHip: samplePoint, rightHip: samplePoint,
};

describe('parseFixtureJsonl', () => {
  it('parses one PoseFrame per line', () => {
    const jsonl = [
      JSON.stringify({ ...sampleFrame, t: 0 }),
      JSON.stringify({ ...sampleFrame, t: 33 }),
    ].join('\n');
    const frames = parseFixtureJsonl(jsonl);
    expect(frames).toHaveLength(2);
    expect(frames[1].t).toBe(33);
  });

  it('skips blank lines', () => {
    const jsonl = `${JSON.stringify(sampleFrame)}\n\n${JSON.stringify(sampleFrame)}\n`;
    expect(parseFixtureJsonl(jsonl)).toHaveLength(2);
  });
});

describe('createReplayPoseSource', () => {
  it('emits every frame once, via start(), without a real video element', async () => {
    const frames = [{ ...sampleFrame, t: 0 }, { ...sampleFrame, t: 33 }, { ...sampleFrame, t: 66 }];
    const received: number[] = [];
    const source = createReplayPoseSource(frames, (f) => received.push(f.t));
    await source.start(null as unknown as HTMLVideoElement);
    expect(received).toEqual([0, 33, 66]);
    source.stop();
  });
});
