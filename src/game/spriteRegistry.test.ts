import { describe, it, expect, vi } from 'vitest';
import { createRegistry, loadRegistry } from './spriteRegistry';
import type { AssetManifest } from '../data/assets';

const fakeImage = () => ({ width: 64, height: 32 }) as HTMLImageElement;

function manifestWith(nuggetIdleFile: string): AssetManifest {
  return {
    virtualSize: [320, 180],
    gateWidth: 24,
    sprites: {
      nugget: {
        frameSize: [32, 32],
        anchor: [16, 16],
        animations: { idle: { file: nuggetIdleFile, frames: 2, ms: 400, loop: true } },
      },
    },
    accessories: {},
    eras: [],
    effects: {},
  } as unknown as AssetManifest;
}

describe('createRegistry', () => {
  it('answers null for everything and reports not ready', () => {
    const reg = createRegistry();
    expect(reg.get('sprites.nugget.idle')).toBeNull();
    expect(reg.ready).toBe(false);
  });
});

describe('loadRegistry', () => {
  it('never attempts to decode a PLACEHOLDER entry', async () => {
    const decode = vi.fn(async () => fakeImage());
    const reg = await loadRegistry(manifestWith('PLACEHOLDER'), decode);
    expect(decode).not.toHaveBeenCalled();
    expect(reg.get('sprites.nugget.idle')).toBeNull();
  });

  it('is ready even when every entry was a placeholder -- "nothing to load" is settled', async () => {
    const reg = await loadRegistry(manifestWith('PLACEHOLDER'), vi.fn());
    expect(reg.ready).toBe(true);
  });

  it('decodes a real filename and serves it under its dotted key', async () => {
    const img = fakeImage();
    const decode = vi.fn(async () => img);
    const reg = await loadRegistry(manifestWith('nugget-idle.png'), decode);
    expect(decode).toHaveBeenCalledWith('/sprites/nugget-idle.png');
    expect(reg.get('sprites.nugget.idle')).toBe(img);
  });

  it('a failed decode degrades to null instead of rejecting -- a booth must not crash on a bad file', async () => {
    const decode = vi.fn(async () => {
      throw new Error('404');
    });
    const reg = await loadRegistry(manifestWith('missing.png'), decode);
    expect(reg.get('sprites.nugget.idle')).toBeNull();
    expect(reg.ready).toBe(true);
  });

  it('one bad file does not prevent the good ones loading', async () => {
    const good = fakeImage();
    const m = manifestWith('nugget-idle.png');
    (m.sprites as Record<string, unknown>).goat = {
      frameSize: [32, 32],
      anchor: [16, 16],
      animations: { idle: { file: 'broken.png', frames: 2, ms: 600, loop: true } },
    };
    const decode = vi.fn(async (src: string) => {
      if (src.includes('broken')) throw new Error('404');
      return good;
    });
    const reg = await loadRegistry(m, decode);
    expect(reg.get('sprites.nugget.idle')).toBe(good);
    expect(reg.get('sprites.goat.idle')).toBeNull();
  });

  it('returns null for an unknown key rather than throwing', async () => {
    const reg = await loadRegistry(manifestWith('PLACEHOLDER'), vi.fn());
    expect(reg.get('sprites.nope.nope')).toBeNull();
  });

  it('keys nested and array entries by their dotted manifest path', async () => {
    const img = fakeImage();
    const m = manifestWith('PLACEHOLDER');
    (m as unknown as Record<string, unknown>).eras = [
      {
        name: 'STONE AGE',
        startMeters: 0,
        layers: [{ file: 'era0-back.png', size: [320, 180], parallax: 0.25 }],
        gate: {
          shaft: { file: 'era0-shaft.png', size: [24, 16] },
          capTop: { file: 'PLACEHOLDER', size: [24, 12] },
          capBottom: { file: 'PLACEHOLDER', size: [24, 12] },
        },
      },
    ];
    const reg = await loadRegistry(m, vi.fn(async () => img));
    expect(reg.get('eras.0.layers.0')).toBe(img);
    expect(reg.get('eras.0.gate.shaft')).toBe(img);
    expect(reg.get('eras.0.gate.capTop')).toBeNull();
  });

  it('decodes exactly the real entries of the shipped manifest and skips the placeholders', async () => {
    const manifest = (await import('../../public/assets.json')).default as unknown as AssetManifest;
    const img = fakeImage();
    const decode = vi.fn(async () => img);
    const reg = await loadRegistry(manifest, decode);

    // Art has landed for the Nugget, the Goat and the eras...
    expect(reg.get('sprites.nugget.flap')).toBe(img);
    expect(reg.get('eras.0.gate.shaft')).toBe(img);
    // ...but accessories and effects are still owed, so they stay absent and
    // GameCanvas keeps falling back for them.
    expect(reg.get('accessories.sweatband')).toBeNull();
    expect(reg.get('effects.dwell_ring')).toBeNull();

    // Every decode was for a real file; no PLACEHOLDER was ever fetched.
    for (const [src] of decode.mock.calls as unknown as Array<[string]>) {
      expect(src).not.toContain('PLACEHOLDER');
    }
    expect(reg.ready).toBe(true);
  });
});
