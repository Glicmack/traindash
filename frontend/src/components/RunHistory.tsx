"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Download, Loader2 } from "lucide-react";
import { listRuns, deleteRun, modelDownloadUrl } from "@/lib/api";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { fadeUp, staggerContainer, modalContent, modalOverlay } from "@/lib/motion";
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
  const [confirmDelete, setConfirmDelete] = useState<RunSummary | null>(null);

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
    setConfirmDelete(null);
    load();
  };

  if (loading) {
    return (
      <div className="panel p-12 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-6 h-6 text-neon-cyan animate-spin" />
        <p className="text-white/65 text-sm">Loading runs…</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <motion.div
        variants={staggerContainer(0.05, 0)}
        initial="hidden"
        animate="show"
        className="flex flex-wrap gap-3 items-center"
      >
        <motion.div variants={fadeUp}>
          <Filter label="Source" value={sourceFilter} onChange={(v) => setSourceFilter(v as SourceFilter)}
            options={[["all", "all"], ["builtin", "builtin"], ["external", "external"]]} />
        </motion.div>
        <motion.div variants={fadeUp}>
          <Filter label="Framework" value={frameworkFilter} onChange={setFrameworkFilter}
            options={[["all", "all"], ...frameworks.map((f) => [f, f] as [string, string])]} />
        </motion.div>
        <motion.div variants={fadeUp}>
          <Filter label="Status" value={statusFilter} onChange={(v) => setStatusFilter(v as StatusFilter)}
            options={[["all", "all"], ["waiting", "waiting"], ["running", "running"], ["complete", "complete"], ["error", "error"]]} />
        </motion.div>
        <motion.div variants={fadeUp} className="ml-auto text-xs text-white/55 font-mono">
          {filtered.length} of {runs.length} runs
        </motion.div>
      </motion.div>

      {filtered.length === 0 ? (
        <Card>
          <div className="py-10 text-center text-white/65">
            No runs match the current filters.
          </div>
        </Card>
      ) : (
        <div className="panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-white/[0.04] sticky top-0 z-10 backdrop-blur-sm">
                <tr className="text-[11px] uppercase tracking-wider text-white/65 font-mono">
                  <th className="px-3 py-2.5 text-left w-8"></th>
                  <th className="px-3 py-2.5 text-left">Run</th>
                  <th className="px-3 py-2.5 text-left">Source</th>
                  <th className="px-3 py-2.5 text-left">Framework</th>
                  <th className="px-3 py-2.5 text-left">Status</th>
                  <th className="px-3 py-2.5 text-right">Val acc</th>
                  <th className="px-3 py-2.5 text-right">R²</th>
                  <th className="px-3 py-2.5 text-right">Epochs</th>
                  <th className="px-3 py-2.5 text-right">Created</th>
                  <th className="px-3 py-2.5"></th>
                </tr>
              </thead>
              <motion.tbody variants={staggerContainer(0.03, 0)} initial="hidden" animate="show">
                {filtered.map((r) => {
                  const isSel = selected.includes(r.run_id);
                  return (
                    <motion.tr
                      key={r.run_id}
                      variants={fadeUp}
                      className={`border-t border-panel-border text-sm transition-colors group ${
                        isSel ? "bg-neon-cyan/5" : "even:bg-white/[0.012] hover:bg-neon-cyan/[0.04]"
                      }`}
                    >
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={isSel}
                          onChange={() => toggle(r.run_id)}
                          className="accent-neon-cyan w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <a href={`/dashboard/${r.run_id}`} className="text-white/95 hover:text-neon-cyan transition-colors font-medium">
                          {r.name}
                        </a>
                        <div className="font-mono text-[10px] text-white/45 mt-0.5">{r.run_id}</div>
                      </td>
                      <td className="px-3 py-2"><SourceBadge source={r.source} /></td>
                      <td className="px-3 py-2 text-white/75">{r.framework ?? "—"}</td>
                      <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                      <td className="px-3 py-2 text-right font-mono text-neon-cyan font-semibold">
                        {r.final_val_accuracy != null ? `${(r.final_val_accuracy * 100).toFixed(1)}%` : "—"}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-white/85">
                        {r.final_r2 != null ? r.final_r2.toFixed(3) : "—"}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-white/65">{r.epochs}</td>
                      <td className="px-3 py-2 text-right text-white/55 text-xs">
                        {r.created_at ? new Date(r.created_at * 1000).toLocaleString() : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                          {r.has_model && (
                            <a href={modelDownloadUrl(r.run_id)} download className="p-1.5 rounded hover:bg-white/10 text-white/65 hover:text-neon-cyan transition-colors" title="Download model">
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                          <button onClick={() => setConfirmDelete(r)} className="p-1.5 rounded hover:bg-err/20 text-white/65 hover:text-err transition-colors" title="Delete run">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </motion.tbody>
            </table>
          </div>
        </div>
      )}

      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            variants={modalOverlay}
            initial="hidden"
            animate="show"
            exit="exit"
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setConfirmDelete(null)}
          >
            <motion.div
              variants={modalContent}
              className="panel max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-xl text-white mb-2">Delete run?</h3>
              <p className="text-white/70 text-sm mb-1">
                <span className="font-mono text-neon-cyan">{confirmDelete.name}</span>
              </p>
              <p className="text-white/60 text-xs mb-5">
                {confirmDelete.run_id} · {confirmDelete.epochs} epochs · {confirmDelete.framework ?? "unknown"}
              </p>
              <p className="text-white/65 text-sm mb-5">This permanently deletes the run JSON and any saved model file. This action cannot be undone.</p>
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" onClick={() => setConfirmDelete(null)}>Cancel</Button>
                <Button variant="danger" onClick={() => onDelete(confirmDelete.run_id)}>
                  <Trash2 className="w-4 h-4" /> Delete
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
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
        className="bg-panel border border-panel-border rounded-md px-2 py-1 text-sm font-mono text-white focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/40 transition-all hover:border-white/20"
      >
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}

function SourceBadge({ source }: { source: RunSource }) {
  const cls = source === "builtin"
    ? "border-neon-cyan/40 text-neon-cyan bg-neon-cyan/5"
    : "border-neon-amber/40 text-neon-amber bg-neon-amber/5";
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-mono ${cls}`}>{source}</span>;
}

function StatusBadge({ status }: { status: RunStatus }) {
  const cls: Record<RunStatus, string> = {
    waiting: "border-white/20 text-white/65 bg-panel",
    running: "border-neon-cyan/40 text-neon-cyan bg-neon-cyan/5 animate-pulse-glow",
    complete: "border-ok/40 text-ok bg-ok/5",
    error: "border-err/40 text-err bg-err/5",
  };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-mono ${cls[status]}`}>{status}</span>;
}
