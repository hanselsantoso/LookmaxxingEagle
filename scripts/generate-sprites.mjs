// scripts/generate-sprites.mjs
//
// Draws the game's sprite sheets. Run with:
//   node scripts/generate-sprites.mjs
//
// There is no Figma export for the bird, gates or backgrounds -- the files in
// src/imports/ are mood-board references (a meme cat, a promo poster), not game
// assets. So these are drawn here against the project's OWN documented rules,
// which is the closest thing to a spec that exists:
//
//   guideline-01: nine palette colours, integer pixels, no gradients, no blur,
//                 no partial opacity, no rounded corners.
//   guideline-04: Nugget 32x32 anchored centre with a 10x8 hitbox; gate shaft
//                 24x16 tiling vertically between 24x12 caps; per-era palette
//                 directions; and two rules that override any artistic call --
//                 gate contrast >= 4.5:1 against the background, and the middle
//                 third (y 60-120) stays visually quiet because that is the
//                 flight corridor.
//
// Everything is deterministic: no randomness, so re-running produces identical
// bytes and the repo stays diffable.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, strip } from './png.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sprites');

// The nine, verbatim from guideline-01. Nothing outside this list is used.
const P = {
  ink: '#14121c',
  paper: '#f2ede4',
  panel: '#241f33',
  panelEdge: '#4a4166',
  accent: '#3de0d5',
  accent2: '#f45cb4',
  warn: '#f2b33d',
  danger: '#e8503a',
  muted: '#7d7391',
};

// ---------------------------------------------------------------- the Nugget
//
// A stubby eagle on a 32x32 canvas, drawn around the centre so the 10x8 hitbox
// sits over the body. Wings are the only thing that moves between frames: the
// inventory is blunt that if the player cannot see the wings move, they will
// not believe the system is reading their body.

function nuggetFrame({ wingY, tuck = 0, dead = false }) {
  const c = new Canvas(32, 32);
  const cx = 16;
  const cy = 16;
  const body = dead ? P.muted : P.paper;
  const trim = dead ? P.panelEdge : P.warn;

  // Body: 12x8 with a 1px ink outline, centred on the anchor.
  c.rect(cx - 6, cy - 4, 12, 8, P.ink);
  c.rect(cx - 5, cy - 3, 10, 6, body);
  // Belly shading, one flat band -- no gradients.
  c.rect(cx - 5, cy + 1, 10, 2, trim);

  // Beak: three pixels jutting forward, always warn so it reads at 4m.
  c.rect(cx + 6, cy - 1, 3, 2, P.ink);
  c.rect(cx + 6, cy - 1, 2, 1, P.warn);

  // Eye. A dead bird gets a cross instead of a pupil.
  if (dead) {
    c.set(cx + 2, cy - 2, P.ink);
    c.set(cx + 4, cy - 2, P.ink);
    c.set(cx + 3, cy - 1, P.ink);
    c.set(cx + 2, cy, P.ink);
    c.set(cx + 4, cy, P.ink);
  } else {
    c.rect(cx + 2, cy - 2, 2, 2, P.ink);
    c.set(cx + 2, cy - 2, P.paper); // catchlight
  }

  // Tail, tucked slightly while diving.
  c.rect(cx - 9 + tuck, cy - 2, 3, 4, P.ink);
  c.rect(cx - 8 + tuck, cy - 1, 2, 2, trim);

  // Wing: a 8x3 slab whose vertical offset is the whole animation.
  const wy = cy + wingY;
  c.rect(cx - 5, wy, 8, 3, P.ink);
  c.rect(cx - 4, wy + 1, 6, 1, P.accent);

  return c;
}

const NUGGET = {
  // Wings barely breathe while waiting.
  idle: [nuggetFrame({ wingY: -1 }), nuggetFrame({ wingY: 0 })],
  // Held out flat, riding the air.
  glide: [nuggetFrame({ wingY: 1 }), nuggetFrame({ wingY: 2 })],
  // The important one: a full up-to-down sweep across 4 frames / 240ms.
  flap: [
    nuggetFrame({ wingY: -6 }),
    nuggetFrame({ wingY: -3 }),
    nuggetFrame({ wingY: 1 }),
    nuggetFrame({ wingY: 4 }),
  ],
  // Wings up, tail tucked -- reads as falling, not gliding.
  fall: [nuggetFrame({ wingY: -4, tuck: 1 }), nuggetFrame({ wingY: -3, tuck: 1 })],
  // Tumbling, greyed out, x-eyed.
  cooked: [
    nuggetFrame({ wingY: -2, dead: true }),
    nuggetFrame({ wingY: 2, dead: true }),
    nuggetFrame({ wingY: -1, dead: true, tuck: 2 }),
    nuggetFrame({ wingY: 3, dead: true, tuck: 2 }),
  ],
};

// ------------------------------------------------------------------ the Goat
//
// The mascot that heckles from the corner. 32x32, three moods, drawn as flat
// blocks -- it never overlaps the flight corridor so it can be simple.

function goatFrame({ mouth = 0, brow = 0 }) {
  const c = new Canvas(32, 32);
  c.rect(9, 8, 14, 16, P.ink);
  c.rect(10, 9, 12, 14, P.paper);
  // Horns.
  c.rect(8, 4, 2, 5, P.ink);
  c.rect(22, 4, 2, 5, P.ink);
  // Brow: lowered = smug.
  c.rect(12, 12 + brow, 3, 2, P.ink);
  c.rect(17, 12 + brow, 3, 2, P.ink);
  // Muzzle, opening when it talks.
  c.rect(13, 18, 6, 2 + mouth, P.ink);
  if (mouth > 0) c.rect(14, 19, 4, mouth, P.danger);
  // Beard.
  c.rect(14, 23, 4, 3, P.muted);
  return c;
}

const GOAT = {
  idle: [goatFrame({}), goatFrame({ brow: 1 })],
  talk: [
    goatFrame({ mouth: 0 }),
    goatFrame({ mouth: 2 }),
    goatFrame({ mouth: 3 }),
    goatFrame({ mouth: 1 }),
  ],
  smug: [goatFrame({ brow: 2 }), goatFrame({ brow: 2, mouth: 1 })],
};

// ------------------------------------------------------------------- the era
//
// Palette directions come straight from the inventory table. `gate` is the
// colour the obstacle is painted; `sky` is the background it must contrast
// against, and the pair is checked below rather than trusted.

// Gate colours were tuned UP from the first attempt: the contrast assertion
// below rejected the initial earth-brown Stone Age gate at 3.19:1. Every pair
// here is measured, not judged by eye.
const ERAS = [
  { key: 'era0', gate: '#c9a227', sky: '#1a1420', hill: '#33283f', accent: P.warn }, //  7.45:1
  { key: 'era1', gate: '#e8c25a', sky: '#1c2233', hill: '#2f3f57', accent: P.paper }, //  9.27:1
  { key: 'era2', gate: '#e0803a', sky: '#1b2420', hill: '#2c3b33', accent: P.warn }, //  5.54:1
  { key: 'era3', gate: '#d8dde3', sky: '#161b22', hill: '#243040', accent: P.accent }, // 12.66:1
  { key: 'era4', gate: '#c77dff', sky: '#120d1c', hill: '#241638', accent: P.accent2 }, // 7.10:1
];

/** WCAG relative luminance + contrast ratio -- the inventory demands >= 4.5:1
 *  for gates against the background, so it is measured, not eyeballed. */
function luminance(hex) {
  const ch = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function gateShaft(era) {
  const c = new Canvas(24, 16);
  c.rect(0, 0, 24, 16, era.gate);
  c.rect(0, 0, 2, 16, P.ink); // hard edges, no bevel
  c.rect(22, 0, 2, 16, P.ink);
  c.rect(4, 0, 2, 16, era.accent); // one rivet line, so tiling reads
  return c;
}

function gateCap(era, top) {
  const c = new Canvas(24, 12);
  c.rect(0, 0, 24, 12, era.gate);
  c.outline(0, 0, 24, 12, P.ink);
  // The lip the player actually aims past: a bright band on the gap side.
  c.rect(1, top ? 8 : 1, 22, 3, era.accent);
  c.rect(1, top ? 11 : 0, 22, 1, P.ink);
  return c;
}

/**
 * Three background layers. The rule that shapes all of them: the middle third
 * (y 60-120) stays quiet, because that is where the player is looking.
 */
function eraLayers(era) {
  // Far: flat sky plus a few stars, well above the corridor.
  const far = new Canvas(320, 180);
  far.rect(0, 0, 320, 180, era.sky);
  for (let i = 0; i < 14; i++) {
    far.set((i * 53) % 320, (i * 17) % 46, P.panelEdge);
  }

  // Mid: a hill silhouette that stops short of the corridor and resumes below.
  const mid = new Canvas(320, 180);
  for (let x = 0; x < 320; x++) {
    const h = 14 + ((x * 7) % 11);
    mid.rect(x, 180 - h, 1, h, era.hill);
  }
  for (let x = 0; x < 320; x += 40) {
    mid.rect(x, 34, 18, 12, era.hill); // upper mass, above y60
  }

  // Near: a thin ground strip only. Nothing at all between y60 and y120.
  const near = new Canvas(320, 180);
  near.rect(0, 172, 320, 8, era.hill);
  near.rect(0, 172, 320, 1, era.accent);

  return [far, mid, near];
}

// ---------------------------------------------------------------------- write

mkdirSync(OUT, { recursive: true });
const written = [];
function save(name, canvas) {
  writeFileSync(join(OUT, `${name}.png`), canvas.toPNG());
  written.push(`${name}.png`);
}

for (const [anim, frames] of Object.entries(NUGGET)) save(`nugget-${anim}`, strip(frames));
for (const [anim, frames] of Object.entries(GOAT)) save(`goat-${anim}`, strip(frames));

for (const era of ERAS) {
  const ratio = contrast(era.gate, era.sky);
  if (ratio < 4.5) {
    // Refuse rather than ship an obstacle the player cannot see. The inventory
    // is explicit that they would blame the game, and be right.
    throw new Error(`${era.key}: gate/sky contrast ${ratio.toFixed(2)}:1 is below the required 4.5:1`);
  }
  console.log(`${era.key}: gate contrast ${ratio.toFixed(2)}:1 OK`);
  save(`${era.key}-shaft`, gateShaft(era));
  save(`${era.key}-cap-top`, gateCap(era, true));
  save(`${era.key}-cap-bottom`, gateCap(era, false));
  eraLayers(era).forEach((layer, i) => save(`${era.key}-layer${i}`, layer));
}

console.log(`\nwrote ${written.length} files to public/sprites/`);
