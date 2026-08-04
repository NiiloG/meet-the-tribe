"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import Link from "next/link";
import Logo from "@/components/Logo";
import GalleryManager from "@/components/admin/GalleryManager";
import TourManager from "@/components/admin/TourManager";

interface Profile {
  id: string;
  full_name: string;
  contact_whatsapp: string | null;
  contact_email: string | null;
}

const PAGE_LABELS: Record<string, string> = {
  amazonia: "Amazonia",
  kenya: "Kenya",
};

export default function PanelPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [pages, setPages] = useState<string[]>([]);
  const [activePage, setActivePage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"gallery" | "tours">("gallery");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) { router.push("/es/personal"); return; }
        const user = session.user;

        const { data: profileData, error: profileErr } = await supabase
          .from("profiles")
          .select("id, full_name, contact_whatsapp, contact_email, role")
          .eq("id", user.id)
          .maybeSingle();

        if (profileErr || !profileData) {
          setLoadError(profileErr?.message ?? `Profile not found for user ID: ${user.id}`);
          return;
        }

        if ((profileData as { role?: string }).role === "admin") {
          router.push("/es/personal/admin");
          return;
        }

        setProfile(profileData);

        const { data: perms } = await supabase
          .from("page_permissions")
          .select("page_slug")
          .eq("profile_id", user.id);

        const slugs = (perms ?? []).map((p: { page_slug: string }) => p.page_slug).sort();
        setPages(slugs);
        if (slugs.length > 0) setActivePage(slugs[0]);
        setLoading(false);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : String(err));
      }
    }
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSignOut() {
    await createClient().auth.signOut();
    router.push("/es/personal");
  }

  if (loadError) {
    return (
      <div style={{ minHeight: "100vh", background: "#F4EFE6", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ background: "#EDE8DF", border: "1px solid #D8CDB8", borderRadius: 12, padding: 28, maxWidth: 480, width: "100%" }}>
          <p style={{ color: "#BE5A38", fontWeight: 600, margin: "0 0 8px" }}>Could not load dashboard</p>
          <pre style={{ fontSize: 12, color: "#5C564D", whiteSpace: "pre-wrap", margin: "0 0 20px" }}>{loadError}</pre>
          <button
            onClick={async () => { const s = createClient(); await s.auth.signOut(); router.push("/es/personal"); }}
            style={{ background: "#2A2723", color: "#F4EFE6", border: "none", borderRadius: 8, padding: "10px 20px", fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}
          >
            Sign out and try again
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "#F4EFE6", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#8C8475", fontSize: 14 }}>Loading…</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#F4EFE6" }}>
      {/* ── Integrated top nav with page tabs ── */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          background: "#2A2723",
          borderBottom: "1px solid rgba(244,239,230,.1)",
          padding: "0 clamp(20px,4vw,40px)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          height: 56,
          flexWrap: "wrap",
        }}
      >
        {/* Logo → back to site */}
        <Link
          href="/"
          style={{ display: "flex", alignItems: "center", textDecoration: "none", marginRight: 12, flexShrink: 0 }}
        >
          <Logo style={{ fontSize: 15, color: "#F4EFE6", fontWeight: 500 }} />
        </Link>

        {/* Page tabs (only shown if multiple pages) */}
        {pages.length > 1 && (
          <div style={{ display: "flex", gap: 2, flex: 1 }}>
            {pages.map((slug) => (
              <NavTab
                key={slug}
                active={activePage === slug}
                onClick={() => { setActivePage(slug); setActiveTab("gallery"); }}
              >
                {PAGE_LABELS[slug] ?? slug}
              </NavTab>
            ))}
          </div>
        )}

        {/* Guide name + sign out */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginLeft: "auto" }}>
          <span style={{ fontSize: 13, color: "rgba(244,239,230,.5)" }}>
            {profile?.full_name || "Guide"}
          </span>
          <button
            onClick={handleSignOut}
            style={{
              background: "none",
              border: "1px solid rgba(244,239,230,.2)",
              color: "rgba(244,239,230,.6)",
              borderRadius: 7,
              padding: "5px 13px",
              fontSize: 12,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Sign out
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "32px clamp(20px,4vw,40px) 80px" }}>
        <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em", margin: "0 0 4px", color: "#2A2723" }}>
          Guide dashboard
        </h1>
        <p style={{ fontSize: 14, color: "#8C8475", margin: "0 0 28px" }}>
          Manage content for your assigned pages.
        </p>

        {pages.length === 0 ? (
          <div
            style={{
              background: "#EDE8DF",
              border: "1px solid #D8CDB8",
              borderRadius: 12,
              padding: "40px 32px",
              textAlign: "center",
            }}
          >
            <p style={{ fontSize: 15, color: "#5C564D", margin: 0 }}>
              No pages assigned yet. Contact your administrator to get access.
            </p>
          </div>
        ) : (
          activePage && (
            <div
              style={{
                background: "#EDE8DF",
                border: "1px solid #D8CDB8",
                borderRadius: 14,
                overflow: "hidden",
              }}
            >
              {/* Sub-tabs: gallery / tours */}
              <div
                style={{
                  borderBottom: "1px solid #D8CDB8",
                  padding: "14px 24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                  background: "#E8E2D8",
                }}
              >
                <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: "#2A2723" }}>
                  {PAGE_LABELS[activePage] ?? activePage}
                </h2>

                <div style={{ display: "flex", gap: 4 }}>
                  {(["gallery", "tours"] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      style={{
                        background: activeTab === tab ? "#2A2723" : "none",
                        color: activeTab === tab ? "#F4EFE6" : "#5C564D",
                        border: "1px solid",
                        borderColor: activeTab === tab ? "#2A2723" : "#C8BFB0",
                        borderRadius: 7,
                        padding: "5px 14px",
                        fontSize: 13,
                        cursor: "pointer",
                        fontFamily: "inherit",
                        fontWeight: activeTab === tab ? 500 : 400,
                      }}
                    >
                      {tab === "gallery" ? "Photo gallery" : "Tours"}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ padding: "24px" }}>
                {activeTab === "gallery" ? (
                  <GalleryManager pageSlug={activePage} userId={profile!.id} />
                ) : (
                  <TourManager pageSlug={activePage} userId={profile!.id} />
                )}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

function NavTab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? "rgba(244,239,230,.15)" : "none",
        color: active ? "#F4EFE6" : "rgba(244,239,230,.5)",
        border: "none",
        borderRadius: 6,
        padding: "6px 14px",
        fontSize: 13.5,
        cursor: "pointer",
        fontFamily: "inherit",
        fontWeight: active ? 600 : 400,
        transition: "background .15s, color .15s",
      }}
    >
      {children}
    </button>
  );
}
