const STEPS = [
  {
    n: "01",
    title: "STAND ON THE MARK",
    body: "STEP INTO THE BOOTH. THE CAMERA FINDS YOUR ARMS. NO CONTROLLER, NO KEYBOARD.",
    color: "var(--accent)",
  },
  {
    n: "02",
    title: "GRAB THE BARBELL",
    body: "PICK UP A REAL DUMBBELL. BEND YOUR ARM INTO A V. THAT IS ONE FLAP.",
    color: "var(--warn)",
  },
  {
    n: "03",
    title: "CURL TO FLAP",
    body: "CURL FAST TO CLIMB, REST TO GLIDE. EVERY METER IS SCORE. DO NOT GET COOKED.",
    color: "var(--accent-2)",
  },
]

export default function HowToPlay() {
  return (
    <section id="how" className="border-b-2 border-[var(--panel-edge)] py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="font-[family-name:var(--font-display)] text-[18px] uppercase text-[var(--paper)] sm:text-[22px]">
          HOW TO <span className="text-[var(--accent)]">PLAY</span>
        </h2>
        <p className="mt-3 text-[20px] text-[var(--muted)]">
          THREE MOVES. INFINITE COOKED.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <div
              key={s.n}
              className="pixel-box bg-[var(--panel)] p-6"
              style={{ borderColor: s.color }}
            >
              <div
                className="font-[family-name:var(--font-display)] text-[26px]"
                style={{ color: s.color }}
              >
                {s.n}
              </div>
              <h3 className="mt-4 font-[family-name:var(--font-display)] text-[11px] uppercase leading-relaxed text-[var(--paper)]">
                {s.title}
              </h3>
              <p className="mt-3 text-[19px] leading-tight text-[var(--muted)]">
                {s.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
