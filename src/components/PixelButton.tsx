import type { ButtonHTMLAttributes } from "react"

type Variant = "accent" | "magenta" | "ghost"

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
}

export default function PixelButton({
  variant = "accent",
  size = "md",
  id,
  hovered = false,
  className = "",
  ...props
}: PixelButtonProps) {
  const sizing = size === "sm" ? "text-[10px] px-3 py-2" : "text-[11px] px-5 py-3"
  return (
    <button
      id={id}
      data-hover={hovered}
      className={`pixel-btn uppercase leading-none tracking-wider ${variants[variant]} ${sizing} ${className}`}
      {...props}
    />
  )
}
