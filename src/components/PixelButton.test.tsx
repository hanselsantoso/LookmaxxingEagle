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

  it('renders at the legal 7px font size via className, not a reintroduced 11px overflow', () => {
    // guideline-01 permits only 7/14/21px. PixelButton sets its size with a
    // Tailwind class (`text-[7px]`), not an inline style, so the
    // conformance.test.tsx guard -- which only reads `style.fontSize` -- can
    // never see this element. Commit bbf9a1f shipped `text-[11px]` here and
    // overflowed "TUTORIAL" out of its button; that regression passed all 191
    // tests because nothing asserted the className. This test binds it.
    render(<PixelButton id="btn-start">TUTORIAL</PixelButton>);
    const className = screen.getByText('TUTORIAL').closest('button')!.className;
    expect(className).toContain('text-[7px]');
    const sizeMatches = className.match(/text-\[\d+px\]/g) ?? [];
    expect(sizeMatches).toEqual(['text-[7px]']);
  });
});
