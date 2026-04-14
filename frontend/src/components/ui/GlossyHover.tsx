"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useTransform, useSpring } from "framer-motion";
import { clsx } from "clsx";

interface GlossyHoverProps {
  children: React.ReactNode;
  className?: string;
  scale?: number;
  glareIntensity?: number;
}

/**
 * Glossy hover wrapper for chart panels.
 * - Cursor-tracking radial highlight, driven by useMotionValue (NO React re-renders on mousemove).
 * - Subtle scale + drop shadow on hover.
 * - Does NOT tilt (chart axes stay readable).
 */
export function GlossyHover({ children, className, scale = 1.01, glareIntensity = 0.18 }: GlossyHoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);

  // Position MVs — driven directly, never trigger React renders.
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const sMx = useSpring(mx, { damping: 30, stiffness: 220 });
  const sMy = useSpring(my, { damping: 30, stiffness: 220 });

  const background = useTransform(
    [sMx, sMy] as const,
    ([x, y]) =>
      `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,${glareIntensity}) 0%, rgba(0,229,255,${glareIntensity * 0.5}) 18%, transparent 40%)`,
  );

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    mx.set(((e.clientX - rect.left) / rect.width) * 100);
    my.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      animate={{
        scale: hover ? scale : 1,
        boxShadow: hover
          ? "0 24px 48px -12px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,229,255,0.18)"
          : "0 0 0 0 rgba(0,0,0,0)",
      }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={clsx("relative rounded-xl", className)}
      style={{ willChange: "transform", transform: "translateZ(0)" }}
    >
      {children}
      {/* Glare overlay — animation driven by useMotionValue, not state */}
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-xl"
        style={{
          background,
          opacity: hover ? 1 : 0,
          mixBlendMode: "screen",
          transition: "opacity 0.18s ease",
          willChange: "opacity",
        }}
      />
    </motion.div>
  );
}
