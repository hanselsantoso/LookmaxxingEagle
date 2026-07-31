# CURL OR COOKED — Gesture Interaction

> **Where this file goes:** Figma Make → tab **Code** → folder `guidelines` → Upload.

This app has **no mouse, no keyboard, and no touchscreen** for the visitor.
A camera tracks the player's hand. Raising a hand shows a cursor; holding it
still over a target for 1.2 seconds selects it.

Three assumptions baked into normal web UI are false here. Each one produces a
screen that looks correct and does not work.

---

## False assumption 1 — `:hover` fires

It does not. There is no pointer device, so the CSS `:hover` pseudo-class never
triggers. The screen renders perfectly, the cursor visibly moves over a button,
and nothing lights up. This is the single most common failure in this project.

Instead: expose `data-hover="true|false"` on every interactive element and style
with the attribute selector. External tracking code sets it.

```css
/* WRONG — will never fire */
.btn:hover { background: var(--accent); }

/* RIGHT */
.btn[data-hover="true"] {
  background: var(--accent);
  color: var(--ink);
  border-color: var(--paper);
}
```

---

## False assumption 2 — clicks are instant

They are not. Selection happens by **dwell**: the cursor rests on a target while
a progress ring fills over 1200ms.

Consequences for the design:

- Every target needs visual room around it for a 20x20 progress ring.
- Progress must be visible. Without it, people assume the system is broken and
  walk away after half a second.
- The cursor must stay within 8px for the full 1200ms. Any larger movement
  resets the fill.

---

## False assumption 3 — pointing is precise

It is not. A hand tracked from 2 meters carries several pixels of jitter even
after filtering. Targets sized for a mouse are unusable.

| Rule | Minimum on the 320x180 stage |
| --- | --- |
| Interactive element size | **48 x 20 px** |
| Gap between interactive elements | **12 px** |
| Distance from any stage edge | **6 px** |
| Hover contrast change | Fill **and** border both change |

Never place interactive elements in the stage corners. The cursor is mapped
from a reach box around the player's shoulders, and corners are both the
hardest region to reach and the first place tracking degrades.

---

## Screen-level rules

- **Three options maximum per screen.** A dwell cursor makes long lists
  painful, and a queue forms behind a hesitating visitor.
- **No text input fields.** When a value is needed, use a grid of large
  selectable cells. Never a keyboard.
- **No scrolling.** Everything fits one screen.
- **No nested menus.** Depth costs a dwell per level. Two levels maximum.
- **Every screen has a way out** that is reachable without precision.
- **Automatic timeout on every screen.** When the person leaves, the app
  returns to attract state by itself. Nobody presses a back button on the way
  out.
- **State must be visible.** Show the cursor, show dwell progress, show which
  element is targeted. Invisible state reads as a broken system.
- **Destructive confirmations default to safe.** Highlight the cancel option,
  so hesitation resolves to "no".

---

## Contrast and legibility

Screens are read from 4 meters, often at an angle, under uncontrolled
exhibition lighting.

- Aim past **7:1** contrast, not the usual web minimum of 4.5:1.
- Never encode meaning in color alone. A warning changes its text as well as
  its color.
- Hover states are an obvious swap, never a subtle tint.

---

## Self-check before returning output

- Any `:hover` in the CSS? → replace with `[data-hover="true"]`
- Any button smaller than 48x20? → enlarge
- Any two interactive elements closer than 12px? → space them
- Anything within 6px of the stage edge? → move it in
- Any text input, scroll region, or menu deeper than two levels? → redesign
- Is there a visible way to leave the screen? → add one
