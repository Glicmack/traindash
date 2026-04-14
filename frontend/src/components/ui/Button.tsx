import { ButtonHTMLAttributes, ReactNode } from "react";
import { clsx } from "clsx";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost" | "danger";
  children: ReactNode;
}

export function Button({ variant = "primary", className, children, ...props }: ButtonProps) {
  const variants = {
    primary: "btn-primary",
    ghost: "btn-ghost",
    danger: "btn border border-err/40 text-err hover:bg-err/10",
  };
  return (
    <button
      className={clsx(variants[variant], "disabled:opacity-40 disabled:cursor-not-allowed", className)}
      {...props}
    >
      {children}
    </button>
  );
}
