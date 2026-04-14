"use client";

import { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="panel p-8 max-w-md text-center">
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-err/15 border border-err/40 flex items-center justify-center text-err">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-bold text-white mb-2">Something went wrong</h2>
        <p className="text-white/65 text-sm font-mono mb-5 break-words">{error.message}</p>
        <button
          onClick={reset}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-neon-cyan/40 text-neon-cyan hover:bg-neon-cyan/10 hover:shadow-glow transition-all"
        >
          <RefreshCw className="w-4 h-4" /> Try again
        </button>
      </div>
    </main>
  );
}
