"use client";

import Link from "next/link";
import { Upload, Plug, Activity, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-16">
      <header className="mb-12 text-center">
        <h1 className="font-display text-5xl font-bold text-white tracking-tight">
          TrainDash
        </h1>
        <p className="text-white/50 mt-3 text-lg">
          Real-time AI training dashboard. Works with any framework.
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-5 mb-8">
        <ModeCard
          href="/upload"
          icon={<Upload className="w-7 h-7 text-accent" />}
          title="Train a model"
          desc="Upload a CSV dataset and train a PyTorch model with live visualization. Classification or regression. No setup."
        />
        <ModeCard
          href="/connect"
          icon={<Plug className="w-7 h-7 text-accent-2" />}
          title="Connect external script"
          desc="Stream metrics from any training script — PyTorch, TensorFlow, JAX, sklearn, HuggingFace, anything. Three lines of code."
        />
      </div>

      <div className="text-center">
        <Link href="/history" className="btn-ghost text-sm inline-flex">
          <Activity className="w-4 h-4" />
          View run history
        </Link>
      </div>
    </main>
  );
}

function ModeCard({ href, icon, title, desc }: { href: string; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <Link
      href={href}
      className="panel p-6 group transition-all hover:border-white/30 hover:shadow-glow"
    >
      <div className="flex items-start justify-between mb-3">
        {icon}
        <ArrowRight className="w-5 h-5 text-white/30 group-hover:text-white/80 transition-colors" />
      </div>
      <h2 className="font-display text-2xl font-bold text-white">{title}</h2>
      <p className="text-white/50 text-sm mt-2">{desc}</p>
    </Link>
  );
}
