import { useEffect, useState } from 'react';
import { COPY } from '../data/copy';

export function Countdown({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);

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
        fontSize: 32,
        color: 'var(--paper)',
      }}
    >
      {COPY.countdown.sequence[index]}
    </div>
  );
}
