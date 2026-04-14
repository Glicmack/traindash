"use client";

import { clsx } from "clsx";

interface GlowBorderProps {
  children: React.ReactNode;
  className?: string;
  /** Always show the rotating glow (default true). Set false to only show on hover. */
  active?: boolean;
}

/**
 * Rotating conic-gradient glow border around children.
 *
 * Defaults to `active=true` so the border is always visible (reads as premium,
 * doesn't flicker when wrapped inside Tilt3D / other transformed elements).
 * Pass `active={false}` to revert to hover-only.
 */
export function GlowBorder({ children, className, active = true }: GlowBorderProps) {
  return (
    <div
      className={clsx(
        "glow-ring rounded-xl",
        active && "is-active",
        className,
      )}
    >
      {children}
    </div>
  );
}
