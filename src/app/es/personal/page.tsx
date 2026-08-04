"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import Logo from "@/components/Logo";

export default function PersonalLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !data.user) {
      setError("Correo o contraseña incorrectos.");
      setLoading(false);
      return;
    }

    // Fetch role to route correctly
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (profile?.role === "admin") {
      router.push("/es/personal/admin");
    } else {
      router.push("/es/personal/panel");
    }
  }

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
      }}
    >
      <div style={{ marginBottom: 40 }}>
        <Logo style={{ fontSize: 24, color: "#2A2723", fontWeight: 500 }} />
      </div>

      <div
        style={{
          background: "#fff",
          border: "1px solid #E4DBC9",
          borderRadius: 14,
          padding: "40px 36px",
          width: "100%",
          maxWidth: 380,
          boxShadow: "0 2px 16px rgba(42,39,35,.07)",
        }}
      >
        <h1
          style={{
            fontSize: 20,
            fontWeight: 600,
            letterSpacing: "-0.02em",
            margin: "0 0 6px",
            color: "#2A2723",
          }}
        >
          Área de personal
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "#8C8475",
            margin: "0 0 28px",
          }}
        >
          Acceso exclusivo para guías y administradores.
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label
              htmlFor="email"
              style={{ fontSize: 13, fontWeight: 500, color: "#5C564D" }}
            >
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                border: "1px solid #D8CDB8",
                borderRadius: 8,
                padding: "10px 13px",
                fontSize: 15,
                color: "#2A2723",
                background: "#FAF8F4",
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label
              htmlFor="password"
              style={{ fontSize: 13, fontWeight: 500, color: "#5C564D" }}
            >
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                border: "1px solid #D8CDB8",
                borderRadius: 8,
                padding: "10px 13px",
                fontSize: 15,
                color: "#2A2723",
                background: "#FAF8F4",
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          </div>

          {error && (
            <p
              style={{
                fontSize: 13,
                color: "#BE5A38",
                background: "rgba(190,90,56,.08)",
                border: "1px solid rgba(190,90,56,.2)",
                borderRadius: 7,
                padding: "9px 12px",
                margin: 0,
              }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              background: loading ? "#C8B89A" : "#BE5A38",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "12px 0",
              fontSize: 15,
              fontWeight: 600,
              cursor: loading ? "default" : "pointer",
              fontFamily: "inherit",
              marginTop: 4,
              transition: "background .15s",
            }}
          >
            {loading ? "Entrando…" : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
