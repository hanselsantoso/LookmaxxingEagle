import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Stage } from './app/Stage';
import { useRouter } from './app/Router';
import { CursorOverlay, hitTestId } from './app/CursorOverlay';
import { resolveDwellClick } from './app/dwellClickRouting';
import { useVisionFrame } from './vision/useVisionFrame';
import { isPresent } from './vision/presence';
import { Overlay } from './debug/Overlay';
import { CameraPreview } from './debug/CameraPreview';
import { CURSOR, PRESENCE, SYSTEM, LEADERBOARD } from './config';
import { loadBoard, saveBoard, insertScore, qualifiesForTop10, placementFor, bestToday, clearBoard, toCsv, todayKey } from './data/leaderboard';
import { roastForMeters, OPERATOR_COPY } from './data/copy';

import { Attract } from './screens/Attract';
import { Home } from './screens/Home';
import { Tutorial } from './screens/Tutorial';
import { PositionSetup, type PositionState } from './screens/PositionSetup';
import { ArmCheck } from './screens/ArmCheck';
import { Countdown } from './screens/Countdown';
import { PlayHud } from './screens/PlayHud';
import { GameOver } from './screens/GameOver';
import { NameEntry } from './screens/NameEntry';
import { Leaderboard, type LeaderboardEntry } from './screens/Leaderboard';
import { ExitConfirm } from './screens/ExitConfirm';
import { NoCamera } from './screens/NoCamera';
import { GameCanvas } from './screens/GameCanvas';
import { createRegistry, loadRegistry, type SpriteRegistry } from './game/spriteRegistry';
import {
  createAudioPlayer, createSilentPlayer, loadMuted, saveMuted, type AudioPlayer,
} from './game/audio';
import { loadAssetManifest } from './data/assets';
import { useGameLoop } from './game/useGameLoop';

import './index.css';

// Phase 2 real shell — replaces Phase 1's DebugHarness as the app root. Retired
// from Phase 1: the #test-target stub button (CursorOverlay + the real screens
// replace its entire purpose) and the 'R'/'S' fixture-recorder keybindings (that
// tooling did its job; Task 11 gives 'R' its real operator meaning). Kept and
// relocated: CameraPreview (always mounted per its own doc comment, now gated
// visually rather than by conditional render) and the numeric debug Overlay, both
// behind 'D' — genuinely useful for a real booth's NO CAMERA troubleshooting
// (08-booth-runbook.md), not just a Phase 1 dev convenience.
// Exported (not just used below) so it's renderable from a test with
// useVisionFrame mocked -- closes a re-review-confirmed gap where the dwell-click
// routing and PERSON_DETECTED effects had zero coverage beyond the pure logic they
// call. See main.wiring.test.tsx. NOTE: that test does not navigate far enough to
// reach Countdown, so onCountdownDone's stability (main.tsx's useCallback fix for
// the original stall bug) is still only covered by Countdown.test.tsx's own
// unstable-vs-stable comparison, not by a KioskApp-level mutation-proof test --
// confirmed still open by round-3 re-review, deferred as a Minor coverage gap.
export function KioskApp() {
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

  const { frame, leftArmState, rightArmState, flapLog, lastClick, error, landmarks } = useVisionFrame(videoRef, {
    replayFixture,
    lightMode,
    isRecording: false,
    hoverTargetAt,
    dwellMs,
  });

  const { screen, dispatch } = useRouter({ visionFrame: frame, cameraError: error });

  // Real gameplay physics (Phase 3), replacing Phase 2's placeholder debug score.
  // Declared here -- ahead of the "Reset per-screen session state on entry" effect
  // below, which calls `resetGame` on Countdown entry -- rather than down alongside
  // the other dispatch-forwarding callbacks (where the plan's own draft placed it),
  // because a `const` referenced inside an effect's dependency array is evaluated at
  // the array-literal's source position on every render, not deferred to when the
  // effect body runs; declaring `resetGame` after that reference would throw
  // "Cannot access 'resetGame' before initialization" (temporal dead zone), not just
  // read as stale.
  const onRealGameOver = useCallback(() => dispatch({ type: 'GAME_OVER' }), [dispatch]);
  const { stateRef: gameStateRef, distanceMeters, eraName, cookModeActive, reset: resetGame } = useGameLoop({
    active: screen === 'playHud',
    frame,
    onGameOver: onRealGameOver,
  });

  // ---- Screen-local session state ----
  const [armReps, setArmReps] = useState(0);
  const [armIdleTooLong, setArmIdleTooLong] = useState(false);
  const [lockProgress, setLockProgress] = useState(0);
  const [enteredName, setEnteredName] = useState<string[]>([]);

  // The board is read once at mount and kept in state; every write goes through
  // saveBoard so storage and state can never disagree. `window.localStorage` is
  // passed as the StoragePort -- the pure module never reaches for a global.
  const [board, setBoard] = useState<LeaderboardEntry[]>(() =>
    loadBoard(window.localStorage, new Date()),
  );
  const [highlightRow, setHighlightRow] = useState<number | null>(null);

  // Lets the operator-key effect read the live board without taking `board` as
  // a dependency -- see the comment on that effect for why re-binding a global
  // keydown listener per score is a hazard this codebase has already been bitten by.
  const boardRef = useRef<LeaderboardEntry[]>(board);
  boardRef.current = board;

  // Sprites load once, in the background. Until they resolve -- and for as long
  // as the artwork is still PLACEHOLDER -- this stays an empty registry and
  // GameCanvas draws its placeholder rectangles. This setState fires once, not
  // per frame, so the 60Hz draw loop is unaffected.
  // Audio. Built once, lazily, because constructing Audio elements before the
  // page has settled competes with the camera for startup bandwidth. Held in a
  // ref so the keydown effect and the game-event effects can reach it without
  // re-subscribing -- same reasoning as boardRef.
  const audioRef = useRef<AudioPlayer>(createSilentPlayer());
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    const wasMuted = loadMuted(window.localStorage);
    audioRef.current = createAudioPlayer(undefined, wasMuted);
    setMuted(wasMuted);
  }, []);

  // ---- Sound cues, driven off the same state the screens render from ----
  //
  // Each effect fires on a real transition, never on every frame: the flap
  // effect keys off frame.flaps (already deduped upstream by the vision
  // layer), and the rest compare against the previous value.

  useEffect(() => {
    if (screen === 'playHud' && frame.flaps.length > 0) audioRef.current.play('flap');
  }, [frame.flaps, screen]);

  const prevEraRef = useRef(eraName);
  useEffect(() => {
    if (screen !== 'playHud') {
      prevEraRef.current = eraName;
      return;
    }
    if (eraName !== prevEraRef.current) {
      prevEraRef.current = eraName;
      audioRef.current.play('era_change');
    }
  }, [eraName, screen]);

  const prevCookRef = useRef(false);
  useEffect(() => {
    if (cookModeActive && !prevCookRef.current) audioRef.current.play('cook_mode');
    prevCookRef.current = cookModeActive;
  }, [cookModeActive]);

  // Gates cleared. gatesPassedInCookMode only counts inside Cook Mode, so the
  // count of `passed` gates is what actually tracks every clearance.
  const prevPassedRef = useRef(0);
  useEffect(() => {
    if (screen !== 'playHud') {
      prevPassedRef.current = 0;
      return;
    }
    const id = setInterval(() => {
      const passed = gameStateRef.current.gates.filter((g) => g.passed).length;
      if (passed > prevPassedRef.current) audioRef.current.play('gate_pass');
      prevPassedRef.current = passed;
    }, 100);
    return () => clearInterval(id);
  }, [screen, gameStateRef]);

  useEffect(() => {
    if (screen === 'gameOver') audioRef.current.play('cooked');
  }, [screen]);

  const [spriteRegistry, setSpriteRegistry] = useState<SpriteRegistry>(() => createRegistry());
  useEffect(() => {
    let cancelled = false;
    loadAssetManifest()
      .then((m) => loadRegistry(m))
      .then((r) => {
        if (!cancelled) setSpriteRegistry(r);
      })
      .catch(() => {
        // Global Constraint 4: keep the placeholder registry and keep playing.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Reset per-screen session state on entry.
  useEffect(() => {
    if (screen === 'armCheck') {
      setArmReps(0);
      setArmIdleTooLong(false);
    }
    if (screen === 'positionSetup') setLockProgress(0);
    if (screen === 'nameEntry') setEnteredName([]);
    if (screen === 'countdown') resetGame();
    if (screen === 'attract') {
      // Clear the previous player's highlight. Without this, someone who
      // dwell-clicks HOME inside lb-highlight's 3s window leaves it set, and
      // the next player -- who arrives via DID_NOT_MAKE_TOP_10 and never sees
      // Name Entry -- watches a stale row blink at them.
      setHighlightRow(null);
      // Re-read the board so a booth left running past midnight drops
      // yesterday's scores. Loading only once at mount meant the day never
      // rolled over, and the first score after midnight re-dated the whole of
      // yesterday's board to today.
      setBoard(loadBoard(window.localStorage, new Date()));
    }
  }, [screen, resetGame]);

  // Name Entry's letter grid needs the shorter dwell (CURSOR.dwellMsLetterGrid);
  // every other screen uses stepCursor's default (CURSOR.dwellMs).
  useEffect(() => {
    setDwellMs(screen === 'nameEntry' ? CURSOR.dwellMsLetterGrid : undefined);
  }, [screen]);

  // Attract -> Home once a person is actually detected. Without this the app never
  // leaves Attract regardless of anything else working (final review finding #2).
  // Uses the shared isPresent (any detection at all, not just 'ok') so a too-far/
  // too-close visitor isn't stranded on Attract -- PositionSetup, the screen that
  // actually coaches distance, only comes after this transition. Shares the exact
  // predicate Router.tsx's presence-timeout uses (round-3 re-review fix: the two
  // used to disagree, causing a 4s Attract<->Home oscillation for far/close
  // visitors with no visible arms).
  useEffect(() => {
    if (screen === 'attract' && isPresent(frame)) {
      dispatch({ type: 'PERSON_DETECTED' });
    }
  }, [screen, frame.presence, frame.armsVisible, dispatch]);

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

  // GameOver: automatic top-10 check after the score has been on screen for
  // SYSTEM.scoreScreenMs, unless the visitor already pressed Retry/Home (either
  // moves off 'gameOver', which tears this effect down via its cleanup). Real
  // leaderboard placement (Phase 4): qualifiesForTop10 asks the actual "does
  // this beat 10th place?" question against the live board, replacing Phase 2's
  // `>= 200` stand-in.
  useEffect(() => {
    if (screen !== 'gameOver') return;
    const timer = setTimeout(() => {
      dispatch({ type: qualifiesForTop10(board, distanceMeters) ? 'MADE_TOP_10' : 'DID_NOT_MAKE_TOP_10' });
    }, SYSTEM.scoreScreenMs);
    return () => clearTimeout(timer);
  }, [screen, distanceMeters, board, dispatch]);

  // Leaderboard: clear the newly-added row's highlight after its 3 seconds
  // (guideline-04's lb-highlight blink duration, LEADERBOARD.highlightMs).
  useEffect(() => {
    if (screen !== 'leaderboard' || highlightRow === null) return;
    const timer = setTimeout(() => setHighlightRow(null), LEADERBOARD.highlightMs);
    return () => clearTimeout(timer);
  }, [screen, highlightRow]);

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
        case 'M': {
          const next = !audioRef.current.isMuted();
          audioRef.current.setMuted(next);
          saveMuted(window.localStorage, next);
          setMuted(next);
          break;
        }
        case 'l':
        case 'L':
          // Light Mode -- Phase 3 physics. No-op for now.
          break;
        case 'k':
        case 'K':
          // Wipes today's scores and cannot be undone, so it asks first.
          // window.confirm is the only blocking dialog in the app and that is
          // deliberate: an operator standing at a booth must not be able to
          // erase the day's board with one stray keypress in front of a queue.
          if (window.confirm(OPERATOR_COPY.clearConfirm)) {
            clearBoard(window.localStorage);
            setBoard([]);
            setHighlightRow(null);
          }
          break;
        case 'e':
        case 'E': {
          // Local Blob download only. Global Constraint 1 forbids runtime
          // network requests, so this must never grow into an upload.
          const csv = toCsv(boardRef.current);
          const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
          const a = document.createElement('a');
          a.href = url;
          a.download = `leaderboard-${todayKey(new Date())}.csv`;
          a.click();
          URL.revokeObjectURL(url);
          break;
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // Deliberately NOT depending on `board`: this effect binds a global keydown
    // listener, and re-subscribing it every time a score lands is the same
    // re-subscription hazard documented above for onCountdownDone. 'E' reads the
    // live board through boardRef instead, so the listener is bound once.
  }, [dispatch]);

  // Commits the score to the board before navigating away. Ordering matters:
  // insert, persist, remember the highlight row, THEN dispatch -- so by the
  // time the router lands on 'leaderboard', `board` and `highlightRow` are
  // already the values that screen needs to render.
  //
  // Declared here -- ahead of the dwell-click routing effect below, which
  // calls it directly rather than dispatching NAME_CONFIRMED itself -- for
  // the same temporal-dead-zone reason `resetGame` is declared ahead of its
  // own effect above: a `const` referenced inside an effect's dependency
  // array is evaluated at the array-literal's source position on every
  // render, so declaring `onNameConfirm` after that reference would throw.
  const onNameConfirm = useCallback(() => {
    const { entries, index } = insertScore(board, enteredName.join(''), distanceMeters);
    saveBoard(window.localStorage, new Date(), entries);
    setBoard(entries);
    setHighlightRow(index === -1 ? null : index);
    dispatch({ type: 'NAME_CONFIRMED' });
  }, [board, enteredName, distanceMeters, dispatch]);

  // ---- Gesture dwell-click routing (final review finding #1) ----
  //
  // useVisionFrame's `lastClick` ({ target, t }) is the ONLY signal a dwell-click
  // actually fired -- it comes from handCursor.ts's stepCursor, driven by the real
  // camera/replay + hitTestId chain. Screens' PixelButton onClick props exist for
  // semantic clarity and mouse-driven dev convenience (a real onClick still fires
  // fine from a mouse), but native onClick NEVER fires from the gesture cursor --
  // there is no synthetic DOM event, dwell-click is pure application state. Without
  // this effect, nothing in the app ever routes a real dwell-click to an action.
  //
  // The (screen, id) -> action mapping itself lives in dwellClickRouting.ts as a
  // pure, directly-unit-tested function -- kept OUT of this effect after a re-review
  // found the previous inline switch here had zero automated coverage, because the
  // integration test exercising the hitTestId/stepCursor chain never actually
  // rendered KioskApp or ran this effect.
  //
  // NAME_CONFIRMED is special-cased to call onNameConfirm() instead of a bare
  // dispatch (found while wiring Task 3's persistence integration test: a
  // gesture dwell-click on btn-ok resolves to a plain `{ kind: 'event', event:
  // { type: 'NAME_CONFIRMED' } }`, and dispatching that event directly would
  // move the screen to Leaderboard WITHOUT ever running onNameConfirm's
  // insertScore/saveBoard/setBoard -- since dwell-click never fires the
  // screen's own onConfirm prop (see this effect's own comment above on why),
  // that would silently skip persistence for every real player, who has no
  // other way to confirm a name. Every other 'event' result is a bare
  // dispatch with no side effect beyond it, so this is the one deliberate
  // exception, not a precedent for routing all events through callbacks.
  const lastProcessedClickRef = useRef<number | null>(null);
  useEffect(() => {
    if (!lastClick || lastClick.t === lastProcessedClickRef.current) return;
    lastProcessedClickRef.current = lastClick.t;

    const result = resolveDwellClick(screen, lastClick.target, enteredName.length);
    // The player has no mouse and no click feel, so this tone is the only
    // confirmation that a dwell actually registered. Fires for every landed
    // dwell, including the letter grid.
    if (result.kind !== 'none') audioRef.current.play('dwell_select');
    switch (result.kind) {
      case 'event':
        if (result.event.type === 'NAME_CONFIRMED') {
          onNameConfirm();
        } else {
          dispatch(result.event);
        }
        break;
      case 'addLetter':
        setEnteredName((n) => [...n, result.letter]);
        break;
      case 'deleteLetter':
        setEnteredName((n) => n.slice(0, -1));
        break;
      case 'none':
        break;
    }
  }, [lastClick, screen, dispatch, enteredName.length, onNameConfirm]);

  const hoveredId = frame.cursor.hoverTarget;

  // Stabilized dispatch-forwarding callbacks. Not just tidiness -- Countdown's
  // internal setTimeout is keyed off its onDone prop's identity in a dependency
  // array; KioskApp re-renders on every pose frame (~30Hz), so an inline arrow
  // function passed as onDone gets a new identity every ~33ms and the timeout
  // never survives long enough to fire (empirically confirmed during final
  // review). Stabilizing with useCallback against the stable `dispatch` reference
  // (itself useCallback'd with `[]` in Router.tsx) fixes Countdown and removes the
  // same latent hazard from every other screen that takes a callback prop.
  const onStart = useCallback(() => dispatch({ type: 'START' }), [dispatch]);
  const onTutorial = useCallback(() => dispatch({ type: 'TUTORIAL' }), [dispatch]);
  const onExit = useCallback(() => dispatch({ type: 'EXIT' }), [dispatch]);
  const onBack = useCallback(() => dispatch({ type: 'BACK' }), [dispatch]);
  const onCountdownDone = useCallback(() => dispatch({ type: 'COUNTDOWN_DONE' }), [dispatch]);
  const onCountdownTick = useCallback((isLast: boolean) => {
    audioRef.current.play(isLast ? 'countdown_go' : 'countdown_tick');
  }, []);
  const onRetry = useCallback(() => dispatch({ type: 'RETRY' }), [dispatch]);
  const onGoHome = useCallback(() => dispatch({ type: 'GO_HOME' }), [dispatch]);
  const onLetter = useCallback((letter: string) => {
    setEnteredName((n) => (n.length < 3 ? [...n, letter] : n));
  }, []);
  const onDeleteLetter = useCallback(() => setEnteredName((n) => n.slice(0, -1)), []);
  const onLeaderboardDone = useCallback(() => dispatch({ type: 'LEADERBOARD_DONE' }), [dispatch]);
  const onExitYes = useCallback(() => dispatch({ type: 'CONFIRM_EXIT' }), [dispatch]);
  const onExitNo = useCallback(() => dispatch({ type: 'CANCEL_EXIT' }), [dispatch]);

  function renderScreen() {
    switch (screen) {
      case 'attract':
        return <Attract bestTodayMeters={bestToday(board)} />;
      case 'home':
        return <Home hoveredId={hoveredId} onStart={onStart} onTutorial={onTutorial} onExit={onExit} />;
      case 'tutorial':
        return <Tutorial hoveredId={hoveredId} onBack={onBack} />;
      case 'positionSetup':
        return (
          <PositionSetup
            hoveredId={hoveredId}
            dataState={positionState}
            lockProgress={lockProgress}
            onBack={onBack}
          />
        );
      case 'armCheck':
        return <ArmCheck reps={armReps} idleTooLong={armIdleTooLong} />;
      case 'countdown':
        return <Countdown onDone={onCountdownDone} onTick={onCountdownTick} />;
      case 'playHud':
        return (
          <PlayHud
            distanceMeters={distanceMeters}
            eraName={eraName}
            cookModeActive={cookModeActive}
          />
        );
      case 'gameOver':
        return (
          <GameOver
            hoveredId={hoveredId}
            distanceMeters={distanceMeters}
            roast={roastForMeters(distanceMeters)}
            onRetry={onRetry}
            onGoHome={onGoHome}
          />
        );
      case 'nameEntry':
        return (
          <NameEntry
            hoveredId={hoveredId}
            name={enteredName}
            onLetter={onLetter}
            onDelete={onDeleteLetter}
            onConfirm={onNameConfirm}
          />
        );
      case 'leaderboard': {
        // yourRank is shown only when the player is outside the top 10
        // (guideline-04); inside it, the highlighted row already says it.
        //
        // highlightRow being non-null IS "the player is on the board", so it
        // answers the question directly. Asking placementFor here would be
        // wrong: by this point the board already contains the player's own
        // entry, and placementFor counts every entry scoring >= the score --
        // including that one -- so a rank-10 finisher came out as #11.
        const placement =
          highlightRow !== null ? null : placementFor(board, distanceMeters);
        return (
          <Leaderboard
            hoveredId={hoveredId}
            entries={board}
            yourRank={placement !== null && placement > LEADERBOARD.size ? placement : null}
            highlightRow={highlightRow}
            onHome={onLeaderboardDone}
          />
        );
      }
      case 'exitConfirm':
        return <ExitConfirm hoveredId={hoveredId} onYes={onExitYes} onNo={onExitNo} />;
      case 'noCamera':
        return <NoCamera />;
      default:
        return null;
    }
  }

  return (
    <>
      <Stage>
        {(screen === 'countdown' || screen === 'playHud') && (
          <GameCanvas stateRef={gameStateRef} registry={spriteRegistry} />
        )}
        {renderScreen()}
        <CursorOverlay cursor={frame.cursor} />
      </Stage>

      {/* Always mounted (owns the <video> the vision pipeline reads from) -- see
          CameraPreview's own doc comment for why this must never be conditionally
          rendered. Always VISIBLE too (not tied to the 'D' debug toggle) -- a
          player needs to see their own camera feed + skeleton to understand the
          system is tracking them; the numeric debug Overlay below stays behind
          'D' since that's genuinely operator-only. */}
      <CameraPreview videoRef={videoRef} landmarks={landmarks} visible={true} />

      <Overlay
        visionFrame={frame}
        leftArmState={leftArmState}
        rightArmState={rightArmState}
        flapLog={flapLog}
        visible={overlayVisible}
        muted={muted}
      />
    </>
  );
}

// Guarded (not a bare non-null assertion) so this module is safely importable
// from a test in an environment with no real #root element (jsdom, unless a test
// deliberately adds one) -- KioskApp is exported specifically to be rendered
// directly in tests via @testing-library/react, which doesn't need this
// auto-mount at all.
const rootEl = document.getElementById('root');
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <KioskApp />
    </React.StrictMode>,
  );
}

// Exporting KioskApp turns this module into a Fast Refresh boundary (it now has an
// export, whereas before it had none) -- Vite's dev-time HMR re-evaluates the whole
// module on every edit to get the new exports, which would re-run the createRoot()
// call above a second time on the same #root container. Force a full reload instead
// of a hot patch here; production builds have no HMR and are unaffected.
if (import.meta.hot) {
  import.meta.hot.invalidate();
}
