"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { DataUploader } from "@/components/DataUploader";
import { DataPreview } from "@/components/DataPreview";
import { Button } from "@/components/ui/Button";
import { fadeUp, staggerContainer } from "@/lib/motion";
import type { DatasetSummary } from "@/lib/types";

export default function UploadPage() {
  const [dataset, setDataset] = useState<DatasetSummary | null>(null);
  const router = useRouter();

  const goConfigure = () => {
    if (!dataset) return;
    sessionStorage.setItem("dataset", JSON.stringify(dataset));
    router.push("/train");
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <motion.header
        variants={staggerContainer(0.08, 0)}
        initial="hidden"
        animate="show"
        className="mb-8 sm:mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3"
      >
        <motion.div variants={fadeUp}>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            <span className="gradient-text">Upload dataset</span>
          </h1>
          <p className="text-sm sm:text-base text-white/65 mt-2">Drop a CSV or pick a sample to get started.</p>
        </motion.div>
        <motion.div variants={fadeUp}>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
        </motion.div>
      </motion.header>

      {!dataset ? (
        <motion.div variants={fadeUp} initial="hidden" animate="show">
          <DataUploader onUploaded={setDataset} />
        </motion.div>
      ) : (
        <motion.div
          key="preview"
          variants={staggerContainer(0.1, 0)}
          initial="hidden"
          animate="show"
          className="space-y-5"
        >
          <motion.div variants={fadeUp}>
            <DataPreview data={dataset} />
          </motion.div>
          <motion.div variants={fadeUp} className="flex flex-col sm:flex-row justify-between gap-3">
            <Button variant="ghost" onClick={() => setDataset(null)}>Pick another</Button>
            <Button onClick={goConfigure} size="lg">
              Configure training
              <ArrowRight className="w-4 h-4" />
            </Button>
          </motion.div>
        </motion.div>
      )}
    </main>
  );
}
