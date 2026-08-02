// scripts/generate-sounds.mjs
//
// Synthesises the booth's sound effects as 8-bit-style WAVs. Run with:
//   node scripts/generate-sounds.mjs
//
// Everything here is square/triangle/noise plus a short envelope -- the same
// three voices an NES had -- so the result sounds like an arcade cabinet
// rather than like a modern UI. Keeping the generator in the repo (instead of
// only its output) means the cues can be retuned by editing numbers rather
// than by finding whoever made the files.
//
// No dependencies: a WAV header is 44 bytes of known layout and Node can write
// the PCM body directly.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sounds');
const RATE = 22050; // period-accurate and a quarter the size of 44.1kHz

// ---- voices -------------------------------------------------------------

const square = (t, freq, duty = 0.5) => ((t * freq) % 1 < duty ? 1 : -1);
const triangle = (t, freq) => {
  const p = (t * freq) % 1;
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
};
// Deterministic pseudo-noise: a seeded LCG, so re-running the script produces
// byte-identical files and the repo stays diffable.
let noiseSeed = 0x2545f491;
const noise = () => {
  noiseSeed = (noiseSeed * 1664525 + 1013904223) >>> 0;
  return (noiseSeed / 0xffffffff) * 2 - 1;
};

/** Linear attack, exponential-ish decay. Keeps every cue click-free. */
const envelope = (t, dur, attack = 0.005) => {
  if (t < attack) return t / attack;
  const rest = (t - attack) / (dur - attack);
  return Math.max(0, (1 - rest) ** 2);
};

/** Quantise to `steps` levels -- the crunch that makes it read as 8-bit. */
const crush = (v, steps = 16) => Math.round(v * steps) / steps;

// ---- render -------------------------------------------------------------

function render(durationSec, sampleFn) {
  const count = Math.floor(RATE * durationSec);
  const pcm = Buffer.alloc(count * 2);
  for (let i = 0; i < count; i++) {
    const t = i / RATE;
    const v = Math.max(-1, Math.min(1, sampleFn(t)));
    pcm.writeInt16LE(Math.round(v * 0.6 * 32767), i * 2); // headroom, never clips
  }
  return pcm;
}

function wav(pcm) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // format: PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28); // byte rate
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

// ---- the cues -----------------------------------------------------------
//
// One per player-visible game event. Durations are deliberately short: these
// fire often, and anything longer than its event starts to feel laggy.

const CUES = {
  // Every curl. The most-heard sound in the game by far, so it is the
  // shortest and softest -- a rising blip, not a bark.
  flap: () =>
    render(0.09, (t) => {
      const freq = 320 + 680 * (t / 0.09);
      return crush(square(t, freq, 0.25)) * envelope(t, 0.09) * 0.5;
    }),

  // Clearing a gate. Bright, tiny, unmistakably positive.
  gate_pass: () =>
    render(0.07, (t) => crush(square(t, 1180, 0.5)) * envelope(t, 0.07) * 0.45),

  // Crossing into a new era. The one celebratory cue -- a major arpeggio.
  era_change: () =>
    render(0.36, (t) => {
      const steps = [523, 659, 784, 1047]; // C E G C
      const freq = steps[Math.min(steps.length - 1, Math.floor(t / 0.09))];
      return crush(square(t, freq, 0.5)) * envelope(t, 0.36, 0.004) * 0.5;
    }),

  // Crashing. Falling pitch plus noise -- the classic arcade death.
  cooked: () =>
    render(0.55, (t) => {
      const freq = 420 * (1 - t / 0.7);
      const tone = triangle(t, Math.max(40, freq));
      return crush(tone * 0.7 + noise() * 0.3) * envelope(t, 0.55, 0.002) * 0.6;
    }),

  // A dwell-click landing. The player has no mouse, so this is the only
  // confirmation that a selection registered -- two rising tones, clearly
  // deliberate rather than incidental.
  dwell_select: () =>
    render(0.13, (t) => {
      const freq = t < 0.055 ? 700 : 1050;
      return crush(square(t, freq, 0.5)) * envelope(t, 0.13, 0.003) * 0.45;
    }),

  // Cook Mode starting: gates begin tightening. A low pulsing warning.
  cook_mode: () =>
    render(0.45, (t) => {
      const pulse = square(t, 11, 0.5) > 0 ? 1 : 0.35;
      return crush(square(t, 175, 0.5)) * pulse * envelope(t, 0.45, 0.006) * 0.5;
    }),

  // Countdown 3-2-1 tick, and its higher FLY! sibling.
  countdown_tick: () =>
    render(0.1, (t) => crush(square(t, 600, 0.5)) * envelope(t, 0.1) * 0.45),
  countdown_go: () =>
    render(0.22, (t) => crush(square(t, 900, 0.5)) * envelope(t, 0.22, 0.004) * 0.55),
};

mkdirSync(OUT_DIR, { recursive: true });
for (const [name, make] of Object.entries(CUES)) {
  const file = join(OUT_DIR, `${name}.wav`);
  writeFileSync(file, wav(make()));
  console.log(`wrote ${file}`);
}
