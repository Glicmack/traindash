"use client";

import { Card } from "../ui/Card";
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

  const accuracy = last?.val_accuracy != null ? `${(last.val_accuracy * 100).toFixed(1)}%` : "—";
  const r2 = (last?.custom_metrics?.r2 != null) ? last.custom_metrics.r2.toFixed(3) : null;

  return (
    <Card title="Progress">
      <div className="space-y-4">
        <div>
          <div className="flex justify-between mb-2 text-xs text-white/60 font-mono">
            <span>{total > 0 ? `${current} / ${total} steps` : `step ${current}`}</span>
            {total > 0 && <span>{pct.toFixed(0)}%</span>}
          </div>
          {total > 0 && (
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-200 shadow-glow"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat label="Train loss" value={last?.train_loss != null ? last.train_loss.toFixed(4) : "—"} />
          <Stat label="Val loss" value={last?.val_loss != null ? last.val_loss.toFixed(4) : "—"} />
          <Stat label={r2 != null ? "R²" : "Val acc"} value={r2 ?? accuracy} accent />
          <Stat label="Learn rate" value={last?.learning_rate != null ? last.learning_rate.toExponential(2) : "—"} />
        </div>
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-panel-border">
          <Stat label="Elapsed" value={fmtDuration(elapsedSec)} />
          <Stat label={isComplete ? "Done" : "ETA"} value={isComplete ? "—" : fmtDuration(eta)} />
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className={`font-mono text-lg ${accent ? "text-accent" : "text-white"}`}>{value}</div>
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
