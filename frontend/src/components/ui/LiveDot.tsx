"use client";

import { clsx } from "clsx";

interface LiveDotProps {
  color?: "cyan" | "green" | "amber" | "red" | "purple";
  size?: "sm" | "md" | "lg";
  pulse?: boolean;
  className?: string;
}

const COLOR_MAP: Record<NonNullable<LiveDotProps["color"]>, { core: string; ring: string }> = {
  cyan: { core: "bg-neon-cyan", ring: "bg-neon-cyan/50" },
  green: { core: "bg-ok", ring: "bg-ok/50" },
  amber: { core: "bg-warn", ring: "bg-warn/50" },
  red: { core: "bg-err", ring: "bg-err/50" },
  purple: { core: "bg-neon-purple", ring: "bg-neon-purple/50" },
};

const SIZE_MAP: Record<NonNullable<LiveDotProps["size"]>, string> = {
  sm: "w-1.5 h-1.5",
  md: "w-2 h-2",
  lg: "w-2.5 h-2.5",
};

export function LiveDot({ color = "cyan", size = "md", pulse = true, className }: LiveDotProps) {
  const { core, ring } = COLOR_MAP[color];
  const s = SIZE_MAP[size];
  return (
    <span className={clsx("relative inline-flex", s, className)}>
      {pulse && (
        <span
          className={clsx("absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping", ring)}
        />
      )}
      <span className={clsx("relative inline-flex rounded-full", s, core)} />
    </span>
  );
}
