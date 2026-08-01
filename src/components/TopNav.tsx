import { useState } from "react"
import PixelButton from "./PixelButton"

const LINKS = [
  { label: "GAME", href: "#game" },
  { label: "STAGE", href: "#stage" },
  { label: "ERAS", href: "#eras" },
  { label: "HOW TO PLAY", href: "#how" },
  { label: "CHARACTERS", href: "#cast" },
  { label: "SCORES", href: "#scores" },
]

export default function TopNav() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b-2 border-[var(--panel-edge)] bg-[var(--ink)]/95 backdrop-blur-0">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        {/* Wordmark */}
        <a
          href="#top"
          className="flex items-center gap-2 font-[family-name:var(--font-display)] text-[12px] uppercase leading-none text-[var(--accent)]"
        >
          <span className="grid h-7 w-7 place-items-center border-2 border-[var(--accent-2)] bg-[var(--panel)] text-[var(--accent-2)]">
            LE
          </span>
          <span className="hidden sm:inline">LOOKSMAXXING</span>
          <span className="text-[var(--accent-2)]">EAGLE</span>
        </a>

        {/* Desktop links — flex row, aligned items */}
        <ul className="hidden items-center gap-6 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="font-[family-name:var(--font-display)] text-[10px] uppercase tracking-wide text-[var(--paper)] transition-colors hover:text-[var(--accent)]"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden lg:block">
          <PixelButton id="marketing-nav-play-desktop" size="sm" variant="magenta">
            PLAY NOW
          </PixelButton>
        </div>

        {/* Mobile toggle */}
        <button
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
          className="pixel-btn border-[var(--panel-edge)] bg-[var(--panel)] px-3 py-2 font-[family-name:var(--font-display)] text-[10px] text-[var(--accent)] lg:hidden"
        >
          {open ? "X" : "MENU"}
        </button>
      </nav>

      {open && (
        <ul className="flex flex-col gap-1 border-t-2 border-[var(--panel-edge)] bg-[var(--panel)] px-4 py-3 lg:hidden">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={() => setOpen(false)}
                className="block py-2 font-[family-name:var(--font-display)] text-[10px] uppercase text-[var(--paper)] hover:text-[var(--accent)]"
              >
                {l.label}
              </a>
            </li>
          ))}
          <li className="pt-2">
            <PixelButton id="marketing-nav-play-mobile" size="sm" variant="magenta" className="w-full">
              PLAY NOW
            </PixelButton>
          </li>
        </ul>
      )}
    </header>
  )
}
