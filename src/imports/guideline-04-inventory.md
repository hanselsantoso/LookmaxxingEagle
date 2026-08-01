# CURL OR COOKED — Screen & Asset Inventory

> **Where this file goes:** Figma Make → tab **Code** → folder `guidelines` → Upload.
> This is the project's source of truth for what exists and what it is called.

Stage is 320x180. Every id below must match exactly.

---

## The game in one paragraph

The player is **NUGGET**, a pixel eagle. Its wings only flap when the player
does a bicep curl with a real dumbbell — arm bends into a V, one flap. Fly as
far as possible through five technology eras. Distance is the score. A pixel
goat in sunglasses called **THE GOAT** narrates and is never impressed.

---

## Screen flow

```
Attract → Home → ┬ Start → Position Setup → Arm Check → Countdown → Play
                 │                                                    ↓
                 ├ Tutorial → Home                          Game Over → Name Entry → Leaderboard → Home
                 └ Exit → Exit Confirm → Attract
```

Every screen returns to Attract on its own if the player is gone for a few
seconds.

---

## 1 · Attract

Idle loop. Must attract attention from 5 meters. No buttons — the app advances
automatically when a person is detected.

| Element | id | Position | Notes |
| --- | --- | --- | --- |
| Title logo | `attract-logo` | centered, y≈32 | `LOOKSMAXXING EAGLE`, 14px (18 chars at 21px = 378px, wider than the 320px stage — 21px was sized for the old name `CURL OR COOKED`) |
| Demo animation | `attract-demo` | centered, y≈80 | Loop: figure curling, eagle flapping |
| Call to action | `attract-cta` | centered, y≈146 | `RAISE YOUR HAND` / `TO START`, blinks 800ms |
| Best today | `attract-best` | top right | `BEST TODAY 412 M` |

## 2 · Home

| Element | id | Size | Position |
| --- | --- | --- | --- |
| Title | `home-title` | — | centered, y≈24 |
| Start button | `btn-start` | 96 x 24 | centered, y≈70 |
| Tutorial button | `btn-tutorial` | 96 x 24 | centered, y≈102 |
| Exit button | `btn-exit` | 96 x 24 | centered, y≈134 |
| The Goat | `goat-sprite` | 24 x 24 | bottom right |

## 3 · Tutorial

Three steps, auto-advancing every 4 seconds.

| Element | id | Notes |
| --- | --- | --- |
| Step panel | `tut-step` | Demo image plus one line of text |
| Dot indicator | `tut-dots` | 3 dots, active one uses `--accent` |
| Back button | `btn-back` | 64 x 20, bottom left |

Step text: `1. STAND ON THE MARK` → `2. GRAB THE BARBELL` → `3. CURL TO FLAP`

## 4 · Position Setup

| Element | id | Notes |
| --- | --- | --- |
| Guide silhouette | `pos-silhouette` | ~60x110, 2px dashed outline in `--muted`, geometric shapes only |
| Status text | `pos-status` | Four states via `data-state` |
| Lock progress ring | `pos-lock-ring` | Fills over 1.5s when position is correct |
| Back button | `btn-back` | bottom left |

`data-state` values: `far` → `MOVE CLOSER` (`--warn`) · `close` → `MOVE BACK`
(`--warn`) · `arms` → `ARMS NOT VISIBLE` (`--warn`) · `ok` → `HOLD STILL`
(`--accent`)

## 5 · Arm Check

| Element | id | Notes |
| --- | --- | --- |
| Curl demo | `arm-demo` | Looping animation of the curl motion |
| Instruction | `arm-instruction` | `SWING YOUR ARM` |
| Rep counter | `arm-reps` | Three boxes, fill on each valid curl |
| Goat bubble | `goat-bubble` | Appears if the player is idle over 4 seconds |

## 6 · Countdown

| Element | id | Notes |
| --- | --- | --- |
| Number | `countdown-number` | Very large, centered. `3` `2` `1` then `FLY!` |

Each 800ms with `steps(4)`. The era 1 background is already visible so the
transition into Play is seamless.

## 7 · Play HUD

Gameplay is drawn on a canvas underneath. This layer is HUD only.

| Element | id | Position |
| --- | --- | --- |
| Distance | `hud-distance` | top left, `123 M`, 14px |
| Era name | `hud-era` | below distance, 7px, `--muted` |
| Cook Mode badge | `hud-cook` | top center, hidden until active |
| Goat bubble | `hud-goat-bubble` | bottom right |
| Light Mode icon | `hud-light` | top right |

**The HUD must not cover the middle third of the screen** (y 60–120). That is
where gameplay happens.

## 8 · Game Over

| Element | id | Notes |
| --- | --- | --- |
| Title | `over-title` | `COOKED`, 21px, `--danger`, enters with `steps(6)` |
| Distance | `over-distance` | Very large, centered |
| Rank | `over-rank` | `--accent-2` |
| Goat roast | `over-roast` | Text panel, 2 lines maximum |
| Retry | `btn-retry` | 72 x 24 |
| Home | `btn-home` | 72 x 24 |

## 9 · Name Entry

Only shown if the score reaches the top 10. **No keyboard.**

| Element | id | Notes |
| --- | --- | --- |
| Three slots | `name-slot-0`, `name-slot-1`, `name-slot-2` | 20x24 each, active slot blinks |
| Letter grid | `letter-A` … `letter-Z` | 7 columns x 4 rows, each cell 26x20, 4px gap |
| Delete | `btn-del` | 48 x 20 |
| Confirm | `btn-ok` | 48 x 20 |

> Letter cells at 26x20 are **below** the 48x20 minimum. This is a deliberate
> exception — 26 letters do not fit at full size on a 320px stage. Compensate:
> the hovered cell visually enlarges, and dwell time drops to 900ms for this
> screen only. **This is the highest-risk screen. Flag it for early testing
> with real people.**

## 10 · Leaderboard

| Element | id | Notes |
| --- | --- | --- |
| Title | `lb-title` | `TODAY'S TOP 10` |
| Rows | `lb-row-0` … `lb-row-9` | Rank · name · meters · rank title. Row height 12px |
| New entry highlight | `lb-highlight` | Blinks for 3 seconds |
| Your position | `lb-your-rank` | Shown when outside the top 10, e.g. `YOU: #23` |
| Home | `btn-home` | — |

## 11 · Exit Confirm

| Element | id | Size |
| --- | --- | --- |
| Question | `exit-question` | `LEAVE?` |
| Yes | `btn-yes` | 64 x 24 |
| No | `btn-no` | 64 x 24 |

`btn-no` carries the default highlight, so hesitation resolves to staying.

## System · No Camera

| Element | id | Notes |
| --- | --- | --- |
| Message | `sys-message` | `NO CAMERA` / `CALL STAFF`, `--danger` |

---

## Copy inventory

All screen text, uppercase.

| Context | Text |
| --- | --- |
| Attract | `RAISE YOUR HAND` / `TO START` |
| Home | `START` · `TUTORIAL` · `EXIT` |
| Position, too far | `MOVE CLOSER` |
| Position, too close | `MOVE BACK` |
| Position, arms hidden | `ARMS NOT VISIBLE` |
| Position, correct | `HOLD STILL` |
| Arm Check | `SWING YOUR ARM` / `3 REPS TO START` |
| Countdown | `3` `2` `1` `FLY!` |
| Cook Mode | `COOK MODE` |
| Game over | `COOKED` |
| Name entry | `PICK 3 LETTERS` |
| Leaderboard | `TODAY'S TOP 10` |
| Exit | `LEAVE?` · `YES` · `NO` |
| Camera failure | `NO CAMERA` / `CALL STAFF` |

Rank titles by distance: `NPC` (0–49m) · `MID` (50–149m) ·
`LOWKEY COOKING` (150–299m) · `BIG W` (300–499m) · `GOATED` (500–799m) ·
`CERTIFIED SIGMA` (800m+)

---

## Artwork inventory

Drawn in a Figma **design file**, not in Make. Exported as PNG.

### Nugget — 32x32 canvas, anchor at centre, hitbox 10x8

| Animation | Frames | ms/frame | Loop |
| --- | --- | --- | --- |
| `idle` | 2 | 400 | yes |
| `glide` | 2 | 500 | yes |
| `flap` | 4 | 60 | no |
| `fall` | 2 | 200 | yes |
| `cooked` | 4 | 120 | no |

`flap` is the most important animation in the game. It must read clearly in
240ms — if the player cannot see the wings move, they will not believe the
system is reading their body.

### The Goat — 32x32 canvas

`idle` 2 frames 600ms · `talk` 4 frames 150ms · `smug` 2 frames 400ms

### Accessories — 32x32 canvas, same anchor as Nugget

`sweatband` (era 1, 2f) · `shades` (era 2, 1f) · `goggles` (era 3, 2f) ·
`visor` (era 4, 2f) · `aura` (era 5, 4f)

### Eras — background 320x180 x3 layers, gates 24px wide

| Era | Name | Starts at | Palette direction |
| --- | --- | --- | --- |
| 1 | STONE AGE | 0 m | Earth brown, ochre, stone grey, charcoal, fire orange |
| 2 | BRONZE & GOLD | 120 m | Bronze, gold, cream marble, sea blue, patina green |
| 3 | STEAMPUNK | 260 m | Copper, brass, dark green, smoke grey, brick red |
| 4 | SMART INDUSTRY | 420 m | Factory white, cyan, steel grey, warning yellow, black |
| 5 | THE FUTURE | 600 m | Neon purple, bright cyan, magenta, deep black, white |

Gate pieces per era: `shaft` 24x16 (tiles vertically), `cap_top` 24x12,
`cap_bottom` 24x12.

### Effects

`flap_dust` 16x16 5f · `gate_pass` 24x24 4f · `era_burst` 64x64 8f ·
`cooked_poof` 32x32 6f · `cook_mode_flame` 320x24 4f ·
`dwell_ring` 20x20 12f · `cursor` 11x11 2f

---

## Two rules that override any artistic decision

1. **Gate contrast against the background must be at least 4.5:1.** A busy
   beautiful background that competes with the obstacles makes players die
   because they could not see, not because they could not react. They will
   blame the game, and they will be right.

2. **The middle third of every background (y 60–120) stays visually quiet.**
   That is the flight corridor.
