"use client";

import { ButtonHTMLAttributes, forwardRef, ReactNode, useRef, useState } from "react";
import { clsx } from "clsx";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "danger" | "success";
  size?: "sm" | "md" | "lg";
  ripple?: boolean;
  loading?: boolean;
  children: ReactNode;
}

interface RipplePos { x: number; y: number; id: number; }

const VARIANTS: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "bg-neon-cyan/10 border border-neon-cyan/40 text-neon-cyan hover:bg-neon-cyan/20 hover:shadow-glow hover:[text-shadow:_0_0_10px_rgba(0,229,255,0.6)]",
  ghost: "border border-panel-border text-white/80 hover:bg-white/5 hover:border-white/20",
  danger: "border border-err/40 text-err hover:bg-err/10 hover:shadow-glow-err",
  success: "border border-ok/40 text-ok hover:bg-ok/10",
};

const SIZES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-2.5 text-sm min-w-[120px]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", ripple = true, loading, className, children, onClick, ...props },
  ref,
) {
  const [ripples, setRipples] = useState<RipplePos[]>([]);
  const counter = useRef(0);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (ripple && !props.disabled) {
      const rect = e.currentTarget.getBoundingClientRect();
      const id = counter.current++;
      setRipples((r) => [...r, { x: e.clientX - rect.left, y: e.clientY - rect.top, id }]);
      setTimeout(() => setRipples((r) => r.filter((p) => p.id !== id)), 600);
    }
    onClick?.(e);
  };

  return (
    <button
      ref={ref}
      onClick={handleClick}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium relative overflow-hidden isolation-isolate",
        "transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]",
        "active:scale-[0.97]",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100",
        SIZES[size],
        VARIANTS[variant],
        loading && "cursor-wait",
        className,
      )}
      {...props}
    >
      <span className="relative z-10 flex items-center gap-2">{children}</span>
      {ripples.map((r) => (
        <span
          key={r.id}
          className="absolute rounded-full bg-current opacity-25 pointer-events-none"
          style={{
            left: r.x,
            top: r.y,
            width: 12,
            height: 12,
            transform: "translate(-50%, -50%)",
            animation: "ripple 0.6s ease-out forwards",
          }}
        />
      ))}
      <style jsx>{`
        @keyframes ripple {
          0% { transform: translate(-50%, -50%) scale(1); opacity: 0.25; }
          100% { transform: translate(-50%, -50%) scale(30); opacity: 0; }
        }
      `}</style>
    </button>
  );
});
