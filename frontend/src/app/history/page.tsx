"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RunHistory } from "@/components/RunHistory";
import { RunComparison } from "@/components/charts/RunComparison";

export default function HistoryPage() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <main className="max-w-7xl mx-auto px-6 py-10 space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Run history</h1>
          <p className="text-white/50 text-sm mt-1">Select two or more runs to overlay their curves.</p>
        </div>
        <Link href="/" className="btn-ghost text-sm"><ArrowLeft className="w-4 h-4" /> New training</Link>
      </header>

      <RunHistory selected={selected} onSelectChange={setSelected} />

      {selected.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-5">
          <RunComparison runIds={selected} metric="val_loss" />
          <RunComparison runIds={selected} metric="val_accuracy" />
        </div>
      )}
    </main>
  );
}
