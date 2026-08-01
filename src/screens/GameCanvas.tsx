import { useEffect, useRef } from 'react';
import { STAGE, GATE } from '../config';
import { BIRD } from '../game/physics';
import type { GameState } from '../game/gameLoop';
import { eraForDistance } from '../game/eraForDistance';
import { nuggetAnimFor } from '../game/birdAnimation';
import { frameIndex } from '../game/animation';
import { createRegistry, type SpriteRegistry } from '../game/spriteRegistry';
import manifest from '../../public/assets.json';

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

/**
 * One place decides sprite-or-rectangle, so the fallback can never be
 * half-applied. Returns true when a sprite was drawn, letting the caller fall
 * through to its placeholder rectangle when it was not.
 *
 * Frames are laid out in a single HORIZONTAL strip: width = frames x frameW.
 * The artist must export strips, not grids.
 */
function drawSprite(
  ctx: CanvasRenderingContext2D,
  registry: SpriteRegistry,
  key: string,
  frame: number,
  frameW: number,
  frameH: number,
  dx: number,
  dy: number,
): boolean {
  const img = registry.get(key);
  if (!img) return false;
  // A strip exported at the wrong frame count decodes fine but has no pixels
  // where this frame should be -- drawImage would paint nothing and the caller
  // would believe a sprite was drawn, so the rectangle fallback would not fire
  // and the bird would simply be invisible. Global Constraint 4 covers missing
  // and corrupt assets; this covers wrong-sized ones.
  if (img.naturalWidth < (frame + 1) * frameW || img.naturalHeight < frameH) return false;
  // Destination rounded to integer pixels (guideline-01). Physics keeps its
  // float precision; only the draw snaps.
  ctx.drawImage(img, frame * frameW, 0, frameW, frameH, Math.round(dx), Math.round(dy), frameW, frameH);
  return true;
}

export interface GameCanvasProps {
  /** Updated every physics tick by useGameLoop; read imperatively here so the
   *  60fps draw loop never triggers a React re-render of this component or
   *  anything above it (Global Constraint 15). */
  stateRef: { current: GameState };
  /** Sprites, when they exist. Every `get` returns null while the artwork is
   *  still PLACEHOLDER, and every draw below falls back to the rectangle it
   *  drew before Phase 4C -- so the game looks identical until art lands. */
  registry?: SpriteRegistry;
}

export function GameCanvas({ stateRef, registry }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // Read through a ref for the same reason as stateRef: the draw loop must not
  // be torn down and rebuilt when the registry finishes loading mid-round.
  const registryRef = useRef<SpriteRegistry>(registry ?? createRegistry());
  registryRef.current = registry ?? registryRef.current;

  // When the last flap fired, on the game clock. Derived here rather than
  // plumbed down from useGameLoop: a flap is the only thing that makes vy jump
  // upward (stepBird snaps it to -flapImpulse), so the canvas can spot one
  // without depending on the hook's internals.
  const flapAtRef = useRef<number | null>(null);
  const prevVyRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return; // jsdom in tests has no real 2D context -- draw is a no-op there.

    // Pixel art must never be smoothed when scaled (Global Constraint 6).
    ctx.imageSmoothingEnabled = false;

    let raf = requestAnimationFrame(function draw() {
      const state = stateRef.current;
      const reg = registryRef.current;
      const era = eraForDistance(state.distanceMeters);
      const eraIndex = manifest.eras.findIndex((e) => e.name === era.name);

      // Background: three parallax layers when art exists, else the flat panel
      // fill this canvas has always drawn.
      let drewBackground = false;
      if (eraIndex >= 0) {
        const layers = manifest.eras[eraIndex].layers;
        for (let i = 0; i < layers.length; i++) {
          const [w, h] = layers[i].size as [number, number];
          if (drawSprite(ctx, reg, `eras.${eraIndex}.layers.${i}`, 0, w, h, 0, 0)) drewBackground = true;
        }
      }
      if (!drewBackground) {
        ctx.fillStyle = COLORS.panel;
        ctx.fillRect(0, 0, STAGE.width, STAGE.height);
      }

      // Gates: a tiled shaft plus two caps when art exists, else two solid
      // rects per gate (above the gap, below the gap) -- Global Constraint 3,
      // never generated art.
      ctx.fillStyle = COLORS.panelEdge;
      for (const gate of state.gates) {
        const gapTop = gate.gapCenterY - gate.gapHeight / 2;
        const gapBottom = gate.gapCenterY + gate.gapHeight / 2;

        const shaftKey = `eras.${eraIndex}.gate.shaft`;
        const hasGateArt = eraIndex >= 0 && reg.get(shaftKey) !== null;

        if (hasGateArt) {
          const capH = 12;
          const shaftH = 16;
          // Upper column: shaft tiles down from the ceiling, cap sits at the lip.
          for (let y = 0; y < gapTop - capH; y += shaftH) {
            drawSprite(ctx, reg, shaftKey, 0, GATE.width, shaftH, gate.x, y);
          }
          drawSprite(ctx, reg, `eras.${eraIndex}.gate.capTop`, 0, GATE.width, capH, gate.x, gapTop - capH);
          // Lower column: cap at the lip, shaft tiles down to the floor.
          drawSprite(ctx, reg, `eras.${eraIndex}.gate.capBottom`, 0, GATE.width, capH, gate.x, gapBottom);
          for (let y = gapBottom + capH; y < STAGE.height; y += shaftH) {
            drawSprite(ctx, reg, shaftKey, 0, GATE.width, shaftH, gate.x, y);
          }
        } else {
          ctx.fillRect(gate.x, 0, GATE.width, gapTop);
          ctx.fillRect(gate.x, gapBottom, GATE.width, STAGE.height - gapBottom);
        }
      }

      // Bird: one placeholder rect at its real hitbox size/position, drawn in
      // COLORS.danger when state.collided is true. In practice this branch is
      // defensive only: main.tsx mounts GameCanvas exclusively for the
      // 'countdown' and 'playHud' screens, and useGameLoop dispatches
      // GAME_OVER the same tick a collision is detected, so the screen flips
      // to 'gameOver' and this canvas unmounts before a red frame can render.
      // Kept in case the mount gating ever changes to keep the canvas alive
      // into 'gameOver'.
      if (state.bird.vy < prevVyRef.current) flapAtRef.current = state.elapsedMs;
      prevVyRef.current = state.bird.vy;

      const { anim, elapsedMs } = nuggetAnimFor(state, flapAtRef.current);
      const nugget = manifest.sprites.nugget;
      const animDef = nugget.animations[anim as keyof typeof nugget.animations];
      const [frameW, frameH] = nugget.frameSize as [number, number];
      // The 32x32 frame is centred on the 10x8 hitbox, so the draw origin
      // backs off by the anchor rather than by half the hitbox.
      const [anchorX, anchorY] = nugget.anchor as [number, number];
      const birdDx = BIRD.x - anchorX;
      const birdDy = state.bird.y - anchorY;

      const drewBird = drawSprite(
        ctx, reg, `sprites.nugget.${anim}`,
        frameIndex(animDef, elapsedMs), frameW, frameH, birdDx, birdDy,
      );

      if (!drewBird) {
        ctx.fillStyle = state.collided ? COLORS.danger : COLORS.accent;
        ctx.fillRect(BIRD.x - BIRD.hitboxW / 2, state.bird.y - BIRD.hitboxH / 2, BIRD.hitboxW, BIRD.hitboxH);
      } else {
        // The era's accessory rides on the same anchor as the Nugget
        // (guideline-04), so it only makes sense once the bird itself is art.
        const accessory = Object.entries(manifest.accessories).find(
          ([, def]) => def.era === eraIndex + 1,
        );
        if (accessory) {
          const [name, def] = accessory;
          const [aw, ah] = def.frameSize as [number, number];
          drawSprite(
            ctx, reg, `accessories.${name}`,
            frameIndex({ ...def, loop: true }, state.elapsedMs), aw, ah, birdDx, birdDy,
          );
        }
      }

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
