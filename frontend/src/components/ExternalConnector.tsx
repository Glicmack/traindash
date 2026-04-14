"use client";

import { useState } from "react";
import { Copy, Check, ArrowRight, Loader2, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { CodeSnippets } from "./CodeSnippets";
import { API_URL, createExternalRun } from "@/lib/api";
import type { CreateExternalRunResponse, Framework, TaskType } from "@/lib/types";

const FRAMEWORKS: { value: Framework; label: string }[] = [
  { value: "pytorch", label: "PyTorch" },
  { value: "tensorflow", label: "TensorFlow" },
  { value: "jax", label: "JAX" },
  { value: "sklearn", label: "scikit-learn" },
  { value: "huggingface", label: "HuggingFace" },
  { value: "other", label: "Other" },
];

const TASK_TYPES: { value: TaskType; label: string }[] = [
  { value: "classification", label: "Classification" },
  { value: "regression", label: "Regression" },
  { value: "generation", label: "Generation (LLM/GAN/Diffusion)" },
  { value: "rl", label: "Reinforcement Learning" },
  { value: "other", label: "Other" },
];

export function ExternalConnector() {
  const [name, setName] = useState("");
  const [framework, setFramework] = useState<Framework>("pytorch");
  const [taskType, setTaskType] = useState<TaskType>("classification");
  const [tags, setTags] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreateExternalRunResponse | null>(null);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await createExternalRun({
        name: name.trim() || "untitled run",
        framework,
        task_type: taskType,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      });
      setCreated(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create run");
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return <CreatedView response={created} />;
  }

  return (
    <Card title="New external run" subtitle="Set up credentials for your training script.">
      <div className="space-y-4">
        <Field label="Run name">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. resnet50-cifar10"
            className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-accent"
          />
        </Field>

        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Framework">
            <select
              value={framework}
              onChange={(e) => setFramework(e.target.value as Framework)}
              className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-accent"
            >
              {FRAMEWORKS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </Field>
          <Field label="Task type">
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as TaskType)}
              className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-accent"
            >
              {TASK_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
        </div>

        <Field label="Tags (optional, comma-separated)">
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="experiment, baseline"
            className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-accent"
          />
        </Field>

        {error && <div className="text-err text-sm">{error}</div>}

        <Button onClick={submit} disabled={busy}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
          Create run
        </Button>
      </div>
    </Card>
  );
}

function CreatedView({ response }: { response: CreateExternalRunResponse }) {
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="space-y-5">
      <Card title="Run created" subtitle="Copy these values into your training script. The API key is shown only once.">
        <div className="space-y-3">
          <CopyRow label="Run ID" value={response.run_id} />
          <CopyRow
            label="API Key"
            value={response.api_key}
            masked={!showKey}
            onToggle={() => setShowKey(!showKey)}
          />
          <CopyRow label="API URL" value={API_URL} />
        </div>

        <div className="mt-5 flex gap-3">
          <Link
            href={`/dashboard/${response.run_id}`}
            className="btn-primary"
          >
            Open dashboard →
          </Link>
        </div>
      </Card>

      <div>
        <p className="label mb-3">Drop this into your training script:</p>
        <CodeSnippets runId={response.run_id} apiKey={response.api_key} apiUrl={API_URL} />
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label block mb-2">{label}</label>
      {children}
    </div>
  );
}

function CopyRow({ label, value, masked, onToggle }: { label: string; value: string; masked?: boolean; onToggle?: () => void }) {
  const [copied, setCopied] = useState(false);
  const display = masked ? value.replace(/./g, "•") : value;

  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div>
      <div className="label mb-1">{label}</div>
      <div className="flex items-center gap-2 bg-panel border border-panel-border rounded-md px-3 py-2">
        <code className="flex-1 text-sm text-accent font-mono truncate">{display}</code>
        {onToggle && (
          <button onClick={onToggle} className="text-white/40 hover:text-white" title={masked ? "Show" : "Hide"}>
            {masked ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        )}
        <button onClick={copy} className="text-white/40 hover:text-accent" title="Copy">
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
