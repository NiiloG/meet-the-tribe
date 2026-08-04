"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import Logo from "@/components/Logo";
import GuideManager from "@/components/admin/GuideManager";
import GalleryManager from "@/components/admin/GalleryManager";
import TourManager from "@/components/admin/TourManager";

interface Stats {
  bookings: number;
  guides: number;
  photos: number;
  tours: number;
}

const PAGE_LABELS: Record<string, string> = {
  amazonia: "Amazonia",
  kenya: "Kenya",
};
const ALL_PAGES = ["amazonia", "kenya"];

type Section = "guides" | "amazonia" | "kenya";

export default function AdminPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [activeSection, setActiveSection] = useState<Section>("guides");
  const [activeTab, setActiveTab] = useState<"gallery" | "tours">("gallery");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const clientRef = useRef<SupabaseClient | null>(null);

  function getClient() {
    if (!clientRef.current) clientRef.current = createClient();
    return clientRef.current;
  }

  useEffect(() => {
    async function load() {
      try {
        const supabase = getClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) { router.push("/es/personal"); return; }
        const user = session.user;

        const { data: profile, error: profileErr } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (profileErr || !profile) {
          setLoadError(profileErr?.message ?? `Profile not found for user ID: ${user.id}`);
          return;
        }

        if ((profile as { role?: string }).role !== "admin") {
          router.push("/es/personal/panel");
          return;
        }

        setUserId(user.id);

        const [bookRes, guideRes, photoRes, tourRes] = await Promise.all([
          supabase.from("bookings").select("id", { count: "exact", head: true }),
          supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "guide"),
          supabase.from("gallery_photos").select("id", { count: "exact", head: true }),
          supabase.from("tours").select("id", { count: "exact", head: true }).eq("active", true),
        ]);

        setStats({
          bookings: bookRes.count ?? 0,
          guides: guideRes.count ?? 0,
          photos: photoRes.count ?? 0,
          tours: tourRes.count ?? 0,
        });

        setLoading(false);
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : String(err));
      }
    }
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSignOut() {
    await getClient().auth.signOut();
    router.push("/es/personal");
  }

  if (loadError) {
    return (
      <div style={{ minHeight: "100vh", background: "#F4EFE6", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{ background: "#EDE8DF", border: "1px solid #D8CDB8", borderRadius: 12, padding: 28, maxWidth: 480, width: "100%" }}>
          <p style={{ color: "#BE5A38", fontWeight: 600, margin: "0 0 8px" }}>Could not load admin panel</p>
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
      {/* ── Integrated top nav with section tabs ── */}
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
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            marginRight: 12,
            flexShrink: 0,
          }}
        >
          <Logo style={{ fontSize: 15, color: "#F4EFE6", fontWeight: 500 }} />
          <span
            style={{
              fontSize: 10,
              fontFamily: "var(--font-mono)",
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "#BE5A38",
              background: "rgba(190,90,56,.15)",
              border: "1px solid rgba(190,90,56,.3)",
              borderRadius: 4,
              padding: "3px 7px",
            }}
          >
            Admin
          </span>
        </Link>

        {/* Section tabs */}
        <div style={{ display: "flex", gap: 2, flex: 1, flexWrap: "wrap" }}>
          <NavTab active={activeSection === "guides"} onClick={() => setActiveSection("guides")}>
            Guides
          </NavTab>
          {ALL_PAGES.map((slug) => (
            <NavTab
              key={slug}
              active={activeSection === slug}
              onClick={() => { setActiveSection(slug as Section); setActiveTab("gallery"); }}
            >
              {PAGE_LABELS[slug]}
            </NavTab>
          ))}
        </div>

        {/* Sign out */}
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
            flexShrink: 0,
          }}
        >
          Sign out
        </button>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px clamp(20px,4vw,40px) 80px" }}>
        {/* Stats row */}
        {stats && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, marginBottom: 28 }}>
            {[
              { label: "Bookings", value: stats.bookings },
              { label: "Guides", value: stats.guides },
              { label: "Photos", value: stats.photos },
              { label: "Active tours", value: stats.tours },
            ].map(({ label, value }) => (
              <div
                key={label}
                style={{
                  background: "#EDE8DF",
                  border: "1px solid #D8CDB8",
                  borderRadius: 10,
                  padding: "16px 18px",
                }}
              >
                <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.03em", color: "#2A2723" }}>
                  {value}
                </div>
                <div style={{ fontSize: 12, color: "#8C8475", marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Section content */}
        <div
          style={{
            background: "#EDE8DF",
            border: "1px solid #D8CDB8",
            borderRadius: 14,
            overflow: "hidden",
          }}
        >
          {activeSection === "guides" ? (
            <>
              <SectionHeader title="Guide management" />
              <div style={{ padding: 24 }}>
                <GuideManager />
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  borderBottom: "1px solid #D8CDB8",
                  padding: "16px 24px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                  background: "#E8E2D8",
                }}
              >
                <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: "#2A2723" }}>
                  {PAGE_LABELS[activeSection] ?? activeSection}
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
              <div style={{ padding: 24 }}>
                {userId && activeTab === "gallery" ? (
                  <GalleryManager pageSlug={activeSection} userId={userId} />
                ) : userId ? (
                  <TourManager pageSlug={activeSection} userId={userId} />
                ) : null}
              </div>
            </>
          )}
        </div>

        {/* Bookings table */}
        <div style={{ marginTop: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, margin: "0 0 12px", color: "#2A2723" }}>
            Recent bookings
          </h2>
          <BookingsTable />
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div style={{ borderBottom: "1px solid #D8CDB8", padding: "16px 24px", background: "#E8E2D8" }}>
      <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0, color: "#2A2723" }}>{title}</h2>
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

function BookingsTable() {
  const [bookings, setBookings] = useState<
    Array<{
      id: string;
      guest_name: string;
      guest_email: string;
      community_slug: string;
      travel_dates: string | null;
      num_guests: number;
      status: string;
      created_at: string;
    }>
  >([]);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("bookings")
      .select("id, guest_name, guest_email, community_slug, travel_dates, num_guests, status, created_at")
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => { if (data) setBookings(data); });
  }, []);

  if (bookings.length === 0) {
    return (
      <div style={{ background: "#EDE8DF", border: "1px solid #D8CDB8", borderRadius: 12, padding: "28px", textAlign: "center" }}>
        <p style={{ color: "#8C8475", fontSize: 14, margin: 0 }}>No bookings yet.</p>
      </div>
    );
  }

  return (
    <div style={{ background: "#EDE8DF", border: "1px solid #D8CDB8", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #D8CDB8", background: "#E8E2D8" }}>
              {["Name", "Email", "Destination", "Dates", "Guests", "Status", "Submitted"].map((h) => (
                <th
                  key={h}
                  style={{ textAlign: "left", padding: "10px 14px", fontWeight: 500, color: "#5C564D", whiteSpace: "nowrap" }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bookings.map((b, i) => (
              <tr
                key={b.id}
                style={{ borderBottom: i < bookings.length - 1 ? "1px solid #DDD6CB" : "none" }}
              >
                <td style={td}>{b.guest_name}</td>
                <td style={{ ...td, color: "#5C564D" }}>{b.guest_email}</td>
                <td style={{ ...td, textTransform: "capitalize" }}>{b.community_slug}</td>
                <td style={{ ...td, color: "#5C564D" }}>{b.travel_dates ?? "—"}</td>
                <td style={td}>{b.num_guests}</td>
                <td style={td}>
                  <span
                    style={{
                      fontSize: 11,
                      borderRadius: 4,
                      padding: "2px 7px",
                      background:
                        b.status === "confirmed" ? "rgba(47,107,74,.12)"
                        : b.status === "cancelled" ? "rgba(190,90,56,.12)"
                        : "rgba(92,86,77,.08)",
                      color:
                        b.status === "confirmed" ? "#2F6B4A"
                        : b.status === "cancelled" ? "#BE5A38"
                        : "#5C564D",
                      border: "1px solid",
                      borderColor:
                        b.status === "confirmed" ? "rgba(47,107,74,.25)"
                        : b.status === "cancelled" ? "rgba(190,90,56,.25)"
                        : "#C8BFB0",
                    }}
                  >
                    {b.status === "confirmed" ? "Confirmed" : b.status === "cancelled" ? "Cancelled" : "Pending"}
                  </span>
                </td>
                <td style={{ ...td, color: "#8C8475" }}>
                  {new Date(b.created_at).toLocaleDateString("en", { day: "2-digit", month: "short" })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const td: React.CSSProperties = {
  padding: "10px 14px",
  color: "#2A2723",
  whiteSpace: "nowrap",
};
