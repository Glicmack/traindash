"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card } from "../ui/Card";

interface MetricCurveProps {
  name: string;
  values: { step: number; value: number }[];
  color: string;
  height?: number;
}

export function MetricCurve({ name, values, color, height = 200 }: MetricCurveProps) {
  return (
    <Card title={name} subtitle={values.length > 0 ? `latest: ${values[values.length - 1].value.toFixed(4)}` : "waiting…"}>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={values} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="step" stroke="rgba(255,255,255,0.4)" />
          <YAxis stroke="rgba(255,255,255,0.4)" />
          <Tooltip
            contentStyle={{ background: "#0a0a0f", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8 }}
            labelStyle={{ color: "rgba(255,255,255,0.6)" }}
          />
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.2} dot={false} isAnimationActive={values.length < 4} animationDuration={500} animationEasing="ease-out" name={name} style={{ filter: `drop-shadow(0 0 4px ${color}80)` }} />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
}
