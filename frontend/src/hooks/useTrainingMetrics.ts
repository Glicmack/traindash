"use client";

import { useCallback, useMemo, useState } from "react";
import { useWebSocket } from "./useWebSocket";
import { wsUrl } from "@/lib/api";
import type {
  Framework,
  MediaUpdateMessage,
  MetricPoint,
  RunMetaMessage,
  RunStatus,
  SystemMetricsMessage,
  TaskType,
  TrainingCompleteMessage,
  TrainingStartedMessage,
  WSMessage,
} from "@/lib/types";

const SYSTEM_METRICS_RING = 120; // ~10 min at 5s

export interface TrainingState {
  metrics: MetricPoint[];
  status: RunStatus;
  meta: {
    name: string | null;
    source: "builtin" | "external" | null;
    framework: Framework | null;
    taskType: TaskType | null;
    featureNames: string[];
    classNames: string[];
  };
  trainingStarted: TrainingStartedMessage | null;
  trainingComplete: TrainingCompleteMessage | null;
  errorMessage: string | null;
  startedAt: number | null;
  mediaTags: Record<string, number[]>;          // tag -> sorted unique steps with media
  systemMetrics: SystemMetricsMessage[];        // ring buffer
}

const initial: TrainingState = {
  metrics: [],
  status: "waiting",
  meta: { name: null, source: null, framework: null, taskType: null, featureNames: [], classNames: [] },
  trainingStarted: null,
  trainingComplete: null,
  errorMessage: null,
  startedAt: null,
  mediaTags: {},
  systemMetrics: [],
};

function isMetricPoint(msg: WSMessage): msg is MetricPoint & { type?: undefined } {
  return msg && (msg as { type?: string }).type === undefined && typeof (msg as MetricPoint).step === "number";
}

export function useTrainingMetrics(runId: string) {
  const [state, setState] = useState<TrainingState>(initial);

  const handleMessage = useCallback((msg: WSMessage) => {
    setState((prev) => {
      if (isMetricPoint(msg)) {
        const existingIdx = prev.metrics.findIndex((m) => m.step === msg.step);
        let metrics: MetricPoint[];
        if (existingIdx >= 0) {
          // de-dupe (e.g. React StrictMode replay on re-mount): replace, don't append
          metrics = [...prev.metrics];
          metrics[existingIdx] = msg;
        } else {
          metrics = [...prev.metrics, msg];
        }
        return {
          ...prev,
          metrics,
          status: prev.status === "complete" ? "complete" : "running",
          startedAt: prev.startedAt ?? Date.now(),
        };
      }

      switch (msg.type) {
        case "run_meta": {
          const m = msg as RunMetaMessage;
          // Seed mediaTags with empty arrays for known tags so the gallery
          // appears immediately on connect; actual steps fill in via listMedia()
          // or subsequent media_update messages.
          const seededTags: Record<string, number[]> = { ...prev.mediaTags };
          (m.media_tags || []).forEach((t) => { if (!(t in seededTags)) seededTags[t] = []; });
          return {
            ...prev,
            status: m.status,
            meta: {
              name: m.name,
              source: m.source,
              framework: m.framework ?? null,
              taskType: m.task_type ?? null,
              featureNames: m.feature_names || [],
              classNames: m.class_names || [],
            },
            mediaTags: seededTags,
          };
        }
        case "training_started": {
          const m = msg as TrainingStartedMessage;
          return {
            ...prev,
            status: "running",
            trainingStarted: m,
            meta: {
              ...prev.meta,
              taskType: m.task_type,
              featureNames: m.feature_names,
              classNames: m.class_names,
            },
            startedAt: Date.now(),
          };
        }
        case "training_complete": {
          return {
            ...prev,
            status: "complete",
            trainingComplete: msg as TrainingCompleteMessage,
          };
        }
        case "error": {
          return { ...prev, status: "error", errorMessage: (msg as { message: string }).message };
        }
        case "media_update": {
          const m = msg as MediaUpdateMessage;
          const existing = prev.mediaTags[m.tag] || [];
          const next = existing.includes(m.step) ? existing : [...existing, m.step].sort((a, b) => a - b);
          return { ...prev, mediaTags: { ...prev.mediaTags, [m.tag]: next } };
        }
        case "system_metrics": {
          const m = msg as SystemMetricsMessage;
          const buf = [...prev.systemMetrics, m];
          if (buf.length > SYSTEM_METRICS_RING) buf.splice(0, buf.length - SYSTEM_METRICS_RING);
          return { ...prev, systemMetrics: buf };
        }
        default:
          return prev;
      }
    });
  }, []);

  const url = useMemo(() => (runId ? wsUrl(`/ws/dashboard/${runId}`) : ""), [runId]);
  const { status: wsStatus } = useWebSocket<WSMessage>({ url, onMessage: handleMessage, enabled: !!runId });

  const last = state.metrics[state.metrics.length - 1];
  const availablePanels = useMemo(() => ({
    loss: state.metrics.some((m) => m.train_loss != null || m.val_loss != null),
    accuracy: state.metrics.some((m) => m.train_accuracy != null || m.val_accuracy != null),
    confusion: !!last?.confusion_matrix,
    featureImportance: !!last?.feature_importance && Object.keys(last.feature_importance).length > 0,
    scatter: !!last?.predictions_vs_actual,
    customMetrics: Object.keys(last?.custom_metrics || {}),
  }), [state.metrics, last]);

  return { ...state, last, availablePanels, wsStatus };
}
