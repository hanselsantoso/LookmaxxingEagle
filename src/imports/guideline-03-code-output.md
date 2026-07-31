# CURL OR COOKED — Code Output Contract

> **Where this file goes:** Figma Make → tab **Code** → folder `guidelines` → Upload.

Everything generated here is handed to a separate engineer who adds camera
tracking, game logic, and storage. These rules exist so that handoff does not
require a rewrite.

---

## Stack constraints

| Rule | Reason |
| --- | --- |
| **Plain React, single CSS file** | The consuming project uses no CSS framework |
| **No Tailwind** | Utility classes carry a visual system that conflicts with a fixed pixel stage |
| **No shadcn/ui, no component library** | They bring rounded corners, shadows, and smooth transitions by default |
| **No CSS-in-JS** | The consuming project uses one plain stylesheet |
| **No external fonts, icons, images, or CDN links** | The booth runs fully offline. Any network request is a failure |

The default output style for this tool is React + Tailwind + shadcn. That
default is the opposite of what this project needs. Assume every generation
will drift toward it and correct explicitly.

---

## Screens are presentational only

Generated screens receive props and render. They own nothing.

- **No event handlers.** No `onClick`, `onMouseEnter`, `onMouseLeave`,
  `onFocus`, `onKeyDown`. External code wires all behavior.
- **No state management.** No `useState`, no context, no store.
- **No routing logic.** A parent decides which screen is visible.
- **No timers.** No `setTimeout`, no `setInterval`. Pure CSS animation only.
- **No data fetching.**
- **No mock or placeholder data.** Empty arrays and empty strings as defaults.

If a screen appears to need one of these, it does not — that behavior belongs
to the consuming application.

---

## The `id` contract

A gesture cursor performs hit-testing by asking the DOM which element sits at
the cursor position, then matching its `id`.

```js
document.elementFromPoint(x, y)?.closest('[id^="btn-"], [id^="letter-"]')
```

Therefore:

1. **Every interactive element carries a stable `id`.**
2. **Ids must match the specification exactly.** A wrong id is a dead control
   with no error message anywhere — the UI looks right, the cursor moves over
   it, and nothing happens.
3. Buttons are prefixed `btn-`. Letter grid cells are prefixed `letter-`.
   Non-interactive elements that need targeting use their own descriptive id.
4. Ids are unique within a screen. When the same button appears on two screens
   (for example `btn-home`), that is fine — only one screen is mounted at a
   time.

The exact id for every element is listed in the screen inventory guideline.

---

## Every interactive element needs

```jsx
<div
  id="btn-start"          // exact id from the inventory
  className="btn"
  data-hover="false"      // external code flips this
>
  START
</div>
```

Nothing else. No handlers, no refs, no ARIA roles that imply mouse or keyboard
interaction.

---

## Expected deliverables

| File | Contents |
| --- | --- |
| `src/screens/*.tsx` | One component per screen |
| `src/components/*.tsx` | Reusable components |
| `src/styles/ui.css` | All CSS, including `:root` color tokens |
| `design-tokens.json` | Colors, spacing, font sizes |

---

## Reusable components to build once

Build these as shared components rather than redrawing them per screen.

| Component | Variants |
| --- | --- |
| `PixelButton` | default, hover, disabled |
| `PixelPanel` | default, danger |
| `PixelText` | 7px, 14px, 21px |
| `ProgressRing` | 12 frames — a sprite, not an SVG circle |
| `StepBox` | empty, filled |
| `GoatBubble` | left, right |
| `LeaderRow` | normal, highlight |
| `EraLabel` | five color variants |

`ProgressRing` must be a 12-frame image sprite rather than a drawn SVG arc.
A drawn arc antialiases and breaks the pixel style.

---

## Self-check before returning output

- Any Tailwind class, shadcn import, or component library? → remove
- Any `onClick` or other event handler? → remove
- Any `useState`, `setTimeout`, or fetch? → remove
- Any external URL, font link, or CDN? → remove
- Does every interactive element have its exact specified `id`? → verify one by one
- Any placeholder data like `name: "PLAYER"` or a fake score list? → replace with empty defaults
