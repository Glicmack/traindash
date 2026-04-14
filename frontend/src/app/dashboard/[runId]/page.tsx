"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TrainingDashboard } from "@/components/TrainingDashboard";

export default function DashboardPage({ params }: { params: { runId: string } }) {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="mb-4">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" /> Home
        </Link>
      </div>
      <TrainingDashboard runId={params.runId} />
    </main>
  );
}
