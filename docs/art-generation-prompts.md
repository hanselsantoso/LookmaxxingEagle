# LOOKSMAXXING EAGLE — Art Generation Prompt Pack

Prompts for generating the remaining placeholder assets, plus better versions of
the programmer-art currently shipping. Written for image generators (Midjourney,
DALL·E, Stable Diffusion, Nano Banana, Sora Image, etc.).

---

## Read this first — it will save you a wasted afternoon

**Image generators cannot produce exact pixel dimensions or sprite strips.** Ask
for "a 128×32 sheet with 4 frames" and you will get a 1024×1024 painting of four
vaguely similar birds. Every prompt below is therefore written to generate **one
frame at a time, large**, and the downscaling is done afterwards by a script that
already exists in this repo.

The working loop is:

1. Generate each frame separately at whatever size the tool gives you (1024² is fine).
2. Save them as `nugget-flap-1.png`, `nugget-flap-2.png`, … in a scratch folder.
3. Run the packer (below) — it downscales with **nearest-neighbour**, knocks out
   the background, and assembles the horizontal strip the game expects.
4. Drop the result into `public/sprites/` and update `public/assets.json`.
5. `pnpm run test` — the asset tests fail loudly if a manifest entry names a file
   that is not on disk.

### The packer

Two scripts already in the repo do the mechanical part:

```bash
node scripts/generate-sprites.mjs     # regenerates the current programmer-art
```

For generated frames, use this (adjust the glob and the target frame size):

```bash
python3 -c "
from PIL import Image
import glob, sys
frames = sorted(glob.glob('scratch/nugget-flap-*.png'))
W = H = 32                      # target frame size -- see each prompt below
out = Image.new('RGBA', (W*len(frames), H))
for i, f in enumerate(frames):
    im = Image.open(f).convert('RGBA').resize((W, H), Image.NEAREST)
    px = im.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            # knock out near-white/near-magenta backgrounds; alpha stays 0 or 255
            px[x, y] = (0,0,0,0) if (r>235 and g>235 and b>235) else (r,g,b,255)
    out.paste(im, (i*W, 0))
out.save('public/sprites/nugget-flap.png')
print('wrote', out.size)
"
```

---

## The style preamble — paste this before EVERY prompt

> 16-bit pixel art sprite, chunky readable pixels, bold 1px dark outline,
> flat colour fills with no gradients and no anti-aliasing, no blur, no glow,
> no drop shadow, transparent background, single subject centred in frame,
> front-facing side view, high contrast, meme-energy internet humour, 2010s
> arcade cabinet aesthetic.

**Negative prompt** (paste into the negative field, or append "avoid:"):

> photorealistic, 3D render, soft shading, gradient, blur, anti-aliasing, drop
> shadow, glow, bloom, watermark, signature, text, letters, extra limbs,
> cluttered background, realistic fur, painterly.

### The palette

If your tool accepts colour guidance, add: *"limited palette: #14121C near-black,
#F2EDE4 cream, #241F33 dark purple, #4A4166 muted purple, #3DE0D5 cyan,
#F45CB4 pink, #F2B33D gold, #E8503A red-orange, #7D7391 grey-purple."*

The game's own style rules allow only those nine colours. Generators will drift —
that is expected. Anything close is fine; the downscale step flattens it anyway.

---

## 1. The Nugget (the player's bird) — 32×32 per frame

The most important sprite in the game. It is a **buff eagle** — the joke is that
it curls barbells to fly. Keep the body compact: the collision box is only 10×8,
so a bird that fills the frame will feel unfair to play.

Generate all frames of one animation in the **same pose and palette**, changing
only what the frame description says.

| Animation | Frames | Prompt suffix |
| --- | --- | --- |
| `idle` | 2 | *"…a small muscular cartoon eagle standing still, wings folded, cocky smirk, tiny sunglasses optional. Frame 1: wings tucked. Frame 2: wings tucked, chest puffed one pixel higher (breathing)."* |
| `glide` | 2 | *"…a small muscular cartoon eagle gliding, both wings held straight out horizontally, calm confident face. Frame 1: wings level. Frame 2: wings dipped very slightly."* |
| `flap` | 4 | *"…a small muscular cartoon eagle mid-flap, huge bodybuilder arms doubling as wings. Frame 1: wings fully raised above the head. Frame 2: wings at shoulder height. Frame 3: wings level with the body. Frame 4: wings fully swept down below the body."* |
| `fall` | 2 | *"…a small muscular cartoon eagle falling, wings pinned up behind it, panicked wide eyes, beak open. Frame 1: tail straight. Frame 2: tail curled."* |
| `cooked` | 4 | *"…a small cartoon eagle knocked out, X-es for eyes, tongue out, tumbling. Frames 1-4: the same bird rotated progressively, as if tumbling through the air."* |

> **`flap` is the one to get right.** The design doc is blunt about it: the four
> frames play in 240ms, and if the player cannot see the wings move, they will not
> believe the camera is reading their body. Exaggerate the wing travel — top of
> frame to bottom of frame, not a polite flutter.

---

## 2. The Goat (the heckler) — 32×32 per frame

A smug cartoon goat that roasts the player. Sits in a corner; never overlaps
gameplay, so it can carry more detail than the bird.

| Animation | Frames | Prompt suffix |
| --- | --- | --- |
| `idle` | 2 | *"…a smug cartoon goat head and shoulders, tiny sunglasses, gold chain, arms crossed. Frame 1: neutral. Frame 2: one eyebrow raised."* |
| `talk` | 4 | *"…a smug cartoon goat talking, mouth open in mid-roast. Frames 1-4: mouth progressively closed → wide open → half → closed."* |
| `smug` | 2 | *"…a smug cartoon goat smirking with both eyebrows lowered, extremely pleased with itself. Frame 1: smirk. Frame 2: smirk with a single raised hoof (chef's kiss)."* |

---

## 3. Accessories — 32×32, one per era, worn over the bird

These overlay the Nugget on the **same 32×32 canvas and same centre anchor**, so
generate them **positioned as if worn**, not floating in the middle of the frame.
Transparent everywhere else.

| Name | Era | Frames | Prompt suffix |
| --- | --- | --- | --- |
| `sweatband` | 1 — Stone Age | 2 | *"…a chunky terrycloth headband floating in the upper third of an otherwise empty frame, stone-age brown and bone white. Frame 2: shifted one pixel down."* |
| `shades` | 2 — Bronze & Gold | 1 | *"…a pair of thick black deal-with-it pixel sunglasses in the upper third of an otherwise empty frame."* |
| `goggles` | 3 — Steampunk | 2 | *"…brass steampunk aviator goggles with copper rims in the upper third of an otherwise empty frame. Frame 2: lens glint moved one pixel."* |
| `visor` | 4 — Smart Industry | 2 | *"…a sleek cyan holographic visor strip in the upper third of an otherwise empty frame. Frame 2: scanline shifted."* |
| `aura` | 5 — The Future | 4 | *"…a neon purple and magenta energy aura ring, hollow in the centre, filling the frame edges. Frames 1-4: the ring pulsing progressively larger."* |

---

## 4. Effects

Generated the same way, then packed. Sizes differ — check the column.

| Name | Size | Frames | Prompt suffix |
| --- | --- | --- | --- |
| `flap_dust` | 16×16 | 5 | *"…a small puff of cartoon dust/air, white and grey. Frames 1-5: puff expanding then fading to nothing."* |
| `gate_pass` | 24×24 | 4 | *"…a bright cyan sparkle burst. Frames 1-4: four-pointed star expanding and thinning."* |
| `era_burst` | 64×64 | 8 | *"…a celebratory shockwave ring in gold and cyan. Frames 1-8: ring expanding from a dot to the frame edge and thinning as it goes."* |
| `cooked_poof` | 32×32 | 6 | *"…a comic impact cloud with tiny stars. Frames 1-6: cloud puffing outward then dispersing."* |
| `cook_mode_flame` | 320×24 | 4 | *"…a horizontal band of stylised cartoon flames, red and orange, spanning a very wide thin frame. Frames 1-4: flame tips at different heights (looping fire)."* |
| `dwell_ring` | 20×20 | 12 | *"…a hollow cyan progress ring on transparent background. Frames 1-12: the ring filling clockwise from empty to complete, in twelve equal steps."* |
| `cursor` | 11×11 | 2 | *"…a small cyan crosshair / hand-cursor dot. Frame 1: small. Frame 2: one pixel larger (pulse)."* |

> `dwell_ring`'s twelve frames run for exactly 1200ms, matching the dwell time a
> player must hold to select. Generating fewer frames will make the ring lie about
> how long they have left — a test asserts the total equals `CURSOR.dwellMs`.

---

## 5. Era backgrounds — 320×180, three layers each

Wide, not square. Most generators want a square; ask for **16:9** and crop.

**Two rules override anything the generator produces:**

1. **The middle band must stay visually quiet.** In a 320×180 image, that is the
   horizontal strip from y=60 to y=120 — the flight corridor. Busy art there makes
   players die because they could not see the gate, and they will rightly blame
   the game.
2. **Gates must reach 4.5:1 contrast against the background.** Keep backgrounds
   dark and low-saturation; the gates are the bright element.

Generate three layers per era:

- **Layer 0 (far):** *"…a flat dark night-sky background with a few tiny stars near the top, empty and uncluttered across the middle. 16:9."*
- **Layer 1 (mid):** *"…a distant silhouette skyline on a transparent background, occupying only the top quarter and the bottom quarter, completely empty across the middle band. 16:9."*
- **Layer 2 (near):** *"…a thin ground strip along the very bottom edge only, transparent everywhere above it. 16:9."*

| Era | Palette direction to append |
| --- | --- |
| 1 — STONE AGE | *"earth brown, ochre, stone grey, charcoal, fire orange; cave paintings, rough rock"* |
| 2 — BRONZE & GOLD | *"bronze, gold, cream marble, sea blue, patina green; classical columns"* |
| 3 — STEAMPUNK | *"copper, brass, dark green, smoke grey, brick red; pipes and gears"* |
| 4 — SMART INDUSTRY | *"factory white, cyan, steel grey, warning yellow, black; robot arms, clean lines"* |
| 5 — THE FUTURE | *"neon purple, bright cyan, magenta, deep black, white; holograms, floating platforms"* |

---

## 6. Gates (the obstacles) — shaft 24×16, caps 24×12

One set per era. These are the things the player dies on, so **contrast is not a
style choice** — the generator will make them pretty and low-contrast, and you
will have to push them brighter.

- **`shaft`** — *"…a 3:2 vertical pillar segment that tiles seamlessly top and bottom, bright against a dark background, one accent stripe down its length."* Append the era palette.
- **`cap_top`** — *"…the bottom lip of a hanging pillar, a wide bright band across the lower edge."* Append the era palette.
- **`cap_bottom`** — *"…the top lip of a standing pillar, a wide bright band across the upper edge."* Append the era palette.

**Check the contrast before shipping.** `scripts/generate-sprites.mjs` already
computes the WCAG ratio and refuses to write a gate below 4.5:1 — it caught a
brown Stone Age gate at 3.19:1 during development. To check a generated pair:

```bash
node -e '
const lum=h=>{const c=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;
  return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4;});
  return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];};
const ct=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+0.05)/(y+0.05);};
console.log(ct("#c9a227","#1a1420").toFixed(2)+":1");   // gate vs sky
'
```

---

## 7. Meme stingers (optional extras)

The Attract and Game Over screens already show Swole Doge and the screaming cat.
If you want more variety, generate in the same style and drop into `public/memes/`:

- *"…a tiny cartoon eagle flexing enormous biceps, gym bro energy, sunglasses"* → a win stinger
- *"…a cartoon eagle lying flat on the ground with X eyes and a tiny dumbbell on top of it"* → a loss stinger
- *"…a cartoon goat holding a clipboard giving a thumbs down, deadpan"* → a roast stinger

Then extend `src/data/memes.ts` — `memeForMeters()` is where the score picks one.

---

## Wiring finished art in

1. Copy the packed strips into `public/sprites/` (or `public/memes/`).
2. Open `public/assets.json` and replace that entry's `"PLACEHOLDER"` with the filename.
3. `pnpm run test`. The suite checks that every named file exists on disk and that
   frame counts still match the design doc — a strip with the wrong number of
   frames, or a filename pointing at nothing, fails there rather than in the booth.
4. `node scripts/generate-sprites.mjs` regenerates the programmer-art fallbacks;
   **do not run it after dropping in real art**, or it will overwrite the files.

Nothing in the game code needs to change. `GameCanvas` already draws a sprite when
one is present and falls back to a solid rectangle when it is not, and a dimension
guard rejects a strip that is too small for the frame count it claims — so a
mis-packed sheet falls back visibly instead of drawing an invisible bird.
