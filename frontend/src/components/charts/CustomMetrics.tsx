"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { MetricCurve } from "./MetricCurve";
import { GlossyHover } from "../ui/GlossyHover";
import { fadeUp } from "@/lib/motion";
import type { MetricPoint } from "@/lib/types";

interface CustomMetricsProps {
  metrics: MetricPoint[];
  keys: string[];
}

function colorForKey(key: string): string {
  // Deterministic HSL from string hash.
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash << 5) - hash + key.charCodeAt(i);
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 75%, 60%)`;
}

export function CustomMetrics({ metrics, keys }: CustomMetricsProps) {
  const series = useMemo(() => {
    return keys.map((key) => ({
      key,
      color: colorForKey(key),
      values: metrics
        .map((m) => ({ step: m.step, value: m.custom_metrics?.[key] }))
        .filter((p): p is { step: number; value: number } => typeof p.value === "number"),
    }));
  }, [metrics, keys]);

  if (keys.length === 0) return null;

  return (
    <>
      {series.map((s) => (
        <motion.div key={s.key} variants={fadeUp}>
          <GlossyHover>
            <MetricCurve name={s.key} values={s.values} color={s.color} />
          </GlossyHover>
        </motion.div>
      ))}
    </>
  );
}
