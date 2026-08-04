import Link from "next/link";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F4EFE6",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 24px",
        fontFamily: "var(--font-hanken), system-ui, sans-serif",
        textAlign: "center",
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-ibm-mono), monospace",
          fontSize: 11,
          letterSpacing: ".2em",
          textTransform: "uppercase",
          color: "#8C8475",
          marginBottom: 16,
        }}
      >
        404
      </div>
      <h1
        style={{
          fontSize: "clamp(32px, 6vw, 56px)",
          fontWeight: 700,
          letterSpacing: "-0.03em",
          color: "#2A2723",
          margin: "0 0 12px",
          lineHeight: 1.1,
        }}
      >
        Page not found
      </h1>
      <p
        style={{
          fontSize: 16,
          color: "#5C564D",
          maxWidth: "36ch",
          lineHeight: 1.6,
          margin: "0 0 32px",
        }}
      >
        This path doesn&apos;t lead anywhere. Head back and explore the communities instead.
      </p>
      <Link
        href="/"
        style={{
          display: "inline-block",
          background: "#BE5A38",
          color: "#F4EFE6",
          fontWeight: 600,
          fontSize: 15,
          padding: "12px 28px",
          borderRadius: 999,
          textDecoration: "none",
          transition: "background 0.2s",
        }}
      >
        ← Back to home
      </Link>
    </div>
  );
}
