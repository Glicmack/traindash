"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { DataUploader } from "@/components/DataUploader";
import { DataPreview } from "@/components/DataPreview";
import { Button } from "@/components/ui/Button";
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
    <main className="max-w-5xl mx-auto px-6 py-10">
      <header className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">Upload dataset</h1>
          <p className="text-white/50 mt-1">Drop a CSV or pick a sample to get started.</p>
        </div>
        <Link href="/" className="btn-ghost text-sm"><ArrowLeft className="w-4 h-4" /> Home</Link>
      </header>

      {!dataset ? (
        <DataUploader onUploaded={setDataset} />
      ) : (
        <div className="space-y-5">
          <DataPreview data={dataset} />
          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setDataset(null)}>Pick another</Button>
            <Button onClick={goConfigure}>
              Configure training
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
