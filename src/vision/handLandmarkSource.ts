import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { Point } from './types';

const INDEX_FINGER_TIP = 8;

// Deliberately NOT SYSTEM.poseHz (30) -- running two models at full rate on the same
// frames was the actual cause of the reported lag (real-world confirmed, not just the
// doc's theoretical warning). Curl detection (the safety-critical game input) stays
// untouched at pose's full 30Hz; only the cursor's fingertip source is throttled down.
// One-Euro filtering on the receiving end (useVisionFrame.ts) smooths the coarser
// sample rate into something that still reads as continuous motion.
const HAND_HZ = 12;

function shouldProcessHandFrame(lastProcessedMs: number, nowMs: number): boolean {
  return nowMs - lastProcessedMs >= 1000 / HAND_HZ;
}

export interface HandFrame {
  t: number;
  /** Index fingertip position, normalized 0..1 in the same video-frame space as
   *  PoseFrame's landmarks. Null if that hand isn't currently detected. */
  left: Point | null;
  right: Point | null;
}

export interface HandSource {
  start(video: HTMLVideoElement): Promise<void>;
  stop(): void;
}

// MediaPipe's handedness label is computed as if looking at the raw camera sensor
// image, not the mirrored/selfie view a person sees of themselves. Since Pose
// Landmarker's own left/right landmark indices in this codebase are already treated
// as "from the subject's own perspective" (that's the whole reason CURSOR.mirrorX
// exists in handCursor.ts), Hand Landmarker's raw Left/Right needs the same swap to
// line up with that convention. UNVERIFIED against a real camera — if pointing with
// your right hand ends up controlling what looks like the left-hand slot (or the
// cursor mirrors wrong specifically in fingertip mode), flip this constant.
const SWAP_HANDEDNESS = true;

// Real camera implementation, structured the same way as poseSource.ts's
// createCameraPoseSource — its own independent requestVideoFrameCallback loop
// against the same <video> element, own GPU-then-CPU fallback. Running this
// alongside Pose Landmarker really does double per-frame inference cost, exactly
// the tradeoff docs/02-vision-spec.md warned about when it argued against adding a
// separate Hand Landmarker — added anyway because fingertip-precision pointing is
// what was asked for. If frame rate suffers, that doc's warning is why.
export function createHandLandmarkSource(
  modelAssetPath: string,
  onFrame: (frame: HandFrame) => void,
  onError: (err: Error) => void,
): HandSource {
  let landmarker: HandLandmarker | null = null;
  let lastProcessedMs = 0;
  let handle: number | null = null;
  let videoEl: HTMLVideoElement | null = null;

  async function init(delegate: 'GPU' | 'CPU') {
    const vision = await FilesetResolver.forVisionTasks('/models/wasm');
    landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath, delegate },
      runningMode: 'VIDEO',
      // 1, not 2: detecting a second hand roughly doubles this model's own per-frame
      // cost on top of already running alongside Pose Landmarker. Costs the two-
      // handed hand-switch behavior (only one hand can be an active pointer at a
      // time now) in exchange for real frame-rate headroom. Raise back to 2 if lag
      // is gone and hand-switching is missed.
      numHands: 1,
    });
  }

  function loop(nowMs: number) {
    if (!videoEl || !landmarker) return;
    if (shouldProcessHandFrame(lastProcessedMs, nowMs)) {
      try {
        const result = landmarker.detectForVideo(videoEl, nowMs);
        let left: Point | null = null;
        let right: Point | null = null;

        result.landmarks.forEach((handLandmarks, i) => {
          const tip = handLandmarks[INDEX_FINGER_TIP];
          if (!tip) return;
          const category = result.handedness[i]?.[0];
          if (!category) return;
          const point: Point = { x: tip.x, y: tip.y, visibility: category.score };
          const isLeft = SWAP_HANDEDNESS ? category.categoryName === 'Right' : category.categoryName === 'Left';
          if (isLeft) left = point;
          else right = point;
        });

        onFrame({ t: nowMs, left, right });
        lastProcessedMs = nowMs;
      } catch (err) {
        onError(err as Error);
      }
    }
    if (videoEl) {
      handle = videoEl.requestVideoFrameCallback(loop);
    }
  }

  return {
    async start(video: HTMLVideoElement) {
      videoEl = video;
      // CPU, not GPU-then-fallback: Pose Landmarker is already running its own GPU
      // inference every ~33ms. A second model also requesting the GPU delegate
      // contends for the same context/queue, which reads as input delay even after
      // throttling the sample rate down -- confirmed by a live tester still seeing
      // lag after the Hz/numHands mitigations. Going straight to CPU trades slower
      // per-call inference for zero GPU queue contention; at 12Hz/1-hand this should
      // net out faster in practice than GPU-but-waiting-in-line.
      await init('CPU');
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
