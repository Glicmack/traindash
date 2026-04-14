import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "../styles/globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { Starfield } from "@/components/ui/Starfield";
import { ThemeProvider } from "@/components/ui/ThemeProvider";

const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: "TrainDash — Real-time AI Training Dashboard",
  description: "Watch any ML model train, in real time, from any framework. Self-hosted.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mono.variable} ${display.variable} theme-dark`} suppressHydrationWarning>
      <body className="font-display relative">
        <ThemeProvider>
          <Starfield count={140} shooterSlots={3} cursorAura={false} />
          <ToastProvider>
            <div className="relative z-10">{children}</div>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
