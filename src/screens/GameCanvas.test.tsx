import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { GameCanvas } from './GameCanvas';
import { createInitialGameState } from '../game/gameLoop';
import { createRegistry } from '../game/spriteRegistry';
import { BIRD } from '../game/physics';

describe('GameCanvas', () => {
  it('renders a canvas element sized to the stage', () => {
    const stateRef = { current: createInitialGameState() };
    const { container } = render(<GameCanvas stateRef={stateRef} />);
    const canvas = container.querySelector('#game-canvas') as HTMLCanvasElement | null;
    expect(canvas).not.toBeNull();
    expect(canvas!.width).toBe(320);
    expect(canvas!.height).toBe(180);
  });

  it('does not throw when jsdom has no real 2D canvas context', () => {
    const stateRef = { current: createInitialGameState() };
    expect(() => render(<GameCanvas stateRef={stateRef} />)).not.toThrow();
  });

  it('renders without throwing when the registry is empty (all art still PLACEHOLDER)', () => {
    const stateRef = { current: createInitialGameState() };
    expect(() => render(<GameCanvas stateRef={stateRef} registry={createRegistry()} />)).not.toThrow();
  });

  // The fallback is the whole promise of Phase 4C: until the artwork lands,
  // the canvas must draw exactly what it drew before. jsdom provides no 2D
  // context, so a stub records the calls instead.
  describe('drawing with an empty registry', () => {
    function stubCtx() {
      const calls: Array<{ op: string; args: unknown[] }> = [];
      const ctx = {
        imageSmoothingEnabled: true,
        set fillStyle(v: string) {
          calls.push({ op: 'fillStyle', args: [v] });
        },
        get fillStyle() {
          return '';
        },
        fillRect: (...args: unknown[]) => calls.push({ op: 'fillRect', args }),
        drawImage: (...args: unknown[]) => calls.push({ op: 'drawImage', args }),
      };
      return { ctx, calls };
    }

    function renderWithStub(state = createInitialGameState()) {
      const { ctx, calls } = stubCtx();
      const rafs: FrameRequestCallback[] = [];
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        ctx as unknown as CanvasRenderingContext2D,
      );
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        rafs.push(cb);
        return rafs.length;
      });
      vi.stubGlobal('cancelAnimationFrame', () => {});

      render(<GameCanvas stateRef={{ current: state }} registry={createRegistry()} />);
      // Run exactly one frame.
      rafs[0]?.(0);
      return { ctx, calls };
    }

    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    it('turns off canvas smoothing -- sprites are pixel art', () => {
      const { ctx } = renderWithStub();
      expect(ctx.imageSmoothingEnabled).toBe(false);
    });

    it('draws no images at all while every asset is a placeholder', () => {
      const { calls } = renderWithStub();
      expect(calls.filter((c) => c.op === 'drawImage')).toHaveLength(0);
    });

    it('still paints the background and the bird as solid rectangles', () => {
      const { calls } = renderWithStub();
      const rects = calls.filter((c) => c.op === 'fillRect');
      // Background fill covering the whole stage.
      expect(rects[0].args).toEqual([0, 0, 320, 180]);
      // The bird's hitbox-sized rect, at its start position.
      expect(rects.at(-1)!.args).toEqual([
        BIRD.x - BIRD.hitboxW / 2,
        BIRD.startY - BIRD.hitboxH / 2,
        BIRD.hitboxW,
        BIRD.hitboxH,
      ]);
    });

    it('draws two rectangles per gate, above and below the gap', () => {
      const state = createInitialGameState();
      state.gates = [{ id: 1, x: 100, gapCenterY: 90, gapHeight: 80, passed: false }];
      const { calls } = renderWithStub(state);
      const rects = calls.filter((c) => c.op === 'fillRect');
      expect(rects).toContainEqual({ op: 'fillRect', args: [100, 0, 24, 50] });
      expect(rects).toContainEqual({ op: 'fillRect', args: [100, 130, 24, 50] });
    });
  });
});
