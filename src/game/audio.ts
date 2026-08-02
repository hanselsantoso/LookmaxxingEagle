// src/game/audio.ts
//
// Sound playback for the booth. Same discipline as spriteRegistry: the impure
// part (decoding audio) is isolated behind an injected loader, every failure
// degrades to silence, and the pure decisions are testable without a browser.
//
// A kiosk that cannot make a sound is still a working kiosk. A kiosk that
// throws because a .wav is missing is not -- so nothing here ever rejects.
import { AUDIO } from '../config';

export type CueName =
  | 'flap'
  | 'gate_pass'
  | 'era_change'
  | 'cooked'
  | 'dwell_select'
  | 'cook_mode'
  | 'countdown_tick'
  | 'countdown_go';

export const CUES: readonly CueName[] = [
  'flap',
  'gate_pass',
  'era_change',
  'cooked',
  'dwell_select',
  'cook_mode',
  'countdown_tick',
  'countdown_go',
] as const;

/** The slice of HTMLAudioElement this module needs -- narrow enough to fake. */
export interface Playable {
  play(): Promise<void> | void;
  pause(): void;
  currentTime: number;
  volume: number;
  cloneNode(deep?: boolean): Playable;
}

export type AudioLoader = (src: string) => Playable;

export interface AudioPlayer {
  play(cue: CueName): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  readonly loaded: boolean;
}

/** A player that makes no sound. What the app holds before load, and what it
 *  keeps if loading fails. */
export function createSilentPlayer(): AudioPlayer {
  let muted = false;
  return {
    play: () => {},
    setMuted: (v) => {
      muted = v;
    },
    isMuted: () => muted,
    loaded: false,
  };
}

const defaultLoader: AudioLoader = (src) => {
  const el = new Audio(src);
  el.preload = 'auto';
  return el as unknown as Playable;
};

/**
 * Reads the persisted mute preference. An operator who mutes the booth expects
 * it to stay muted across the reload that ends every long shift.
 */
export function loadMuted(store: Pick<Storage, 'getItem'>): boolean {
  try {
    return store.getItem(AUDIO.muteStorageKey) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(store: Pick<Storage, 'setItem'>, muted: boolean): void {
  try {
    store.setItem(AUDIO.muteStorageKey, String(muted));
  } catch {
    // Storage denied (private mode, quota). The setting simply will not
    // survive a reload; the booth still plays or stays silent as asked.
  }
}

export function createAudioPlayer(
  loader: AudioLoader = defaultLoader,
  initialMuted = false,
): AudioPlayer {
  const elements = new Map<CueName, Playable>();
  for (const cue of CUES) {
    try {
      const el = loader(`${AUDIO.dir}${cue}.wav`);
      el.volume = AUDIO.volume;
      elements.set(cue, el);
    } catch {
      // One unloadable cue must not deny the rest -- the game just plays that
      // event silently.
    }
  }

  let muted = initialMuted;

  return {
    play(cue) {
      if (muted) return;
      const el = elements.get(cue);
      if (!el) return;
      try {
        // Clone per play so rapid repeats overlap instead of cutting each
        // other off. `flap` can fire twice within a few hundred ms when a
        // player alternates arms, and restarting one element would swallow
        // the second.
        const voice = el.cloneNode(true);
        voice.volume = AUDIO.volume;
        const result = voice.play();
        // Browsers reject play() before the first user gesture. On a kiosk the
        // first gesture is a dwell-click, so early cues may be refused --
        // that is expected, not an error worth surfacing.
        if (result && typeof result.catch === 'function') result.catch(() => {});
      } catch {
        // Never let a sound take down a frame.
      }
    },
    setMuted(v) {
      muted = v;
    },
    isMuted: () => muted,
    loaded: elements.size > 0,
  };
}
