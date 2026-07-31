const TICKER = "STONE AGE ✦ BRONZE & GOLD ✦ STEAMPUNK ✦ SMART INDUSTRY ✦ THE FUTURE ✦ "

export default function Footer() {
  return (
    <footer>
      {/* Marquee ticker */}
      <div className="overflow-hidden border-b-2 border-[var(--panel-edge)] bg-[var(--panel)] py-3">
        <div className="marquee-track font-[family-name:var(--font-display)] text-[10px] uppercase text-[var(--accent)]">
          <span>{TICKER.repeat(4)}</span>
          <span>{TICKER.repeat(4)}</span>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-10 sm:flex-row">
        <span className="font-[family-name:var(--font-display)] text-[11px] uppercase text-[var(--paper)]">
          LOOKSMAXXING <span className="text-[var(--accent-2)]">EAGLE</span>
        </span>
        <span className="text-[18px] uppercase text-[var(--muted)]">
          © 2026 — INSERT COIN. GET SWOLE OR GET COOKED.
        </span>
      </div>
    </footer>
  )
}
