"use client";

import { useState, useCallback, useRef, DragEvent, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Loader2, Database } from "lucide-react";
import { clsx } from "clsx";
import { uploadCSV, loadSampleDataset, listSampleDatasets } from "@/lib/api";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { useToast } from "@/components/ui/ToastProvider";
import type { DatasetSummary } from "@/lib/types";

interface DataUploaderProps {
  onUploaded: (ds: DatasetSummary) => void;
}

export function DataUploader({ onUploaded }: DataUploaderProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [samples, setSamples] = useState<{ name: string; filename: string }[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => {
    listSampleDatasets()
      .then((r) => setSamples(r.datasets))
      .catch(() => setSamples([]));
  }, []);

  const handle = useCallback(async (file: File) => {
    setError(null);
    setBusy(true);
    const loadingId = toast.push("loading", "Uploading…", { subtitle: file.name });
    try {
      const ds = await uploadCSV(file);
      toast.update(loadingId, { kind: "success", title: "Uploaded", subtitle: `${ds.rows} rows · ${ds.columns.length} columns` });
      setTimeout(() => toast.dismiss(loadingId), 1500);
      onUploaded(ds);
    } catch (e) {
      toast.update(loadingId, { kind: "error", title: "Upload failed", subtitle: e instanceof Error ? e.message : "Unknown error" });
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }, [onUploaded, toast]);

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handle(file);
  };

  const loadSample = async (name: string) => {
    setError(null);
    setBusy(true);
    const loadingId = toast.push("loading", `Loading ${name}…`);
    try {
      const ds = await loadSampleDataset(name);
      toast.update(loadingId, { kind: "success", title: `Loaded ${name}`, subtitle: `${ds.rows} rows` });
      setTimeout(() => toast.dismiss(loadingId), 1500);
      onUploaded(ds);
    } catch (e) {
      toast.update(loadingId, { kind: "error", title: "Failed to load sample", subtitle: e instanceof Error ? e.message : undefined });
      setError(e instanceof Error ? e.message : "Failed to load sample");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <motion.div
        whileTap={{ scale: 0.99 }}
        onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={clsx(
          "relative panel cursor-pointer transition-all py-12 sm:py-16 px-6 text-center overflow-hidden",
          dragActive
            ? "border-neon-cyan/60 bg-neon-cyan/5 shadow-glow"
            : "hover:border-white/20 hover:bg-white/[0.015]",
          busy && "pointer-events-none opacity-60",
        )}
      >
        {/* Animated pulse rings when drag active */}
        <AnimatePresence>
          {dragActive && (
            <>
              <motion.div
                initial={{ scale: 0, opacity: 0.6 }}
                animate={{ scale: 3, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
                className="absolute left-1/2 top-1/2 w-20 h-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-neon-cyan pointer-events-none"
              />
              <motion.div
                initial={{ scale: 0, opacity: 0.4 }}
                animate={{ scale: 4, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
                className="absolute left-1/2 top-1/2 w-20 h-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-neon-cyan pointer-events-none"
              />
            </>
          )}
        </AnimatePresence>

        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handle(f);
          }}
        />

        <motion.div
          animate={busy ? { rotate: 360 } : dragActive ? { y: -8 } : { y: 0 }}
          transition={busy ? { duration: 1.2, repeat: Infinity, ease: "linear" } : { duration: 0.3 }}
          className="inline-block mb-4"
        >
          {busy ? (
            <Loader2 className="w-12 h-12 text-neon-cyan" />
          ) : (
            <div className={clsx("relative", dragActive && "text-neon-cyan")}>
              <Upload className={clsx("w-12 h-12 mx-auto transition-all", dragActive ? "text-neon-cyan drop-shadow-[0_0_12px_rgba(0,229,255,0.6)]" : "text-neon-cyan/80")} />
            </div>
          )}
        </motion.div>

        <p className="font-display text-lg sm:text-xl text-white mb-1">
          {busy ? "Uploading…" : dragActive ? "Drop it!" : "Drag & drop a CSV"}
        </p>
        <p className="text-sm text-white/55">or click to browse</p>
      </motion.div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="panel border-err/40 text-err text-sm p-3"
        >
          {error}
        </motion.div>
      )}

      {samples.length > 0 && (
        <div className="panel p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3">
            <Database className="w-4 h-4 text-neon-purple" />
            <p className="label m-0">Or try a sample dataset</p>
          </div>
          <motion.div
            variants={staggerContainer(0.05, 0.1)}
            initial="hidden"
            animate="show"
            className="flex flex-wrap gap-2"
          >
            {samples.map((s) => (
              <motion.button
                key={s.name}
                variants={fadeUp}
                onClick={() => loadSample(s.name)}
                disabled={busy}
                className="px-3 py-1.5 rounded-md border border-panel-border bg-panel text-sm text-white/80 capitalize hover:border-neon-purple/50 hover:text-neon-purple hover:shadow-glow-purple transition-all disabled:opacity-40"
              >
                {s.name}
              </motion.button>
            ))}
          </motion.div>
        </div>
      )}
    </div>
  );
}
