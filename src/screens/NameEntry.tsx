import PixelButton from '../components/PixelButton';
import { COPY } from '../data/copy';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function NameEntry({
  hoveredId,
  name,
  onLetter,
  onDelete,
  onConfirm,
}: {
  hoveredId: string | null;
  /** 0-3 letters, in entry order. */
  name: string[];
  onLetter: (letter: string) => void;
  onDelete: () => void;
  onConfirm: () => void;
}) {
  const complete = name.length === 3;

  return (
    <>
      <div style={{ position: 'absolute', left: '50%', top: 6, transform: 'translateX(-50%)', fontFamily: 'var(--font-display)', fontSize: 7, color: 'var(--paper)', whiteSpace: 'nowrap' }}>
        {COPY.nameEntry.title}
      </div>

      <div style={{ position: 'absolute', left: '50%', top: 22, transform: 'translateX(-50%)', display: 'flex', gap: 4 }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            id={`name-slot-${i}`}
            className={i === name.length ? 'blink' : undefined}
            style={{
              width: 20, height: 24,
              border: '2px solid var(--panel-edge)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--paper)',
            }}
          >
            {name[i] ?? ''}
          </div>
        ))}
      </div>

      {/* Letter grid deliberately does NOT use PixelButton: its 26x20 cells sit below
          the general 48x20 minimum target size (a documented exception -- 26 letters
          don't fit at full size on a 320px stage), compensated with a larger hover-
          enlarge effect and a shorter dwell time (900ms via CURSOR.dwellMsLetterGrid,
          threaded through stepCursor's dwellMs param -- see handCursor.ts) than
          PixelButton's standard press-in visual language is built around. Highest-risk
          screen per guideline-04-inventory.md; flag for early real-person testing. */}
      <div
        style={{
          position: 'absolute', left: '50%', top: 50, transform: 'translateX(-50%)',
          display: 'grid', gridTemplateColumns: 'repeat(7, 26px)', gap: 4,
        }}
      >
        {LETTERS.map((letter) => {
          const id = `letter-${letter}`;
          const isHovered = hoveredId === id;
          return (
            <button
              key={letter}
              id={id}
              onClick={() => onLetter(letter)}
              data-hover={isHovered}
              disabled={complete}
              style={{
                width: 26, height: 20,
                fontFamily: 'var(--font-display)', fontSize: 14,
                border: '2px solid var(--panel-edge)',
                backgroundColor: isHovered ? 'var(--accent)' : 'var(--panel)',
                // Disabled (complete === true, all 3 slots filled) is a palette
                // swap -- text drops from --paper to --muted -- not an opacity
                // fade; guideline-01 / Global Constraint 7 forbid partial
                // opacity. isHovered can't be true once complete (dwell can't
                // target a disabled button), but the ternary keeps the two
                // states independent and mirrors btn-ok's fix below.
                color: complete ? 'var(--muted)' : isHovered ? 'var(--ink)' : 'var(--paper)',
                transform: isHovered ? 'scale(1.3)' : 'scale(1)',
                cursor: complete ? 'default' : 'pointer',
              }}
            >
              {letter}
            </button>
          );
        })}
      </div>

      <PixelButton id="btn-del" variant="ghost" hovered={hoveredId === 'btn-del'} onClick={onDelete}
        style={{ position: 'absolute', left: '50%', top: 154, transform: 'translate(calc(-100% - 6px), 0)', width: 48, height: 20 }}>
        {COPY.nameEntry.delete}
      </PixelButton>
      {/* Disabled state is a palette swap (accent -> muted), not an opacity fade --
          guideline-01 forbids partial opacity ("fully opaque or fully hidden").
          `disabled` still gates the click handler; this only changes the paint. */}
      <PixelButton id="btn-ok" variant={complete ? 'accent' : 'muted'} hovered={hoveredId === 'btn-ok'} onClick={onConfirm} disabled={!complete}
        style={{ position: 'absolute', left: '50%', top: 154, transform: 'translate(6px, 0)', width: 48, height: 20 }}>
        {COPY.nameEntry.confirm}
      </PixelButton>
    </>
  );
}
