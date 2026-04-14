"use client";

import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from "recharts";
import { Card } from "../ui/Card";

interface FeatureImportanceProps {
  importance: Record<string, number>;
  height?: number;
}

export function FeatureImportance({ importance, height = 240 }: FeatureImportanceProps) {
  const entries = Object.entries(importance || {})
    .map(([name, value]) => ({ name, value: +value.toFixed(4) }))
    .sort((a, b) => b.value - a.value);

  if (entries.length === 0) {
    return (
      <Card title="Feature importance">
        <div className="text-white/40 text-sm">Waiting for first epoch…</div>
      </Card>
    );
  }

  return (
    <Card title="Feature importance" subtitle="Gradient magnitude (normalized)">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={entries} layout="vertical" margin={{ top: 4, right: 16, left: 16, bottom: 0 }}>
          <XAxis type="number" stroke="rgba(255,255,255,0.4)" />
          <YAxis type="category" dataKey="name" stroke="rgba(255,255,255,0.4)" width={120} />
          <Tooltip
            contentStyle={{ background: "#0a0a0f", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8 }}
            labelStyle={{ color: "rgba(255,255,255,0.6)" }}
          />
          <Bar dataKey="value" isAnimationActive={false}>
            {entries.map((_, i) => (
              <Cell key={i} fill={i === 0 ? "#00e5ff" : `rgba(0, 229, 255, ${Math.max(0.25, 1 - i * 0.15)})`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
