"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { ExternalConnector } from "@/components/ExternalConnector";
import { fadeUp, staggerContainer } from "@/lib/motion";

export default function ConnectPage() {
  return (
    <motion.main
      variants={staggerContainer(0.1, 0)}
      initial="hidden"
      animate="show"
      className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5 sm:space-y-6"
    >
      <motion.header variants={fadeUp} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            <span className="gradient-text">Connect external script</span>
          </h1>
          <p className="text-sm sm:text-base text-white/65 mt-2 max-w-2xl">
            Stream metrics from any training script — PyTorch, TensorFlow, JAX, sklearn, HuggingFace, or anything else.
          </p>
        </div>
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" /> Home
        </Link>
      </motion.header>

      <motion.div variants={fadeUp}>
        <ExternalConnector />
      </motion.div>
    </motion.main>
  );
}
