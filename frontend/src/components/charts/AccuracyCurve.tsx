"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceDot } from "recharts";
import { Card } from "../ui/Card";
import type { MetricPoint } from "@/lib/types";

interface AccuracyCurveProps {
  metrics: MetricPoint[];
  height?: number;
}

export function AccuracyCurve({ metrics, height = 240 }: AccuracyCurveProps) {
  const data = metrics.map((m) => ({
    step: m.step,
    train: m.train_accuracy != null ? +(m.train_accuracy * 100).toFixed(2) : null,
    val: m.val_accuracy != null ? +(m.val_accuracy * 100).toFixed(2) : null,
  }));

  let bestIdx = -1;
  let bestVal = -Infinity;
  data.forEach((d, i) => {
    if (d.val != null && d.val > bestVal) {
      bestVal = d.val;
      bestIdx = i;
    }
  });
  const best = bestIdx >= 0 ? data[bestIdx] : null;

  return (
    <Card title="Accuracy" subtitle={best && best.val != null ? `Best val: ${best.val.toFixed(1)}% @ step ${best.step}` : "Train vs validation"}>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="step" stroke="rgba(255,255,255,0.4)" />
          <YAxis stroke="rgba(255,255,255,0.4)" domain={[0, 100]} unit="%" />
          <Tooltip
            contentStyle={{ background: "#0a0a0f", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8 }}
            labelStyle={{ color: "rgba(255,255,255,0.6)" }}
          />
          <Legend />
          <Line type="monotone" dataKey="train" stroke="#00e5ff" strokeWidth={2.2} dot={false} isAnimationActive={metrics.length < 4} animationDuration={600} animationEasing="ease-out" name="train" connectNulls style={{ filter: "drop-shadow(0 0 4px rgba(0,229,255,0.6))" }} />
          <Line type="monotone" dataKey="val" stroke="#ffab00" strokeWidth={2.2} dot={false} isAnimationActive={metrics.length < 4} animationDuration={600} animationEasing="ease-out" name="val" connectNulls style={{ filter: "drop-shadow(0 0 4px rgba(255,171,0,0.5))" }} />
          {best && best.val != null && <ReferenceDot x={best.step} y={best.val} r={4} fill="#ffab00" stroke="#ffab00" />}
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}
