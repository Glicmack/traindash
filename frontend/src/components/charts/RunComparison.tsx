"use client";

import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Card } from "../ui/Card";
import { getRun } from "@/lib/api";
import type { RunDetail } from "@/lib/types";

const COLORS = ["#00e5ff", "#ffab00", "#7c5cff", "#22c55e", "#ef4444", "#ec4899"];

interface RunComparisonProps {
  runIds: string[];
  metric: "val_loss" | "val_accuracy";
}

export function RunComparison({ runIds, metric }: RunComparisonProps) {
  const [runs, setRuns] = useState<RunDetail[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (runIds.length === 0) {
      setRuns([]);
      return;
    }
    setLoading(true);
    Promise.all(runIds.map((id) => getRun(id)))
      .then(setRuns)
      .finally(() => setLoading(false));
  }, [runIds.join(",")]);

  if (runIds.length === 0) {
    return (
      <Card title="Comparison" subtitle="Select 2+ runs to overlay">
        <div className="text-white/40 text-sm">No runs selected.</div>
      </Card>
    );
  }

  const maxEpochs = Math.max(...runs.map((r) => r.history.length), 0);
  const data: Record<string, number | string>[] = [];
  for (let i = 0; i < maxEpochs; i++) {
    const row: Record<string, number | string> = { step: i + 1 };
    runs.forEach((r) => {
      const h = r.history[i];
      if (!h) return;
      const v = (h as unknown as Record<string, number | undefined>)[metric];
      if (typeof v !== "number") return;
      row[r.run_id] = metric === "val_accuracy" ? +(v * 100).toFixed(2) : +v.toFixed(4);
    });
    data.push(row);
  }

  const isAcc = metric === "val_accuracy";

  return (
    <Card title={isAcc ? "Validation accuracy" : "Validation loss"} subtitle={loading ? "Loading…" : `${runs.length} runs`}>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="step" stroke="rgba(255,255,255,0.4)" />
          <YAxis stroke="rgba(255,255,255,0.4)" {...(isAcc ? { domain: [0, 100], unit: "%" } : {})} />
          <Tooltip
            contentStyle={{ background: "#0a0a0f", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8 }}
            labelStyle={{ color: "rgba(255,255,255,0.6)" }}
          />
          <Legend />
          {runs.map((r, i) => (
            <Line
              key={r.run_id}
              type="monotone"
              dataKey={r.run_id}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              name={`${r.name} · ${r.model_type ?? r.framework ?? "run"}`}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}
