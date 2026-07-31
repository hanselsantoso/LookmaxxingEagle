# CURL OR COOKED — Stage & Style

> **Where this file goes:** Figma Make → tab **Code** → folder `guidelines` → Upload.
> Files named `guideline-*` go there. Files named `skill-*` go in the prompt box → **Skills** → Add skill.

These rules apply to every screen and component in this project. They are not
stylistic preferences — breaking any of them produces output that cannot ship,
because the app renders on a fixed pixel grid.

---

## The stage

The root container is exactly **320px wide and 180px tall**. Always. This is a
kiosk app on a fixed display, not a responsive web app.

- Position everything with `position: absolute` and integer pixel coordinates.
- All sizes, positions, spacing, and gaps are whole numbers in `px`.
- Never use `rem`, `em`, `%`, `vw`, `vh`, `flex-grow`, `min()`, `max()`, `clamp()`.
- Never add media queries or breakpoints.
- Never wrap content in a responsive grid or fluid container.

An outer script sets `transform: scale(N)` on the stage where N is an integer.
Do not handle scaling, centering, or letterboxing.

**Why 320x180:** it is the only 16:9 virtual resolution that scales by a whole
number to both 1920x1080 (6x) and 2560x1440 (8x). The booth display is not yet
confirmed, so this removes an entire class of risk.

---

## Visual rules

There is no case where deviating from these is correct.

| Rule | Detail |
| --- | --- |
| `border-radius: 0` | Everywhere. No rounded corners, ever |
| No blur | No `box-shadow`, `text-shadow`, or `filter` with a blur radius. A 1px hard offset shadow in a solid palette color is allowed |
| No gradients | Solid fills only |
| No partial opacity | Elements are fully opaque or fully hidden. Nothing between 0 and 1 |
| No `backdrop-filter` | No glow, no bloom |
| Borders | Exactly 1px or 2px, `solid`, in a palette color |
| Images | `image-rendering: pixelated` on every `img` and background image |

---

## Palette

Use only these nine. Define them as CSS custom properties on `:root`.

```css
:root {
  --ink:        #14121C;  /* outlines, text on light fills */
  --paper:      #F2EDE4;  /* primary text, active button fill */
  --panel:      #241F33;  /* panel background */
  --panel-edge: #4A4166;  /* panel border */
  --accent:     #3DE0D5;  /* highlight, dwell ring, focus */
  --accent-2:   #F45CB4;  /* secondary accent, score highlight */
  --warn:       #F2B33D;  /* position warnings */
  --danger:     #E8503A;  /* game over, errors */
  --muted:      #7D7391;  /* disabled text */
}
```

Do not introduce a tenth color. If a design seems to need one, it needs a
different arrangement of the existing nine instead.

The interface palette stays **identical across all five game eras**. Only the
gameplay artwork changes color. Players should never have to relearn where
things are.

---

## Typography

- One bitmap font: `font-family: "CoCPixel"`, loaded locally via `@font-face`.
- `-webkit-font-smoothing: none;` and `font-smooth: never;`
- **Only three sizes: `7px`, `14px`, `21px`.** These are 1x, 2x, 3x of the
  bitmap grid. Any other size renders between pixels and looks broken.
- `letter-spacing` and `line-height` in whole px only.
- All interface copy is UPPERCASE.

Body text never smaller than 7px, and 7px is only for secondary labels. The
screen is read from 4 meters away.

---

## Motion

- Animations **step** between frames, never interpolate.
  Use `animation-timing-function: steps(N)`.
  Never `ease`, `linear`, `ease-in-out`, or `cubic-bezier`.
- Durations are multiples of 100ms.
- `transform: scale()` with integer values only.
- No `transition: all`.

Smooth interpolation is the single fastest way to make pixel art look cheap.
A 4-frame stepped animation reads as deliberate; a 300ms ease reads as a
web page pretending to be a game.

---

## Self-check before returning output

- Any fluid unit anywhere? → fix
- Any `border-radius`, blur, or gradient? → fix
- Any font size other than 7 / 14 / 21? → fix
- Any animation not using `steps()`? → fix
- Any color outside the nine tokens? → fix
- Any coordinate or size with a decimal? → fix
