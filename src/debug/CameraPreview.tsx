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
 * Camera preview with a live skeleton overlay, so a tester gets immediate visual
 * feedback that the camera is on and MediaPipe is actually tracking their arms.
 * Purely a debug/preview aid — draws directly from the same filtered landmarks the
 * detectors consume, doesn't feed back into any logic.
 *
 * IMPORTANT: this component owns the <video> element the whole vision pipeline
 * reads frames off of (useVisionFrame attaches getUserMedia's stream to videoRef).
 * That means this component must always be MOUNTED, even when visually hidden
 * (`visible={false}`) — gating it behind a conditional render (e.g. Phase 2's debug
 * 'D' toggle) would unmount the <video> element and break the camera entirely
 * whenever debug mode is off, which is the default state. Use the `visible` prop to
 * hide it, never conditional rendering. Also avoid `display: none`/`visibility:
 * hidden` for the same reason at the CSS level — some browsers throttle or pause
 * requestVideoFrameCallback on display:none video elements; hidden mode instead
 * moves the box off-screen while staying "visible" from the browser's perspective.
 */
export function CameraPreview({
  videoRef,
  landmarks,
  visible,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  landmarks: PoseFrame | null;
  visible: boolean;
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
        // Off-screen (not display:none/visibility:hidden) when hidden, so the
        // browser never has a reason to throttle requestVideoFrameCallback on the
        // <video> element inside — see the component doc comment above.
        left: visible ? 8 : -9999,
        bottom: 8,
        zIndex: 10001,
        // Sits above #stage's bottom-left corner (where several screens put
        // btn-back) at 240x180 -- without this, document.elementFromPoint would
        // return this box instead of the real button underneath whenever debug
        // mode is on, silently killing hit-testing in that whole region.
        pointerEvents: 'none',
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
