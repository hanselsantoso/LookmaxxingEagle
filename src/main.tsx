import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Overlay } from './debug/Overlay';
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

  const replayFixture = new URLSearchParams(window.location.search).get('replay') ?? undefined;
  // Phase 1 harness has no UI toggle for light mode yet (Task 12+ concern) — fixed off.
  const lightMode = false;

  const { frame, leftArmState, rightArmState, flapLog, lastClick } = useVisionFrame(videoRef, {
    replayFixture,
    lightMode,
  });

  // 'D' toggles the debug overlay; off by default per the spec.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'd' || e.key === 'D') {
        setOverlayVisible((v) => !v);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
      {/* Hidden video element the camera stream (or replay's unused stand-in) attaches
          to. Never shown — MediaPipe reads frames directly off this element. */}
      <video ref={videoRef} autoPlay playsInline muted style={{ display: 'none' }} />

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
