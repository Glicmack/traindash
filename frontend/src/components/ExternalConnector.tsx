"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Copy, Check, ArrowRight, Loader2, Eye, EyeOff, Sparkles } from "lucide-react";
import Link from "next/link";
import { Card } from "./ui/Card";
import { Button } from "./ui/Button";
import { CodeSnippets } from "./CodeSnippets";
import { fadeUp, staggerContainer, scaleIn } from "@/lib/motion";
import { API_URL, createExternalRun } from "@/lib/api";
import type { CreateExternalRunResponse, Framework, TaskType } from "@/lib/types";
import { useToast } from "./ui/ToastProvider";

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
  const [created, setCreated] = useState<CreateExternalRunResponse | null>(null);
  const toast = useToast();

  const submit = async () => {
    setBusy(true);
    try {
      const res = await createExternalRun({
        name: name.trim() || "untitled run",
        framework,
        task_type: taskType,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      });
      toast.push("success", "Run created", { subtitle: res.run_id });
      setCreated(res);
    } catch (e) {
      toast.push("error", "Failed to create run", { subtitle: e instanceof Error ? e.message : undefined });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {created ? (
        <motion.div key="created" variants={staggerContainer(0.1, 0)} initial="hidden" animate="show">
          <CreatedView response={created} />
        </motion.div>
      ) : (
        <motion.div key="form" variants={fadeUp} initial="hidden" animate="show" exit={{ opacity: 0, y: -10 }}>
          <Card title="New external run" subtitle="Set up credentials for your training script.">
            <div className="space-y-4">
              <Field label="Run name">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. resnet50-cifar10"
                  className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/40 transition-all"
                />
              </Field>

              <div className="grid md:grid-cols-2 gap-4">
                <Field label="Framework">
                  <select
                    value={framework}
                    onChange={(e) => setFramework(e.target.value as Framework)}
                    className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/40 transition-all"
                  >
                    {FRAMEWORKS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </Field>
                <Field label="Task type">
                  <select
                    value={taskType}
                    onChange={(e) => setTaskType(e.target.value as TaskType)}
                    className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/40 transition-all"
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
                  className="w-full bg-panel border border-panel-border rounded-md px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-neon-cyan focus:ring-1 focus:ring-neon-cyan/40 transition-all"
                />
              </Field>

              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="inline-block">
                <Button onClick={submit} disabled={busy} loading={busy} size="lg">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  Create run
                </Button>
              </motion.div>
            </div>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CreatedView({ response }: { response: CreateExternalRunResponse }) {
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="space-y-5">
      <motion.div variants={scaleIn}>
        <Card
          title="Run created"
          subtitle="Copy these into your training script. The API key is shown only once."
          right={
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", damping: 12, stiffness: 200, delay: 0.3 }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-ok/40 bg-ok/5 text-ok text-xs font-mono"
            >
              <Sparkles className="w-3 h-3" /> ready
            </motion.div>
          }
        >
          <motion.div variants={staggerContainer(0.08, 0.1)} initial="hidden" animate="show" className="space-y-3">
            <motion.div variants={fadeUp}>
              <CopyRow label="Run ID" value={response.run_id} />
            </motion.div>
            <motion.div variants={fadeUp}>
              <CopyRow
                label="API Key"
                value={response.api_key}
                masked={!showKey}
                onToggle={() => setShowKey(!showKey)}
              />
            </motion.div>
            <motion.div variants={fadeUp}>
              <CopyRow label="API URL" value={API_URL} />
            </motion.div>

            <motion.div variants={fadeUp} className="pt-2 flex flex-col sm:flex-row gap-2">
              <Link href={`/dashboard/${response.run_id}`} className="inline-flex">
                <Button size="lg">Open dashboard →</Button>
              </Link>
            </motion.div>
          </motion.div>
        </Card>
      </motion.div>

      <motion.div variants={fadeUp}>
        <p className="label mb-3">Drop this into your training script:</p>
        <CodeSnippets runId={response.run_id} apiKey={response.api_key} apiUrl={API_URL} />
      </motion.div>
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
      <div className="flex items-center gap-2 bg-panel border border-panel-border rounded-md px-3 py-2 hover:border-white/20 transition-colors">
        <code className="flex-1 text-sm text-neon-cyan font-mono truncate">{display}</code>
        {onToggle && (
          <button onClick={onToggle} className="text-white/55 hover:text-white transition-colors" title={masked ? "Show" : "Hide"}>
            {masked ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        )}
        <button onClick={copy} className="text-white/55 hover:text-neon-cyan transition-colors relative" title="Copy">
          <AnimatePresence mode="wait" initial={false}>
            {copied ? (
              <motion.span key="c" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} className="text-ok">
                <Check className="w-4 h-4" />
              </motion.span>
            ) : (
              <motion.span key="cp" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}>
                <Copy className="w-4 h-4" />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </div>
  );
}
