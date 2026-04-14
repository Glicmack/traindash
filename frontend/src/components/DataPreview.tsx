import type { DatasetSummary } from "@/lib/types";
import { Card } from "./ui/Card";

interface DataPreviewProps {
  data: DatasetSummary;
}

export function DataPreview({ data }: DataPreviewProps) {
  return (
    <Card title="Dataset preview" subtitle={`${data.filename} · ${data.rows.toLocaleString()} rows · ${data.columns.length} columns`}>
      <div className="overflow-x-auto rounded-lg border border-panel-border">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.04] sticky top-0 z-10 backdrop-blur-sm">
            <tr>
              {data.columns.map((c) => {
                const stat = data.stats[c];
                return (
                  <th key={c} className="px-3 py-2 text-left font-mono text-xs text-white/75 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {c}
                      {stat && (
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                            stat.dtype === "numeric"
                              ? "border-neon-cyan/30 text-neon-cyan/80 bg-neon-cyan/5"
                              : "border-neon-purple/30 text-neon-purple/90 bg-neon-purple/5"
                          }`}
                        >
                          {stat.dtype === "numeric" ? "num" : "cat"}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-white/40 font-normal mt-0.5">
                      {stat?.unique} unique
                      {stat?.nulls ? ` · ${stat.nulls} null` : ""}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {data.preview.map((row, i) => (
              <tr
                key={i}
                className="border-t border-panel-border even:bg-white/[0.015] hover:bg-neon-cyan/[0.04] transition-colors"
              >
                {data.columns.map((c) => (
                  <td key={c} className="px-3 py-2 font-mono text-xs text-white/85 whitespace-nowrap">
                    {String(row[c] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
