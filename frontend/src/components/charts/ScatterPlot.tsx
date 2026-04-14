"use client";

import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from "recharts";
import { Card } from "../ui/Card";

interface ScatterPlotProps {
  predicted: number[];
  actual: number[];
  height?: number;
}

export function ScatterPlot({ predicted, actual, height = 280 }: ScatterPlotProps) {
  const data = predicted.map((p, i) => ({ predicted: p, actual: actual[i] }));
  const all = [...predicted, ...actual];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const pad = (max - min) * 0.05 || 1;

  return (
    <Card title="Predicted vs Actual" subtitle={`${data.length} validation points`}>
      <ResponsiveContainer width="100%" height={height}>
        <ScatterChart margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis type="number" dataKey="actual" name="actual" stroke="rgba(255,255,255,0.4)" domain={[min - pad, max + pad]} />
          <YAxis type="number" dataKey="predicted" name="predicted" stroke="rgba(255,255,255,0.4)" domain={[min - pad, max + pad]} />
          <Tooltip
            cursor={{ strokeDasharray: "3 3" }}
            contentStyle={{ background: "#0a0a0f", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8 }}
            labelStyle={{ color: "rgba(255,255,255,0.6)" }}
          />
          <ReferenceLine
            stroke="rgba(255,171,0,0.5)"
            strokeDasharray="4 4"
            segment={[{ x: min - pad, y: min - pad }, { x: max + pad, y: max + pad }]}
          />
          <Scatter data={data} fill="#00e5ff" fillOpacity={0.6}>
            {data.map((_, i) => <Cell key={i} />)}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </Card>
  );
}
