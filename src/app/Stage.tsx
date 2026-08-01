// src/app/Stage.tsx
import { useEffect, useState, type ReactNode } from 'react';
import { STAGE } from '../config';

export function computeStageScale(innerWidth: number, innerHeight: number): number {
  return Math.max(STAGE.minScale, Math.floor(Math.min(innerWidth / STAGE.width, innerHeight / STAGE.height)));
}

export function Stage({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(() => computeStageScale(window.innerWidth, window.innerHeight));

  useEffect(() => {
    function onResize() {
      setScale(computeStageScale(window.innerWidth, window.innerHeight));
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#000',
        overflow: 'hidden',
      }}
    >
      <div
        id="stage"
        style={{
          width: STAGE.width,
          height: STAGE.height,
          transform: `scale(${scale})`,
          transformOrigin: 'center',
          position: 'relative',
        }}
      >
        {children}
      </div>
    </div>
  );
}
