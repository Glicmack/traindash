"use client";

import { useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { Copy, Check } from "lucide-react";
import { clsx } from "clsx";

type Tab = "sdk" | "pytorch" | "tensorflow" | "huggingface" | "raw";

interface CodeSnippetsProps {
  runId: string;
  apiKey: string;
  apiUrl: string;
}

export function CodeSnippets({ runId, apiKey, apiUrl }: CodeSnippetsProps) {
  const [active, setActive] = useState<Tab>("sdk");
  const [copied, setCopied] = useState(false);

  const tabs: { id: Tab; label: string }[] = [
    { id: "sdk", label: "Python SDK" },
    { id: "pytorch", label: "PyTorch" },
    { id: "tensorflow", label: "TensorFlow/Keras" },
    { id: "huggingface", label: "HuggingFace" },
    { id: "raw", label: "Raw Requests" },
  ];

  const snippets: Record<Tab, string> = {
    sdk: `# pip install -e path/to/sdk/python
from traindash import TrainDashClient

client = TrainDashClient(base_url="${apiUrl}")
run = client.attach(run_id="${runId}", api_key="${apiKey}")

for step in range(1, 51):
    # ... your training step ...
    run.log(
        step=step,
        total_steps=50,
        train_loss=train_loss,
        val_loss=val_loss,
        val_accuracy=val_acc,
    )

run.complete(summary="Done")`,

    pytorch: `import torch, requests

RUN_ID = "${runId}"
API_KEY = "${apiKey}"
BASE = "${apiUrl}"
headers = {"Authorization": f"Bearer {API_KEY}"}

for epoch in range(1, 51):
    # ... train + eval ...
    requests.post(f"{BASE}/api/external/{RUN_ID}/metric", json={
        "step": epoch,
        "total_steps": 50,
        "train_loss": train_loss,
        "val_loss": val_loss,
        "val_accuracy": val_acc,
    }, headers=headers)

requests.post(f"{BASE}/api/external/{RUN_ID}/complete",
              json={"summary": "Done"}, headers=headers)`,

    tensorflow: `import tensorflow as tf, requests

RUN_ID = "${runId}"
API_KEY = "${apiKey}"
BASE = "${apiUrl}"

class TrainDashCallback(tf.keras.callbacks.Callback):
    def on_epoch_end(self, epoch, logs=None):
        logs = logs or {}
        requests.post(f"{BASE}/api/external/{RUN_ID}/metric",
            headers={"Authorization": f"Bearer {API_KEY}"},
            json={
                "step": epoch + 1,
                "total_steps": self.params.get("epochs"),
                "train_loss": logs.get("loss"),
                "val_loss": logs.get("val_loss"),
                "train_accuracy": logs.get("accuracy"),
                "val_accuracy": logs.get("val_accuracy"),
            },
        )

model.fit(x, y, epochs=50, callbacks=[TrainDashCallback()])`,

    huggingface: `from transformers import TrainerCallback
import requests

RUN_ID = "${runId}"
API_KEY = "${apiKey}"
BASE = "${apiUrl}"

class TrainDashCallback(TrainerCallback):
    def on_log(self, args, state, control, logs=None, **kw):
        if not logs: return
        requests.post(f"{BASE}/api/external/{RUN_ID}/metric",
            headers={"Authorization": f"Bearer {API_KEY}"},
            json={
                "step": state.global_step,
                "total_steps": state.max_steps,
                "train_loss": logs.get("loss"),
                "val_loss": logs.get("eval_loss"),
                "learning_rate": logs.get("learning_rate"),
            },
        )

trainer = Trainer(..., callbacks=[TrainDashCallback()])
trainer.train()`,

    raw: `# No dependencies. Plain curl.
curl -X POST "${apiUrl}/api/external/${runId}/metric" \\
     -H "Authorization: Bearer ${apiKey}" \\
     -H "Content-Type: application/json" \\
     -d '{"step": 1, "total_steps": 50, "train_loss": 0.8, "val_loss": 0.9}'

curl -X POST "${apiUrl}/api/external/${runId}/complete" \\
     -H "Authorization: Bearer ${apiKey}" \\
     -H "Content-Type: application/json" \\
     -d '{"summary": "Done"}'`,
  };

  const copy = () => {
    navigator.clipboard.writeText(snippets[active]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="panel overflow-hidden">
      <LayoutGroup id="code-tabs">
        <div className="flex items-center border-b border-panel-border overflow-x-auto">
          <div className="flex flex-1">
            {tabs.map((t) => {
              const isActive = active === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActive(t.id)}
                  className={clsx(
                    "relative px-3 sm:px-4 py-3 text-xs sm:text-sm font-mono whitespace-nowrap transition-colors",
                    isActive ? "text-neon-cyan" : "text-white/55 hover:text-white/85",
                  )}
                >
                  <span className="relative z-10">{t.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="code-tab-underline"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-neon-cyan shadow-glow-sm"
                      transition={{ type: "spring", damping: 28, stiffness: 400 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <button
            onClick={copy}
            className="px-3 py-2 text-xs text-white/65 hover:text-neon-cyan transition-colors flex items-center gap-1.5 border-l border-panel-border shrink-0"
          >
            <AnimatePresence mode="wait" initial={false}>
              {copied ? (
                <motion.span
                  key="copied"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  className="flex items-center gap-1.5 text-ok"
                >
                  <Check className="w-3.5 h-3.5" /> Copied
                </motion.span>
              ) : (
                <motion.span
                  key="copy"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  className="flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </LayoutGroup>
      <AnimatePresence mode="wait">
        <motion.pre
          key={active}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.15 }}
          className="p-4 text-xs sm:text-[13px] overflow-x-auto font-mono text-white/85 leading-relaxed"
        >
          {snippets[active]}
        </motion.pre>
      </AnimatePresence>
    </div>
  );
}
