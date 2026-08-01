// src/data/assets.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loadAssetManifest, isPlaceholder } from './assets';

describe('assets', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      json: async () => ({
        virtualSize: [320, 180],
        gateWidth: 24,
        sprites: { goat: { frameSize: [32, 32], anchor: [16, 16], animations: {
          idle: { file: 'PLACEHOLDER', frames: 2, ms: 600, loop: true },
        } } },
        accessories: {},
        eras: [{ name: 'STONE AGE', startMeters: 0 }],
      }),
    })));
  });

  it('loads and parses the manifest from /assets.json', async () => {
    const manifest = await loadAssetManifest();
    expect(manifest.virtualSize).toEqual([320, 180]);
    expect(manifest.sprites.goat.frameSize).toEqual([32, 32]);
  });

  it('isPlaceholder identifies the PLACEHOLDER sentinel file value', () => {
    expect(isPlaceholder('PLACEHOLDER')).toBe(true);
    expect(isPlaceholder('sprites/goat_idle.png')).toBe(false);
  });
});
