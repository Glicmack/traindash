"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Card } from "../ui/Card";
import type { MetricPoint } from "@/lib/types";

interface LossCurveProps {
  metrics: MetricPoint[];
  height?: number;
}

export function LossCurve({ metrics, height = 240 }: LossCurveProps) {
  const data = metrics.map((m) => ({
    step: m.step,
    train: m.train_loss != null ? +m.train_loss.toFixed(4) : null,
    val: m.val_loss != null ? +m.val_loss.toFixed(4) : null,
  }));

  return (
    <Card title="Loss" subtitle="Train vs validation">
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="step" stroke="rgba(255,255,255,0.4)" />
          <YAxis stroke="rgba(255,255,255,0.4)" />
          <Tooltip
            contentStyle={{ background: "#0a0a0f", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8 }}
            labelStyle={{ color: "rgba(255,255,255,0.6)" }}
          />
          <Legend />
          <Line type="monotone" dataKey="train" stroke="#00e5ff" strokeWidth={2.2} dot={false} isAnimationActive={metrics.length < 4} animationDuration={600} animationEasing="ease-out" name="train" connectNulls style={{ filter: "drop-shadow(0 0 4px rgba(0,229,255,0.6))" }} />
          <Line type="monotone" dataKey="val" stroke="#ffab00" strokeWidth={2.2} dot={false} isAnimationActive={metrics.length < 4} animationDuration={600} animationEasing="ease-out" name="val" connectNulls style={{ filter: "drop-shadow(0 0 4px rgba(255,171,0,0.5))" }} />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}
