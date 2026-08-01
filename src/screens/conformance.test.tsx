// src/screens/conformance.test.tsx
//
// Guards the rules the booth UI kept breaking, per the project's own
// guidelines. All are cheap to violate in a style object and invisible in
// review, so they get a test rather than a code comment:
//   - guideline-01: only 7/14/21px font sizes (the bitmap grid). A bitmap
//     font at 10px renders between pixels and reads as "broken".
//   - guideline-02: interactive elements need >=12px between them and >=6px
//     from the stage edge, because a hand tracked from 2m carries several
//     pixels of jitter.
//   - guideline-01 / Global Constraint 7: no partial opacity. Elements are
//     fully opaque or fully hidden -- nothing between 0 and 1. This one went
//     unnoticed in two screens (NameEntry's letter grid, Leaderboard's
//     highlight bar) until a manual review caught it after Task 3's first
//     pass, precisely because nothing asserted it.
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';

import { roastForMeters } from '../data/copy';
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
  ['GameOver', <GameOver hoveredId={null} distanceMeters={888} roast={roastForMeters(888)} onRetry={noop} onGoHome={noop} />],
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

    it('side-by-side button pairs centred via left:50%+translate clear a 12px gap', () => {
      // boxesFor() reads NaN for `left` on any button positioned with
      // left:50% + a translate (the centring pattern GameOver, ExitConfirm,
      // and NameEntry all use for their paired buttons), so the >=6px-edge
      // test above never exercises the horizontal gap *between* those pairs
      // -- a regression in either button's offset would pass silently
      // (Task 1 finding (d), assigned to Task 3 as coverage gap (D)).
      //
      // Each pair sits at left:50% with one button translated
      // `calc(-100% - Npx)` (its right edge N px left of stage-centre) and
      // the other translated `Npx` (its left edge N px right of
      // stage-centre), so the real horizontal gap between them is exactly
      // 2*N. Reading N off each side independently and asserting N>=6px
      // (gap>=12px) catches a regression on either leg, without needing to
      // resolve the `calc()` / `%` layout math jsdom doesn't do.
      const offsetPx = (transform: string): number | null => {
        const m = transform.match(/(-?\d+(?:\.\d+)?)px/);
        return m ? Number.parseFloat(m[1]) : null;
      };

      const pairs: Array<[string, ReactElement, string, string]> = [
        ['GameOver', <GameOver hoveredId={null} distanceMeters={888} roast={roastForMeters(888)} onRetry={noop} onGoHome={noop} />, 'btn-retry', 'btn-home'],
        ['ExitConfirm', <ExitConfirm hoveredId={null} onYes={noop} onNo={noop} />, 'btn-yes', 'btn-no'],
        ['NameEntry', <NameEntry hoveredId={null} name={['A']} onLetter={noop} onDelete={noop} onConfirm={noop} />, 'btn-del', 'btn-ok'],
      ];

      for (const [name, element, leftId, rightId] of pairs) {
        const { container } = render(element);
        const leftEl = container.querySelector<HTMLElement>(`#${leftId}`);
        const rightEl = container.querySelector<HTMLElement>(`#${rightId}`);
        expect(leftEl, `${name}/${leftId} not found`).toBeTruthy();
        expect(rightEl, `${name}/${rightId} not found`).toBeTruthy();
        const leftOffset = offsetPx(leftEl!.style.transform);
        const rightOffset = offsetPx(rightEl!.style.transform);
        expect(leftOffset, `${name}/${leftId} has no parseable translate offset`).not.toBeNull();
        expect(rightOffset, `${name}/${rightId} has no parseable translate offset`).not.toBeNull();
        expect(leftOffset!, `${name}/${leftId} offset`).toBeGreaterThanOrEqual(6);
        expect(rightOffset!, `${name}/${rightId} offset`).toBeGreaterThanOrEqual(6);
      }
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

  describe('GameOver: a realistic 2-line roast cannot reach the retry/home buttons', () => {
    // guideline-01: "letter-spacing and line-height in whole px only." #over-roast
    // sits between over-rank (top:78) and btn-retry/btn-home (top:130), and the
    // inventory allows a "2 lines maximum" roast. Nothing renders through the
    // placeholder today (it's a hard-coded `&nbsp;`), so a regression here is
    // invisible until Phase 4B fills in real Goat-roast copy -- exactly the kind
    // of gap this file exists to close. jsdom does no layout, so this asserts on
    // the *declared* geometry (top/width/fontSize/lineHeight) rather than a
    // measured box: it computes how many lines a realistic long roast would wrap
    // to at the VT323 (--font-body) character advance of 0.400em, then checks
    // the box's own top + (lines * lineHeight) does not reach the buttons' top.
    it("over-roast's declared box keeps a realistic 2-line roast clear of the buttons", () => {
      // A realistic worst-case roast: long enough to force a wrap, short enough
      // to respect the inventory's stated "2 lines maximum" for this element --
      // if it needed 3+ lines, the copy itself would be the bug, not the layout.
      // Declared up front (not just used below) and passed as the actual `roast`
      // prop, so the fixture renders the exact text its own wrap math is
      // verifying -- an empty or short roast here would leave this geometry
      // check technically passing but proving nothing about the case it exists
      // for.
      const longRoast = 'GRANDMA CURLS HEAVIER THAN THAT, NUGGET';
      const { container } = render(
        <GameOver hoveredId={null} distanceMeters={888} roast={longRoast} onRetry={noop} onGoHome={noop} />,
      );
      const roastEl = container.querySelector<HTMLElement>('#over-roast');
      const retryEl = container.querySelector<HTMLElement>('#btn-retry');
      expect(roastEl, 'over-roast not found').toBeTruthy();
      expect(retryEl, 'btn-retry not found').toBeTruthy();

      const top = Number.parseFloat(roastEl!.style.top);
      const width = Number.parseFloat(roastEl!.style.width);
      const fontSize = Number.parseFloat(roastEl!.style.fontSize);
      const lineHeight = Number.parseFloat(roastEl!.style.lineHeight);
      const buttonsTop = Number.parseFloat(retryEl!.style.top);
      const declared = { top, width, fontSize, lineHeight, buttonsTop };
      for (const [label, value] of Object.entries(declared)) {
        expect(Number.isNaN(value), `over-roast/${label} is not a parseable inline value`).toBe(false);
      }

      // VT323 (--font-body) advances 0.400em per character.
      const CHAR_ADVANCE_EM = 0.4;
      const charWidthPx = fontSize * CHAR_ADVANCE_EM;
      const charsPerLine = Math.floor(width / charWidthPx);

      const lineCount = Math.ceil(longRoast.length / charsPerLine);
      expect(lineCount, 'fixture roast should wrap to exactly 2 lines').toBe(2);

      const roastBottom = top + lineCount * lineHeight;
      expect(roastBottom).toBeLessThanOrEqual(buttonsTop);
    });
  });

  describe('no partial opacity: elements are fully opaque or fully hidden', () => {
    // guideline-01 / Global Constraint 7: "No partial opacity | Elements are
    // fully opaque or fully hidden. Nothing between 0 and 1." A blinking
    // element (the `blink` CSS class) is legal -- its keyframes hold opacity
    // at exactly 1 or exactly 0, steps(1), never in between -- so this only
    // flags a *declared inline* opacity strictly between 0 and 1, which is
    // exactly the shape both past violations took (0.4 and 0.25).
    //
    // Two of this rule's states are conditional and the shared SCREENS
    // fixture never reaches them, so bespoke extra fixtures are added here --
    // without them this guard would silently skip the exact two elements it
    // exists to cover:
    //  - Leaderboard's highlight bar only renders when `highlightRow` is set
    //    (SCREENS uses `highlightRow={null}`).
    //  - NameEntry's letter-grid cells only take their disabled/`complete`
    //    branch once all 3 name slots are filled (SCREENS uses
    //    `name={['A']}`, length 1 -- `complete` is false there, so a
    //    regression in the `complete ? ... : ...` branch would pass
    //    unnoticed against that fixture alone).
    const OPACITY_SCREENS: Array<[string, ReactElement]> = [
      ...SCREENS,
      ['Leaderboard (highlighted row)', <Leaderboard hoveredId={null} entries={[]} yourRank={null} highlightRow={2} onHome={noop} />],
      ['NameEntry (complete)', <NameEntry hoveredId={null} name={['A', 'B', 'C']} onLetter={noop} onDelete={noop} onConfirm={noop} />],
    ];

    for (const [name, element] of OPACITY_SCREENS) {
      it(`${name} declares no inline opacity strictly between 0 and 1`, () => {
        const { container } = render(element);
        const violations: string[] = [];
        for (const el of Array.from(container.querySelectorAll<HTMLElement>('*'))) {
          const raw = el.style.opacity;
          if (!raw) continue;
          const value = Number.parseFloat(raw);
          if (Number.isNaN(value)) continue;
          if (value > 0 && value < 1) {
            violations.push(`${el.id || el.tagName.toLowerCase()}: ${raw}`);
          }
        }
        expect(violations).toEqual([]);
      });
    }
  });
});
