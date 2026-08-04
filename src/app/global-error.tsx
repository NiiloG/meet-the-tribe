"use client";

// Catches errors thrown in the root layout itself, which error.tsx cannot.
// Must render its own <html>/<body> because it replaces the whole document.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#F4EFE6", color: "#2A2723", fontFamily: "system-ui, sans-serif" }}>
        <div style={{
          minHeight: "100vh", display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center",
        }}>
          <h1 style={{ fontSize: 30, fontWeight: 700, margin: "0 0 10px" }}>Something went wrong</h1>
          <p style={{ color: "#5C564D", fontSize: 15, margin: "0 0 24px" }}>
            {error.digest ? `Reference: ${error.digest}` : "Please try again."}
          </p>
          <button
            onClick={reset}
            style={{ background: "#BE5A38", color: "#F4EFE6", border: "none", borderRadius: 9, padding: "12px 22px", fontSize: 15, fontWeight: 600, cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
