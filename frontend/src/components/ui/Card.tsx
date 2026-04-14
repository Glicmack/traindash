"use client";

import { forwardRef, ReactNode } from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { clsx } from "clsx";

interface CardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  hoverable?: boolean;
  glow?: boolean;
  motionProps?: HTMLMotionProps<"div">;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { children, className, title, subtitle, right, hoverable, glow, motionProps },
  ref,
) {
  return (
    <motion.div
      ref={ref}
      layout="position"
      className={clsx(
        "panel p-5 relative overflow-hidden",
        hoverable && "panel-hoverable cursor-default",
        glow && "shadow-glow-sm",
        className,
      )}
      {...motionProps}
    >
      {(title || right) && (
        <div className="flex items-start justify-between mb-4 relative z-10">
          <div>
            {title && <h3 className="label">{title}</h3>}
            {subtitle && <p className="text-xs text-white/55 mt-1">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
});
