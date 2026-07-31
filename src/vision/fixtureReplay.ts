import type { PoseFrame } from './types';
import type { PoseSource } from './poseSource';

export function parseFixtureJsonl(text: string): PoseFrame[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line) as PoseFrame);
}

export function createReplayPoseSource(
  frames: PoseFrame[],
  onFrame: (frame: PoseFrame) => void,
): PoseSource {
  let stopped = false;
  return {
    async start() {
      for (const frame of frames) {
        if (stopped) break;
        onFrame(frame);
      }
    },
    stop() {
      stopped = true;
    },
  };
}
