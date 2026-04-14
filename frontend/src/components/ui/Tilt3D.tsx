"use client";

import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { clsx } from "clsx";

interface Tilt3DProps {
  children: React.ReactNode;
  className?: string;
  max?: number;      // max tilt in degrees (default 4 — kept small so click hit area doesn't shift away)
  scale?: number;    // hover scale (default 1.0 — no scale by default to preserve click targets)
  glare?: boolean;   // show glare overlay
}

/**
 * Mouse-tracking 3D tilt wrapper. Max tilt ±`max`° on each axis.
 * Uses framer-motion useSpring for smooth tilting.
 */
export function Tilt3D({ children, className, max = 4, scale = 1.0, glare = true }: Tilt3DProps) {
  const ref = useRef<HTMLDivElement>(null);

  const rotX = useSpring(useMotionValue(0), { damping: 20, stiffness: 300 });
  const rotY = useSpring(useMotionValue(0), { damping: 20, stiffness: 300 });
  const scl = useSpring(useMotionValue(1), { damping: 20, stiffness: 300 });

  const glareX = useSpring(useMotionValue(50), { damping: 20, stiffness: 300 });
  const glareY = useSpring(useMotionValue(50), { damping: 20, stiffness: 300 });
  const glareOpacity = useSpring(useMotionValue(0), { damping: 20, stiffness: 300 });

  const glareBg = useTransform(
    [glareX, glareY],
    ([x, y]) => `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,0.18) 0%, transparent 45%)`,
  );

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;  // 0..1
    const y = (e.clientY - rect.top) / rect.height;  // 0..1
    rotY.set((x - 0.5) * 2 * max);
    rotX.set(-(y - 0.5) * 2 * max);
    glareX.set(x * 100);
    glareY.set(y * 100);
  };

  const onEnter = () => {
    scl.set(scale);
    glareOpacity.set(1);
  };

  const onLeave = () => {
    rotX.set(0);
    rotY.set(0);
    scl.set(1);
    glareOpacity.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className={clsx("relative", className)}
      style={{
        perspective: 1000,
        transformStyle: "preserve-3d",
      }}
    >
      <motion.div
        style={{
          rotateX: rotX,
          rotateY: rotY,
          scale: scl,
          transformStyle: "preserve-3d",
        }}
        className="relative"
      >
        {children}
        {glare && (
          <motion.div
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
            style={{
              background: glareBg,
              opacity: glareOpacity,
              mixBlendMode: "screen",
            }}
          />
        )}
      </motion.div>
    </motion.div>
  );
}
