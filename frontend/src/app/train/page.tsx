"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ModelConfigurator } from "@/components/ModelConfigurator";
import { DataPreview } from "@/components/DataPreview";
import type { DatasetSummary, ModelType } from "@/lib/types";

export default function TrainPage() {
  const [dataset, setDataset] = useState<DatasetSummary | null>(null);
  const router = useRouter();

  useEffect(() => {
    const saved = sessionStorage.getItem("dataset");
    if (saved) setDataset(JSON.parse(saved));
    else router.replace("/");
  }, [router]);

  const handleStarted = (runId: string, _target: string, _modelType: ModelType) => {
    router.push(`/dashboard/${runId}`);
  };

  if (!dataset) return null;

  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Configure training</h1>
          <p className="text-white/50 text-sm mt-1">{dataset.filename} · {dataset.rows} rows</p>
        </div>
        <Link href="/upload" className="btn-ghost text-sm"><ArrowLeft className="w-4 h-4" /> Back</Link>
      </header>

      <DataPreview data={dataset} />
      <ModelConfigurator dataset={dataset} onStarted={handleStarted} />
    </main>
  );
}
