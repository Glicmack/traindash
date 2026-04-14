import Link from "next/link";
import { Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="panel p-8 max-w-md text-center">
        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-neon-purple/15 border border-neon-purple/40 flex items-center justify-center text-neon-purple">
          <Compass className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl font-bold text-white mb-2">Page not found</h2>
        <p className="text-white/65 text-sm mb-5">That route doesn&apos;t exist (anymore?).</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-neon-cyan/40 text-neon-cyan hover:bg-neon-cyan/10 hover:shadow-glow transition-all"
        >
          <Home className="w-4 h-4" /> Home
        </Link>
      </div>
    </main>
  );
}
