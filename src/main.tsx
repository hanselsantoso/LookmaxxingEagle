import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Stage } from './app/Stage';
import { useRouter } from './app/Router';
import { CursorOverlay, hitTestId } from './app/CursorOverlay';
import { useVisionFrame } from './vision/useVisionFrame';
import { Overlay } from './debug/Overlay';
import { CameraPreview } from './debug/CameraPreview';
import { CURSOR, PRESENCE } from './config';

import { Attract } from './screens/Attract';
import { Home } from './screens/Home';
import { Tutorial } from './screens/Tutorial';
import { PositionSetup, type PositionState } from './screens/PositionSetup';
import { ArmCheck } from './screens/ArmCheck';
import { Countdown } from './screens/Countdown';
import { PlayHud } from './screens/PlayHud';
import { GameOver } from './screens/GameOver';
import { NameEntry } from './screens/NameEntry';
import { Leaderboard } from './screens/Leaderboard';
import { ExitConfirm } from './screens/ExitConfirm';
import { NoCamera } from './screens/NoCamera';

import './index.css';

// Phase 2 real shell — replaces Phase 1's DebugHarness as the app root. Retired
// from Phase 1: the #test-target stub button (CursorOverlay + the real screens
// replace its entire purpose) and the 'R'/'S' fixture-recorder keybindings (that
// tooling did its job; Task 11 gives 'R' its real operator meaning). Kept and
// relocated: CameraPreview (always mounted per its own doc comment, now gated
// visually rather than by conditional render) and the numeric debug Overlay, both
// behind 'D' — genuinely useful for a real booth's NO CAMERA troubleshooting
// (08-booth-runbook.md), not just a Phase 1 dev convenience.
function KioskApp() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [overlayVisible, setOverlayVisible] = useState(false);

  const replayFixture = new URLSearchParams(window.location.search).get('replay') ?? undefined;
  // No Light Mode UI toggle yet -- Phase 3 physics concern. 'L' is stubbed below.
  const lightMode = false;

  // Production hit-test: reads the real #stage element's letterboxed rect (Task 7),
  // injected into useVisionFrame rather than imported directly by it, keeping the
  // vision layer decoupled from any specific screen/button implementation.
  const hoverTargetAt = useCallback((stageX: number, stageY: number) => {
    return hitTestId(stageX, stageY, document.getElementById('stage'));
  }, []);

  const [dwellMs, setDwellMs] = useState<number | undefined>(undefined);

  const { frame, leftArmState, rightArmState, flapLog, error, landmarks } = useVisionFrame(videoRef, {
    replayFixture,
    lightMode,
    isRecording: false,
    hoverTargetAt,
    dwellMs,
  });

  const { screen, dispatch } = useRouter({ visionFrame: frame, cameraError: error });

  // ---- Screen-local session state ----
  const [armReps, setArmReps] = useState(0);
  const [armIdleTooLong, setArmIdleTooLong] = useState(false);
  const [lockProgress, setLockProgress] = useState(0);
  // Placeholder session score -- Phase 3's canvas/collision system produces a real
  // one. Set by PlayHud's temporary debug game-over trigger for now.
  const [sessionDistance, setSessionDistance] = useState(0);
  const [enteredName, setEnteredName] = useState<string[]>([]);

  // Reset per-screen session state on entry.
  useEffect(() => {
    if (screen === 'armCheck') {
      setArmReps(0);
      setArmIdleTooLong(false);
    }
    if (screen === 'positionSetup') setLockProgress(0);
    if (screen === 'nameEntry') setEnteredName([]);
  }, [screen]);

  // Name Entry's letter grid needs the shorter dwell (CURSOR.dwellMsLetterGrid);
  // every other screen uses stepCursor's default (CURSOR.dwellMs).
  useEffect(() => {
    setDwellMs(screen === 'nameEntry' ? CURSOR.dwellMsLetterGrid : undefined);
  }, [screen]);

  // Arm Check: count valid curls landing while this screen is active, advance once
  // PRESENCE.armCheckRepsRequired (3) are reached.
  useEffect(() => {
    if (screen !== 'armCheck' || frame.flaps.length === 0) return;
    setArmReps((r) => Math.min(PRESENCE.armCheckRepsRequired, r + frame.flaps.length));
    setArmIdleTooLong(false);
  }, [frame.flaps, screen]);

  useEffect(() => {
    if (screen !== 'armCheck') return;
    const timer = setTimeout(() => setArmIdleTooLong(true), 4000);
    return () => clearTimeout(timer);
    // Re-arm the idle timer every time a rep lands (armReps changes), same idle-
    // timeout pattern used elsewhere -- no new config value needed.
  }, [screen, armReps]);

  useEffect(() => {
    if (screen === 'armCheck' && armReps >= PRESENCE.armCheckRepsRequired) {
      dispatch({ type: 'ARM_CHECK_PASSED' });
    }
  }, [screen, armReps, dispatch]);

  // Position Setup: data-state is a pure function of live presence/arm visibility;
  // the lock ring is a simple wall-clock timer, same reasoning as Router.tsx's
  // presence-timeout effect for why Date.now() is fine at this UI layer.
  const positionState: PositionState = !frame.armsVisible
    ? 'arms'
    : frame.presence === 'too_far'
      ? 'far'
      : frame.presence === 'too_close'
        ? 'close'
        : frame.presence === 'ok'
          ? 'ok'
          : 'arms';

  useEffect(() => {
    if (screen !== 'positionSetup' || positionState !== 'ok') {
      setLockProgress(0);
      return;
    }
    const start = Date.now();
    const id = setInterval(() => {
      const progress = Math.min(1, (Date.now() - start) / PRESENCE.positionLockMs);
      setLockProgress(progress);
      if (progress >= 1) {
        clearInterval(id);
        dispatch({ type: 'POSITION_LOCKED' });
      }
    }, 50);
    return () => clearInterval(id);
  }, [screen, positionState, dispatch]);

  // Operator keys (08-booth-runbook.md). 'R'/'S' fixture-recording from Phase 1 are
  // retired -- that tooling's job is done. 'D' keeps its meaning (debug toggle).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey && e.shiftKey && (e.key === 'q' || e.key === 'Q')) {
        // Real quit -- Phase 5 booth hardening. No-op for now.
        return;
      }
      switch (e.key) {
        case 'd':
        case 'D':
          setOverlayVisible((v) => !v);
          break;
        case 'r':
        case 'R':
          dispatch({ type: 'OPERATOR_RESET' });
          break;
        case 'm':
        case 'M':
          // Mute -- Phase 4 audio. No-op for now.
          break;
        case 'l':
        case 'L':
          // Light Mode -- Phase 3 physics. No-op for now.
          break;
        case 'k':
        case 'K':
          // Clear leaderboard -- Phase 4. No-op for now.
          break;
        case 'e':
        case 'E':
          // Export CSV -- Phase 4. No-op for now.
          break;
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);

  const hoveredId = frame.cursor.hoverTarget;

  function renderScreen() {
    switch (screen) {
      case 'attract':
        return <Attract bestTodayMeters={0} />;
      case 'home':
        return (
          <Home
            hoveredId={hoveredId}
            onStart={() => dispatch({ type: 'START' })}
            onTutorial={() => dispatch({ type: 'TUTORIAL' })}
            onExit={() => dispatch({ type: 'EXIT' })}
          />
        );
      case 'tutorial':
        return <Tutorial hoveredId={hoveredId} onBack={() => dispatch({ type: 'BACK' })} />;
      case 'positionSetup':
        return (
          <PositionSetup
            hoveredId={hoveredId}
            dataState={positionState}
            lockProgress={lockProgress}
            onBack={() => dispatch({ type: 'BACK' })}
          />
        );
      case 'armCheck':
        return <ArmCheck reps={armReps} idleTooLong={armIdleTooLong} />;
      case 'countdown':
        return <Countdown onDone={() => dispatch({ type: 'COUNTDOWN_DONE' })} />;
      case 'playHud':
        return (
          <PlayHud
            distanceMeters={sessionDistance}
            eraName="STONE AGE"
            cookModeActive={false}
            onDebugGameOver={() => {
              setSessionDistance(Math.floor(Math.random() * 400));
              dispatch({ type: 'GAME_OVER' });
            }}
          />
        );
      case 'gameOver':
        return (
          <GameOver
            hoveredId={hoveredId}
            distanceMeters={sessionDistance}
            onRetry={() => dispatch({ type: 'RETRY' })}
            onGoHome={() => dispatch({ type: 'GO_HOME' })}
          />
        );
      case 'nameEntry':
        return (
          <NameEntry
            hoveredId={hoveredId}
            name={enteredName}
            onLetter={(letter) => setEnteredName((n) => (n.length < 3 ? [...n, letter] : n))}
            onDelete={() => setEnteredName((n) => n.slice(0, -1))}
            onConfirm={() => dispatch({ type: 'NAME_CONFIRMED' })}
          />
        );
      case 'leaderboard':
        return (
          <Leaderboard
            hoveredId={hoveredId}
            entries={[]}
            yourRank={null}
            onHome={() => dispatch({ type: 'LEADERBOARD_DONE' })}
          />
        );
      case 'exitConfirm':
        return (
          <ExitConfirm
            hoveredId={hoveredId}
            onYes={() => dispatch({ type: 'CONFIRM_EXIT' })}
            onNo={() => dispatch({ type: 'CANCEL_EXIT' })}
          />
        );
      case 'noCamera':
        return <NoCamera />;
      default:
        return null;
    }
  }

  return (
    <>
      <Stage>
        {renderScreen()}
        <CursorOverlay cursor={frame.cursor} />
      </Stage>

      {/* Always mounted (owns the <video> the vision pipeline reads from) -- see
          CameraPreview's own doc comment for why this must never be conditionally
          rendered. `visible` controls the visual, not the mount. */}
      <CameraPreview videoRef={videoRef} landmarks={landmarks} visible={overlayVisible} />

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
    <KioskApp />
  </React.StrictMode>,
);
