"use client";

import { motion } from "framer-motion";
import { useMemo } from "react";

/**
 * Subtle floating particles that drift slowly across the page, behind content.
 * Keeps the dashboard feeling "alive" even when no data is changing.
 * Render once in the root layout — it's fixed/absolute and pointer-events-none.
 */
export function AmbientField({ count = 24, intensity = "subtle" }: { count?: number; intensity?: "subtle" | "lively" }) {
  const particles = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        size: 1 + Math.random() * 2.5,
        duration: 20 + Math.random() * 40,
        delay: -Math.random() * 40,
        drift: (Math.random() - 0.5) * 120,
        color: ["#00e5ff", "#7c5cff", "#ff00e5"][i % 3],
        opacity: (intensity === "lively" ? 0.4 : 0.2) + Math.random() * 0.2,
      })),
    [count, intensity],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            opacity: p.opacity,
          }}
          animate={{
            y: [0, -60, 0],
            x: [0, p.drift, 0],
            opacity: [p.opacity * 0.3, p.opacity, p.opacity * 0.3],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}
