"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html>
      <body style={{ background: "#0a0a0f", color: "white", fontFamily: "system-ui", padding: 40 }}>
        <h2 style={{ fontSize: 24, marginBottom: 12 }}>Something went very wrong</h2>
        <p style={{ opacity: 0.7, marginBottom: 16, fontSize: 14 }}>{error.message}</p>
        <button
          onClick={reset}
          style={{ padding: "8px 16px", border: "1px solid #00e5ff", background: "transparent", color: "#00e5ff", borderRadius: 6, cursor: "pointer" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
