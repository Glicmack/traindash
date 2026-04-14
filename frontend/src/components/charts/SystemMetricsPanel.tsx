"use client";

import { LineChart, Line, ResponsiveContainer, YAxis } from "recharts";
import { Card } from "../ui/Card";
import type { SystemMetricsMessage, GpuStats } from "@/lib/types";

interface SystemMetricsPanelProps {
  samples: SystemMetricsMessage[];
}

function thresholdColor(pct: number): string {
  if (pct >= 90) return "#ef4444"; // red
  if (pct >= 70) return "#ffab00"; // amber
  return "#00e5ff";                 // cyan
}

interface SparkProps {
  values: number[];
  color: string;
  height?: number;
  domain?: [number, number];
}

function Spark({ values, color, height = 50, domain }: SparkProps) {
  const data = values.map((v, i) => ({ i, v }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <YAxis hide domain={domain ?? ["dataMin", "dataMax"]} />
        <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

interface BarStatProps {
  label: string;
  used: number;
  total: number;
  unit: string;
}

function BarStat({ label, used, total, unit }: BarStatProps) {
  const pct = total > 0 ? (used / total) * 100 : 0;
  const color = thresholdColor(pct);
  return (
    <div>
      <div className="flex justify-between text-[10px] font-mono mb-1">
        <span className="text-white/50 uppercase tracking-wider">{label}</span>
        <span style={{ color }}>{used.toFixed(0)} / {total.toFixed(0)} {unit}</span>
      </div>
      <div className="h-2 bg-white/5 rounded-sm overflow-hidden">
        <div className="h-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

interface SparkStatProps {
  label: string;
  values: number[];
  unit: string;
  color?: string;
  pctDomain?: boolean;   // true → fixed [0, 100] domain (for util %)
}

function SparkStat({ label, values, unit, color, pctDomain }: SparkStatProps) {
  const latest = values[values.length - 1] ?? 0;
  const c = color ?? thresholdColor(pctDomain ? latest : 0);
  const domain: [number, number] | undefined = pctDomain ? [0, 100] : undefined;
  return (
    <div>
      <div className="flex justify-between text-[10px] font-mono mb-1">
        <span className="text-white/50 uppercase tracking-wider">{label}</span>
        <span style={{ color: c }}>{latest.toFixed(unit === "%" ? 1 : 2)} {unit}</span>
      </div>
      <Spark values={values} color={c} domain={domain} />
    </div>
  );
}

export function SystemMetricsPanel({ samples }: SystemMetricsPanelProps) {
  if (samples.length === 0) {
    return (
      <Card title="System">
        <div className="text-white/40 text-sm">Waiting for system metrics…</div>
      </Card>
    );
  }

  const latest = samples[samples.length - 1];
  const cpu = samples.map((s) => s.cpu_util);
  const procMem = samples.map((s) => s.process?.mem_mb ?? 0);
  const procCpu = samples.map((s) => s.process?.cpu_util ?? 0);
  const diskRead = samples.map((s) => s.disk_read_mb_s ?? 0);
  const diskWrite = samples.map((s) => s.disk_write_mb_s ?? 0);
  const netSent = samples.map((s) => s.net_sent_mb_s ?? 0);
  const netRecv = samples.map((s) => s.net_recv_mb_s ?? 0);

  // Per-GPU sparks: collect series for each GPU index seen.
  const gpuIndices = Array.from(new Set(
    samples.flatMap((s) => (s.gpus || []).map((g) => g.index))
  )).sort();

  return (
    <Card title="System" subtitle={`${samples.length} samples`}>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <SparkStat label="CPU" values={cpu} unit="%" pctDomain />
        <BarStat label="RAM" used={latest.ram_used_mb} total={latest.ram_total_mb} unit="MB" />
        <SparkStat label="Process mem" values={procMem} unit="MB" color="#7c5cff" />
        <SparkStat label="Process CPU" values={procCpu} unit="%" pctDomain />
        <SparkStat label="Disk R" values={diskRead} unit="MB/s" color="#22c55e" />
        <SparkStat label="Disk W" values={diskWrite} unit="MB/s" color="#22c55e" />
        <SparkStat label="Net ↓" values={netRecv} unit="MB/s" color="#ec4899" />
        <SparkStat label="Net ↑" values={netSent} unit="MB/s" color="#ec4899" />
      </div>

      {gpuIndices.length > 0 && (
        <div className="mt-5 space-y-4">
          {gpuIndices.map((idx) => {
            const gpuSamples: GpuStats[] = samples
              .map((s) => (s.gpus || []).find((g) => g.index === idx))
              .filter((g): g is GpuStats => !!g);
            if (gpuSamples.length === 0) return null;
            const latestGpu = gpuSamples[gpuSamples.length - 1];
            const utilSeries = gpuSamples.map((g) => g.util);
            const tempSeries = gpuSamples.map((g) => g.temp_c ?? 0);
            const powerSeries = gpuSamples.map((g) => g.power_w ?? 0);
            return (
              <div key={idx} className="border-t border-panel-border pt-4">
                <div className="text-xs font-mono text-white/60 mb-3">
                  GPU {idx}{latestGpu.name ? ` · ${latestGpu.name}` : ""}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <SparkStat label="Util" values={utilSeries} unit="%" pctDomain />
                  <BarStat label="VRAM" used={latestGpu.mem_used_mb} total={latestGpu.mem_total_mb} unit="MB" />
                  <SparkStat label="Temp" values={tempSeries} unit="°C" color={thresholdColor(latestGpu.temp_c ? Math.min(100, (latestGpu.temp_c / 85) * 100) : 0)} />
                  <SparkStat label="Power" values={powerSeries} unit="W" color="#ffab00" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
