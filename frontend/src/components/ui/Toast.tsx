"use client";

import { motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, Loader2, X } from "lucide-react";
import { toastIn } from "@/lib/motion";

export type ToastKind = "success" | "error" | "info" | "loading";

export interface ToastItem {
  id: string;
  kind: ToastKind;
  title: string;
  subtitle?: string;
  actionHref?: string;
  actionLabel?: string;
}

const KIND_STYLES: Record<ToastKind, { border: string; iconColor: string; icon: React.ReactNode; bg: string }> = {
  success: {
    border: "border-ok/40",
    iconColor: "text-ok",
    bg: "bg-ok/5",
    icon: <CheckCircle2 className="w-5 h-5" />,
  },
  error: {
    border: "border-err/40",
    iconColor: "text-err",
    bg: "bg-err/5",
    icon: <AlertCircle className="w-5 h-5" />,
  },
  info: {
    border: "border-neon-cyan/40",
    iconColor: "text-neon-cyan",
    bg: "bg-neon-cyan/5",
    icon: <Info className="w-5 h-5" />,
  },
  loading: {
    border: "border-warn/40",
    iconColor: "text-warn",
    bg: "bg-warn/5",
    icon: <Loader2 className="w-5 h-5 animate-spin" />,
  },
};

export function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const s = KIND_STYLES[toast.kind];
  return (
    <motion.div
      layout
      variants={toastIn}
      initial="hidden"
      animate="show"
      exit="exit"
      className={`panel px-4 py-3 flex items-start gap-3 min-w-[280px] max-w-[400px] backdrop-blur-md ${s.border} ${s.bg}`}
      style={{ boxShadow: "0 12px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)" }}
    >
      <div className={s.iconColor}>{s.icon}</div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-white font-medium">{toast.title}</div>
        {toast.subtitle && <div className="text-xs text-white/65 mt-0.5">{toast.subtitle}</div>}
        {toast.actionHref && (
          <a
            href={toast.actionHref}
            className="text-xs font-mono text-neon-cyan hover:underline mt-1.5 inline-block"
          >
            {toast.actionLabel || "View"} →
          </a>
        )}
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-white/40 hover:text-white/80 transition-colors"
        aria-label="Dismiss"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
