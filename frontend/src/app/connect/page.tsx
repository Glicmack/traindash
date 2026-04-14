"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ExternalConnector } from "@/components/ExternalConnector";

export default function ConnectPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-10 space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Connect external script</h1>
          <p className="text-white/50 mt-1">
            Stream metrics from any training script — PyTorch, TensorFlow, JAX, sklearn, HuggingFace, or anything else.
          </p>
        </div>
        <Link href="/" className="btn-ghost text-sm"><ArrowLeft className="w-4 h-4" /> Home</Link>
      </header>

      <ExternalConnector />
    </main>
  );
}
