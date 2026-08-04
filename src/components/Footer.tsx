"use client";

import Link from "next/link";
import { useLocale } from "@/context/LocaleContext";

export default function Footer() {
  const { t } = useLocale();
  return (
    <footer
      style={{
        background: "#2A2723",
        color: "#F4EFE6",
        padding: "40px clamp(20px,4vw,40px)",
        textAlign: "center",
      }}
    >
      <p style={{ fontWeight: 600, fontSize: 17, margin: "0 0 4px" }}>Meet the Tribe</p>
      <p style={{ color: "rgba(244,239,230,.55)", fontSize: 14, margin: 0 }}>
        {t.footer.tagline}
      </p>
      <p style={{ marginTop: 20, color: "rgba(244,239,230,.3)", fontSize: 12 }}>
        © {new Date().getFullYear()} Meet the Tribe. {t.footer.rights}
      </p>
      <Link
        href="/es/personal"
        style={{
          display: "inline-block",
          marginTop: 20,
          fontSize: 11,
          color: "rgba(244,239,230,.2)",
          textDecoration: "none",
          fontFamily: "var(--font-mono)",
          letterSpacing: ".08em",
        }}
      >
        personal
      </Link>
    </footer>
  );
}
