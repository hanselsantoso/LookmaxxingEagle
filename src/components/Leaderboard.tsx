import PixelButton from "./PixelButton"

const ROWS = [
  { rank: 1, name: "AXL", m: 842, title: "CERTIFIED SIGMA", you: false },
  { rank: 2, name: "MEW", m: 731, title: "GOATED", you: false },
  { rank: 3, name: "ZZZ", m: 668, title: "GOATED", you: false },
  { rank: 4, name: "BRO", m: 512, title: "GOATED", you: false },
  { rank: 5, name: "YOU", m: 466, title: "BIG W", you: true },
  { rank: 6, name: "KAI", m: 388, title: "BIG W", you: false },
  { rank: 7, name: "FOX", m: 301, title: "BIG W", you: false },
  { rank: 8, name: "TVX", m: 244, title: "LOWKEY COOKING", you: false },
  { rank: 9, name: "OMG", m: 173, title: "LOWKEY COOKING", you: false },
  { rank: 10, name: "LOL", m: 91, title: "MID", you: false },
]

export default function Leaderboard() {
  return (
    <section id="scores" className="border-b-2 border-[var(--panel-edge)] py-16 lg:py-24">
      <div className="mx-auto max-w-3xl px-4">
        <h2 className="text-center font-[family-name:var(--font-display)] text-[18px] uppercase text-[var(--accent)] sm:text-[22px]">
          TODAY&apos;S TOP 10
        </h2>

        <div className="pixel-box mt-8 bg-[var(--panel)] p-4">
          <div className="grid grid-cols-[36px_1fr_84px_1fr] gap-2 border-b-2 border-[var(--panel-edge)] pb-2 font-[family-name:var(--font-display)] text-[8px] uppercase text-[var(--muted)]">
            <span>#</span>
            <span>NAME</span>
            <span className="text-right">DIST</span>
            <span className="text-right">RANK</span>
          </div>

          <ul>
            {ROWS.map((r) => (
              <li
                key={r.rank}
                className={`grid grid-cols-[36px_1fr_84px_1fr] items-center gap-2 py-2 text-[20px] uppercase ${
                  r.you ? "blink bg-[var(--ink)] text-[var(--accent-2)]" : "text-[var(--paper)]"
                }`}
              >
                <span className="font-[family-name:var(--font-display)] text-[9px] text-[var(--warn)]">
                  {String(r.rank).padStart(2, "0")}
                </span>
                <span className="tracking-widest">{r.name}</span>
                <span className="text-right">{r.m} M</span>
                <span className="text-right text-[16px] text-[var(--muted)]">
                  {r.title}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex justify-center">
          <PixelButton id="marketing-leaderboard-cta" variant="accent">BEAT THE BOARD</PixelButton>
        </div>
      </div>
    </section>
  )
}
