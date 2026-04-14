"use client";

import Link from "next/link";
import { Download, RefreshCw, BarChart3, CheckCircle2, AlertCircle, Loader2, Radio } from "lucide-react";
import { LossCurve } from "./charts/LossCurve";
import { AccuracyCurve } from "./charts/AccuracyCurve";
import { ConfusionMatrix } from "./charts/ConfusionMatrix";
import { FeatureImportance } from "./charts/FeatureImportance";
import { ScatterPlot } from "./charts/ScatterPlot";
import { CustomMetrics } from "./charts/CustomMetrics";
import { MediaGallery } from "./charts/MediaGallery";
import { SystemMetricsPanel } from "./charts/SystemMetricsPanel";
import { EpochProgress } from "./charts/EpochProgress";
import { MetricHistoryTable } from "./MetricHistoryTable";
import { Card } from "./ui/Card";
import { useTrainingMetrics } from "@/hooks/useTrainingMetrics";
import { modelDownloadUrl } from "@/lib/api";
import type { RunStatus } from "@/lib/types";

interface TrainingDashboardProps {
  runId: string;
}

export function TrainingDashboard({ runId }: TrainingDashboardProps) {
  const state = useTrainingMetrics(runId);
  const { last, availablePanels } = state;
  const isComplete = state.status === "complete";
  const isError = state.status === "error";
  const hasModel = state.meta.source === "builtin" || isComplete;

  const headerLabel = state.meta.name || runId;

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="font-display text-3xl font-bold text-white">{headerLabel}</h1>
            <StatusBadge status={state.status} wsStatus={state.wsStatus} />
            {state.meta.source && <SourceBadge source={state.meta.source} />}
            {state.meta.framework && <Badge>{state.meta.framework}</Badge>}
            {state.meta.taskType && <Badge>{state.meta.taskType}</Badge>}
          </div>
          <p className="text-white/40 text-sm font-mono mt-1">run · {runId}</p>
        </div>
        {isComplete && (
          <div className="flex gap-2">
            {hasModel && (
              <a href={modelDownloadUrl(runId)} download className="btn-primary">
                <Download className="w-4 h-4" />
                Download model
              </a>
            )}
            <Link href="/" className="btn-ghost">
              <RefreshCw className="w-4 h-4" />
              New run
            </Link>
            <Link href="/history" className="btn-ghost">
              <BarChart3 className="w-4 h-4" />
              Compare runs
            </Link>
          </div>
        )}
      </header>

      {isError && (
        <Card>
          <div className="flex items-start gap-3 text-err">
            <AlertCircle className="w-5 h-5 mt-0.5" />
            <div>
              <div className="font-mono text-sm">{state.errorMessage}</div>
            </div>
          </div>
        </Card>
      )}

      {state.metrics.length === 0 && !isError && (
        <Card>
          <div className="flex items-center gap-3 text-white/60">
            <Radio className="w-5 h-5 animate-pulse text-accent" />
            <span>Waiting for first metric…</span>
          </div>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        {availablePanels.loss && <LossCurve metrics={state.metrics} />}
        {availablePanels.accuracy && <AccuracyCurve metrics={state.metrics} />}
        {availablePanels.confusion && last?.confusion_matrix && (
          <ConfusionMatrix matrix={last.confusion_matrix} classNames={state.meta.classNames} />
        )}
        {availablePanels.featureImportance && last?.feature_importance && (
          <FeatureImportance importance={last.feature_importance} />
        )}
        {availablePanels.scatter && last?.predictions_vs_actual && (
          <ScatterPlot
            predicted={last.predictions_vs_actual.predicted}
            actual={last.predictions_vs_actual.actual}
          />
        )}
        <CustomMetrics metrics={state.metrics} keys={availablePanels.customMetrics} />
      </div>

      {Object.keys(state.mediaTags).length > 0 && (
        <MediaGallery runId={runId} mediaTags={state.mediaTags} />
      )}

      {state.systemMetrics.length > 0 && (
        <SystemMetricsPanel samples={state.systemMetrics} />
      )}

      {state.metrics.length > 0 && (
        <EpochProgress metrics={state.metrics} startedAt={state.startedAt} isComplete={isComplete} />
      )}

      {state.metrics.length > 0 && <MetricHistoryTable metrics={state.metrics} />}

      {isComplete && state.trainingComplete && (
        <Card title="Training complete" subtitle={state.trainingComplete.training_time_seconds ? `Finished in ${state.trainingComplete.training_time_seconds.toFixed(2)}s` : undefined}>
          <div className="flex items-center gap-3 text-ok">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-mono">{state.trainingComplete.summary || `Done after ${state.metrics.length} steps`}</span>
          </div>
        </Card>
      )}
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center px-2 py-0.5 rounded border border-panel-border text-xs font-mono text-white/60">{children}</span>;
}

function SourceBadge({ source }: { source: "builtin" | "external" }) {
  const cls = source === "builtin"
    ? "border-accent/40 text-accent"
    : "border-accent-2/40 text-accent-2";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-mono ${cls}`}>
      {source}
    </span>
  );
}

function StatusBadge({ status, wsStatus }: { status: RunStatus; wsStatus: string }) {
  const map: Record<RunStatus, { text: string; color: string; pulse?: boolean }> = {
    waiting: { text: "Waiting", color: "text-white/60 border-white/20", pulse: true },
    running: { text: "Running", color: "text-accent border-accent/40", pulse: true },
    complete: { text: "Complete", color: "text-ok border-ok/40" },
    error: { text: "Error", color: "text-err border-err/40" },
  };
  const cfg = map[status];
  if (status === "running" && wsStatus !== "open") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-mono text-warn border-warn/40">
        <Loader2 className="w-3 h-3 animate-spin" />
        Reconnecting
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-mono ${cfg.color}`}>
      {cfg.pulse && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
      {cfg.text}
    </span>
  );
}
