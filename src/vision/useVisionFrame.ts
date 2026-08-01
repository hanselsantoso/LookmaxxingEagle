import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { PoseFrame, VisionFrame, FlapEvent, CursorState, Point } from './types';
import { createArmState, stepArm, type ArmState } from './curlDetector';
import { createCursorState, stepCursor } from './handCursor';
import { createCameraPoseSource, type PoseSource } from './poseSource';
import { createHandLandmarkSource, type HandFrame, type HandSource } from './handLandmarkSource';
import { parseFixtureJsonl, createReplayPoseSource } from './fixtureReplay';
import { createFixtureRecorder } from './fixtureRecorder';
import { elbowAngleDeg, midpoint, torsoLength } from './geometry';
import { OneEuroFilter } from './filters';
import { CURL, FILTER, PRESENCE } from '../config';

const FLAP_LOG_CAP = 50;
const MODEL_ASSET_PATH = '/models/pose_landmarker_lite.task';
const HAND_MODEL_ASSET_PATH = '/models/hand_landmarker.task';

// getUserMedia/MediaPipe errors come back as technical exception names. A non-technical
// tester watching the screen (not devtools) needs a plain sentence, not "NotFoundError".
function describeError(err: Error): string {
  const name = (err as { name?: string }).name ?? '';
  switch (name) {
    case 'NotAllowedError':
      return 'NO CAMERA ACCESS — click the camera icon in the browser address bar and allow it, then reload the page.';
    case 'NotFoundError':
      return 'NO CAMERA FOUND — plug in a webcam and reload the page.';
    case 'NotReadableError':
      return 'CAMERA IS BUSY — close any other app using the camera (Zoom, another browser tab, etc.) and reload the page.';
    default:
      return `SOMETHING WENT WRONG — ${err.message || String(err)}. Try reloading the page.`;
  }
}

// Fallback used whenever the real <video> element's dimensions aren't known yet (the
// brief window before 'loadedmetadata' fires) or don't apply at all (fixture replay
// has no real camera video). Matches a typical webcam's 16:9 landscape aspect ratio.
const DEFAULT_ASPECT_RATIO = 16 / 9;

// The 8 landmarks in a PoseFrame. Per docs/03-architecture.md's data flow
// (pose -> One-Euro filter -> {handCursor, curlDetector}), every one of these feeds
// either stepArm or stepCursor math, so all 8 get filtered — skipping any would leave
// a jitter source exactly where the filter exists to remove one. visibility is left
// unfiltered per landmark (it's a discrete confidence score, not a continuous noisy
// signal — smoothing it doesn't mean anything).
const LANDMARK_KEYS = [
  'leftShoulder', 'rightShoulder',
  'leftElbow', 'rightElbow',
  'leftWrist', 'rightWrist',
  'leftHip', 'rightHip',
] as const;
type LandmarkKey = (typeof LANDMARK_KEYS)[number];

type LandmarkFilters = Record<LandmarkKey, { x: OneEuroFilter; y: OneEuroFilter }>;

// One x filter + one y filter per landmark = 16 filters total, each persistent across
// frames for the lifetime of a camera/replay session (recreating them per-frame would
// discard the velocity history the One-Euro filter needs to smooth anything).
function createLandmarkFilters(): LandmarkFilters {
  const filters = {} as LandmarkFilters;
  for (const key of LANDMARK_KEYS) {
    filters[key] = {
      x: new OneEuroFilter(FILTER.oneEuroMinCutoff, FILTER.oneEuroBeta, FILTER.oneEuroDCutoff),
      y: new OneEuroFilter(FILTER.oneEuroMinCutoff, FILTER.oneEuroBeta, FILTER.oneEuroDCutoff),
    };
  }
  return filters;
}

function filterPoint(filters: LandmarkFilters, key: LandmarkKey, point: Point, nowMs: number): Point {
  return {
    x: filters[key].x.filter(point.x, nowMs),
    y: filters[key].y.filter(point.y, nowMs),
    visibility: point.visibility,
  };
}

// Runs every raw incoming PoseFrame's 8 landmarks through their persistent per-axis
// One-Euro filters before anything downstream (torsoLen, stepArm, stepCursor, display
// angles) sees them, matching the architecture doc's pose -> filter -> detectors flow.
function filterPoseFrame(filters: LandmarkFilters, frame: PoseFrame): PoseFrame {
  return {
    t: frame.t,
    leftShoulder: filterPoint(filters, 'leftShoulder', frame.leftShoulder, frame.t),
    rightShoulder: filterPoint(filters, 'rightShoulder', frame.rightShoulder, frame.t),
    leftElbow: filterPoint(filters, 'leftElbow', frame.leftElbow, frame.t),
    rightElbow: filterPoint(filters, 'rightElbow', frame.rightElbow, frame.t),
    leftWrist: filterPoint(filters, 'leftWrist', frame.leftWrist, frame.t),
    rightWrist: filterPoint(filters, 'rightWrist', frame.rightWrist, frame.t),
    leftHip: filterPoint(filters, 'leftHip', frame.leftHip, frame.t),
    rightHip: filterPoint(filters, 'rightHip', frame.rightHip, frame.t),
  };
}

const HIDDEN_CURSOR: CursorState = {
  visible: false,
  x: 0,
  y: 0,
  hand: null,
  dwellProgress: 0,
  hoverTarget: null,
};

const EMPTY_VISION_FRAME: VisionFrame = {
  flaps: [],
  cursor: HIDDEN_CURSOR,
  torsoLen: 0,
  leftAngle: 180,
  rightAngle: 180,
  presence: 'none',
  armsVisible: false,
};

export interface UseVisionFrameResult {
  /** Aggregate per-frame vision output, per the Task 3 `VisionFrame` shape. */
  frame: VisionFrame;
  /** Task 10's Overlay needs these as separate props, not folded into VisionFrame. */
  leftArmState: ArmState;
  rightArmState: ArmState;
  /** Capped (last 50) accumulated flap log across the whole debug session. */
  flapLog: FlapEvent[];
  /** Most recent dwell-click, if any, so the harness can flash the hit target. */
  lastClick: { target: string; t: number } | null;
  /** Plain-language camera/pose-source failure, or null if nothing has gone wrong.
   *  Previously this only went to console.error, invisible to anyone not watching
   *  devtools — a non-technical tester just sees a button that "does nothing". */
  error: string | null;
  /** The filtered per-frame landmark points (post One-Euro, same values stepArm/
   *  stepCursor consumed), so a camera-preview UI can draw a skeleton on top of the
   *  video feed. Null until the first pose frame arrives. Not part of VisionFrame —
   *  raw positions are a debug/preview concern, not something detectors/game logic
   *  need downstream. */
  landmarks: PoseFrame | null;
}

interface UseVisionFrameOptions {
  replayFixture?: string;
  lightMode: boolean;
  /** Task 9 fixture recorder: while true, every raw incoming PoseFrame is captured
   *  in-memory so a human operator can later download it via the returned
   *  `downloadFixture`. Read live via a ref so toggling it doesn't tear down the
   *  camera/replay session (same pattern as `lightMode`). */
  isRecording: boolean;
  /** Injected DOM hit-test, called with stage coordinates each frame the cursor is
   *  visible. Defaults to a no-op (matches nothing) if omitted. Keeps this hook
   *  decoupled from any specific screen/button implementation — see noopHoverTargetAt
   *  above for why this can't just import the real one directly. */
  hoverTargetAt?: (stageX: number, stageY: number) => string | null;
  /** Per-screen dwell override threaded straight through to stepCursor (Name Entry's
   *  letter grid needs CURSOR.dwellMsLetterGrid instead of the standard CURSOR.dwellMs
   *  — see handCursor.ts). Read live via a ref, same pattern as lightMode/isRecording,
   *  so switching screens doesn't tear down and reacquire the camera. */
  dwellMs?: number;
}

// Default hit-test: hidden cursor, matches nothing. Real hit-testing is supplied by
// the caller via options.hoverTargetAt (see below) — this hook stays decoupled from
// any specific DOM/button implementation, the same way stepCursor itself takes
// hoverTargetAt as an injected callback rather than hardcoding one. Phase 1's harness
// injected a single-#test-target stub this way; Phase 2's main.tsx injects the real
// production hitTestId (src/app/CursorOverlay.tsx), which knows about #stage's real
// letterboxed rect and the btn-*/letter-* id convention — concerns the vision layer
// must never import (03-architecture.md: "the vision layer never knows what a button
// is, it only produces CursorState/FlapEvent").
const noopHoverTargetAt = (): string | null => null;

/**
 * Owns the impure camera/replay lifecycle (getUserMedia, MediaPipe pose source,
 * fixture replay) and folds every incoming PoseFrame through stepArm (x2) +
 * stepCursor into a VisionFrame, exposed as React state.
 *
 * Deviation from the brief's literal `useVisionFrame(options): VisionFrame`
 * signature: this returns a small bundle (frame + arm states + flap log + last
 * click) instead of just VisionFrame, and takes a videoRef param. Task 10's
 * Overlay needs leftArmState/rightArmState/flapLog as separate props (they are
 * not part of the VisionFrame type), and main.tsx needs to render the actual
 * <video> element that feeds the camera — passing the ref in (rather than the
 * hook creating and hiding one internally) lets main.tsx keep ownership of what's
 * in the DOM tree, per Step 2 of the task brief. This was called out as an
 * acceptable deviation in the dispatch.
 */
export function useVisionFrame(
  videoRef: RefObject<HTMLVideoElement | null>,
  options: UseVisionFrameOptions,
): UseVisionFrameResult & { downloadFixture: (filename: string) => void } {
  const lightModeRef = useRef(options.lightMode);
  useEffect(() => {
    lightModeRef.current = options.lightMode;
  }, [options.lightMode]);

  const isRecordingRef = useRef(options.isRecording);
  useEffect(() => {
    isRecordingRef.current = options.isRecording;
  }, [options.isRecording]);

  const hoverTargetAtRef = useRef(options.hoverTargetAt ?? noopHoverTargetAt);
  useEffect(() => {
    hoverTargetAtRef.current = options.hoverTargetAt ?? noopHoverTargetAt;
  }, [options.hoverTargetAt]);

  const dwellMsRef = useRef(options.dwellMs);
  useEffect(() => {
    dwellMsRef.current = options.dwellMs;
  }, [options.dwellMs]);

  // Holds the recorder instance created by the currently-running effect (recreated
  // whenever the effect below restarts, same lifecycle as the landmark filters /
  // detector states). A ref (not state) because triggering a download shouldn't cause
  // a re-render.
  const recorderRef = useRef<ReturnType<typeof createFixtureRecorder> | null>(null);
  const downloadFixture = useCallback((filename: string) => {
    recorderRef.current?.downloadAsJsonl(filename);
  }, []);

  const [result, setResult] = useState<UseVisionFrameResult>({
    frame: EMPTY_VISION_FRAME,
    leftArmState: 'not_visible',
    rightArmState: 'not_visible',
    flapLog: [],
    lastClick: null,
    error: null,
    landmarks: null,
  });

  // eslint-disable-next-line react-hooks/exhaustive-deps -- only restart camera/replay
  // when the fixture path changes; lightMode is read live via lightModeRef instead so
  // toggling it doesn't tear down and reacquire the camera.
  useEffect(() => {
    let cancelled = false;
    let source: PoseSource | null = null;
    let handSource: HandSource | null = null;
    let stream: MediaStream | null = null;

    // Latest fingertip positions, updated by the independent Hand Landmarker loop
    // (its own ~30Hz requestVideoFrameCallback loop, separate from the pose loop
    // below). Read live inside onPoseFrame rather than triggering its own React
    // state update -- the pose frame callback is what drives the render cadence.
    let latestHandFrame: HandFrame | null = null;

    // Mutable per-frame FSM state, local to this effect run (reset on remount /
    // fixture change, which is the correct behavior — a new source means a fresh
    // detector session).
    let leftDetectorState = createArmState();
    let rightDetectorState = createArmState();
    let cursorDetectorState = createCursorState();
    let flapLog: FlapEvent[] = [];
    let lastClick: UseVisionFrameResult['lastClick'] = null;
    const landmarkFilters = createLandmarkFilters();

    // Fingertip tracking is noisier than the arm/torso pose landmarks (a small joint
    // at higher relative resolution), so it gets its own persistent One-Euro filter
    // pair, same tuning constants as everything else.
    const fingertipFilters = {
      left: { x: new OneEuroFilter(FILTER.oneEuroMinCutoff, FILTER.oneEuroBeta, FILTER.oneEuroDCutoff), y: new OneEuroFilter(FILTER.oneEuroMinCutoff, FILTER.oneEuroBeta, FILTER.oneEuroDCutoff) },
      right: { x: new OneEuroFilter(FILTER.oneEuroMinCutoff, FILTER.oneEuroBeta, FILTER.oneEuroDCutoff), y: new OneEuroFilter(FILTER.oneEuroMinCutoff, FILTER.oneEuroBeta, FILTER.oneEuroDCutoff) },
    };
    function filterFingertip(side: 'left' | 'right', point: Point, nowMs: number): Point {
      return {
        x: fingertipFilters[side].x.filter(point.x, nowMs),
        y: fingertipFilters[side].y.filter(point.y, nowMs),
        visibility: point.visibility,
      };
    }

    // Task 9 fixture recorder: created once per effect run (same lifecycle as the
    // landmark filters / detector states above), exposed to main.tsx via
    // recorderRef/downloadFixture so a human operator can download whatever was
    // captured during this session.
    const recorder = createFixtureRecorder();
    recorderRef.current = recorder;

    function onPoseFrame(rawPoseFrame: PoseFrame) {
      // Record the RAW (pre-filter) frame so the fixture stays independently
      // replayable through any future filter tuning, rather than baked with whatever
      // filter settings happened to be live during recording.
      if (isRecordingRef.current) {
        recorder.record(rawPoseFrame);
      }

      // pose -> One-Euro filter -> {handCursor, curlDetector}, per architecture doc.
      const poseFrame = filterPoseFrame(landmarkFilters, rawPoseFrame);

      const torsoLen = torsoLength(
        midpoint(poseFrame.leftShoulder, poseFrame.rightShoulder),
        midpoint(poseFrame.leftHip, poseFrame.rightHip),
      );

      const leftResult = stepArm(
        leftDetectorState,
        'left',
        poseFrame.leftShoulder,
        poseFrame.leftElbow,
        poseFrame.leftWrist,
        torsoLen,
        poseFrame.t,
        lightModeRef.current,
      );
      leftDetectorState = leftResult.next;

      const rightResult = stepArm(
        rightDetectorState,
        'right',
        poseFrame.rightShoulder,
        poseFrame.rightElbow,
        poseFrame.rightWrist,
        torsoLen,
        poseFrame.t,
        lightModeRef.current,
      );
      rightDetectorState = rightResult.next;

      // Real video dimensions once metadata has loaded; falls back to a typical 16:9
      // webcam ratio during the brief pre-metadata window and during fixture replay
      // (the hidden <video> element has no real stream, so videoWidth/videoHeight
      // stay 0 — see DEFAULT_ASPECT_RATIO above).
      const video = videoRef.current;
      const aspectRatio =
        video && video.videoWidth > 0 && video.videoHeight > 0
          ? video.videoWidth / video.videoHeight
          : DEFAULT_ASPECT_RATIO;

      // Cursor position tracks the index fingertip (pointing), not the wrist — the
      // "raise your hand" gate (elbow vs. this point) and the reach-box mapping both
      // reuse the same handCursor.ts logic unchanged, just fed a different point.
      // Falls back to the pose wrist when Hand Landmarker hasn't detected that hand
      // this frame (briefly out of frame, occluded, or fixture replay where no hand
      // data was ever recorded) so the cursor degrades gracefully instead of vanishing.
      const rawLeftFingertip = latestHandFrame?.left;
      const rawRightFingertip = latestHandFrame?.right;
      const cursorLeftPoint = rawLeftFingertip
        ? filterFingertip('left', rawLeftFingertip, poseFrame.t)
        : poseFrame.leftWrist;
      const cursorRightPoint = rawRightFingertip
        ? filterFingertip('right', rawRightFingertip, poseFrame.t)
        : poseFrame.rightWrist;

      const cursorResult = stepCursor(
        cursorDetectorState,
        poseFrame.leftShoulder,
        poseFrame.rightShoulder,
        poseFrame.leftElbow,
        poseFrame.rightElbow,
        cursorLeftPoint,
        cursorRightPoint,
        poseFrame.leftHip,
        poseFrame.rightHip,
        poseFrame.t,
        aspectRatio,
        hoverTargetAtRef.current,
        dwellMsRef.current,
      );
      cursorDetectorState = cursorResult.next;

      const flaps: FlapEvent[] = [];
      if (leftResult.flap) flaps.push(leftResult.flap);
      if (rightResult.flap) flaps.push(rightResult.flap);
      if (flaps.length > 0) {
        flapLog = [...flapLog, ...flaps].slice(-FLAP_LOG_CAP);
      }

      if (cursorResult.clicked) {
        lastClick = { target: cursorResult.clicked, t: poseFrame.t };
      }

      // Display-only angles: stepArm doesn't return the raw angle, so recompute it
      // directly from geometry for the overlay.
      const leftAngle = elbowAngleDeg(poseFrame.leftShoulder, poseFrame.leftElbow, poseFrame.leftWrist);
      const rightAngle = elbowAngleDeg(poseFrame.rightShoulder, poseFrame.rightElbow, poseFrame.rightWrist);

      // Presence: debug-only field, not safety-critical. MediaPipe normalized
      // landmark coords are already 0..1 of frame size, and PRESENCE's ratios are
      // torso-length-as-fraction-of-frame-height, so torsoLen (already in that 0..1
      // space) compares directly against them with no extra scaling. See report for
      // the "if ambiguous, use judgment" note this resolves.
      const bodyVisible =
        Math.min(poseFrame.leftShoulder.visibility, poseFrame.rightShoulder.visibility) >= CURL.minVisibility &&
        Math.min(poseFrame.leftHip.visibility, poseFrame.rightHip.visibility) >= CURL.minVisibility;

      let presence: VisionFrame['presence'] = 'none';
      if (bodyVisible && torsoLen > 0) {
        if (torsoLen < PRESENCE.torsoLenMinRatio) presence = 'too_far';
        else if (torsoLen > PRESENCE.torsoLenMaxRatio) presence = 'too_close';
        else presence = 'ok';
      }

      const armsVisible = leftDetectorState.state !== 'not_visible' && rightDetectorState.state !== 'not_visible';

      const frame: VisionFrame = {
        flaps,
        cursor: cursorResult.cursor,
        torsoLen,
        leftAngle,
        rightAngle,
        presence,
        armsVisible,
      };

      setResult({
        frame,
        leftArmState: leftDetectorState.state,
        rightArmState: rightDetectorState.state,
        flapLog,
        lastClick,
        // A frame arrived, so whatever the source's status was, it's producing data now.
        error: null,
        landmarks: poseFrame,
      });
    }

    function onError(err: Error) {
      // eslint-disable-next-line no-console
      console.error('[useVisionFrame] pose source error', err);
      if (cancelled) return;
      setResult((prev) => ({ ...prev, error: describeError(err) }));
    }

    async function start() {
      const video = videoRef.current;
      if (!video) {
        onError(new Error('internal error: no <video> element available to attach pose source to'));
        return;
      }

      if (options.replayFixture) {
        try {
          const res = await fetch(options.replayFixture);
          const text = await res.text();
          const frames = parseFixtureJsonl(text);
          if (cancelled) return;
          source = createReplayPoseSource(frames, onPoseFrame);
          await source.start(video);
        } catch (err) {
          onError(err as Error);
        }
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.srcObject = stream;
        await video.play().catch(() => {
          /* autoplay rejection is not fatal — requestVideoFrameCallback still fires
             once the stream starts producing frames after a user gesture, if any is
             required by the browser. */
        });
        source = createCameraPoseSource(MODEL_ASSET_PATH, onPoseFrame, onError);
        await source.start(video);

        // Fingertip tracking runs as an independent detector against the same video
        // element. Deliberately NOT wired through onError -- if this fails to start
        // or errors mid-session, the cursor should just degrade to wrist-based
        // (handled automatically above via the latestHandFrame fallback), not show
        // the same "camera broken" banner pose-source failures show. Pose tracking
        // and curl detection (the actual game input) are unaffected either way.
        handSource = createHandLandmarkSource(
          HAND_MODEL_ASSET_PATH,
          (handFrame) => {
            latestHandFrame = handFrame;
          },
          (err) => {
            // eslint-disable-next-line no-console
            console.error('[useVisionFrame] hand landmark source error (cursor falling back to wrist)', err);
          },
        );
        await handSource.start(video);
      } catch (err) {
        onError(err as Error);
      }
    }

    start();

    return () => {
      cancelled = true;
      source?.stop();
      handSource?.stop();
      stream?.getTracks().forEach((t) => t.stop());
      recorderRef.current = null;
    };
  }, [options.replayFixture, videoRef]);

  return { ...result, downloadFixture };
}
