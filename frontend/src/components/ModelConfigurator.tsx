"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Play } from "lucide-react";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import type { DatasetSummary, Hyperparams, ModelType, TaskType } from "@/lib/types";
import { startTraining } from "@/lib/api";
import { useToast } from "./ui/ToastProvider";

interface ModelConfiguratorProps {
  dataset: DatasetSummary;
  onStarted: (runId: string, target: string, modelType: ModelType) => void;
}

function detectTaskType(dataset: DatasetSummary, target: string): TaskType {
  const stat = dataset.stats[target];
  if (!stat) return "classification";
  if (stat.dtype === "categorical") return "classification";
  if (stat.unique <= 20) return "classification";
  return "regression";
}

const MODEL_OPTIONS: { value: ModelType; label: string; desc: string; color: string }[] = [
  { value: "mlp", label: "MLP", desc: "Multi-layer perceptron — works for any tabular data", color: "cyan" },
  { value: "tabular_cnn", label: "Tabular CNN", desc: "1D convolutional net over features", color: "magenta" },
  { value: "logistic_regression", label: "Logistic Regression", desc: "Simple linear baseline", color: "purple" },
];

export function ModelConfigurator({ dataset, onStarted }: ModelConfiguratorProps) {
  const [target, setTarget] = useState<string>(dataset.columns[dataset.columns.length - 1] || "");
  const detectedTask = detectTaskType(dataset, target);
  const [taskOverride, setTaskOverride] = useState<TaskType | "auto">("auto");
  const taskType: TaskType = taskOverride === "auto" ? detectedTask : taskOverride;
  const [modelType, setModelType] = useState<ModelType>("mlp");
  const [lr, setLr] = useState(0.01);
  const [epochs, setEpochs] = useState(50);
  const [batchSize, setBatchSize] = useState(32);
  const [dropout, setDropout] = useState(0.2);
  const [hidden, setHidden] = useState("64,32");
  const [nFilters, setNFilters] = useState(16);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const submit = async () => {
    setBusy(true);
    const hidden_sizes = hidden
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n > 0);

    const hyperparams: Hyperparams = {
      learning_rate: lr,
      epochs,
      batch_size: batchSize,
      hidden_sizes: hidden_sizes.length ? hidden_sizes : [64, 32],
      dropout,
      n_filters: nFilters,
      kernel_size: 3,
    };

    try {
      const { run_id } = await startTraining({
        dataset_id: dataset.dataset_id,
        target_column: target,
        model_type: modelType,
        task_type: taskType,
        hyperparams,
      });
      toast.push("success", "Training started", { subtitle: run_id });
      onStarted(run_id, target, modelType);
    } catch (e) {
      toast.push("error", "Failed to start training", { subtitle: e instanceof Error ? e.message : undefined });
      setBusy(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-4 sm:gap-5">
      <Card title="Model" subtitle="Pick architecture and target">
        <div className="space-y-4">
          <div>
            <label className="label block mb-2">Target column</label>
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/40 transition-all"
            >
              {dataset.columns.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label block mb-2">Task type</label>
            <div className="grid grid-cols-3 gap-2">
              {(["auto", "classification", "regression"] as const).map((opt) => {
                const active = taskOverride === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setTaskOverride(opt)}
                    className={`py-2 px-2 rounded-md font-mono text-[11px] sm:text-xs border transition-all ${
                      active
                        ? "border-neon-cyan/60 text-neon-cyan bg-neon-cyan/10 shadow-glow-sm"
                        : "border-panel-border text-white/65 hover:bg-white/5 hover:border-white/20"
                    }`}
                  >
                    {opt === "auto" ? `auto (${detectedTask})` : opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label block mb-2">Architecture</label>
            <div className="grid gap-2">
              {MODEL_OPTIONS.map((m) => {
                const active = modelType === m.value;
                const activeColor = m.color === "cyan" ? "border-neon-cyan/60 shadow-glow" : m.color === "magenta" ? "border-neon-magenta/60 shadow-glow-magenta" : "border-neon-purple/60 shadow-glow-purple";
                return (
                  <label
                    key={m.value}
                    className={`block cursor-pointer panel p-3 transition-all duration-200 hover:scale-[1.01] ${active ? activeColor : "hover:border-white/20"}`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="model"
                        checked={active}
                        onChange={() => setModelType(m.value)}
                        className="mt-1 accent-neon-cyan"
                      />
                      <div>
                        <div className="font-mono text-sm text-white">{m.label}</div>
                        <div className="text-xs text-white/65 mt-0.5">{m.desc}</div>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <Card title="Hyperparameters">
        <div className="space-y-5">
          <Slider
            label="Learning rate"
            display={lr.toExponential(2)}
            min={Math.log(0.0001)}
            max={Math.log(0.5)}
            step={0.01}
            value={Math.log(lr)}
            onChange={(v) => setLr(parseFloat(Math.exp(v).toPrecision(2)))}
          />
          <Slider
            label="Epochs"
            display={String(epochs)}
            min={5}
            max={500}
            step={5}
            value={epochs}
            onChange={(v) => setEpochs(Math.round(v))}
          />

          <div>
            <label className="label block mb-2">Batch size</label>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {[16, 32, 64, 128, 256].map((bs) => (
                <button
                  key={bs}
                  type="button"
                  onClick={() => setBatchSize(bs)}
                  className={`py-2 rounded-md font-mono text-xs border transition-all ${
                    batchSize === bs
                      ? "border-neon-cyan/60 text-neon-cyan bg-neon-cyan/10 shadow-glow-sm"
                      : "border-panel-border text-white/65 hover:bg-white/5"
                  }`}
                >
                  {bs}
                </button>
              ))}
            </div>
          </div>

          {modelType === "mlp" && (
            <div>
              <label className="label block mb-2">Hidden layers (comma-sep)</label>
              <input
                value={hidden}
                onChange={(e) => setHidden(e.target.value)}
                placeholder="64,32"
                className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/40 transition-all"
              />
            </div>
          )}
          {modelType === "tabular_cnn" && (
            <Slider
              label="Filters"
              display={String(nFilters)}
              min={4}
              max={64}
              step={4}
              value={nFilters}
              onChange={(v) => setNFilters(Math.round(v))}
            />
          )}
          {modelType !== "logistic_regression" && (
            <Slider
              label="Dropout"
              display={dropout.toFixed(2)}
              min={0}
              max={0.5}
              step={0.05}
              value={dropout}
              onChange={(v) => setDropout(parseFloat(v.toFixed(2)))}
            />
          )}
        </div>
      </Card>

      <div className="lg:col-span-2 flex justify-end pt-2">
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button onClick={submit} disabled={busy || !target} size="lg" className="px-6 py-3 animate-pulse-glow">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Start training
          </Button>
        </motion.div>
      </div>
    </div>
  );
}

function Slider({
  label, value, display, min, max, step, onChange,
}: {
  label: string; value: number; display: string; min: number; max: number; step: number; onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex justify-between mb-2">
        <label className="label">{label}</label>
        <span className="font-mono text-xs text-neon-cyan bg-neon-cyan/10 px-2 py-0.5 rounded border border-neon-cyan/20">
          {display}
        </span>
      </div>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="slider-neon"
        style={{ "--fill": `${pct}%` } as React.CSSProperties}
      />
    </div>
  );
}
