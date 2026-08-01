// src/screens/conformance.test.tsx
//
// Guards the two rules the booth UI kept breaking, per the project's own
// guidelines. Both are cheap to violate in a style object and invisible in
// review, so they get a test rather than a code comment:
//   - guideline-01: only 7/14/21px font sizes (the bitmap grid). A bitmap
//     font at 10px renders between pixels and reads as "broken".
//   - guideline-02: interactive elements need >=12px between them and >=6px
//     from the stage edge, because a hand tracked from 2m carries several
//     pixels of jitter.
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';

import { Attract } from './Attract';
import { Home } from './Home';
import { Tutorial } from './Tutorial';
import { PositionSetup } from './PositionSetup';
import { ArmCheck } from './ArmCheck';
import { Countdown } from './Countdown';
import { PlayHud } from './PlayHud';
import { GameOver } from './GameOver';
import { NameEntry } from './NameEntry';
import { Leaderboard } from './Leaderboard';
import { ExitConfirm } from './ExitConfirm';
import { NoCamera } from './NoCamera';

const noop = () => {};
const LEGAL_FONT_SIZES = [7, 14, 21];

// Every screen rendered with representative props. Longest realistic strings
// are used where a screen takes text, so a size that only overflows on the
// worst case still gets caught.
const SCREENS: Array<[string, ReactElement]> = [
  ['Attract', <Attract bestTodayMeters={412} />],
  ['Home', <Home hoveredId={null} onStart={noop} onTutorial={noop} onExit={noop} />],
  ['Tutorial', <Tutorial hoveredId={null} onBack={noop} />],
  ['PositionSetup', <PositionSetup hoveredId={null} dataState="arms" lockProgress={0} onBack={noop} />],
  ['ArmCheck', <ArmCheck reps={1} idleTooLong={true} />],
  ['Countdown', <Countdown onDone={noop} />],
  ['PlayHud', <PlayHud distanceMeters={888} eraName="SMART INDUSTRY" cookModeActive={true} />],
  ['GameOver', <GameOver hoveredId={null} distanceMeters={888} onRetry={noop} onGoHome={noop} />],
  ['NameEntry', <NameEntry hoveredId={null} name={['A']} onLetter={noop} onDelete={noop} onConfirm={noop} />],
  ['Leaderboard', <Leaderboard hoveredId={null} entries={[]} yourRank={null} highlightRow={null} onHome={noop} />],
  ['ExitConfirm', <ExitConfirm hoveredId={null} onYes={noop} onNo={noop} />],
  ['NoCamera', <NoCamera />],
];

describe('screen visual conformance', () => {
  describe('guideline-01: font sizes sit on the 7/14/21 bitmap grid', () => {
    for (const [name, element] of SCREENS) {
      it(`${name} uses only legal font sizes`, () => {
        const { container } = render(element);
        const offGrid: string[] = [];
        for (const el of Array.from(container.querySelectorAll<HTMLElement>('*'))) {
          // Read the inline style rather than getComputedStyle: jsdom resolves
          // unset sizes to a browser default that is not what this rule is
          // about, and every screen sets its sizes inline.
          const raw = el.style.fontSize;
          if (!raw) continue;
          const px = Number.parseFloat(raw);
          if (!LEGAL_FONT_SIZES.includes(px)) {
            offGrid.push(`${el.id || el.tagName.toLowerCase()}: ${raw}`);
          }
        }
        expect(offGrid).toEqual([]);
      });
    }
  });

  describe('guideline-02: interactive elements clear each other and the stage edge', () => {
    // Reads the same inline geometry the screens declare. Elements are
    // absolutely positioned in a 320x180 stage, so left/top/width/height on
    // the style object is the real layout -- jsdom does no layout of its own.
    type Box = { id: string; left: number; top: number; width: number; height: number };

    function boxesFor(element: ReactElement): Box[] {
      const { container } = render(element);
      const boxes: Box[] = [];
      for (const el of Array.from(container.querySelectorAll<HTMLElement>('[id^="btn-"]'))) {
        const s = el.style;
        // Screens position buttons either with an explicit `left` or centred
        // via left:50% + a translate; only explicit-left boxes can be compared
        // numerically here. Centred ones are covered by the vertical checks.
        const width = Number.parseFloat(s.width);
        const height = Number.parseFloat(s.height);
        const left = s.left.endsWith('%') ? Number.NaN : Number.parseFloat(s.left);
        const top = s.bottom
          ? 180 - Number.parseFloat(s.bottom) - height
          : Number.parseFloat(s.top);
        boxes.push({ id: el.id, left, top, width, height });
      }
      return boxes;
    }

    for (const [name, element] of SCREENS) {
      it(`${name} keeps interactive elements >=6px from the stage edge`, () => {
        const violations: string[] = [];
        for (const b of boxesFor(element)) {
          if (!Number.isNaN(b.left)) {
            if (b.left < 6) violations.push(`${b.id}: left ${b.left} < 6`);
            if (b.left + b.width > 314) violations.push(`${b.id}: right edge ${b.left + b.width} > 314`);
          }
          if (!Number.isNaN(b.top)) {
            if (b.top < 6) violations.push(`${b.id}: top ${b.top} < 6`);
            if (b.top + b.height > 174) violations.push(`${b.id}: bottom edge ${b.top + b.height} > 174`);
          }
        }
        expect(violations).toEqual([]);
      });
    }

    it('Home stacks its three buttons at least 12px apart', () => {
      const boxes = boxesFor(<Home hoveredId={null} onStart={noop} onTutorial={noop} onExit={noop} />)
        .sort((a, b) => a.top - b.top);
      expect(boxes).toHaveLength(3);
      const gaps = [
        boxes[1].top - (boxes[0].top + boxes[0].height),
        boxes[2].top - (boxes[1].top + boxes[1].height),
      ];
      for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(12);
    });

    it('every interactive target meets the 48x20 minimum (letter grid excepted)', () => {
      const violations: string[] = [];
      for (const [name, element] of SCREENS) {
        const { container } = render(element);
        for (const el of Array.from(container.querySelectorAll<HTMLElement>('[id^="btn-"]'))) {
          const w = Number.parseFloat(el.style.width);
          const h = Number.parseFloat(el.style.height);
          if (w < 48 || h < 20) violations.push(`${name}/${el.id}: ${w}x${h}`);
        }
      }
      expect(violations).toEqual([]);
    });
  });
});
