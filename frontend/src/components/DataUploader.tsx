"use client";

import { useState, useCallback, useRef, DragEvent } from "react";
import { Upload, Loader2 } from "lucide-react";
import { clsx } from "clsx";
import { uploadCSV, loadSampleDataset, listSampleDatasets } from "@/lib/api";
import type { DatasetSummary } from "@/lib/types";
import { useEffect } from "react";

interface DataUploaderProps {
  onUploaded: (ds: DatasetSummary) => void;
}

export function DataUploader({ onUploaded }: DataUploaderProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [samples, setSamples] = useState<{ name: string; filename: string }[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listSampleDatasets()
      .then((r) => setSamples(r.datasets))
      .catch(() => setSamples([]));
  }, []);

  const handle = useCallback(async (file: File) => {
    setError(null);
    setBusy(true);
    try {
      const ds = await uploadCSV(file);
      onUploaded(ds);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }, [onUploaded]);

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handle(file);
  };

  const loadSample = async (name: string) => {
    setError(null);
    setBusy(true);
    try {
      const ds = await loadSampleDataset(name);
      onUploaded(ds);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sample");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={clsx(
          "panel cursor-pointer transition-all p-12 text-center",
          dragActive ? "border-accent/60 bg-accent/5 shadow-glow" : "hover:border-white/20",
          busy && "pointer-events-none opacity-60"
        )}
      >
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
        {busy ? (
          <Loader2 className="w-10 h-10 mx-auto mb-3 text-accent animate-spin" />
        ) : (
          <Upload className="w-10 h-10 mx-auto mb-3 text-accent" />
        )}
        <p className="font-display text-lg text-white/90">
          {busy ? "Uploading…" : "Drag & drop a CSV here"}
        </p>
        <p className="text-sm text-white/40 mt-1">or click to browse</p>
      </div>

      {error && (
        <div className="panel border-err/40 text-err text-sm p-3">{error}</div>
      )}

      {samples.length > 0 && (
        <div className="panel p-4">
          <p className="label mb-3">Or try a sample dataset</p>
          <div className="flex flex-wrap gap-2">
            {samples.map((s) => (
              <button
                key={s.name}
                onClick={() => loadSample(s.name)}
                disabled={busy}
                className="btn-ghost text-sm capitalize"
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
