import { useEffect, useState } from 'react';
import { COPY } from '../data/copy';

export function Countdown({
  onDone,
  onTick,
}: {
  onDone: () => void;
  /** Fired once per countdown step so the shell can play a cue. `isLast`
   *  marks the FLY! step, which gets the higher tone. Optional so the screen
   *  stays renderable on its own in tests. */
  onTick?: (isLast: boolean) => void;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    onTick?.(index >= COPY.countdown.sequence.length - 1);
    // Deliberately keyed on `index` alone: onTick is called for each step as
    // it appears, and adding it to the deps would re-fire the cue whenever the
    // parent re-rendered with a fresh callback identity -- the same hazard
    // main.tsx documents for onCountdownDone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    const isLast = index >= COPY.countdown.sequence.length - 1;
    const timer = setTimeout(() => {
      if (isLast) onDone();
      else setIndex((i) => i + 1);
    }, 800);
    return () => clearTimeout(timer);
  }, [index, onDone]);

  return (
    <div
      id="countdown-number"
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        fontFamily: 'var(--font-display)',
        fontSize: 21,
        color: 'var(--paper)',
      }}
    >
      {COPY.countdown.sequence[index]}
    </div>
  );
}
