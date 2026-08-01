import { useState } from "react"
import PixelButton from "./PixelButton"
import mascot from "../imports/image-3.png"

export default function Hero() {
  const [reps, setReps] = useState(0)
  const flapping = reps > 0

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b-2 border-[var(--panel-edge)]"
    >
      <div className="scanlines pointer-events-none absolute inset-0 z-10" />

      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2 lg:py-24">
        {/* Copy column */}
        <div className="relative z-20">
          <div className="mb-5 inline-flex items-center gap-2 border-2 border-[var(--panel-edge)] bg-[var(--panel)] px-3 py-2 font-[family-name:var(--font-display)] text-[9px] uppercase text-[var(--accent)]">
            <span className="h-2 w-2 bg-[var(--accent-2)]" />
            BEST TODAY — 412 M
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-[28px] uppercase leading-[1.35] text-[var(--paper)] sm:text-[36px] lg:text-[44px]">
            LOOKS
            <br />
            <span className="text-[var(--accent)]">MAXXING</span>
            <br />
            <span className="text-[var(--accent-2)]">EAGLE</span>
          </h1>

          <p className="mt-6 max-w-md text-[22px] leading-tight text-[var(--paper)]">
            CURL A REAL DUMBBELL TO FLAP. FLY THE PIXEL EAGLE THROUGH FIVE
            TECH ERAS. GET SWOLE OR GET COOKED.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <PixelButton id="marketing-hero-play" variant="accent">PLAY FREE</PixelButton>
            <PixelButton id="marketing-hero-trailer" variant="ghost">WATCH TRAILER</PixelButton>
          </div>

          <p className="blink mt-6 font-[family-name:var(--font-display)] text-[10px] uppercase text-[var(--warn)]">
            ▸ RAISE YOUR HAND TO START
          </p>
        </div>

        {/* Cabinet / mascot column */}
        <div className="relative z-20 flex justify-center">
          <div className="pixel-box relative w-full max-w-sm bg-[var(--panel)] p-5">
            <div className="mb-3 flex items-center justify-between font-[family-name:var(--font-display)] text-[8px] uppercase text-[var(--muted)]">
              <span>NUGGET.EXE</span>
              <span className="text-[var(--accent)]">ERA 01 — STONE AGE</span>
            </div>

            <div className="relative grid h-64 place-items-center overflow-hidden border-2 border-[var(--panel-edge)] bg-[var(--ink)]">
              <div className="scanlines pointer-events-none absolute inset-0" />
              <img
                src={mascot}
                alt="NUGGET, the buff pixel eagle mascot"
                className={`relative z-10 h-52 w-auto ${flapping ? "flap" : ""}`}
              />
            </div>

            {/* Curl counter widget */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="font-[family-name:var(--font-display)] text-[10px] uppercase text-[var(--paper)]">
                REPS
                <span className="ml-2 text-[var(--accent-2)]">
                  {String(reps).padStart(3, "0")}
                </span>
              </div>
              <PixelButton
                id="marketing-hero-curl"
                size="sm"
                variant="magenta"
                onClick={() => setReps((r) => r + 1)}
              >
                CURL ▲
              </PixelButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
