import type { ButtonHTMLAttributes } from "react"

type Variant = "accent" | "magenta" | "ghost"

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: "sm" | "md"
}

const variants: Record<Variant, string> = {
  accent:
    "bg-[var(--accent)] text-[var(--ink)] border-[var(--paper)] hover:bg-[var(--paper)]",
  magenta:
    "bg-[var(--accent-2)] text-[var(--ink)] border-[var(--paper)] hover:bg-[var(--paper)]",
  ghost:
    "bg-transparent text-[var(--paper)] border-[var(--panel-edge)] hover:bg-[var(--panel)] hover:border-[var(--accent)]",
}

export default function PixelButton({
  variant = "accent",
  size = "md",
  className = "",
  ...props
}: PixelButtonProps) {
  const sizing = size === "sm" ? "text-[10px] px-3 py-2" : "text-[11px] px-5 py-3"
  return (
    <button
      className={`pixel-btn uppercase leading-none tracking-wider ${variants[variant]} ${sizing} ${className}`}
      {...props}
    />
  )
}
