import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { GameCanvas } from './GameCanvas';
import { createInitialGameState } from '../game/gameLoop';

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
});
