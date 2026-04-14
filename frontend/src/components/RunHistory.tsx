"use client";

import { useEffect, useMemo, useState } from "react";
import { Trash2, Download, Loader2 } from "lucide-react";
import { listRuns, deleteRun, modelDownloadUrl } from "@/lib/api";
import type { RunSource, RunStatus, RunSummary } from "@/lib/types";

interface RunHistoryProps {
  selected: string[];
  onSelectChange: (ids: string[]) => void;
  refreshKey?: number;
}

type SourceFilter = "all" | RunSource;
type StatusFilter = "all" | RunStatus;

export function RunHistory({ selected, onSelectChange, refreshKey }: RunHistoryProps) {
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [frameworkFilter, setFrameworkFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const load = () => {
    setLoading(true);
    listRuns()
      .then((r) => setRuns(r.runs))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [refreshKey]);

  const frameworks = useMemo(() => {
    const set = new Set<string>();
    runs.forEach((r) => r.framework && set.add(r.framework));
    return Array.from(set).sort();
  }, [runs]);

  const filtered = useMemo(() => {
    return runs.filter((r) => {
      if (sourceFilter !== "all" && r.source !== sourceFilter) return false;
      if (frameworkFilter !== "all" && r.framework !== frameworkFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [runs, sourceFilter, frameworkFilter, statusFilter]);

  const toggle = (id: string) => {
    if (selected.includes(id)) onSelectChange(selected.filter((x) => x !== id));
    else onSelectChange([...selected, id]);
  };

  const onDelete = async (id: string) => {
    await deleteRun(id);
    onSelectChange(selected.filter((x) => x !== id));
    load();
  };

  if (loading) {
    return (
      <div className="panel p-8 flex items-center justify-center">
        <Loader2 className="w-5 h-5 text-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 items-center">
        <Filter label="Source" value={sourceFilter} onChange={(v) => setSourceFilter(v as SourceFilter)}
          options={[["all", "all"], ["builtin", "builtin"], ["external", "external"]]} />
        <Filter label="Framework" value={frameworkFilter} onChange={setFrameworkFilter}
          options={[["all", "all"], ...frameworks.map((f) => [f, f] as [string, string])]} />
        <Filter label="Status" value={statusFilter} onChange={(v) => setStatusFilter(v as StatusFilter)}
          options={[["all", "all"], ["waiting", "waiting"], ["running", "running"], ["complete", "complete"], ["error", "error"]]} />
        <div className="ml-auto text-xs text-white/40 font-mono">
          {filtered.length} of {runs.length} runs
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel p-8 text-center text-white/40">No runs match the current filters.</div>
      ) : (
        <div className="panel overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-white/5">
              <tr className="text-xs uppercase tracking-wider text-white/50 font-mono">
                <th className="px-3 py-2 text-left w-8"></th>
                <th className="px-3 py-2 text-left">Run</th>
                <th className="px-3 py-2 text-left">Source</th>
                <th className="px-3 py-2 text-left">Framework</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2 text-right">Val acc</th>
                <th className="px-3 py-2 text-right">R²</th>
                <th className="px-3 py-2 text-right">Epochs</th>
                <th className="px-3 py-2 text-right">Created</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const isSel = selected.includes(r.run_id);
                return (
                  <tr
                    key={r.run_id}
                    className={`border-t border-panel-border text-sm transition-colors ${isSel ? "bg-accent/5" : "hover:bg-white/5"}`}
                  >
                    <td className="px-3 py-2">
                      <input type="checkbox" checked={isSel} onChange={() => toggle(r.run_id)} className="accent-accent" />
                    </td>
                    <td className="px-3 py-2">
                      <a href={`/dashboard/${r.run_id}`} className="text-white/90 hover:text-accent">
                        {r.name}
                      </a>
                      <div className="font-mono text-[10px] text-white/30 mt-0.5">{r.run_id}</div>
                    </td>
                    <td className="px-3 py-2"><SourceBadge source={r.source} /></td>
                    <td className="px-3 py-2 text-white/60">{r.framework ?? "—"}</td>
                    <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                    <td className="px-3 py-2 text-right font-mono text-accent">
                      {r.final_val_accuracy != null ? `${(r.final_val_accuracy * 100).toFixed(1)}%` : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-white/80">
                      {r.final_r2 != null ? r.final_r2.toFixed(3) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-white/60">{r.epochs}</td>
                    <td className="px-3 py-2 text-right text-white/40 text-xs">
                      {r.created_at ? new Date(r.created_at * 1000).toLocaleString() : "—"}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-1">
                        {r.has_model && (
                          <a href={modelDownloadUrl(r.run_id)} download className="p-1.5 rounded hover:bg-white/10 text-white/60 hover:text-accent" title="Download model">
                            <Download className="w-4 h-4" />
                          </a>
                        )}
                        <button onClick={() => onDelete(r.run_id)} className="p-1.5 rounded hover:bg-err/20 text-white/60 hover:text-err" title="Delete run">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Filter({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="label">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-panel border border-panel-border rounded-md px-2 py-1 text-sm font-mono text-white focus:outline-none focus:border-accent"
      >
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}

function SourceBadge({ source }: { source: RunSource }) {
  const cls = source === "builtin" ? "border-accent/40 text-accent" : "border-accent-2/40 text-accent-2";
  return <span className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-mono ${cls}`}>{source}</span>;
}

function StatusBadge({ status }: { status: RunStatus }) {
  const cls: Record<RunStatus, string> = {
    waiting: "border-white/20 text-white/60",
    running: "border-accent/40 text-accent",
    complete: "border-ok/40 text-ok",
    error: "border-err/40 text-err",
  };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-mono ${cls[status]}`}>{status}</span>;
}
