"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Upload, Plug, Activity, ArrowRight, Sparkles } from "lucide-react";
import { GlowBorder } from "@/components/ui/GlowBorder";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { fadeUp, staggerContainer, blurFadeUp } from "@/lib/motion";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 py-16 sm:py-24 relative">
      <div className="absolute top-5 right-5 z-20">
        <ThemeToggle />
      </div>

      {/* Hero header */}
      <motion.div
        variants={staggerContainer(0.12, 0.1)}
        initial="hidden"
        animate="show"
        className="max-w-5xl w-full text-center mb-12 sm:mb-16"
      >
        <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-neon-cyan/30 bg-neon-cyan/5 text-neon-cyan text-xs font-mono mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          v2.5 · self-hosted · framework-agnostic
        </motion.div>

        <motion.h1
          variants={blurFadeUp}
          className="font-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-5"
        >
          <span className="gradient-text">TrainDash</span>
        </motion.h1>

        <motion.p
          variants={fadeUp}
          className="text-base sm:text-lg md:text-xl text-white/75 max-w-2xl mx-auto mb-2"
        >
          Real-time AI training dashboard. Watch any model learn, from any framework.
        </motion.p>

        <motion.p variants={fadeUp} className="text-sm text-white/50 max-w-xl mx-auto">
          Image logging · System metrics · Custom charts · Three lines of Python.
        </motion.p>
      </motion.div>

      {/* Two-mode hub */}
      <motion.div
        variants={staggerContainer(0.1, 0.3)}
        initial="hidden"
        animate="show"
        className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mb-10"
      >
        <motion.div variants={fadeUp}>
          <ModeCard
            href="/upload"
            icon={<Upload className="w-7 h-7" />}
            iconColor="text-neon-cyan"
            title="Train a model"
            desc="Upload a CSV dataset and train a PyTorch model with live visualization. Classification or regression. Zero setup."
            accent="cyan"
          />
        </motion.div>

        <motion.div variants={fadeUp}>
          <ModeCard
            href="/connect"
            icon={<Plug className="w-7 h-7" />}
            iconColor="text-neon-magenta"
            title="Connect external script"
            desc="Stream from PyTorch, TensorFlow, JAX, sklearn, HuggingFace — or anything that speaks HTTP. Three lines of code."
            accent="magenta"
          />
        </motion.div>
      </motion.div>

      {/* Secondary action */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.4 }}
      >
        <Link
          href="/history"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-panel-border text-white/70 hover:text-white hover:border-white/30 hover:bg-white/5 transition-all text-sm"
        >
          <Activity className="w-4 h-4" />
          View run history
        </Link>
      </motion.div>
    </main>
  );
}

function ModeCard({
  href,
  icon,
  iconColor,
  title,
  desc,
  accent,
}: {
  href: string;
  icon: React.ReactNode;
  iconColor: string;
  title: string;
  desc: string;
  accent: "cyan" | "magenta";
}) {
  const accentGlow = accent === "cyan" ? "hover:shadow-glow" : "hover:shadow-glow-magenta";
  return (
    <GlowBorder className="h-full">
      <Link
        href={href}
        className={`panel p-6 sm:p-8 group relative flex flex-col h-full min-h-[220px] transition-all duration-300 ease-spring-out ${accentGlow}`}
      >
        <div className="flex items-start justify-between mb-5">
          <div className={`${iconColor} transition-transform duration-500 ease-spring-out group-hover:scale-110`}>
            <div className="animate-float">{icon}</div>
          </div>
          <ArrowRight className="w-5 h-5 text-white/25 group-hover:text-white/80 group-hover:translate-x-1 transition-all duration-300" />
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2 tracking-tight">{title}</h2>
        <p className="text-sm sm:text-base text-white/65 leading-relaxed">{desc}</p>
      </Link>
    </GlowBorder>
  );
}
