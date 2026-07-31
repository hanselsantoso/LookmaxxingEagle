import { useState } from "react"

const ERAS = [
  {
    id: 1,
    name: "STONE AGE",
    start: "0 M",
    blurb: "FIRE, BONES AND BAD FORM. WHERE EVERY LEGEND STARTS.",
    swatches: ["#8a5a34", "#c98a3d", "#8f8a80", "#3a3630", "#e8503a"],
    ground: "#2a201a",
  },
  {
    id: 2,
    name: "BRONZE & GOLD",
    start: "120 M",
    blurb: "MARBLE TEMPLES AND GILDED GATES. LOOK RICH, FLAP RICHER.",
    swatches: ["#b87333", "#f2b33d", "#f2ede4", "#2f6f9e", "#3d8f6a"],
    ground: "#1b2733",
  },
  {
    id: 3,
    name: "STEAMPUNK",
    start: "260 M",
    blurb: "COPPER PIPES, HISSING VALVES AND SOOT. MIND THE GEARS.",
    swatches: ["#b87333", "#c9a13d", "#1f3a2e", "#4a4640", "#a23b2b"],
    ground: "#1c1a16",
  },
  {
    id: 4,
    name: "SMART INDUSTRY",
    start: "420 M",
    blurb: "SPOTLESS FACTORY FLOORS AND CYAN LASERS. STAY IN LANE.",
    swatches: ["#f2ede4", "#3de0d5", "#8f8a80", "#f2b33d", "#14121c"],
    ground: "#161a20",
  },
  {
    id: 5,
    name: "THE FUTURE",
    start: "600 M",
    blurb: "NEON VOID. ONLY THE GOATED MAKE IT THIS DEEP.",
    swatches: ["#9b4dff", "#3de0d5", "#f45cb4", "#050308", "#f2ede4"],
    ground: "#0a0512",
  },
]

export default function Eras() {
  const [active, setActive] = useState(0)
  const era = ERAS[active]

  return (
    <section id="eras" className="border-b-2 border-[var(--panel-edge)] py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="font-[family-name:var(--font-display)] text-[18px] uppercase text-[var(--paper)] sm:text-[22px]">
          FIVE <span className="text-[var(--accent-2)]">ERAS</span>
        </h2>
        <p className="mt-3 text-[20px] text-[var(--muted)]">
          FLY FAR ENOUGH AND THE WORLD REBOOTS. TAP AN ERA TO PREVIEW.
        </p>

        {/* Tabs — flex, aligned */}
        <div className="mt-8 flex flex-wrap gap-3">
          {ERAS.map((e, i) => (
            <button
              key={e.id}
              onClick={() => setActive(i)}
              aria-pressed={i === active}
              className={`pixel-btn border-2 px-4 py-3 font-[family-name:var(--font-display)] text-[9px] uppercase ${
                i === active
                  ? "bg-[var(--accent)] text-[var(--ink)] border-[var(--paper)]"
                  : "bg-[var(--panel)] text-[var(--paper)] border-[var(--panel-edge)] hover:border-[var(--accent)]"
              }`}
            >
              {String(e.id).padStart(2, "0")}
            </button>
          ))}
        </div>

        {/* Preview panel — recolors by era */}
        <div
          className="pixel-box mt-8 grid gap-8 p-8 lg:grid-cols-[1.4fr_1fr]"
          style={{ backgroundColor: era.ground, borderColor: era.swatches[1] }}
        >
          <div>
            <div className="font-[family-name:var(--font-display)] text-[10px] uppercase text-[var(--muted)]">
              ERA {String(era.id).padStart(2, "0")} · STARTS AT {era.start}
            </div>
            <h3
              className="mt-4 font-[family-name:var(--font-display)] text-[20px] uppercase leading-relaxed sm:text-[26px]"
              style={{ color: era.swatches[1] }}
            >
              {era.name}
            </h3>
            <p className="mt-4 max-w-md text-[21px] leading-tight text-[var(--paper)]">
              {era.blurb}
            </p>
          </div>

          <div className="flex flex-col justify-center gap-3">
            <span className="font-[family-name:var(--font-display)] text-[8px] uppercase text-[var(--muted)]">
              PALETTE
            </span>
            <div className="flex gap-2">
              {era.swatches.map((c) => (
                <div
                  key={c}
                  className="h-14 flex-1 border-2 border-[var(--ink)]"
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
