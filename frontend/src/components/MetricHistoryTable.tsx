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
        <div className="text-white/40 text-sm">No metrics yet.</div>
      </Card>
    );
  }

  return (
    <Card title="Metric history" subtitle={`${metrics.length} steps`}>
      <div className="overflow-auto max-h-[320px] rounded-md border border-panel-border">
        <table className="w-full text-xs">
          <thead className="bg-white/5 sticky top-0">
            <tr className="text-white/50 font-mono">
              <th className="px-3 py-2 text-left">step</th>
              <th className="px-3 py-2 text-right">train_loss</th>
              <th className="px-3 py-2 text-right">val_loss</th>
              <th className="px-3 py-2 text-right">train_acc</th>
              <th className="px-3 py-2 text-right">val_acc</th>
              <th className="px-3 py-2 text-right">lr</th>
              {customKeys.map((k) => (
                <th key={k} className="px-3 py-2 text-right">{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metrics.slice().reverse().map((m) => (
              <tr key={m.step} className="border-t border-panel-border font-mono text-white/80">
                <td className="px-3 py-1.5">{m.step}</td>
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
