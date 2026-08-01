// src/data/assets.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { loadAssetManifest, isPlaceholder } from './assets';
// The real shipped manifest, not a fixture -- these assertions exist to catch
// drift between public/assets.json and the inventory doc.
import manifest from '../../public/assets.json';
import { ERAS, CURSOR } from '../config';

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

// The manifest is the contract between this codebase and the artist. These
// assertions fail if it ever drifts from guideline-04-inventory.md, which is
// the only place the frame counts and durations are specified.
describe('asset manifest matches guideline-04-inventory.md', () => {
  it('declares the stage size and gate width', () => {
    expect(manifest.virtualSize).toEqual([320, 180]);
    expect(manifest.gateWidth).toBe(24);
  });

  it("has all five of Nugget's animations with the documented frames and timing", () => {
    const n = manifest.sprites.nugget;
    expect(n.frameSize).toEqual([32, 32]);
    expect(n.anchor).toEqual([16, 16]);
    expect(n.hitbox).toEqual([10, 8]);
    expect(n.animations.idle).toMatchObject({ frames: 2, ms: 400, loop: true });
    expect(n.animations.glide).toMatchObject({ frames: 2, ms: 500, loop: true });
    expect(n.animations.flap).toMatchObject({ frames: 4, ms: 60, loop: false });
    expect(n.animations.fall).toMatchObject({ frames: 2, ms: 200, loop: true });
    expect(n.animations.cooked).toMatchObject({ frames: 4, ms: 120, loop: false });
  });

  it('flap reads in exactly 240ms -- the inventory calls this the most important animation', () => {
    const flap = manifest.sprites.nugget.animations.flap;
    expect(flap.frames * flap.ms).toBe(240);
  });

  it("has the Goat's three animations", () => {
    const g = manifest.sprites.goat;
    expect(g.animations.idle).toMatchObject({ frames: 2, ms: 600 });
    expect(g.animations.talk).toMatchObject({ frames: 4, ms: 150 });
    expect(g.animations.smug).toMatchObject({ frames: 2, ms: 400 });
  });

  it('has one accessory per era, each mapped to its era number', () => {
    const acc = manifest.accessories;
    expect(Object.keys(acc).sort()).toEqual(['aura', 'goggles', 'shades', 'sweatband', 'visor']);
    expect(acc.sweatband).toMatchObject({ era: 1, frames: 2 });
    expect(acc.shades).toMatchObject({ era: 2, frames: 1 });
    expect(acc.goggles).toMatchObject({ era: 3, frames: 2 });
    expect(acc.visor).toMatchObject({ era: 4, frames: 2 });
    expect(acc.aura).toMatchObject({ era: 5, frames: 4 });
  });

  it('era art lines up with config.ts ERAS -- one source of truth for names and distances', () => {
    expect(manifest.eras).toHaveLength(ERAS.length);
    manifest.eras.forEach((era, i) => {
      expect(era.name).toBe(ERAS[i].name);
      expect(era.startMeters).toBe(ERAS[i].startMeters);
      expect(era.layers).toHaveLength(3);
      expect(era.gate.shaft.size).toEqual([24, 16]);
      expect(era.gate.capTop.size).toEqual([24, 12]);
      expect(era.gate.capBottom.size).toEqual([24, 12]);
    });
  });

  it('has all seven effects at the documented sizes', () => {
    const fx = manifest.effects;
    expect(fx.flap_dust).toMatchObject({ frameSize: [16, 16], frames: 5 });
    expect(fx.gate_pass).toMatchObject({ frameSize: [24, 24], frames: 4 });
    expect(fx.era_burst).toMatchObject({ frameSize: [64, 64], frames: 8 });
    expect(fx.cooked_poof).toMatchObject({ frameSize: [32, 32], frames: 6 });
    expect(fx.cook_mode_flame).toMatchObject({ frameSize: [320, 24], frames: 4 });
    expect(fx.dwell_ring).toMatchObject({ frameSize: [20, 20], frames: 12 });
    expect(fx.cursor).toMatchObject({ frameSize: [11, 11], frames: 2 });
  });

  it('dwell_ring runs for exactly CURSOR.dwellMs so the ring and the dwell agree', () => {
    const ring = manifest.effects.dwell_ring;
    expect(ring.frames * ring.ms).toBe(CURSOR.dwellMs);
  });

  it('every file is still PLACEHOLDER -- art has not been delivered yet', () => {
    // When the PNGs land this is the assertion to update, deliberately: it
    // forces a conscious decision at that moment rather than letting a
    // half-finished art drop pass silently.
    const files: string[] = [];
    const walk = (node: unknown): void => {
      if (typeof node !== 'object' || node === null) return;
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (k === 'file' && typeof v === 'string') files.push(v);
        else walk(v);
      }
    };
    walk(manifest);
    expect(files.length).toBeGreaterThan(20);
    expect(files.every(isPlaceholder)).toBe(true);
  });
});
