import React from 'react';
import type { VisionFrame, FlapEvent } from '../vision/types';
import type { ArmState } from '../vision/curlDetector';

interface OverlayProps {
  visionFrame: VisionFrame;
  leftArmState: ArmState;
  rightArmState: ArmState;
  flapLog: FlapEvent[];
  visible: boolean;
  /** Booth audio state. Pressing 'M' is otherwise silent by definition, so
   *  this is the operator's only confirmation the key did anything. */
  muted?: boolean;
}

/**
 * Debug overlay displaying vision system state in real-time.
 * Shows elbow angles, arm states, cursor position with dwell progress,
 * presence status, and a scrolling log of flap events.
 *
 * Rendered only when visible=true (toggled by Task 11's keyboard handler).
 */
export const Overlay: React.FC<OverlayProps> = ({
  visionFrame,
  leftArmState,
  rightArmState,
  flapLog,
  visible,
  muted = false,
}) => {
  if (!visible) {
    return null;
  }

  const {
    cursor,
    leftAngle,
    rightAngle,
    presence,
    torsoLen,
  } = visionFrame;

  // Debug view dimensions
  const DEBUG_WIDTH = 320;
  const DEBUG_HEIGHT = 180;
  const DWELL_RADIUS = 12;

  // Cursor position on debug canvas (0..1 normalized)
  const cursorNx = cursor.x / DEBUG_WIDTH;
  const cursorNy = cursor.y / DEBUG_HEIGHT;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 10000,
        pointerEvents: 'none',
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#0f0',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: '8px',
        overflow: 'auto',
      }}
    >
      {/* Header */}
      <div style={{ marginBottom: '12px', fontWeight: 'bold', fontSize: '14px' }}>
        VISION DEBUG [D to toggle]
      </div>

      {/* Top-left: Angles and arm states */}
      <div style={{ marginBottom: '12px' }}>
        <div>Left Angle: {leftAngle.toFixed(1)}°</div>
        <div>Right Angle: {rightAngle.toFixed(1)}°</div>
        <div style={{ marginTop: '4px' }}>
          Left Arm: <span style={{ color: leftArmState === 'flexed' ? '#ff0' : '#0f0' }}>
            {leftArmState}
          </span>
        </div>
        <div>
          Right Arm: <span style={{ color: rightArmState === 'flexed' ? '#ff0' : '#0f0' }}>
            {rightArmState}
          </span>
        </div>
        <div style={{ marginTop: '4px' }}>Presence: {presence}</div>
        <div>Torso: {torsoLen.toFixed(1)}px</div>
      </div>

      {/* Cursor debug view: 320x180 canvas with cursor dot and dwell ring */}
      <div
        style={{
          position: 'relative',
          width: `${DEBUG_WIDTH}px`,
          height: `${DEBUG_HEIGHT}px`,
          border: '1px solid #0f0',
          marginBottom: '12px',
          backgroundColor: 'rgba(0, 20, 0, 0.6)',
        }}
      >
        {/* Cursor position indicator dot */}
        {cursor.visible && (
          <>
            {/* Dwell progress ring */}
            <svg
              style={{
                position: 'absolute',
                left: cursor.x - DWELL_RADIUS,
                top: cursor.y - DWELL_RADIUS,
                overflow: 'visible',
              }}
              width={DWELL_RADIUS * 2}
              height={DWELL_RADIUS * 2}
            >
              {/* Background circle */}
              <circle
                cx={DWELL_RADIUS}
                cy={DWELL_RADIUS}
                r={DWELL_RADIUS}
                fill="none"
                stroke="#333"
                strokeWidth="1"
              />
              {/* Dwell progress arc */}
              {cursor.dwellProgress > 0 && (
                <circle
                  cx={DWELL_RADIUS}
                  cy={DWELL_RADIUS}
                  r={DWELL_RADIUS}
                  fill="none"
                  stroke="#0f0"
                  strokeWidth="2"
                  strokeDasharray={`${Math.PI * 2 * DWELL_RADIUS * cursor.dwellProgress} ${Math.PI * 2 * DWELL_RADIUS}`}
                  strokeLinecap="round"
                  style={{ transform: 'rotate(-90deg)', transformOrigin: `${DWELL_RADIUS}px ${DWELL_RADIUS}px` }}
                />
              )}
            </svg>

            {/* Cursor center dot */}
            <div
              style={{
                position: 'absolute',
                left: cursor.x - 2,
                top: cursor.y - 2,
                width: '4px',
                height: '4px',
                borderRadius: '50%',
                backgroundColor: '#0f0',
                boxShadow: '0 0 4px #0f0',
              }}
            />

            {/* Cursor info */}
            <div
              style={{
                position: 'absolute',
                left: cursor.x + 8,
                top: cursor.y - 12,
                fontSize: '10px',
                whiteSpace: 'nowrap',
              }}
            >
              ({cursor.x.toFixed(0)}, {cursor.y.toFixed(0)}) {cursor.hand}
            </div>
          </>
        )}

        {/* Crosshair center guide */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            width: '20px',
            height: '20px',
            border: '1px solid #333',
          }}
        />
      </div>

      {/* Flap event log */}
      <div style={{ marginTop: '12px' }}>
        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
          Flap Events (last {flapLog.length}):
        </div>
        <div
          style={{
            height: '200px',
            overflowY: 'auto',
            border: '1px solid #0f0',
            padding: '4px',
            backgroundColor: 'rgba(0, 20, 0, 0.4)',
          }}
        >
          {flapLog.length === 0 ? (
            <div style={{ opacity: 0.5 }}>No flaps yet</div>
          ) : (
            flapLog.map((flap, idx) => (
              <div key={idx} style={{ marginBottom: '2px', fontSize: '11px' }}>
                <span style={{ color: flap.arm === 'left' ? '#0f0' : '#f0f' }}>
                  {flap.arm}
                </span>
                {' '}
                {flap.minAngle.toFixed(1)}° {flap.curlDuration.toFixed(0)}ms
                {' '}
                q:{flap.quality.toFixed(2)} @{flap.t}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Cursor state details */}
      <div
        style={{
          marginTop: '12px',
          fontSize: '11px',
          opacity: 0.7,
        }}
      >
        <div>Cursor visible: {cursor.visible ? 'yes' : 'no'}</div>
        <div>Dwell progress: {(cursor.dwellProgress * 100).toFixed(0)}%</div>
        <div>Hover target: {cursor.hoverTarget || '(none)'}</div>
        <div>Audio: {muted ? 'MUTED (M)' : 'on (M to mute)'}</div>
      </div>
    </div>
  );
};
