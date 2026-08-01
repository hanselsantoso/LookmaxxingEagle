import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Overlay } from './debug/Overlay';
import { CameraPreview } from './debug/CameraPreview';
import { CursorDot } from './debug/CursorDot';
import { useVisionFrame } from './vision/useVisionFrame';
import './index.css';

// Phase 1 debug harness. This intentionally does NOT mount the marketing site's
// <App /> — it's a bare-bones runnable surface to exercise the vision pipeline
// (camera or fixture replay -> curl detector x2 + hand cursor -> debug overlay)
// end to end in a real browser. The marketing site returns as its own route/entry
// in a later phase.
function DebugHarness() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [flashClickAt, setFlashClickAt] = useState<number | null>(null);
  // Task 9 fixture recorder debug controls: 'R' toggles capture on/off, 'S' downloads
  // whatever has been captured so far as a .jsonl fixture. Off by default so idle
  // camera time isn't captured by accident.
  const [isRecording, setIsRecording] = useState(false);

  const replayFixture = new URLSearchParams(window.location.search).get('replay') ?? undefined;
  // Phase 1 harness has no UI toggle for light mode yet (Task 12+ concern) — fixed off.
  const lightMode = false;

  const { frame, leftArmState, rightArmState, flapLog, lastClick, error, landmarks, downloadFixture } =
    useVisionFrame(videoRef, { replayFixture, lightMode, isRecording });

  // 'D' toggles the debug overlay (off by default per the spec); 'R' toggles fixture
  // recording; 'S' downloads whatever has been recorded so far as a timestamped
  // .jsonl fixture, for the human validation session (Task 12).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'd' || e.key === 'D') {
        setOverlayVisible((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        setIsRecording((v) => !v);
      } else if (e.key === 's' || e.key === 'S') {
        downloadFixture(`fixture-${Date.now()}.jsonl`);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [downloadFixture]);

  // Flash the test target briefly on a dwell-click so a human tester can visually
  // confirm the click actually fired, not just that dwellProgress hit 100%.
  useEffect(() => {
    if (!lastClick) return;
    setFlashClickAt(lastClick.t);
    const timer = setTimeout(() => setFlashClickAt(null), 300);
    return () => clearTimeout(timer);
  }, [lastClick]);

  return (
    <>
      {/* Visible camera preview with a live skeleton overlay — the <video> element
          MediaPipe reads frames off of lives inside here now (used to be hidden,
          which left a tester staring at a blank page with zero feedback). */}
      <CameraPreview videoRef={videoRef} landmarks={landmarks} />

      {/* Task 9 fixture recorder status, always visible (independent of 'D' overlay
          toggle) so a human operator running the Task 12 recording session can tell
          at a glance whether capture is on. */}
      <div
        style={{
          position: 'fixed',
          top: 8,
          right: 8,
          zIndex: 10001,
          fontFamily: 'monospace',
          fontSize: 12,
          padding: '4px 8px',
          borderRadius: 4,
          color: isRecording ? '#000' : '#0f0',
          backgroundColor: isRecording ? '#f00' : 'rgba(0, 0, 0, 0.8)',
          border: '1px solid #0f0',
        }}
      >
        {isRecording ? '● REC' : '○ idle'} [R rec, S save, D overlay]
      </div>

      {/* Camera/pose-source failures used to only go to console.error, invisible to
          anyone not watching devtools — a non-technical tester just sees a dead button
          with no explanation. This surfaces the plain-language version on screen. */}
      {error && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 10002,
            padding: '12px 16px',
            fontFamily: 'monospace',
            fontSize: 15,
            fontWeight: 'bold',
            color: '#fff',
            backgroundColor: '#c00',
            textAlign: 'center',
          }}
        >
          {error}
        </div>
      )}

      {/* Plain-language instructions, always visible — this app has NO mouse/keyboard
          gameplay by design (the whole point is the camera-driven gesture cursor), so
          without this a tester has no way to know clicking the button does nothing on
          purpose and raising a hand is what to try instead. */}
      <div
        style={{
          position: 'fixed',
          bottom: 8,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10001,
          fontFamily: 'monospace',
          fontSize: 13,
          color: '#0f0',
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          padding: '6px 12px',
          borderRadius: 4,
          textAlign: 'center',
          maxWidth: '90vw',
        }}
      >
        THIS BUTTON DOES NOT RESPOND TO MOUSE CLICKS — IT ONLY WORKS BY CAMERA.
        <br />
        RAISE ONE HAND SO THE CAMERA SEES IT. A CURSOR SHOULD APPEAR ON SCREEN.
        <br />
        HOLD THE CURSOR STILL OVER THE BUTTON FOR ABOUT 1 SECOND TO "CLICK" IT.
        <br />
        Press D for live debug numbers (angles, cursor position, camera status).
      </div>

      {/* The one real hit-test target for this harness's hand-cursor dwell-click test.
          useVisionFrame's hoverTargetAt() maps 320x180 stage coords onto the full
          viewport and hit-tests via document.elementFromPoint against this button. */}
      <button
        id="test-target"
        onClick={() => console.log('[DebugHarness] test-target clicked via mouse')}
        style={{
          position: 'fixed',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          width: 200,
          height: 72,
          fontSize: 20,
          fontWeight: 'bold',
          cursor: 'pointer',
          backgroundColor: flashClickAt !== null ? '#0f0' : '#222',
          color: flashClickAt !== null ? '#000' : '#0f0',
          border: '2px solid #0f0',
          borderRadius: 8,
          transition: 'background-color 120ms, color 120ms',
        }}
      >
        TEST TARGET
      </button>

      {/* Always visible, unlike Overlay below — the cursor itself isn't a debug
          concern, it's the actual UI feedback for "the camera sees your hand." */}
      <CursorDot cursor={frame.cursor} />

      <Overlay
        visionFrame={frame}
        leftArmState={leftArmState}
        rightArmState={rightArmState}
        flapLog={flapLog}
        visible={overlayVisible}
      />
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DebugHarness />
  </React.StrictMode>,
);
