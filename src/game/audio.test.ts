import { describe, it, expect, vi } from 'vitest';
import {
  createAudioPlayer,
  createSilentPlayer,
  loadMuted,
  saveMuted,
  CUES,
  type Playable,
} from './audio';
import { AUDIO } from '../config';

function fakeVoice(played: string[], src: string): Playable {
  const voice: Playable = {
    play: () => {
      played.push(src);
    },
    pause: () => {},
    currentTime: 0,
    volume: 1,
    cloneNode: () => fakeVoice(played, src),
  };
  return voice;
}

function fakeLoader(played: string[], failFor: string[] = []) {
  return vi.fn((src: string) => {
    if (failFor.some((f) => src.includes(f))) throw new Error('404');
    return fakeVoice(played, src);
  });
}

describe('createSilentPlayer', () => {
  it('plays nothing and reports not loaded', () => {
    const p = createSilentPlayer();
    expect(() => p.play('flap')).not.toThrow();
    expect(p.loaded).toBe(false);
  });

  it('still tracks the mute flag, so the operator key works before audio loads', () => {
    const p = createSilentPlayer();
    p.setMuted(true);
    expect(p.isMuted()).toBe(true);
  });
});

describe('createAudioPlayer', () => {
  it('loads one element per cue, from the configured directory', () => {
    const played: string[] = [];
    const loader = fakeLoader(played);
    createAudioPlayer(loader);
    expect(loader).toHaveBeenCalledTimes(CUES.length);
    expect(loader).toHaveBeenCalledWith(`${AUDIO.dir}flap.wav`);
  });

  it('plays the requested cue', () => {
    const played: string[] = [];
    createAudioPlayer(fakeLoader(played)).play('gate_pass');
    expect(played).toEqual([`${AUDIO.dir}gate_pass.wav`]);
  });

  it('plays nothing while muted', () => {
    const played: string[] = [];
    const p = createAudioPlayer(fakeLoader(played));
    p.setMuted(true);
    p.play('flap');
    expect(played).toEqual([]);
  });

  it('resumes after unmuting', () => {
    const played: string[] = [];
    const p = createAudioPlayer(fakeLoader(played));
    p.setMuted(true);
    p.play('flap');
    p.setMuted(false);
    p.play('flap');
    expect(played).toHaveLength(1);
  });

  it('honours an initial muted state, so a reload stays silent', () => {
    const played: string[] = [];
    const p = createAudioPlayer(fakeLoader(played), true);
    p.play('flap');
    expect(p.isMuted()).toBe(true);
    expect(played).toEqual([]);
  });

  it('overlapping plays do not cut each other off -- two arms can flap in quick succession', () => {
    const played: string[] = [];
    const p = createAudioPlayer(fakeLoader(played));
    p.play('flap');
    p.play('flap');
    expect(played).toHaveLength(2);
  });

  it('one unloadable cue does not deny the others', () => {
    const played: string[] = [];
    const p = createAudioPlayer(fakeLoader(played, ['cooked']));
    expect(p.loaded).toBe(true);
    p.play('cooked'); // silently absent
    p.play('flap');
    expect(played).toEqual([`${AUDIO.dir}flap.wav`]);
  });

  it('never throws when a voice refuses to play (autoplay policy before first gesture)', () => {
    const hostile = vi.fn(
      (): Playable => ({
        play: () => {
          throw new Error('NotAllowedError');
        },
        pause: () => {},
        currentTime: 0,
        volume: 1,
        cloneNode() {
          return this;
        },
      }),
    );
    const p = createAudioPlayer(hostile);
    expect(() => p.play('flap')).not.toThrow();
  });

  it('swallows a rejected play() promise rather than surfacing an unhandled rejection', () => {
    const rejecting = vi.fn(
      (): Playable => ({
        play: () => Promise.reject(new Error('NotAllowedError')),
        pause: () => {},
        currentTime: 0,
        volume: 1,
        cloneNode() {
          return this;
        },
      }),
    );
    const p = createAudioPlayer(rejecting);
    expect(() => p.play('flap')).not.toThrow();
  });

  it('plays at the configured booth volume, not full blast', () => {
    let seen = -1;
    const loader = vi.fn(
      (): Playable => ({
        play: () => {},
        pause: () => {},
        currentTime: 0,
        volume: 1,
        cloneNode(): Playable {
          const clone: Playable = {
            play: () => {},
            pause: () => {},
            currentTime: 0,
            set volume(v: number) {
              seen = v;
            },
            get volume() {
              return seen;
            },
            cloneNode: () => clone,
          };
          return clone;
        },
      }),
    );
    createAudioPlayer(loader).play('flap');
    expect(seen).toBe(AUDIO.volume);
    expect(AUDIO.volume).toBeLessThan(1);
  });
});

describe('mute persistence', () => {
  const memory = (initial: Record<string, string> = {}) => {
    const data = { ...initial };
    return {
      getItem: (k: string) => (k in data ? data[k] : null),
      setItem: (k: string, v: string) => {
        data[k] = v;
      },
      data,
    };
  };

  it('defaults to unmuted when nothing is stored', () => {
    expect(loadMuted(memory())).toBe(false);
  });

  it('round-trips', () => {
    const store = memory();
    saveMuted(store, true);
    expect(loadMuted(store)).toBe(true);
    saveMuted(store, false);
    expect(loadMuted(store)).toBe(false);
  });

  it('degrades to unmuted when storage throws', () => {
    const hostile = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    expect(loadMuted(hostile)).toBe(false);
    expect(() => saveMuted(hostile, true)).not.toThrow();
  });
});
