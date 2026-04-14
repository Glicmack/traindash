"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Download, RefreshCw, BarChart3, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { LossCurve } from "./charts/LossCurve";
import { AccuracyCurve } from "./charts/AccuracyCurve";
import { ConfusionMatrix } from "./charts/ConfusionMatrix";
import { FeatureImportance } from "./charts/FeatureImportance";
import { ScatterPlot } from "./charts/ScatterPlot";
import { CustomMetrics } from "./charts/CustomMetrics";
import { EpochProgress } from "./charts/EpochProgress";
import { MediaGallery } from "./charts/MediaGallery";
import { SystemMetricsPanel } from "./charts/SystemMetricsPanel";
import { MetricHistoryTable } from "./MetricHistoryTable";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { LiveDot } from "./ui/LiveDot";
import { EmptyState } from "./ui/EmptyState";
import { AnimatedNumber } from "./ui/AnimatedNumber";
import { Confetti } from "./ui/Confetti";
import { ThemeToggle } from "./ui/ThemeToggle";
import { GlossyHover } from "./ui/GlossyHover";
import { useTrainingMetrics } from "@/hooks/useTrainingMetrics";
import { modelDownloadUrl } from "@/lib/api";
import { fadeUp, staggerContainer, scaleIn } from "@/lib/motion";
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

  const [showConfetti, setShowConfetti] = useState(false);
  useEffect(() => {
    if (state.status === "complete") {
      setShowConfetti(true);
      const t = setTimeout(() => setShowConfetti(false), 4000);
      return () => clearTimeout(t);
    }
  }, [state.status]);

  const headerLabel = state.meta.name || runId;

  return (
    <motion.div
      variants={staggerContainer(0.06, 0.1)}
      initial="hidden"
      animate="show"
      className="space-y-4 sm:space-y-5"
    >
      <AnimatePresence>{showConfetti && <Confetti count={60} />}</AnimatePresence>

      <motion.header variants={fadeUp} className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
              <span className="gradient-text">{headerLabel}</span>
            </h1>
            <StatusBadge status={state.status} wsStatus={state.wsStatus} />
            {state.meta.source && <SourceBadge source={state.meta.source} />}
            {state.meta.framework && <Badge>{state.meta.framework}</Badge>}
            {state.meta.taskType && <Badge>{state.meta.taskType}</Badge>}
          </div>
          <p className="text-white/50 text-xs font-mono mt-1.5">run · {runId}</p>
        </div>
        <div className="flex items-center gap-2">
          {isComplete && (
            <>
              {hasModel && (
                <a href={modelDownloadUrl(runId)} download>
                  <Button size="md">
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">Download model</span>
                    <span className="sm:hidden">Download</span>
                  </Button>
                </a>
              )}
              <Link href="/">
                <Button variant="ghost" size="md">
                  <RefreshCw className="w-4 h-4" />
                  <span className="hidden sm:inline">New run</span>
                </Button>
              </Link>
              <Link href="/history">
                <Button variant="ghost" size="md">
                  <BarChart3 className="w-4 h-4" />
                  <span className="hidden sm:inline">Compare</span>
                </Button>
              </Link>
            </>
          )}
          <ThemeToggle />
        </div>
      </motion.header>

      {isError && (
        <motion.div variants={fadeUp}>
          <Card>
            <div className="flex items-start gap-3 text-err">
              <AlertCircle className="w-5 h-5 mt-0.5" />
              <div className="font-mono text-sm">{state.errorMessage}</div>
            </div>
          </Card>
        </motion.div>
      )}

      {state.metrics.length === 0 && !isError && (
        <motion.div variants={fadeUp}>
          <Card>
            <EmptyState
              variant="radar"
              title="Waiting for first metric…"
              subtitle="Your training script hasn't pushed anything yet. The dashboard will come alive the moment data starts flowing."
            />
          </Card>
        </motion.div>
      )}

      <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
        {availablePanels.loss && (
          <motion.div variants={fadeUp}>
            <GlossyHover>
              <LossCurve metrics={state.metrics} />
            </GlossyHover>
          </motion.div>
        )}
        {availablePanels.accuracy && (
          <motion.div variants={fadeUp}>
            <GlossyHover>
              <AccuracyCurve metrics={state.metrics} />
            </GlossyHover>
          </motion.div>
        )}
        {availablePanels.confusion && last?.confusion_matrix && (
          <motion.div variants={fadeUp}>
            <GlossyHover>
              <ConfusionMatrix matrix={last.confusion_matrix} classNames={state.meta.classNames} />
            </GlossyHover>
          </motion.div>
        )}
        {availablePanels.featureImportance && last?.feature_importance && (
          <motion.div variants={fadeUp}>
            <GlossyHover>
              <FeatureImportance importance={last.feature_importance} />
            </GlossyHover>
          </motion.div>
        )}
        {availablePanels.scatter && last?.predictions_vs_actual && (
          <motion.div variants={fadeUp}>
            <GlossyHover>
              <ScatterPlot
                predicted={last.predictions_vs_actual.predicted}
                actual={last.predictions_vs_actual.actual}
              />
            </GlossyHover>
          </motion.div>
        )}
        <CustomMetrics metrics={state.metrics} keys={availablePanels.customMetrics} />
      </div>

      {state.metrics.length > 0 && (
        <motion.div variants={fadeUp}>
          <EpochProgress
            metrics={state.metrics}
            startedAt={state.startedAt}
            isComplete={isComplete}
          />
        </motion.div>
      )}

      {Object.keys(state.mediaTags).length > 0 && (
        <motion.div variants={fadeUp}>
          <MediaGallery runId={runId} mediaTags={state.mediaTags} />
        </motion.div>
      )}

      {state.systemMetrics.length > 0 && (
        <motion.div variants={fadeUp}>
          <SystemMetricsPanel samples={state.systemMetrics} />
        </motion.div>
      )}

      {state.metrics.length > 0 && (
        <motion.div variants={fadeUp}>
          <MetricHistoryTable metrics={state.metrics} />
        </motion.div>
      )}

      {isComplete && state.trainingComplete && (
        <motion.div variants={scaleIn} initial="hidden" animate="show">
          <Card>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", damping: 12, stiffness: 150, delay: 0.2 }}
                className="w-14 h-14 rounded-full bg-ok/15 border border-ok/40 flex items-center justify-center text-ok shadow-[0_0_32px_rgba(34,197,94,0.35)]"
              >
                <CheckCircle2 className="w-8 h-8" />
              </motion.div>
              <div className="flex-1">
                <h3 className="font-display text-xl sm:text-2xl text-white font-bold">Training complete</h3>
                <p className="text-white/65 text-sm font-mono mt-0.5">
                  {state.trainingComplete?.summary || `Done after ${state.metrics.length} steps`}
                  {state.trainingComplete?.training_time_seconds &&
                    ` · ${state.trainingComplete.training_time_seconds.toFixed(2)}s`}
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full sm:w-auto">
                <FinalStat label="Val acc" value={(state.trainingComplete.final_metrics as Record<string, number> | undefined)?.val_accuracy} format={(v) => `${(v * 100).toFixed(1)}%`} accent />
                <FinalStat label="Val loss" value={(state.trainingComplete.final_metrics as Record<string, number> | undefined)?.val_loss} format={(v) => v.toFixed(4)} />
                <FinalStat label="Train loss" value={(state.trainingComplete.final_metrics as Record<string, number> | undefined)?.train_loss} format={(v) => v.toFixed(4)} />
                <FinalStat label="Steps" value={state.metrics.length} format={(v) => String(Math.round(v))} />
              </div>
            </div>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}

function FinalStat({ label, value, format, accent }: { label: string; value: number | undefined; format: (v: number) => string; accent?: boolean }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className={`font-mono text-xl sm:text-2xl font-semibold ${accent ? "text-neon-cyan" : "text-white"}`}>
        <AnimatedNumber value={value ?? null} format={format} />
      </div>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center px-2 py-0.5 rounded-md border border-panel-border text-[11px] font-mono text-white/65 bg-panel">{children}</span>;
}

function SourceBadge({ source }: { source: "builtin" | "external" }) {
  const cls = source === "builtin"
    ? "border-neon-cyan/40 text-neon-cyan bg-neon-cyan/5"
    : "border-neon-amber/40 text-neon-amber bg-neon-amber/5";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-mono ${cls}`}>
      {source}
    </span>
  );
}

function StatusBadge({ status, wsStatus }: { status: RunStatus; wsStatus: string }) {
  if (status === "running" && wsStatus !== "open") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-mono text-warn border-warn/40 bg-warn/5 animate-pulse-glow-amber">
        <Loader2 className="w-3 h-3 animate-spin" />
        Reconnecting
      </span>
    );
  }

  const map: Record<RunStatus, { text: string; color: string; dot: "cyan" | "green" | "amber" | "red" | "purple"; bg: string; border: string; pulseClass?: string }> = {
    waiting: { text: "Waiting", color: "text-white/65", dot: "purple", bg: "bg-panel", border: "border-panel-border" },
    running: { text: "Training", color: "text-neon-cyan", dot: "cyan", bg: "bg-neon-cyan/5", border: "border-neon-cyan/40", pulseClass: "animate-pulse-glow" },
    complete: { text: "Complete", color: "text-ok", dot: "green", bg: "bg-ok/5", border: "border-ok/40" },
    error: { text: "Error", color: "text-err", dot: "red", bg: "bg-err/5", border: "border-err/40" },
  };
  const cfg = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-mono ${cfg.color} ${cfg.bg} ${cfg.border} ${cfg.pulseClass || ""}`}>
      <LiveDot color={cfg.dot} size="sm" pulse={status === "running" || status === "waiting"} />
      {cfg.text}
    </span>
  );
}
