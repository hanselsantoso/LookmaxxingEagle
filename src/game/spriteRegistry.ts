// src/game/spriteRegistry.ts
//
// The one impure step in the sprite pipeline: turning filenames into decoded
// images. Everything downstream asks this registry for a sprite and gets
// either an image or null, and `null` is a completely normal answer -- it is
// what every entry returns while the artwork is still PLACEHOLDER.
//
// Global Constraint 4: a missing, corrupt, or slow asset must never break the
// game. Decoding is per-asset and isolated, so one bad file cannot stop the
// others, and a rejected decode is stored as "absent" rather than propagated.
import { isPlaceholder, SPRITE_DIR, type AssetManifest } from '../data/assets';

export type ImageDecoder = (src: string) => Promise<HTMLImageElement>;

export interface SpriteRegistry {
  /** Dotted manifest path, e.g. 'sprites.nugget.flap', 'eras.0.gate.shaft'. */
  get(key: string): HTMLImageElement | null;
  /** True once loading has settled -- including when everything was a
   *  placeholder, since "asked, and there is nothing" is a finished state. */
  readonly ready: boolean;
}

function makeRegistry(images: Map<string, HTMLImageElement>, ready: boolean): SpriteRegistry {
  return {
    get: (key) => images.get(key) ?? null,
    ready,
  };
}

/** An empty registry. Every get() is null, so every caller draws its fallback.
 *  This is what the app renders with until loadRegistry resolves. */
export function createRegistry(): SpriteRegistry {
  return makeRegistry(new Map(), false);
}

const defaultDecoder: ImageDecoder = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });

/** Walk the manifest collecting every { key, file } pair, in dotted-path form. */
function collectFiles(node: unknown, path: string[], out: Array<{ key: string; file: string }>): void {
  if (typeof node !== 'object' || node === null) return;

  if (Array.isArray(node)) {
    node.forEach((child, i) => collectFiles(child, [...path, String(i)], out));
    return;
  }

  const record = node as Record<string, unknown>;
  const file = record.file;
  if (typeof file === 'string') {
    // The key is the path to the OWNER of the file, not to the 'file' field
    // itself: 'sprites.nugget.flap', not 'sprites.nugget.flap.file'. Animations
    // sit under an `animations` object, which is structural rather than
    // meaningful, so it is dropped from the key.
    out.push({ key: path.filter((p) => p !== 'animations').join('.'), file });
    return;
  }

  for (const [k, v] of Object.entries(record)) {
    collectFiles(v, [...path, k], out);
  }
}

export async function loadRegistry(
  manifest: AssetManifest,
  decode: ImageDecoder = defaultDecoder,
): Promise<SpriteRegistry> {
  const wanted: Array<{ key: string; file: string }> = [];
  collectFiles(manifest, [], wanted);

  // Placeholders are never decoded -- there is no file to fetch, and asking
  // would produce a console error on every entry for no benefit.
  const real = wanted.filter((entry) => !isPlaceholder(entry.file));

  const images = new Map<string, HTMLImageElement>();
  // allSettled, not all: one 404 must not deny every other sprite.
  const results = await Promise.allSettled(
    real.map(async (entry) => ({ key: entry.key, img: await decode(SPRITE_DIR + entry.file) })),
  );
  for (const result of results) {
    if (result.status === 'fulfilled') images.set(result.value.key, result.value.img);
  }

  return makeRegistry(images, true);
}
