import { COPY } from '../data/copy';

// No buttons -- this screen is un-navigable by design. A visitor can't dismiss a
// real camera failure; only CAMERA_RECOVERED, dispatched automatically once
// useVisionFrame's `error` field clears, leaves this screen.
export function NoCamera() {
  return (
    <div
      id="sys-message"
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center',
        fontFamily: 'var(--font-display)',
        fontSize: 12,
        color: 'var(--danger)',
      }}
    >
      {COPY.noCamera.line1}
      <br />
      {COPY.noCamera.line2}
    </div>
  );
}
