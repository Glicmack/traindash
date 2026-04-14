import { ReactNode } from "react";
import { clsx } from "clsx";

interface CardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  right?: ReactNode;
}

export function Card({ children, className, title, subtitle, right }: CardProps) {
  return (
    <div className={clsx("panel p-5", className)}>
      {(title || right) && (
        <div className="flex items-start justify-between mb-4">
          <div>
            {title && <h3 className="text-sm uppercase tracking-wider text-white/60 font-mono">{title}</h3>}
            {subtitle && <p className="text-xs text-white/40 mt-1">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}
