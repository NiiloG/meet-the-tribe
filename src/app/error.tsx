"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surfaces in the hosting platform's runtime logs
    console.error(error);
  }, [error]);

  return (
    <div style={{
      minHeight: "100vh", background: "#F4EFE6", color: "#2A2723",
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", padding: 24, textAlign: "center",
      fontFamily: "var(--font-hanken), system-ui, sans-serif",
    }}>
      <h1 style={{ fontSize: "clamp(24px,4vw,34px)", fontWeight: 700, margin: "0 0 10px" }}>
        Something went wrong
      </h1>
      <p style={{ color: "#5C564D", fontSize: 15, maxWidth: "44ch", margin: "0 0 24px", lineHeight: 1.6 }}>
        Sorry — this page failed to load. Please try again.
      </p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
        <button
          onClick={reset}
          style={{ background: "#BE5A38", color: "#F4EFE6", border: "none", borderRadius: 9, padding: "12px 22px", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
        >
          Try again
        </button>
        <a
          href="/"
          style={{ background: "none", color: "#5C564D", border: "1px solid #C8BFB0", borderRadius: 9, padding: "12px 22px", fontSize: 15, fontWeight: 600, textDecoration: "none", fontFamily: "inherit" }}
        >
          Back to home
        </a>
      </div>
    </div>
  );
}
