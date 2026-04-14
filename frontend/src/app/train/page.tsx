"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ModelConfigurator } from "@/components/ModelConfigurator";
import { DataPreview } from "@/components/DataPreview";
import { fadeUp, staggerContainer } from "@/lib/motion";
import type { DatasetSummary, ModelType } from "@/lib/types";

export default function TrainPage() {
  const [dataset, setDataset] = useState<DatasetSummary | null>(null);
  const router = useRouter();

  useEffect(() => {
    const saved = sessionStorage.getItem("dataset");
    if (saved) setDataset(JSON.parse(saved));
    else router.replace("/upload");
  }, [router]);

  const handleStarted = (runId: string, _target: string, _modelType: ModelType) => {
    router.push(`/dashboard/${runId}`);
  };

  if (!dataset) return null;

  return (
    <motion.main
      variants={staggerContainer(0.08, 0)}
      initial="hidden"
      animate="show"
      className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5 sm:space-y-6"
    >
      <motion.header variants={fadeUp} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            <span className="gradient-text">Configure training</span>
          </h1>
          <p className="text-sm text-white/65 mt-2 font-mono">
            {dataset.filename} · {dataset.rows.toLocaleString()} rows
          </p>
        </div>
        <Link href="/upload" className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
      </motion.header>

      <motion.div variants={fadeUp}>
        <DataPreview data={dataset} />
      </motion.div>
      <motion.div variants={fadeUp}>
        <ModelConfigurator dataset={dataset} onStarted={handleStarted} />
      </motion.div>
    </motion.main>
  );
}
