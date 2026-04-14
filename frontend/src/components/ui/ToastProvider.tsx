"use client";

import { AnimatePresence } from "framer-motion";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Toast, ToastItem, ToastKind } from "./Toast";

type PushFn = (kind: ToastKind, title: string, opts?: Partial<Omit<ToastItem, "id" | "kind" | "title">> & { duration?: number; id?: string }) => string;

interface Ctx {
  push: PushFn;
  dismiss: (id: string) => void;
  update: (id: string, patch: Partial<Omit<ToastItem, "id">>) => void;
}

const ToastContext = createContext<Ctx | null>(null);

export function useToast(): Ctx {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (timers.current[id]) {
      clearTimeout(timers.current[id]);
      delete timers.current[id];
    }
  }, []);

  const push: PushFn = useCallback((kind, title, opts = {}) => {
    const id = opts.id ?? Math.random().toString(36).slice(2, 10);
    const duration = opts.duration ?? (kind === "loading" ? 0 : kind === "error" ? 6000 : 3500);
    setToasts((prev) => {
      const without = prev.filter((t) => t.id !== id);
      return [...without, { id, kind, title, subtitle: opts.subtitle, actionHref: opts.actionHref, actionLabel: opts.actionLabel }];
    });
    if (duration > 0) {
      timers.current[id] = setTimeout(() => dismiss(id), duration);
    }
    return id;
  }, [dismiss]);

  const update = useCallback((id: string, patch: Partial<Omit<ToastItem, "id">>) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  return (
    <ToastContext.Provider value={{ push, dismiss, update }}>
      {children}
      <div className="fixed top-5 right-5 z-[200] flex flex-col gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {toasts.map((t) => (
              <Toast key={t.id} toast={t} onDismiss={dismiss} />
            ))}
          </AnimatePresence>
        </div>
      </div>
    </ToastContext.Provider>
  );
}
