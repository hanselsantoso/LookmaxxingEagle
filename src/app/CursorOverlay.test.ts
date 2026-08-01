// src/app/CursorOverlay.test.ts
import { describe, it, expect, vi } from 'vitest';
import { hitTestId } from './CursorOverlay';

// jsdom doesn't implement elementFromPoint at all (no layout engine) -- vi.spyOn
// requires the property to already exist to spy on it, so it needs a stub first.
if (!document.elementFromPoint) {
  document.elementFromPoint = () => null;
}

function fakeStageEl(rect: Partial<DOMRect>): HTMLElement {
  return { getBoundingClientRect: () => rect as DOMRect } as unknown as HTMLElement;
}

describe('hitTestId', () => {
  it('returns null when stageEl is null', () => {
    expect(hitTestId(0, 0, null)).toBeNull();
  });
  it('maps stage coords through the real element rect (accounting for letterboxing), not the raw viewport', () => {
    // stage rendered at 640x360 (2x scale), offset by a 100px left letterbox bar
    const stageEl = fakeStageEl({ left: 100, top: 0, width: 640, height: 360 });
    const spy = vi.spyOn(document, 'elementFromPoint').mockReturnValue(null);
    hitTestId(160, 90, stageEl); // stage-center-ish point
    // 160/320 * 640 + 100 = 420; 90/180 * 360 + 0 = 180
    expect(spy).toHaveBeenCalledWith(420, 180);
    spy.mockRestore();
  });
  it('walks up to the nearest [id^="btn-"] ancestor', () => {
    const stageEl = fakeStageEl({ left: 0, top: 0, width: 320, height: 180 });
    const target = document.createElement('span');
    const button = document.createElement('button');
    button.id = 'btn-start';
    button.appendChild(target);
    vi.spyOn(document, 'elementFromPoint').mockReturnValue(target);
    expect(hitTestId(10, 10, stageEl)).toBe('btn-start');
  });
  it('also matches [id^="letter-"] for the Name Entry grid', () => {
    const stageEl = fakeStageEl({ left: 0, top: 0, width: 320, height: 180 });
    const cell = document.createElement('div');
    cell.id = 'letter-A';
    vi.spyOn(document, 'elementFromPoint').mockReturnValue(cell);
    expect(hitTestId(10, 10, stageEl)).toBe('letter-A');
  });
  it('returns null when nothing matches either prefix', () => {
    const stageEl = fakeStageEl({ left: 0, top: 0, width: 320, height: 180 });
    const div = document.createElement('div');
    div.id = 'not-a-button';
    vi.spyOn(document, 'elementFromPoint').mockReturnValue(div);
    expect(hitTestId(10, 10, stageEl)).toBeNull();
  });
});
