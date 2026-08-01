// src/vision/presence.ts
//
// Single source of truth for "is a visitor here at all" -- deliberately the WIDE
// definition (any detection, not just comfortably-positioned 'ok'), because it's
// shared by two callers that both need the same answer: main.tsx's Attract -> Home
// gate (a too-far/too-close visitor must still be able to leave Attract and reach
// PositionSetup, the screen that actually coaches distance) and Router.tsx's
// presence-timeout auto-return (a visitor who drifts too-far/too-close mid-screen
// shouldn't get bounced back to Attract just for that, as long as they're detected
// at all). Before this existed, main.tsx and Router.tsx each computed their own
// version and drifted apart -- caught in re-review as a 4-second Attract<->Home
// oscillation for far/close visitors without visible arms.
import type { VisionFrame } from './types';

export function isPresent(frame: Pick<VisionFrame, 'presence' | 'armsVisible'>): boolean {
  return frame.presence !== 'none' || frame.armsVisible;
}
