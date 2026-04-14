"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TrainingDashboard } from "@/components/TrainingDashboard";

export default function DashboardPage({ params }: { params: { runId: string } }) {
  return (
    <main className="max-w-7xl mx-auto px-6 py-10">
      <div className="mb-4">
        <Link href="/" className="btn-ghost text-sm inline-flex">
          <ArrowLeft className="w-4 h-4" /> Home
        </Link>
      </div>
      <TrainingDashboard runId={params.runId} />
    </main>
  );
}
