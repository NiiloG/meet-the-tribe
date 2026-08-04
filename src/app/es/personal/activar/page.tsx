"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import Logo from "@/components/Logo";

export default function ActivarPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Confirm there's an active session (set by the callback route)
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) router.replace("/es/personal");
      setChecking(false);
    });
  }, [router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setError("Error al guardar: " + updateError.message);
      setLoading(false);
      return;
    }

    // Fetch role and redirect appropriately
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      router.push(profile?.role === "admin" ? "/es/personal/admin" : "/es/personal/panel");
    } else {
      router.push("/es/personal/panel");
    }
  }

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", background: "#F4EFE6", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#8C8475", fontSize: 14 }}>Verificando…</p>
      </div>
    );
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
        <h1 style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em", margin: "0 0 6px", color: "#2A2723" }}>
          Activa tu cuenta
        </h1>
        <p style={{ fontSize: 14, color: "#8C8475", margin: "0 0 28px" }}>
          Elige una contraseña para acceder a tu panel de guía.
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: "#5C564D" }}>
              Contraseña
            </label>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: "#5C564D" }}>
              Confirmar contraseña
            </label>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              style={inputStyle}
            />
          </div>

          {error && (
            <p style={{ fontSize: 13, color: "#BE5A38", background: "rgba(190,90,56,.08)", border: "1px solid rgba(190,90,56,.2)", borderRadius: 7, padding: "9px 12px", margin: 0 }}>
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
            }}
          >
            {loading ? "Guardando…" : "Guardar y entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  border: "1px solid #D8CDB8",
  borderRadius: 8,
  padding: "10px 13px",
  fontSize: 15,
  color: "#2A2723",
  background: "#FAF8F4",
  outline: "none",
  fontFamily: "inherit",
};
