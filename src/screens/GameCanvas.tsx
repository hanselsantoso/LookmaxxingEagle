import { useEffect, useRef } from 'react';
import { STAGE, GATE } from '../config';
import { BIRD } from '../game/physics';
import type { GameState } from '../game/gameLoop';

// Palette hex values duplicated from index.css's :root custom properties --
// canvas 2D fillStyle can't read a CSS custom property, so this is the one
// place in the project allowed to hardcode the nine-color palette directly
// (guideline-01-stage-and-style.md's palette table).
const COLORS = {
  panel: '#241f33',
  panelEdge: '#4a4166',
  accent: '#3de0d5',
  danger: '#e8503a',
};

export interface GameCanvasProps {
  /** Updated every physics tick by useGameLoop; read imperatively here so the
   *  60fps draw loop never triggers a React re-render of this component or
   *  anything above it (Global Constraint 15). */
  stateRef: { current: GameState };
}

export function GameCanvas({ stateRef }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return; // jsdom in tests has no real 2D context -- draw is a no-op there.

    let raf = requestAnimationFrame(function draw() {
      const state = stateRef.current;

      ctx.fillStyle = COLORS.panel;
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);

      // Gates: two placeholder rects per gate (above the gap, below the gap).
      // Never generated art -- Global Constraint 12.
      ctx.fillStyle = COLORS.panelEdge;
      for (const gate of state.gates) {
        const gapTop = gate.gapCenterY - gate.gapHeight / 2;
        const gapBottom = gate.gapCenterY + gate.gapHeight / 2;
        ctx.fillRect(gate.x, 0, GATE.width, gapTop);
        ctx.fillRect(gate.x, gapBottom, GATE.width, STAGE.height - gapBottom);
      }

      // Bird: one placeholder rect at its real hitbox size/position, drawn in
      // COLORS.danger when state.collided is true. In practice this branch is
      // defensive only: main.tsx mounts GameCanvas exclusively for the
      // 'countdown' and 'playHud' screens, and useGameLoop dispatches
      // GAME_OVER the same tick a collision is detected, so the screen flips
      // to 'gameOver' and this canvas unmounts before a red frame can render.
      // Kept in case the mount gating ever changes to keep the canvas alive
      // into 'gameOver'.
      ctx.fillStyle = state.collided ? COLORS.danger : COLORS.accent;
      ctx.fillRect(BIRD.x - BIRD.hitboxW / 2, state.bird.y - BIRD.hitboxH / 2, BIRD.hitboxW, BIRD.hitboxH);

      raf = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(raf);
  }, [stateRef]);

  return (
    <canvas
      id="game-canvas"
      ref={canvasRef}
      width={STAGE.width}
      height={STAGE.height}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: STAGE.width,
        height: STAGE.height,
        imageRendering: 'pixelated',
      }}
    />
  );
}
