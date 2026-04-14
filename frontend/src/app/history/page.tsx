"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { RunHistory } from "@/components/RunHistory";
import { RunComparison } from "@/components/charts/RunComparison";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { fadeUp, staggerContainer } from "@/lib/motion";

export default function HistoryPage() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <motion.main
      variants={staggerContainer(0.08, 0)}
      initial="hidden"
      animate="show"
      className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5 sm:space-y-6"
    >
      <motion.header variants={fadeUp} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            <span className="gradient-text">Run history</span>
          </h1>
          <p className="text-sm sm:text-base text-white/65 mt-2">Select two or more runs to overlay their curves.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
          <ThemeToggle />
        </div>
      </motion.header>

      <motion.div variants={fadeUp}>
        <RunHistory selected={selected} onSelectChange={setSelected} />
      </motion.div>

      {selected.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="grid lg:grid-cols-2 gap-5"
        >
          <RunComparison runIds={selected} metric="val_loss" />
          <RunComparison runIds={selected} metric="val_accuracy" />
        </motion.div>
      )}
    </motion.main>
  );
}
