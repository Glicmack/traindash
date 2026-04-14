import type { DatasetSummary } from "@/lib/types";
import { Card } from "./ui/Card";

interface DataPreviewProps {
  data: DatasetSummary;
}

export function DataPreview({ data }: DataPreviewProps) {
  return (
    <Card title="Dataset preview" subtitle={`${data.filename} · ${data.rows} rows · ${data.columns.length} columns`}>
      <div className="overflow-x-auto rounded-lg border border-panel-border">
        <table className="w-full text-sm">
          <thead className="bg-white/5">
            <tr>
              {data.columns.map((c) => {
                const stat = data.stats[c];
                return (
                  <th key={c} className="px-3 py-2 text-left font-mono text-xs text-white/60">
                    <div>{c}</div>
                    <div className="text-[10px] text-white/30">
                      {stat?.dtype} · {stat?.unique} unique
                      {stat?.nulls ? ` · ${stat.nulls} null` : ""}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {data.preview.map((row, i) => (
              <tr key={i} className="border-t border-panel-border">
                {data.columns.map((c) => (
                  <td key={c} className="px-3 py-2 font-mono text-xs text-white/80">{String(row[c] ?? "")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
