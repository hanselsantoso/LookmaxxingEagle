import React, { useEffect, useRef, type RefObject } from 'react';
import type { PoseFrame, Point } from '../vision/types';
import { CURL } from '../config';

const WIDTH = 240;
const HEIGHT = 180;

// Bone pairs to connect as lines, drawn from the 8 landmarks the vision pipeline
// already tracks. Not a full skeleton (MediaPipe has 33 points, we only carry 8) —
// just enough for a tester to see "yes, it sees my arms."
const BONES: [keyof PoseFrame, keyof PoseFrame][] = [
  ['leftShoulder', 'rightShoulder'],
  ['leftShoulder', 'leftElbow'],
  ['leftElbow', 'leftWrist'],
  ['rightShoulder', 'rightElbow'],
  ['rightElbow', 'rightWrist'],
  ['leftShoulder', 'leftHip'],
  ['rightShoulder', 'rightHip'],
  ['leftHip', 'rightHip'],
];

const LANDMARK_KEYS: (keyof PoseFrame)[] = [
  'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow',
  'leftWrist', 'rightWrist', 'leftHip', 'rightHip',
];

/**
 * Small always-visible camera preview with a live skeleton overlay, so a tester
 * gets immediate visual feedback that the camera is on and MediaPipe is actually
 * tracking their arms, instead of staring at a blank page with no idea whether
 * anything is happening. Purely a debug/preview aid — draws directly from the
 * same filtered landmarks the detectors consume, doesn't feed back into any logic.
 */
export function CameraPreview({
  videoRef,
  landmarks,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  landmarks: PoseFrame | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    if (!landmarks) return;

    const at = (key: keyof PoseFrame): Point => landmarks[key] as Point;
    const px = (p: Point) => ({ x: p.x * WIDTH, y: p.y * HEIGHT });

    ctx.strokeStyle = '#0f0';
    ctx.lineWidth = 2;
    for (const [a, b] of BONES) {
      const pa = px(at(a));
      const pb = px(at(b));
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }

    for (const key of LANDMARK_KEYS) {
      const point = at(key);
      const p = px(point);
      const visible = point.visibility >= CURL.minVisibility;
      ctx.fillStyle = visible ? '#0f0' : '#f80';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [landmarks]);

  return (
    <div
      style={{
        position: 'fixed',
        left: 8,
        bottom: 8,
        zIndex: 10001,
        width: WIDTH,
        height: HEIGHT,
        border: '2px solid #0f0',
        borderRadius: 4,
        overflow: 'hidden',
        backgroundColor: '#000',
        // Mirrored so it reads as a normal selfie-camera view for the person looking
        // at it. This is purely cosmetic — the underlying cursor-mirroring math in
        // handCursor.ts is unrelated and unaffected by this CSS transform.
        transform: 'scaleX(-1)',
      }}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ width: WIDTH, height: HEIGHT, objectFit: 'cover', display: 'block' }}
      />
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        style={{ position: 'absolute', top: 0, left: 0, width: WIDTH, height: HEIGHT }}
      />
      {!landmarks && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#0f0',
            fontFamily: 'monospace',
            fontSize: 12,
            textAlign: 'center',
            transform: 'scaleX(-1)', // un-mirror the text so it reads correctly
            padding: 8,
          }}
        >
          waiting for camera...
        </div>
      )}
    </div>
  );
}
