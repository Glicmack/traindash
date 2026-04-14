"use client";

import { motion } from "framer-motion";
import { Card } from "../ui/Card";
import { AnimatedNumber } from "../ui/AnimatedNumber";
import type { MetricPoint } from "@/lib/types";

interface EpochProgressProps {
  metrics: MetricPoint[];
  startedAt: number | null;
  isComplete: boolean;
}

export function EpochProgress({ metrics, startedAt, isComplete }: EpochProgressProps) {
  const last = metrics[metrics.length - 1];
  const current = last?.step ?? 0;
  const total = last?.total_steps ?? 0;
  const pct = total > 0 ? (current / total) * 100 : 0;
  const elapsedMs = startedAt ? Date.now() - startedAt : 0;
  const elapsedSec = elapsedMs / 1000;
  const eta = current > 0 && !isComplete && total > current ? (elapsedSec / current) * (total - current) : 0;

  const r2 = last?.custom_metrics?.r2 ?? null;
  const hasAcc = last?.val_accuracy != null;

  return (
    <Card>
      <div className="space-y-5">
        <div>
          <div className="flex justify-between mb-2 text-xs text-white/70 font-mono">
            <span>{total > 0 ? `${current} / ${total} steps` : `step ${current}`}</span>
            {total > 0 && <span className="text-neon-cyan">{pct.toFixed(0)}%</span>}
          </div>
          {total > 0 && (
            <div className="h-2.5 bg-white/5 rounded-full overflow-hidden relative">
              <motion.div
                className="h-full relative"
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                style={{
                  background: "linear-gradient(90deg, #00e5ff, #7c5cff)",
                  boxShadow: "0 0 16px rgba(0,229,255,0.5)",
                }}
              >
                {!isComplete && (
                  <div
                    className="absolute inset-0 opacity-80"
                    style={{
                      background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)",
                      animation: "sweep 2s linear infinite",
                    }}
                  />
                )}
              </motion.div>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <Stat label="Train loss" value={last?.train_loss} format={(v) => v.toFixed(4)} />
          <Stat label="Val loss" value={last?.val_loss} format={(v) => v.toFixed(4)} />
          <Stat
            label={r2 != null ? "R²" : "Val acc"}
            value={r2 != null ? r2 : (hasAcc ? (last?.val_accuracy ?? null) : null)}
            format={r2 != null ? (v) => v.toFixed(3) : (v) => `${(v * 100).toFixed(1)}%`}
            accent
          />
          <Stat label="Learn rate" value={last?.learning_rate} format={(v) => v.toExponential(2)} />
        </div>
        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-panel-border">
          <Stat label="Elapsed" value={elapsedSec} format={fmtDuration} />
          <Stat label={isComplete ? "Done" : "ETA"} value={isComplete ? null : eta} format={fmtDuration} />
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value, format, accent }: { label: string; value: number | null | undefined; format: (v: number) => string; accent?: boolean }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className={`font-mono text-lg sm:text-xl ${accent ? "text-neon-cyan" : "text-white"}`}>
        <AnimatedNumber value={value ?? null} format={format} />
      </div>
    </div>
  );
}

function fmtDuration(sec: number): string {
  if (!isFinite(sec) || sec < 0) return "—";
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}m${s.toString().padStart(2, "0")}s`;
}
