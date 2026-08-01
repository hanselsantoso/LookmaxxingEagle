// src/data/assets.ts
export interface AnimationDef { file: string; frames: number; ms: number; loop: boolean; }
export interface SpriteDef {
  frameSize: [number, number];
  anchor: [number, number];
  /** [w, h] -- the collision box, smaller than the drawn frame. Nugget's is
   *  10x8 inside a 32x32 canvas. The authoritative copy lives in
   *  src/game/physics.ts as BIRD; this mirrors it for the artist's benefit. */
  hitbox?: [number, number];
  animations: Record<string, AnimationDef>;
}
/** Accessories are worn by the Nugget and swap per era (guideline-04). */
export interface AccessoryDef {
  file: string;
  frameSize: [number, number];
  frames: number;
  ms: number;
  /** 1-5, matching the era number in config.ts's ERAS. */
  era: number;
}
export interface EraLayerDef {
  file: string;
  size: [number, number];
  /** Scroll rate relative to the gameplay layer. NOT from the inventory doc --
   *  a Phase 4C choice to make the data well-formed, tunable once real
   *  backgrounds exist and the parallax actually reads on screen. */
  parallax: number;
}
export interface GatePieceDef { file: string; size: [number, number]; }
export interface EraDef {
  name: string;
  startMeters: number;
  /** 3 layers, back to front (guideline-04: "background 320x180 x3 layers"). */
  layers: EraLayerDef[];
  /** shaft tiles vertically between the two caps. */
  gate: { shaft: GatePieceDef; capTop: GatePieceDef; capBottom: GatePieceDef };
}
export interface EffectDef {
  file: string;
  frameSize: [number, number];
  frames: number;
  /** Per-frame duration. NOT from the inventory doc, which gives only frame
   *  counts -- a Phase 4C choice, tunable. `dwell_ring`'s 12 x 100ms = 1200ms
   *  deliberately matches CURSOR.dwellMs. */
  ms: number;
}
export interface AssetManifest {
  virtualSize: [number, number];
  gateWidth: number;
  sprites: Record<string, SpriteDef>;
  accessories: Record<string, AccessoryDef>;
  eras: EraDef[];
  effects: Record<string, EffectDef>;
}

/** Where exported PNGs land. Kept beside the manifest types so the loader and
 *  the art drop agree on one directory. */
export const SPRITE_DIR = '/sprites/';

export async function loadAssetManifest(): Promise<AssetManifest> {
  const res = await fetch('/assets.json');
  return res.json();
}

// The sentinel value real asset filenames will never equal — marks an entry as
// not-yet-delivered by Figma, so callers know to render a solid-color placeholder
// box instead of trying (and failing) to load an image.
export function isPlaceholder(file: string): boolean {
  return file === 'PLACEHOLDER';
}
