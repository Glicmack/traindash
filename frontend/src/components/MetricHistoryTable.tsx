"use client";

import { useMemo } from "react";
import { Card } from "./ui/Card";
import type { MetricPoint } from "@/lib/types";

interface MetricHistoryTableProps {
  metrics: MetricPoint[];
}

export function MetricHistoryTable({ metrics }: MetricHistoryTableProps) {
  const customKeys = useMemo(() => {
    const set = new Set<string>();
    metrics.forEach((m) => Object.keys(m.custom_metrics || {}).forEach((k) => set.add(k)));
    return Array.from(set);
  }, [metrics]);

  if (metrics.length === 0) {
    return (
      <Card title="Metric history">
        <div className="text-white/55 text-sm">No metrics yet.</div>
      </Card>
    );
  }

  return (
    <Card title="Metric history" subtitle={`${metrics.length} steps`}>
      <div className="overflow-auto max-h-[360px] rounded-lg border border-panel-border">
        <table className="w-full text-xs">
          <thead className="bg-white/[0.04] sticky top-0 z-10 backdrop-blur-sm">
            <tr className="text-white/70 font-mono">
              <th className="px-3 py-2 text-left whitespace-nowrap">step</th>
              <th className="px-3 py-2 text-right whitespace-nowrap">train_loss</th>
              <th className="px-3 py-2 text-right whitespace-nowrap">val_loss</th>
              <th className="px-3 py-2 text-right whitespace-nowrap">train_acc</th>
              <th className="px-3 py-2 text-right whitespace-nowrap">val_acc</th>
              <th className="px-3 py-2 text-right whitespace-nowrap">lr</th>
              {customKeys.map((k) => (
                <th key={k} className="px-3 py-2 text-right whitespace-nowrap">{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metrics.slice().reverse().map((m, idx) => (
              <tr
                key={m.step}
                className="border-t border-panel-border font-mono text-white/85 even:bg-white/[0.012] hover:bg-neon-cyan/[0.04] transition-colors"
              >
                <td className="px-3 py-1.5">
                  {idx === 0 ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse" />
                      {m.step}
                    </span>
                  ) : (
                    m.step
                  )}
                </td>
                <td className="px-3 py-1.5 text-right">{m.train_loss?.toFixed(4) ?? "—"}</td>
                <td className="px-3 py-1.5 text-right">{m.val_loss?.toFixed(4) ?? "—"}</td>
                <td className="px-3 py-1.5 text-right">{m.train_accuracy != null ? `${(m.train_accuracy * 100).toFixed(1)}%` : "—"}</td>
                <td className="px-3 py-1.5 text-right">{m.val_accuracy != null ? `${(m.val_accuracy * 100).toFixed(1)}%` : "—"}</td>
                <td className="px-3 py-1.5 text-right">{m.learning_rate?.toExponential(2) ?? "—"}</td>
                {customKeys.map((k) => (
                  <td key={k} className="px-3 py-1.5 text-right">{m.custom_metrics?.[k]?.toFixed(4) ?? "—"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
