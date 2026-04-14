"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import { scaleIn } from "@/lib/motion";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  cta?: React.ReactNode;
  className?: string;
  variant?: "default" | "radar";
}

export function EmptyState({ icon, title, subtitle, cta, className, variant = "default" }: EmptyStateProps) {
  return (
    <motion.div
      variants={scaleIn}
      initial="hidden"
      animate="show"
      className={clsx("flex flex-col items-center justify-center text-center py-8 px-4", className)}
    >
      {variant === "radar" ? <RadarIcon /> : icon && <div className="mb-4 text-neon-cyan/80">{icon}</div>}
      <h3 className="font-display text-lg text-white/90">{title}</h3>
      {subtitle && <p className="text-sm text-white/60 mt-1 max-w-md">{subtitle}</p>}
      {cta && <div className="mt-4">{cta}</div>}
    </motion.div>
  );
}

function RadarIcon() {
  return (
    <div className="relative w-16 h-16 mb-4">
      <div className="absolute inset-0 rounded-full border border-neon-cyan/30" />
      <div className="absolute inset-2 rounded-full border border-neon-cyan/20" />
      <div className="absolute inset-4 rounded-full border border-neon-cyan/15" />
      <div
        className="absolute inset-0 origin-center"
        style={{ animation: "radar-sweep 2.5s linear infinite" }}
      >
        <div
          className="absolute left-1/2 top-1/2 w-0.5 h-8 -translate-x-1/2 -translate-y-full origin-bottom"
          style={{
            background: "linear-gradient(to top, #00e5ff, transparent)",
            filter: "drop-shadow(0 0 4px #00e5ff)",
          }}
        />
      </div>
      <div className="absolute left-1/2 top-1/2 w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neon-cyan shadow-glow" />
    </div>
  );
}
