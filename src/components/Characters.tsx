import eagle from "../imports/image-3.png"
import goat from "../imports/image-2.png"

const CAST = [
  {
    img: eagle,
    alt: "NUGGET the buff pixel eagle",
    name: "NUGGET",
    role: "THE EAGLE",
    color: "var(--accent)",
    bio: "A PIXEL EAGLE ON A LOOKSMAXXING ARC. WINGS ONLY FIRE WHEN YOU CURL. NO CURL, NO FLIGHT.",
  },
  {
    img: goat,
    alt: "THE GOAT, a smug pixel critter in shades",
    name: "THE GOAT",
    role: "THE NARRATOR",
    color: "var(--accent-2)",
    bio: "NEVER IMPRESSED. ALWAYS TALKING. WILL ROAST YOUR DISTANCE, YOUR FORM AND YOUR INITIALS.",
  },
]

export default function Characters() {
  return (
    <section id="cast" className="border-b-2 border-[var(--panel-edge)] py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="font-[family-name:var(--font-display)] text-[18px] uppercase text-[var(--paper)] sm:text-[22px]">
          THE <span className="text-[var(--warn)]">CAST</span>
        </h2>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {CAST.map((c) => (
            <div
              key={c.name}
              className="pixel-box group flex items-center gap-6 bg-[var(--panel)] p-6 transition-colors hover:bg-[var(--ink)]"
              style={{ borderColor: c.color }}
            >
              <div className="relative grid h-28 w-28 shrink-0 place-items-center overflow-hidden border-2 border-[var(--panel-edge)] bg-[var(--ink)]">
                <div className="scanlines pointer-events-none absolute inset-0" />
                <img
                  src={c.img}
                  alt={c.alt}
                  className="relative z-10 h-24 w-auto transition-transform duration-100 group-hover:scale-110"
                />
              </div>
              <div>
                <div
                  className="font-[family-name:var(--font-display)] text-[8px] uppercase"
                  style={{ color: c.color }}
                >
                  {c.role}
                </div>
                <h3 className="mt-2 font-[family-name:var(--font-display)] text-[14px] uppercase text-[var(--paper)]">
                  {c.name}
                </h3>
                <p className="mt-3 text-[19px] leading-tight text-[var(--muted)]">
                  {c.bio}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
