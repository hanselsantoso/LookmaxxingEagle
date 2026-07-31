import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { PoseFrame, Point } from './types';
import { SYSTEM } from '../config';

const LANDMARK_INDEX = {
  leftShoulder: 11, rightShoulder: 12,
  leftElbow: 13, rightElbow: 14,
  leftWrist: 15, rightWrist: 16,
  leftHip: 23, rightHip: 24,
} as const;

export function extractPoseFrame(landmarks: { x: number; y: number; visibility: number }[], t: number): PoseFrame {
  const at = (i: number): Point => ({ x: landmarks[i].x, y: landmarks[i].y, visibility: landmarks[i].visibility });
  return {
    t,
    leftShoulder: at(LANDMARK_INDEX.leftShoulder),
    rightShoulder: at(LANDMARK_INDEX.rightShoulder),
    leftElbow: at(LANDMARK_INDEX.leftElbow),
    rightElbow: at(LANDMARK_INDEX.rightElbow),
    leftWrist: at(LANDMARK_INDEX.leftWrist),
    rightWrist: at(LANDMARK_INDEX.rightWrist),
    leftHip: at(LANDMARK_INDEX.leftHip),
    rightHip: at(LANDMARK_INDEX.rightHip),
  };
}

export function shouldProcessFrame(lastProcessedMs: number, nowMs: number): boolean {
  const minIntervalMs = 1000 / SYSTEM.poseHz;
  return nowMs - lastProcessedMs >= minIntervalMs;
}

// Documents the two-callback shape createCameraPoseSource takes as trailing
// positional args (kept for reference; not used as a parameter type — see
// task-7-report.md fix log for why the factory takes plain positional args
// instead of an options object).
export interface PoseSourceCallbacks {
  onFrame: (frame: PoseFrame) => void;
  onError: (err: Error) => void;
}

export interface PoseSource {
  start(video: HTMLVideoElement): Promise<void>;
  stop(): void;
}

// Real camera implementation — impure, owns getUserMedia (via the caller-supplied
// video element)/requestVideoFrameCallback loop/WASM+GPU-then-CPU init. Not
// unit-tested here; extractPoseFrame and shouldProcessFrame above carry the coverage.
export function createCameraPoseSource(
  modelAssetPath: string,
  onFrame: (frame: PoseFrame) => void,
  onError: (err: Error) => void,
): PoseSource {
  let landmarker: PoseLandmarker | null = null;
  let lastProcessedMs = 0;
  let handle: number | null = null;
  let videoEl: HTMLVideoElement | null = null;
  let consecutiveErrors = 0;

  async function init(delegate: 'GPU' | 'CPU') {
    const vision = await FilesetResolver.forVisionTasks('/models/wasm');
    landmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
    });
  }

  function loop(nowMs: number) {
    if (!videoEl || !landmarker) return;
    if (shouldProcessFrame(lastProcessedMs, nowMs)) {
      try {
        const result = landmarker.detectForVideo(videoEl, nowMs);
        if (result.landmarks[0]) {
          onFrame(extractPoseFrame(result.landmarks[0], nowMs));
        }
        lastProcessedMs = nowMs;
        consecutiveErrors = 0;
      } catch (err) {
        consecutiveErrors += 1;
        onError(err as Error);
        if (consecutiveErrors >= SYSTEM.maxConsecutiveVisionErrors) {
          onError(new Error('too many consecutive vision errors, reload required'));
        }
      }
    }
    if (videoEl) {
      handle = videoEl.requestVideoFrameCallback(loop);
    }
  }

  return {
    async start(video: HTMLVideoElement) {
      videoEl = video;
      try {
        await init('GPU');
      } catch {
        await init('CPU');
      }
      handle = video.requestVideoFrameCallback(loop);
    },
    stop() {
      if (videoEl && handle !== null) videoEl.cancelVideoFrameCallback(handle);
      handle = null;
      landmarker?.close();
      landmarker = null;
    },
  };
}
