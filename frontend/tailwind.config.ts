import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Core
        bg: "#0a0a0f",
        panel: "rgba(255,255,255,0.03)",
        "panel-border": "rgba(255,255,255,0.08)",

        // Neon palette (new)
        neon: {
          cyan: "#00e5ff",
          magenta: "#ff00e5",
          purple: "#7c5cff",
          lime: "#00ff88",
          amber: "#ffab00",
          coral: "#ff6b6b",
        },

        // Aliases kept for back-compat
        accent: "#00e5ff",
        "accent-2": "#ffab00",
        ok: "#22c55e",
        warn: "#f59e0b",
        err: "#ef4444",
      },
      fontFamily: {
        mono: ["var(--font-mono)", "JetBrains Mono", "ui-monospace", "monospace"],
        display: ["var(--font-display)", "Space Grotesk", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
        "hero-gradient":
          "radial-gradient(ellipse at top, rgba(0,229,255,0.18), transparent 50%), radial-gradient(ellipse at bottom right, rgba(255,0,229,0.14), transparent 50%), radial-gradient(ellipse at bottom left, rgba(124,92,255,0.14), transparent 50%)",
        "accent-gradient": "linear-gradient(135deg, #00e5ff 0%, #7c5cff 50%, #ff00e5 100%)",
      },
      boxShadow: {
        glow: "0 0 24px rgba(0,229,255,0.25)",
        "glow-sm": "0 0 12px rgba(0,229,255,0.18)",
        "glow-lg": "0 0 48px rgba(0,229,255,0.35)",
        "glow-magenta": "0 0 24px rgba(255,0,229,0.25)",
        "glow-purple": "0 0 24px rgba(124,92,255,0.25)",
        "glow-lime": "0 0 24px rgba(0,255,136,0.25)",
        "glow-amber": "0 0 24px rgba(255,171,0,0.25)",
        "glow-err": "0 0 24px rgba(239,68,68,0.3)",
        "inset-glow": "inset 0 0 20px rgba(0,229,255,0.08)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(0,229,255,0.5)" },
          "50%": { boxShadow: "0 0 0 12px rgba(0,229,255,0)" },
        },
        "pulse-glow-ok": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(34,197,94,0.5)" },
          "50%": { boxShadow: "0 0 0 10px rgba(34,197,94,0)" },
        },
        "pulse-glow-amber": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(245,158,11,0.5)" },
          "50%": { boxShadow: "0 0 0 10px rgba(245,158,11,0)" },
        },
        rotate360: {
          to: { transform: "rotate(360deg)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        "gradient-shift": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        "sweep": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        "radar-sweep": {
          "0%": { transform: "rotate(0deg)", opacity: "0" },
          "50%": { opacity: "1" },
          "100%": { transform: "rotate(360deg)", opacity: "0" },
        },
      },
      animation: {
        shimmer: "shimmer 2.5s linear infinite",
        "pulse-glow": "pulse-glow 2s ease-out infinite",
        "pulse-glow-ok": "pulse-glow-ok 2s ease-out infinite",
        "pulse-glow-amber": "pulse-glow-amber 1.5s ease-out infinite",
        "rotate-slow": "rotate360 8s linear infinite",
        float: "float 4s ease-in-out infinite",
        "gradient-shift": "gradient-shift 8s ease infinite",
        sweep: "sweep 2.5s cubic-bezier(0.4, 0, 0.2, 1) infinite",
        "radar-sweep": "radar-sweep 2.5s linear infinite",
      },
      transitionTimingFunction: {
        "spring-out": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};
export default config;
