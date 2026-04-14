"use client";

import { useState } from "react";
import { Loader2, Play } from "lucide-react";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import type { DatasetSummary, Hyperparams, ModelType, TaskType } from "@/lib/types";
import { startTraining } from "@/lib/api";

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

const MODEL_OPTIONS: { value: ModelType; label: string; desc: string }[] = [
  { value: "mlp", label: "MLP", desc: "Multi-layer perceptron — works for any tabular data" },
  { value: "tabular_cnn", label: "Tabular CNN", desc: "1D convolutional net over features" },
  { value: "logistic_regression", label: "Logistic Regression", desc: "Simple linear baseline" },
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
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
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
      onStarted(run_id, target, modelType);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to start training");
      setBusy(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <Card title="Model" subtitle="Pick architecture and target">
        <div className="space-y-4">
          <div>
            <label className="label block mb-2">Target column</label>
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-accent"
            >
              {dataset.columns.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label block mb-2">Task type</label>
            <div className="flex gap-2">
              {(["auto", "classification", "regression"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setTaskOverride(opt)}
                  className={`flex-1 py-1.5 rounded-md font-mono text-xs border transition-all ${
                    taskOverride === opt
                      ? "border-accent/60 text-accent bg-accent/10"
                      : "border-panel-border text-white/60 hover:bg-white/5"
                  }`}
                >
                  {opt === "auto" ? `auto (${detectedTask})` : opt}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label block mb-2">Architecture</label>
            <div className="grid gap-2">
              {MODEL_OPTIONS.map((m) => (
                <label
                  key={m.value}
                  className={`cursor-pointer panel p-3 transition-all ${modelType === m.value ? "border-accent/60 shadow-glow" : "hover:border-white/20"}`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="model"
                      checked={modelType === m.value}
                      onChange={() => setModelType(m.value)}
                      className="mt-1 accent-accent"
                    />
                    <div>
                      <div className="font-mono text-sm text-white">{m.label}</div>
                      <div className="text-xs text-white/50">{m.desc}</div>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card title="Hyperparameters">
        <div className="space-y-4">
          <SliderRow
            label="Learning rate"
            value={lr}
            display={lr.toExponential(2)}
            min={Math.log(0.0001)}
            max={Math.log(0.5)}
            step={0.01}
            onChange={(v) => setLr(parseFloat(Math.exp(v).toPrecision(2)))}
            inputValue={Math.log(lr)}
            isLog
          />
          <SliderRow
            label="Epochs"
            value={epochs}
            display={String(epochs)}
            min={5}
            max={500}
            step={5}
            onChange={(v) => setEpochs(Math.round(v))}
          />
          <div>
            <label className="label block mb-2">Batch size</label>
            <div className="flex gap-2">
              {[16, 32, 64, 128, 256].map((bs) => (
                <button
                  key={bs}
                  type="button"
                  onClick={() => setBatchSize(bs)}
                  className={`flex-1 py-2 rounded-md font-mono text-xs border transition-all ${
                    batchSize === bs
                      ? "border-accent/60 text-accent bg-accent/10"
                      : "border-panel-border text-white/60 hover:bg-white/5"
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
                className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-accent"
              />
            </div>
          )}
          {modelType === "tabular_cnn" && (
            <SliderRow
              label="Filters"
              value={nFilters}
              display={String(nFilters)}
              min={4}
              max={64}
              step={4}
              onChange={(v) => setNFilters(Math.round(v))}
            />
          )}
          {modelType !== "logistic_regression" && (
            <SliderRow
              label="Dropout"
              value={dropout}
              display={dropout.toFixed(2)}
              min={0}
              max={0.5}
              step={0.05}
              onChange={(v) => setDropout(parseFloat(v.toFixed(2)))}
            />
          )}
        </div>
      </Card>

      <div className="lg:col-span-2 flex items-center justify-between gap-4">
        {error && <div className="text-err text-sm flex-1">{error}</div>}
        <div className="ml-auto">
          <Button onClick={submit} disabled={busy || !target} className="px-6 py-3">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Start training
          </Button>
        </div>
      </div>
    </div>
  );
}

interface SliderRowProps {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  inputValue?: number;
  isLog?: boolean;
}

function SliderRow({ label, display, min, max, step, onChange, inputValue, value, isLog }: SliderRowProps) {
  return (
    <div>
      <div className="flex justify-between mb-2">
        <label className="label">{label}</label>
        <span className="font-mono text-xs text-accent">{display}</span>
      </div>
      <input
        type="range"
        value={isLog ? inputValue : value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-accent"
      />
    </div>
  );
}
