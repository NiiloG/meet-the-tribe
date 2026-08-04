"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/browser";
import type { SupabaseClient } from "@supabase/supabase-js";

interface Guide {
  id: string;
  full_name: string;
  contact_email: string | null;
  contact_whatsapp: string | null;
  languages: string[];
  pages: string[];
}

const ALL_PAGES: { slug: string; label: string }[] = [
  { slug: "amazonia", label: "Amazonia · Yaguas" },
  { slug: "kenya",    label: "Kenya · Maasai" },
];
const ALL_LANGS = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
];

export default function GuideManager() {
  const [guides, setGuides]       = useState<Guide[]>([]);
  const [loading, setLoading]     = useState(true);
  const [inviteName, setInviteName]       = useState("");
  const [inviteEmail, setInviteEmail]     = useState("");
  const [invitePassword, setInvitePassword] = useState("");
  const [inviting, setInviting]           = useState(false);
  const [inviteMsg, setInviteMsg]         = useState<{ ok: boolean; text: string } | null>(null);
  const clientRef = useRef<SupabaseClient | null>(null);

  function getClient() {
    if (!clientRef.current) clientRef.current = createClient();
    return clientRef.current;
  }

  useEffect(() => { loadGuides(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadGuides() {
    setLoading(true);
    const supabase = getClient();
    const { data: profiles, error: profilesErr } = await supabase
      .from("profiles")
      .select("id, full_name, contact_email, contact_whatsapp, languages")
      .eq("role", "guide")
      .order("full_name");

    if (profilesErr) {
      alert(`Failed to load guides: ${profilesErr.message}\n\nYou may need to run pending migrations in Supabase.`);
      setLoading(false);
      return;
    }
    if (!profiles) { setLoading(false); return; }

    const { data: perms } = await supabase
      .from("page_permissions")
      .select("profile_id, page_slug");

    const pageMap: Record<string, string[]> = {};
    for (const perm of perms ?? []) {
      if (!pageMap[perm.profile_id]) pageMap[perm.profile_id] = [];
      pageMap[perm.profile_id].push(perm.page_slug);
    }

    setGuides(
      profiles.map((p) => ({
        ...p,
        languages: p.languages ?? ["en"],
        pages: pageMap[p.id] ?? [],
      }))
    );
    setLoading(false);
  }

  async function handleInvite() {
    const email = inviteEmail.trim();
    const name  = inviteName.trim();
    if (!email) return;
    setInviting(true);
    setInviteMsg(null);
    try {
      const res = await fetch("/api/invite-guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, full_name: name, password: invitePassword }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Unknown error");
      setInviteMsg({ ok: true, text: `Account created for ${email}. Share the password with the guide directly.` });
      setInviteName("");
      setInviteEmail("");
      setInvitePassword("");
      setTimeout(loadGuides, 1500);
    } catch (e: unknown) {
      setInviteMsg({ ok: false, text: (e as Error).message });
    } finally {
      setInviting(false);
    }
  }

  async function togglePage(guideId: string, pageSlug: string, hasAccess: boolean) {
    const supabase = getClient();
    if (hasAccess) {
      await supabase.from("page_permissions").delete().eq("profile_id", guideId).eq("page_slug", pageSlug);
    } else {
      await supabase.from("page_permissions").insert({ profile_id: guideId, page_slug: pageSlug });
    }
    setGuides((prev) =>
      prev.map((g) => {
        if (g.id !== guideId) return g;
        return { ...g, pages: hasAccess ? g.pages.filter((p) => p !== pageSlug) : [...g.pages, pageSlug] };
      })
    );
  }

  async function toggleLang(guideId: string, code: string, hasLang: boolean) {
    const guide = guides.find((g) => g.id === guideId);
    if (!guide) return;
    const next = hasLang
      ? guide.languages.filter((l) => l !== code)
      : [...guide.languages, code];
    if (next.length === 0) return; // must keep at least one
    await getClient().from("profiles").update({ languages: next }).eq("id", guideId);
    setGuides((prev) =>
      prev.map((g) => (g.id === guideId ? { ...g, languages: next } : g))
    );
  }

  async function handleUpdateContact(guide: Guide, wa: string, email: string) {
    await getClient()
      .from("profiles")
      .update({ contact_whatsapp: wa, contact_email: email })
      .eq("id", guide.id);
    setGuides((prev) =>
      prev.map((g) => (g.id === guide.id ? { ...g, contact_whatsapp: wa, contact_email: email } : g))
    );
  }

  return (
    <div>
      {/* ── Invite form ── */}
      <div style={{ background: "#F4EFE6", border: "1px solid #D8CDB8", borderRadius: 12, padding: "18px 20px", marginBottom: 24 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: "#2A2723", margin: "0 0 12px" }}>Add a new guide</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: 8, alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: 11.5, fontWeight: 500, color: "#5C564D" }}>Full name</label>
            <input
              style={inp}
              placeholder="Ana García"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: 11.5, fontWeight: 500, color: "#5C564D" }}>Email address</label>
            <input
              style={inp}
              type="email"
              placeholder="guide@example.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: 11.5, fontWeight: 500, color: "#5C564D" }}>Temporary password</label>
            <input
              style={inp}
              type="text"
              placeholder="min. 8 characters"
              value={invitePassword}
              onChange={(e) => setInvitePassword(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleInvite(); }}
            />
          </div>
          <button
            onClick={handleInvite}
            disabled={inviting || !inviteEmail.trim() || invitePassword.length < 8}
            style={{
              background: inviting ? "#C8B89A" : "#2F6B4A",
              color: "#fff", border: "none", borderRadius: 7,
              padding: "0 18px", height: 38, fontSize: 13, fontWeight: 600,
              cursor: (inviting || !inviteEmail.trim() || invitePassword.length < 8) ? "default" : "pointer",
              fontFamily: "inherit", whiteSpace: "nowrap",
            }}
          >
            {inviting ? "Creating…" : "Create account"}
          </button>
        </div>
        {inviteMsg && (
          <p style={{ fontSize: 12.5, margin: "10px 0 0", color: inviteMsg.ok ? "#2F6B4A" : "#BE5A38" }}>
            {inviteMsg.text}
          </p>
        )}
        <p style={{ fontSize: 11.5, color: "#8C8475", margin: "8px 0 0", lineHeight: 1.5 }}>
          Set a temporary password and share it with the guide. They can change it from their panel after logging in.
        </p>
      </div>

      {loading && <p style={{ color: "#8C8475", fontSize: 14 }}>Loading guides…</p>}

      {!loading && guides.length === 0 && (
        <p style={{ color: "#8C8475", fontSize: 14, textAlign: "center", padding: "32px 0" }}>
          No guides yet. Use the invite form above to add one.
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {guides.map((guide) => (
          <GuideRow
            key={guide.id}
            guide={guide}
            onTogglePage={togglePage}
            onToggleLang={toggleLang}
            onUpdateContact={handleUpdateContact}
          />
        ))}
      </div>
    </div>
  );
}

function GuideRow({
  guide,
  onTogglePage,
  onToggleLang,
  onUpdateContact,
}: {
  guide: Guide;
  onTogglePage: (id: string, slug: string, has: boolean) => void;
  onToggleLang:  (id: string, code: string, has: boolean) => void;
  onUpdateContact: (guide: Guide, wa: string, email: string) => void;
}) {
  const [wa, setWa]       = useState(guide.contact_whatsapp ?? "");
  const [email, setEmail] = useState(guide.contact_email ?? "");
  const [saved, setSaved] = useState(false);
  const [pw, setPw]       = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg]   = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    await onUpdateContact(guide, wa, email);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function setPassword() {
    setPwBusy(true);
    setPwMsg(null);
    try {
      const res = await fetch("/api/set-guide-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guide_id: guide.id, password: pw }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to set password");
      setPwMsg({ ok: true, text: "Password updated — share it with the guide directly." });
      setPw("");
    } catch (err) {
      setPwMsg({ ok: false, text: err instanceof Error ? err.message : String(err) });
    } finally {
      setPwBusy(false);
    }
  }

  return (
    <div style={{ border: "1px solid #D8CDB8", borderRadius: 10, background: "#F4EFE6", overflow: "hidden" }}>
      {/* Identity row */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px 10px" }}>
        <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#2F6B4A", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
          {(guide.full_name || guide.contact_email || "?")[0].toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: "#2A2723" }}>{guide.full_name || "(no name)"}</div>
          <div style={{ fontSize: 12, color: "#8C8475" }}>{guide.contact_email}</div>
        </div>
      </div>

      {/* Settings grid — always visible */}
      <div style={{ borderTop: "1px solid #E8E0D0", padding: "14px 16px 16px", display: "flex", flexDirection: "column", gap: 14 }}>

        {/* Languages + page access on one row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div>
            <p style={{ fontSize: 11.5, fontWeight: 500, color: "#8C8475", margin: "0 0 7px", textTransform: "uppercase", letterSpacing: ".07em" }}>Languages</p>
            <div style={{ display: "flex", gap: 6 }}>
              {ALL_LANGS.map(({ code, label }) => {
                const has = guide.languages.includes(code);
                const isLast = has && guide.languages.length === 1;
                return (
                  <button
                    key={code}
                    onClick={() => !isLast && onToggleLang(guide.id, code, has)}
                    title={isLast ? "Must keep at least one language" : undefined}
                    style={{
                      background: has ? "#2F6B4A" : "none",
                      color: has ? "#fff" : "#5C564D",
                      border: "1px solid", borderColor: has ? "#2F6B4A" : "#C8BFB0",
                      borderRadius: 7, padding: "5px 12px", fontSize: 12.5,
                      cursor: isLast ? "default" : "pointer",
                      opacity: isLast ? 0.65 : 1, fontFamily: "inherit",
                    }}
                  >{label}</button>
                );
              })}
            </div>
          </div>

          <div>
            <p style={{ fontSize: 11.5, fontWeight: 500, color: "#8C8475", margin: "0 0 7px", textTransform: "uppercase", letterSpacing: ".07em" }}>Page access</p>
            <div style={{ display: "flex", gap: 6 }}>
              {ALL_PAGES.map(({ slug, label }) => {
                const has = guide.pages.includes(slug);
                return (
                  <button
                    key={slug}
                    onClick={() => onTogglePage(guide.id, slug, has)}
                    style={{
                      background: has ? "#2F6B4A" : "none",
                      color: has ? "#fff" : "#5C564D",
                      border: "1px solid", borderColor: has ? "#2F6B4A" : "#C8BFB0",
                      borderRadius: 7, padding: "5px 12px", fontSize: 12.5,
                      cursor: "pointer", fontFamily: "inherit",
                    }}
                  >{label}</button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Contact fields — prominent, always visible */}
        <div>
          <p style={{ fontSize: 11.5, fontWeight: 500, color: "#8C8475", margin: "0 0 7px", textTransform: "uppercase", letterSpacing: ".07em" }}>Booking contact</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8, alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label style={{ fontSize: 11.5, color: "#5C564D" }}>WhatsApp number</label>
              <input style={inp} placeholder="+57 300 000 0000" value={wa} onChange={(e) => setWa(e.target.value)} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label style={{ fontSize: 11.5, color: "#5C564D" }}>Email</label>
              <input style={inp} type="email" placeholder="guide@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button
              onClick={save}
              style={{
                background: saved ? "#2F6B4A" : "#BE5A38",
                color: "#fff", border: "none", borderRadius: 7,
                padding: "0 16px", height: 38, fontSize: 13, fontWeight: 600,
                cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap",
              }}
            >
              {saved ? "✓ Saved" : "Save"}
            </button>
          </div>
          <p style={{ fontSize: 11.5, color: "#8C8475", margin: "6px 0 0" }}>
            This number is used as the fallback contact on all tours assigned to this guide.
          </p>
        </div>

        {/* Sign-in password — set only. Supabase stores a bcrypt hash, so the
            current password cannot be read back and displayed. */}
        <div>
          <p style={{ fontSize: 11.5, fontWeight: 500, color: "#8C8475", margin: "0 0 7px", textTransform: "uppercase", letterSpacing: ".07em" }}>Sign-in password</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label style={{ fontSize: 11.5, color: "#5C564D" }}>New password</label>
              <input
                style={inp}
                type="text"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={pw}
                onChange={(e) => { setPw(e.target.value); setPwMsg(null); }}
              />
            </div>
            <button
              onClick={setPassword}
              disabled={pwBusy || pw.length < 8}
              style={{
                background: pw.length < 8 || pwBusy ? "#C8BFB0" : "#BE5A38",
                color: "#fff", border: "none", borderRadius: 7,
                padding: "0 16px", height: 38, fontSize: 13, fontWeight: 600,
                cursor: pw.length < 8 || pwBusy ? "default" : "pointer",
                fontFamily: "inherit", whiteSpace: "nowrap",
              }}
            >
              {pwBusy ? "Setting…" : "Set password"}
            </button>
          </div>
          {pwMsg && (
            <p style={{ fontSize: 12, color: pwMsg.ok ? "#2F6B4A" : "#BE5A38", margin: "6px 0 0" }}>
              {pwMsg.text}
            </p>
          )}
          <p style={{ fontSize: 11.5, color: "#8C8475", margin: "6px 0 0" }}>
            Existing passwords can&apos;t be shown — they&apos;re stored hashed, not in plain text. Set a new one here to replace it.
          </p>
        </div>
      </div>
    </div>
  );
}

const inp: React.CSSProperties = {
  border: "1px solid #C8BFB0", borderRadius: 7, padding: "8px 11px",
  fontSize: 13, fontFamily: "inherit", color: "#2A2723",
  background: "#EDE8DF", width: "100%", boxSizing: "border-box",
};
