interface PixelEagleProps {
  className?: string
}

const INK = "#14121c"
const WHITE = "#f2ede4"
const BROWN = "#8a5a34"
const DARK = "#5c3a22"
const BEAK = "#f2b33d"

/* A 16x16 pixel bald eagle facing right, wings flapping between two frames. */
export default function PixelEagle({ className = "" }: PixelEagleProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      style={{ height: "100%", width: "auto", imageRendering: "pixelated" }}
      role="img"
      aria-label="NUGGET, the pixel eagle"
    >
      {/* Tail */}
      <rect x="0" y="9" width="1" height="1" fill={DARK} />
      <rect x="1" y="8" width="4" height="2" fill={DARK} />

      {/* Body */}
      <rect x="4" y="7" width="7" height="4" fill={BROWN} />
      <rect x="4" y="10" width="6" height="1" fill={DARK} />

      {/* Legs */}
      <rect x="6" y="11" width="1" height="1" fill={BEAK} />
      <rect x="8" y="11" width="1" height="1" fill={BEAK} />

      {/* Head */}
      <rect x="10" y="4" width="4" height="4" fill={WHITE} />
      <rect x="10" y="3" width="3" height="1" fill={WHITE} />
      <rect x="12" y="5" width="1" height="1" fill={INK} />

      {/* Beak */}
      <rect x="14" y="6" width="2" height="1" fill={BEAK} />
      <rect x="14" y="7" width="1" height="1" fill={BEAK} />

      {/* Wing — up frame */}
      <g className="eagle-wing-up">
        <rect x="6" y="2" width="2" height="1" fill={DARK} />
        <rect x="6" y="3" width="4" height="1" fill={DARK} />
        <rect x="5" y="4" width="4" height="1" fill={DARK} />
        <rect x="4" y="5" width="4" height="2" fill={BROWN} />
      </g>

      {/* Wing — down frame */}
      <g className="eagle-wing-down">
        <rect x="4" y="9" width="4" height="2" fill={BROWN} />
        <rect x="5" y="11" width="4" height="1" fill={DARK} />
        <rect x="6" y="12" width="4" height="1" fill={DARK} />
        <rect x="6" y="13" width="2" height="1" fill={DARK} />
      </g>
    </svg>
  )
}
