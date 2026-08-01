// src/data/assets.ts
export interface AnimationDef { file: string; frames: number; ms: number; loop: boolean; }
export interface SpriteDef {
  frameSize: [number, number];
  anchor: [number, number];
  hitbox?: [number, number, number, number];
  animations: Record<string, AnimationDef>;
}
export interface AccessoryDef { frameSize: [number, number]; file: string; frames: number; ms: number; }
export interface EraDef { name: string; startMeters: number; }
export interface AssetManifest {
  virtualSize: [number, number];
  gateWidth: number;
  sprites: Record<string, SpriteDef>;
  accessories: Record<string, AccessoryDef>;
  eras: EraDef[];
}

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
