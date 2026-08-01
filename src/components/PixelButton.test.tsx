import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import PixelButton from './PixelButton';

describe('PixelButton', () => {
  it('renders with the given id', () => {
    render(<PixelButton id="btn-start">START</PixelButton>);
    expect(screen.getByText('START').closest('button')).toHaveAttribute('id', 'btn-start');
  });

  it('sets data-hover="true" when hovered prop is true', () => {
    render(<PixelButton id="btn-start" hovered>START</PixelButton>);
    expect(screen.getByText('START').closest('button')).toHaveAttribute('data-hover', 'true');
  });

  it('sets data-hover="false" when hovered prop is false or omitted', () => {
    render(<PixelButton id="btn-start">START</PixelButton>);
    expect(screen.getByText('START').closest('button')).toHaveAttribute('data-hover', 'false');
  });

  it('className contains no hover: variants (they can never fire with no mouse)', () => {
    render(<PixelButton id="btn-start">START</PixelButton>);
    const className = screen.getByText('START').closest('button')!.className;
    expect(className).not.toMatch(/(?<!data-)hover:/);
  });
});
