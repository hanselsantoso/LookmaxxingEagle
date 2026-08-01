import { COPY } from '../data/copy';

export function PlayHud({
  distanceMeters,
  eraName,
  cookModeActive,
  onDebugGameOver,
}: {
  distanceMeters: number;
  eraName: string;
  cookModeActive: boolean;
  /** TEMPORARY: fires GAME_OVER manually so Task 12's integration test / manual
   *  walkthrough can prove the Router path end-to-end before real gameplay exists.
   *  Phase 3's canvas/collision system drives GAME_OVER for real; remove this once
   *  that lands. Deliberately NOT a `btn-*` id -- must not be dwell-clickable by the
   *  gesture cursor, mouse-only dev affordance. */
  onDebugGameOver: () => void;
}) {
  return (
    <>
      <div id="hud-distance" style={{ position: 'absolute', left: 4, top: 4, fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--paper)' }}>
        {distanceMeters} M
      </div>
      <div id="hud-era" style={{ position: 'absolute', left: 4, top: 20, fontFamily: 'var(--font-body)', fontSize: 7, color: 'var(--muted)' }}>
        {eraName}
      </div>
      {cookModeActive && (
        <div id="hud-cook" style={{ position: 'absolute', left: '50%', top: 4, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 8, color: 'var(--danger)' }}>
          {COPY.playHud.cookMode}
        </div>
      )}
      {/* Placeholder box, final sprite from assets.json later — Global Constraint 12 */}
      <div id="hud-goat-bubble" style={{ position: 'absolute', right: 4, bottom: 4, width: 40, height: 20, backgroundColor: 'var(--panel)', border: '2px solid var(--panel-edge)' }} />
      <div id="hud-light" style={{ position: 'absolute', right: 4, top: 4, width: 10, height: 10, backgroundColor: 'var(--panel)', border: '1px solid var(--panel-edge)' }} />
      <button
        id="debug-trigger-game-over"
        onClick={onDebugGameOver}
        style={{ position: 'absolute', left: 4, bottom: 4, fontSize: 6, opacity: 0.4 }}
      >
        DEBUG: GAME OVER
      </button>
    </>
  );
}
