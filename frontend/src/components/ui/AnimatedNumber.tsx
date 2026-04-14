"use client";

import { useEffect } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

interface AnimatedNumberProps {
  value: number | null | undefined;
  format?: (v: number) => string;
  fallback?: string;
  className?: string;
  duration?: number;
}

/**
 * Smoothly tweens a number toward `value` using a spring.
 * Re-targets on value change (no reset to zero on updates).
 */
export function AnimatedNumber({
  value,
  format = (v) => v.toFixed(4),
  fallback = "—",
  className,
  duration,
}: AnimatedNumberProps) {
  const motionValue = useMotionValue(value ?? 0);
  const springed = useSpring(motionValue, {
    damping: 22,
    stiffness: 160,
    duration,
  });
  const rounded = useTransform(springed, (v) => (value == null ? fallback : format(v)));

  useEffect(() => {
    if (value != null) motionValue.set(value);
  }, [value, motionValue]);

  if (value == null) return <span className={className}>{fallback}</span>;

  return <motion.span className={className}>{rounded}</motion.span>;
}
