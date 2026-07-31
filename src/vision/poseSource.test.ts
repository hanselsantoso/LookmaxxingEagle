import { describe, it, expect } from 'vitest';
import { extractPoseFrame, shouldProcessFrame } from './poseSource';

describe('poseSource helpers', () => {
  it('extracts only the 8 needed landmarks (11,12,13,14,15,16,23,24) by index', () => {
    const landmarks = Array.from({ length: 33 }, (_, i) => ({ x: i, y: i, visibility: 1 }));
    const frame = extractPoseFrame(landmarks, 1000);
    expect(frame).toEqual({
      t: 1000,
      leftShoulder: { x: 11, y: 11, visibility: 1 },
      rightShoulder: { x: 12, y: 12, visibility: 1 },
      leftElbow: { x: 13, y: 13, visibility: 1 },
      rightElbow: { x: 14, y: 14, visibility: 1 },
      leftWrist: { x: 15, y: 15, visibility: 1 },
      rightWrist: { x: 16, y: 16, visibility: 1 },
      leftHip: { x: 23, y: 23, visibility: 1 },
      rightHip: { x: 24, y: 24, visibility: 1 },
    });
  });

  it('throttles inference to ~30Hz: rejects a frame less than 33ms after the last processed one', () => {
    expect(shouldProcessFrame(1000, 1010)).toBe(false); // 10ms later, too soon
    expect(shouldProcessFrame(1000, 1034)).toBe(true);  // 34ms later, ok
  });
});
