import { useState } from "react"
import PixelEagle from "./PixelEagle"

type ObstacleType = "mountain" | "column" | "pipe" | "factory" | "tower"

interface StageEra {
  id: number
  name: string
  type: ObstacleType
  sky: string
  skyLow: string
  ground: string
  base: string
  detail: string
  cap: string
}

const STAGE_ERAS: StageEra[] = [
  { id: 1, name: "STONE AGE", type: "mountain", sky: "#3a2a1e", skyLow: "#1c130d", ground: "#2a201a", base: "#6f6a60", detail: "#3a3630", cap: "#c98a3d" },
  { id: 2, name: "BRONZE & GOLD", type: "column", sky: "#2f6f9e", skyLow: "#1b2733", ground: "#16202b", base: "#f2ede4", detail: "#b87333", cap: "#f2b33d" },
  { id: 3, name: "STEAMPUNK", type: "pipe", sky: "#2a2420", skyLow: "#161310", ground: "#1c1a16", base: "#b87333", detail: "#4a4640", cap: "#c9a13d" },
  { id: 4, name: "SMART INDUSTRY", type: "factory", sky: "#20262e", skyLow: "#12161c", ground: "#161a20", base: "#d8d3c8", detail: "#3de0d5", cap: "#f2b33d" },
  { id: 5, name: "THE FUTURE", type: "tower", sky: "#0a0512", skyLow: "#050308", ground: "#050308", base: "#1a0f2e", detail: "#3de0d5", cap: "#f45cb4" },
]

// Obstacle rhythm — top/bottom pillar heights (%) leaving a gap in the corridor.
const RHYTHM = [
  { top: 22, bottom: 40 },
  { top: 40, bottom: 24 },
  { top: 16, bottom: 46 },
  { top: 34, bottom: 28 },
]

export default function GameStage() {
  const [eraIdx, setEraIdx] = useState(0)
  const [cook, setCook] = useState(false)
  const era = STAGE_ERAS[eraIdx]

  return (
    <section id="stage" className="border-b-2 border-[var(--panel-edge)] py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="font-[family-name:var(--font-display)] text-[18px] uppercase text-[var(--paper)] sm:text-[22px]">
          THE <span className="text-[var(--accent)]">STAGE</span>
        </h2>
        <p className="mt-3 text-[20px] text-[var(--muted)]">
          320 × 180 PIXELS. FLAP THROUGH EVERY ERA&apos;S OBSTACLES.
        </p>

        {/* Era selector */}
        <div className="mt-8 flex flex-wrap gap-3">
          {STAGE_ERAS.map((e, i) => (
            <button
              key={e.id}
              onClick={() => setEraIdx(i)}
              aria-pressed={i === eraIdx}
              className={`pixel-btn border-2 px-4 py-3 font-[family-name:var(--font-display)] text-[9px] uppercase ${
                i === eraIdx
                  ? "bg-[var(--accent)] text-[var(--ink)] border-[var(--paper)]"
                  : "bg-[var(--panel)] text-[var(--paper)] border-[var(--panel-edge)] hover:border-[var(--accent)]"
              }`}
            >
              {String(e.id).padStart(2, "0")} {e.name}
            </button>
          ))}
        </div>

        {/* Game screen */}
        <div
          className="pixel-box relative mt-8 w-full overflow-hidden bg-[var(--ink)]"
          style={{ aspectRatio: "16 / 9", borderColor: "var(--accent)" }}
        >
          <div className="absolute inset-0" style={{ backgroundColor: era.sky }} />
          <div className="absolute inset-x-0 bottom-0 h-1/4" style={{ backgroundColor: era.skyLow }} />
          <div className="absolute inset-x-0 bottom-0 h-[10%]" style={{ backgroundColor: era.ground }} />

          {/* Quiet flight corridor */}
          <div className="absolute inset-x-0 top-1/3 bottom-1/3 border-y-2 border-dashed border-[var(--panel-edge)]/40" />

          {/* Scrolling obstacles */}
          <div className="marquee-track absolute inset-y-0 left-0 items-stretch">
            <ObstacleGroup era={era} />
            <ObstacleGroup era={era} />
          </div>

          {/* NUGGET */}
          <div className="flap absolute left-[12%] top-1/2 z-20 h-[28%] -translate-y-1/2">
            <PixelEagle />
          </div>

          {/* Gesture hand-cursor + dwell ring */}
          <div className="absolute right-[24%] top-[24%] z-30">
            <div className="relative h-5 w-5">
              <div className="absolute inset-0 border-2 border-[var(--panel-edge)]" />
              <div className="dwell-ring absolute inset-0 border-2 border-[var(--accent)]" />
              <div className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 bg-[var(--accent-2)]" />
            </div>
          </div>

          {/* HUD */}
          <div className="absolute left-3 top-3 z-30">
            <div className="font-[family-name:var(--font-display)] text-[14px] uppercase text-[var(--paper)] sm:text-[21px]">
              {123 + era.id * 40} M
            </div>
            <div className="mt-1 font-[family-name:var(--font-display)] text-[8px] uppercase text-[var(--muted)]">
              ERA {String(era.id).padStart(2, "0")} · {era.name}
            </div>
          </div>

          {cook && (
            <div className="blink absolute left-1/2 top-3 z-30 -translate-x-1/2 border-2 border-[var(--paper)] bg-[var(--danger)] px-2 py-1 font-[family-name:var(--font-display)] text-[8px] uppercase text-[var(--paper)] sm:text-[10px]">
              COOK MODE
            </div>
          )}

          <div className="absolute bottom-3 right-3 z-30 max-w-[45%] border-2 border-[var(--accent-2)] bg-[var(--panel)] px-2 py-1 text-[15px] uppercase leading-tight text-[var(--paper)] sm:text-[18px]">
            &ldquo;THAT ALL YOU GOT?&rdquo; — THE GOAT
          </div>

          <div className="scanlines pointer-events-none absolute inset-0 z-40" />
        </div>

        {/* Controls */}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            onClick={() => setCook((v) => !v)}
            aria-pressed={cook}
            className={`pixel-btn border-2 px-4 py-3 font-[family-name:var(--font-display)] text-[9px] uppercase ${
              cook
                ? "bg-[var(--danger)] text-[var(--paper)] border-[var(--paper)]"
                : "bg-[var(--panel)] text-[var(--paper)] border-[var(--panel-edge)] hover:border-[var(--danger)]"
            }`}
          >
            {cook ? "COOK MODE: ON" : "TRIGGER COOK MODE"}
          </button>
          <span className="text-[18px] uppercase text-[var(--muted)]">
            EACH ERA REBUILDS THE WORLD — SAME CONTROLS, NEW HAZARDS.
          </span>
        </div>
      </div>
    </section>
  )
}

/* One repeating group of four obstacle columns. */
function ObstacleGroup({ era }: { era: StageEra }) {
  return (
    <div className="flex h-full" style={{ width: "50vw" }}>
      {RHYTHM.map((r, i) => (
        <div key={i} className="relative flex-1">
          <Structure era={era} orient="top" pct={r.top} />
          <Structure era={era} orient="bottom" pct={r.bottom} />
        </div>
      ))}
    </div>
  )
}

function Structure({
  era,
  orient,
  pct,
}: {
  era: StageEra
  orient: "top" | "bottom"
  pct: number
}) {
  const anchor = orient === "top" ? "top-0" : "bottom-0"
  return (
    <div
      className={`absolute left-1/2 w-9 -translate-x-1/2 ${anchor}`}
      style={{ height: `${pct}%` }}
    >
      <StructureInner era={era} orient={orient} />
    </div>
  )
}

function StructureInner({ era, orient }: { era: StageEra; orient: "top" | "bottom" }) {
  const { type, base, detail, cap } = era
  const gapEnd = orient === "bottom" ? "top-0" : "bottom-0"
  const farEnd = orient === "bottom" ? "bottom-0" : "top-0"

  if (type === "mountain") {
    const clip =
      orient === "bottom"
        ? "polygon(50% 0, 100% 100%, 0 100%)"
        : "polygon(0 0, 100% 0, 50% 100%)"
    const shade =
      orient === "bottom"
        ? "polygon(50% 0, 100% 100%, 50% 100%)"
        : "polygon(50% 0, 100% 0, 50% 100%)"
    const snow =
      orient === "bottom"
        ? "polygon(50% 0, 66% 26%, 34% 26%)"
        : "polygon(34% 74%, 66% 74%, 50% 100%)"
    return (
      <div className="relative h-full w-full" style={{ background: base, clipPath: clip }}>
        <div className="absolute inset-0" style={{ background: detail, clipPath: shade }} />
        <div className="absolute inset-0" style={{ background: cap, clipPath: snow }} />
      </div>
    )
  }

  if (type === "column") {
    return (
      <div className="relative h-full w-full" style={{ background: base }}>
        {/* Flutes */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `repeating-linear-gradient(90deg, ${base} 0 4px, ${detail} 4px 5px)`,
          }}
        />
        {/* Capital at the gap end, base foot at the far end */}
        <div className={`absolute -left-1 -right-1 h-2 ${gapEnd}`} style={{ background: cap }} />
        <div className={`absolute -left-1 -right-1 h-1 ${farEnd}`} style={{ background: detail }} />
      </div>
    )
  }

  if (type === "pipe") {
    return (
      <div className="relative h-full w-full" style={{ background: base }}>
        {/* Rivet bands */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `repeating-linear-gradient(0deg, ${detail} 0 2px, transparent 2px 9px)`,
          }}
        />
        {/* Flange at gap end */}
        <div className={`absolute -left-1.5 -right-1.5 h-2.5 ${gapEnd}`} style={{ background: cap }} />
        {/* Valve wheel */}
        <div
          className={`absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 border-2 ${
            orient === "bottom" ? "top-3" : "bottom-3"
          }`}
          style={{ borderColor: cap, background: detail }}
        />
      </div>
    )
  }

  if (type === "factory") {
    return (
      <div className="relative h-full w-full overflow-hidden" style={{ background: base }}>
        <Windows lit={detail} off="#8f8a80" />
        {/* Warning stripe band at gap end */}
        <div
          className={`absolute inset-x-0 h-2 ${gapEnd}`}
          style={{
            backgroundImage: `repeating-linear-gradient(45deg, ${cap} 0 4px, #14121c 4px 8px)`,
          }}
        />
      </div>
    )
  }

  // tower (future)
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: base }}>
      <Windows lit={detail} off="#2a1f40" alt={cap} />
      {/* Neon crown + antenna at gap end */}
      <div className={`absolute inset-x-0 h-1 ${gapEnd}`} style={{ background: cap }} />
      <div
        className={`absolute left-1/2 h-2 w-0.5 -translate-x-1/2 ${
          orient === "bottom" ? "-top-2" : "-bottom-2"
        }`}
        style={{ background: cap }}
      />
    </div>
  )
}

/* A grid of lit / unlit windows for factory + tower structures. */
function Windows({ lit, off, alt }: { lit: string; off: string; alt?: string }) {
  const cells = Array.from({ length: 12 })
  return (
    <div className="absolute inset-1 grid grid-cols-2 content-start gap-1">
      {cells.map((_, i) => {
        const on = i % 3 !== 0
        const color = on ? (alt && i % 5 === 0 ? alt : lit) : off
        return <div key={i} className="h-1.5 w-full" style={{ background: color }} />
      })}
    </div>
  )
}
