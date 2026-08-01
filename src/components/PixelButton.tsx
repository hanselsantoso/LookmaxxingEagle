import type { ButtonHTMLAttributes } from "react"

type Variant = "accent" | "magenta" | "ghost" | "muted"

interface PixelButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "id"> {
  variant?: Variant
  size?: "sm" | "md"
  id: string
  hovered?: boolean
}

const variants: Record<Variant, string> = {
  accent:
    "bg-[var(--accent)] text-[var(--ink)] border-[var(--paper)] data-[hover=true]:bg-[var(--paper)]",
  magenta:
    "bg-[var(--accent-2)] text-[var(--ink)] border-[var(--paper)] data-[hover=true]:bg-[var(--paper)]",
  ghost:
    "bg-transparent text-[var(--paper)] border-[var(--panel-edge)] data-[hover=true]:bg-[var(--panel)] data-[hover=true]:border-[var(--accent)]",
  // Disabled affordance for buttons that can't rely on partial opacity
  // (guideline-01: "no partial opacity -- fully opaque or fully hidden").
  // Fully opaque, painted with the panel/muted pair so it visibly recedes
  // next to an `accent` sibling without ever dropping below alpha 1.
  muted:
    "bg-[var(--panel)] text-[var(--muted)] border-[var(--panel-edge)] data-[hover=true]:bg-[var(--panel)]",
}

export default function PixelButton({
  variant = "accent",
  size = "md",
  id,
  hovered = false,
  className = "",
  ...props
}: PixelButtonProps) {
  // 7px is the only legal size that fits these labels: callers set an explicit
  // width (96/72/64px per the inventory doc), and at the old 11px "TUTORIAL"
  // needed 92px of glyphs inside a 56px content box -- it visibly overflowed the
  // button. guideline-01 also allows only 7/14/21px (1x/2x/3x of the bitmap
  // grid); 10px and 11px rendered the font between pixels. Horizontal padding is
  // dropped for the same reason -- px-5 ate 40px of a 96px button -- and the
  // label is centred with flex instead, which also fixes the vertical overflow
  // (py-3 + 2px borders came to 28px inside a declared 24px height).
  const sizing = size === "sm" ? "text-[7px]" : "text-[7px]"
  return (
    <button
      id={id}
      data-hover={hovered}
      className={`pixel-btn inline-flex items-center justify-center uppercase leading-none ${variants[variant]} ${sizing} ${className}`}
      {...props}
    />
  )
}
