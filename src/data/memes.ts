// src/data/memes.ts
//
// The booth's two meme stingers. Sourced from the project's own Figma import
// (src/imports/), downscaled into public/memes/ -- these are widely-circulated
// internet memes, not commissioned artwork.
//
// Deliberately NOT included: src/imports/image.png, which is signed "ART BY
// COSMIC" and carries another event's Twitch branding, and image-1.png, which
// is a designed poster rather than a meme. Neither is ours to show in a public
// booth.

export interface Meme {
  src: string;
  /** Rendered into the img's alt text. Screen readers aside, this is what tells
   *  the next developer which file is which without opening them. */
  alt: string;
}

export const MEMES = {
  /** Swole Doge. The whole game is about curling, so the gym dog is the mascot
   *  of a good run. */
  swole: { src: '/memes/doge.png', alt: 'SWOLE DOGE' },
  /** Screaming cat. The mascot of a bad one. */
  screaming: { src: '/memes/cat.png', alt: 'SCREAMING CAT' },
} as const satisfies Record<string, Meme>;

/**
 * Which meme the Game Over screen shows. Keyed to the same threshold the rank
 * ladder calls 'MID' (50m), so the reward and the roast agree: fall short and
 * the cat screams at you, clear the bar and the swole dog approves.
 */
export function memeForMeters(meters: number): Meme {
  return meters >= 50 ? MEMES.swole : MEMES.screaming;
}
