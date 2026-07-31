# CURL OR COOKED — Promo Marketing Website

## Context
The uploaded `guideline-*` docs and images define a retro pixel-art arcade/kiosk game:
the player is **NUGGET**, a pixel eagle whose wings flap when you do a real bicep curl,
flying through five tech eras while **THE GOAT** (a smug pixel goat) roasts you. Distance
is the score. The guidelines themselves target the *actual kiosk app* (fixed 320×180 stage,
no Tailwind, no responsive layout) — but the user explicitly wants a **responsive marketing
website** inspired by that game. So we treat the game's palette, lore, copy, and pixel
aesthetic as *art direction*, and build a normal responsive promo site on the project's
existing Vite + React + Tailwind v4 stack (the kiosk's "no Tailwind" rule does NOT apply here).

Outcome: a bold, arcade-flavored landing page that sells the game — impactful hero,
horizontal flex top nav, and genuinely interactive sections.

## Stance & aesthetic
- **Retro pixel-art arcade**, committed fully: hard edges (`border-radius: 0`), solid fills,
  1–2px palette-color borders, chunky pixel buttons with a 1px hard offset shadow, subtle CRT
  scanline overlay, `image-rendering: pixelated` on all pixel imagery. This honors the brief's
  named aesthetic over the generic theme suggestions.
- **Palette** (from guideline-01, defined as CSS vars on `:root` in `src/index.css`):
  `--ink #14121C`, `--paper #F2EDE4`, `--panel #241F33`, `--panel-edge #4A4166`,
  `--accent #3DE0D5` (teal), `--accent-2 #F45CB4` (magenta), `--warn #F2B33D`,
  `--danger #E8503A`, `--muted #7D7391`. Page ground = dark (`--ink`/`--panel`), neon accents.
- **Fonts** (Google Fonts, `@import` at very top of `src/index.css`):
  - Display/headings: **Press Start 2P** (bitmap arcade).
  - Body/UI: **VT323** (readable pixel/terminal face for longer copy — Press Start 2P is
    unreadable at length).
  - All headline/label copy UPPERCASE, matching the game.

## Layout & sections (in `src/App.tsx`, split into components under `src/components/`)
1. **Top nav** — sticky, horizontal flexbox row: pixel wordmark left; centered/left links
   `GAME · ERAS · HOW TO PLAY · CHARACTERS · SCORES` with `flex` + `gap`, aligned items;
   a right-aligned neon **PLAY** pixel button. Collapses to a compact menu under ~1000px.
2. **Hero** — oversized `CURL OR COOKED` title, tagline ("FLAP LIKE HELL. CURL OR GET
   COOKED."), two CTAs (PLAY / WATCH TRAILER), and a blinking `RAISE YOUR HAND TO START`
   line. Right side: an animated pixel NUGGET eagle over an arcade-cabinet framing. A
   `BEST TODAY — 412 M` scoreboard chip. CRT scanline overlay.
3. **How to play** — 3 stepped cards: `STAND ON THE MARK → GRAB THE BARBELL → CURL TO FLAP`
   (from copy inventory), with pixel step numbers.
4. **Five Eras (interactive)** — tab/selector for the 5 eras (STONE AGE, BRONZE & GOLD,
   STEAMPUNK, SMART INDUSTRY, THE FUTURE) from the artwork inventory. Selecting an era
   recolors a preview panel using that era's palette direction and shows its start distance.
   Driven by `useState`.
5. **Characters** — NUGGET (the eagle) and THE GOAT panels with pixel portraits and
   flavor copy; hover-reveal detail.
6. **Leaderboard** — arcade `TODAY'S TOP 10` high-score board using the real rank titles by
   distance (`NPC · MID · LOWKEY COOKING · BIG W · GOATED · CERTIFIED SIGMA`), one row
   highlighted. Realistic 3-letter arcade initials + meters.
7. **Footer** — wordmark, era ticker/marquee, small print.

## Interactivity (real React state + handlers)
- Era selector tabs recolor the preview (`useState`).
- Animated pixel eagle wing-flap using CSS `steps()` keyframes (matches the game's stepped-motion rule).
- Blinking CTA / marquee via CSS `steps()` animation.
- Pixel-button hover states (fill + border swap), focus-visible rings for a11y.
- A small "CURL COUNTER" hero widget: a button that increments a rep count and flaps the
  eagle, as a playful nod to the curl mechanic (`useState`).

## Imagery
- The 4 uploaded images live in `src/imports/` (arcade poster, GAME OVER coffee, screaming
  cat = THE GOAT stand-in, buff doge = NUGGET stand-in). Reuse these as pixel art where they
  fit (characters/hero), with `image-rendering: pixelated`. Supplement with CSS-drawn pixel
  motifs rather than photographic Unsplash imagery (keeps the pixel aesthetic pure).

## Files
- `src/index.css` — Google Font `@import`s (top), `:root` palette + font tokens, global
  pixel base (uppercase display, scanline utility, pixelated images), `steps()` keyframes.
  Keep `@import 'tailwindcss';` after the font imports.
- `src/App.tsx` — page composition + section order.
- `src/components/TopNav.tsx`, `Hero.tsx`, `HowToPlay.tsx`, `Eras.tsx`, `Characters.tsx`,
  `Leaderboard.tsx`, `Footer.tsx`, and a shared `PixelButton.tsx`.
- Use Tailwind utilities in JSX with arbitrary values pulling the CSS vars
  (e.g. `bg-[var(--panel)]`, `border-[var(--accent)]`).

## Responsive behavior
- Breakpoint around ~1000px (Tailwind `lg`): hero goes single-column, nav collapses,
  multi-column grids (eras/characters/leaderboard) stack. Fluid but pixel-styled.

## Verification
- Dev server is already running on `$PORT`; changes hot-reload.
- Visually confirm: nav links flex-aligned; hero readable; era selector recolors on click;
  eagle flap animates in stepped frames; leaderboard renders; layout reflows cleanly below
  ~1000px. No build/typecheck needed for this scope unless an error surfaces.
