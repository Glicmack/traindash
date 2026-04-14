"use client";

import { Card } from "../ui/Card";

interface ConfusionMatrixProps {
  matrix: number[][];
  classNames: string[];
}

export function ConfusionMatrix({ matrix, classNames }: ConfusionMatrixProps) {
  if (!matrix || matrix.length === 0) {
    return (
      <Card title="Confusion matrix">
        <div className="text-white/40 text-sm">Waiting for first epoch…</div>
      </Card>
    );
  }

  const max = Math.max(1, ...matrix.flat());
  const total = matrix.flat().reduce((a, b) => a + b, 0) || 1;

  return (
    <Card title="Confusion matrix" subtitle={`${classNames.length} classes`}>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="p-2"></th>
              {classNames.map((c, i) => (
                <th key={i} className="p-2 font-mono text-white/50 text-center">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={i}>
                <td className="p-2 font-mono text-white/50 text-right pr-3">{classNames[i] ?? i}</td>
                {row.map((val, j) => {
                  const intensity = val / max;
                  const isDiagonal = i === j;
                  const bg = isDiagonal
                    ? `rgba(0, 229, 255, ${0.1 + intensity * 0.7})`
                    : `rgba(255, 171, 0, ${0.05 + intensity * 0.5})`;
                  return (
                    <td
                      key={j}
                      className="p-0 text-center"
                      title={`${classNames[i]} → ${classNames[j]}: ${val} (${((val / total) * 100).toFixed(1)}%)`}
                    >
                      <div
                        className="aspect-square flex items-center justify-center rounded-sm m-0.5 font-mono"
                        style={{ background: bg, color: intensity > 0.4 ? "#fff" : "rgba(255,255,255,0.7)" }}
                      >
                        {val}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 text-[10px] text-white/40 font-mono">
        rows = true · columns = predicted
      </div>
    </Card>
  );
}
