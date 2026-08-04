"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/browser";
import { useLocale } from "@/context/LocaleContext";
import type { StaffUser } from "@/components/StaffZone";
import GuideManager from "./GuideManager";
import LocationsAdmin from "./LocationsAdmin";

type AdminSection = "dashboard" | "locations" | "guides" | "bookings";

interface Booking {
  id: string;
  community_slug: string;
  guest_name: string;
  guest_email: string | null;
  travel_dates: string | null;
  num_guests: number | null;
  notes: string | null;
  status: string;
  created_at: string;
  tours: { title_en: string | null; title_es: string | null; title: string | null } | null;
}

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  pending:   { bg: "#FEF3C7", color: "#92400E" },
  confirmed: { bg: "#D1FAE5", color: "#065F46" },
  cancelled: { bg: "#FEE2E2", color: "#991B1B" },
};

interface Stats {
  activeTours: number;
  totalPhotos: number;
  weeklyBookings: number;
  totalGuides: number;
  totalContacts: number;
}

interface WeekBucket { label: string; count: number; }
interface ContactRow  { community: string; whatsapp: number; email: number; }

// ── Root panel ────────────────────────────────────────────────────────────────

export default function AdminPanel({ staff }: { staff: StaffUser }) {
  const { locale } = useLocale();
  const [section, setSection] = useState<AdminSection>("dashboard");
  const l = locale === "es";

  const NAV: { key: AdminSection; en: string; es: string }[] = [
    { key: "dashboard", en: "Dashboard", es: "Inicio" },
    { key: "locations", en: "Locations", es: "Ubicaciones" },
    { key: "guides",    en: "Guides",    es: "Guías" },
    { key: "bookings",  en: "Bookings",  es: "Reservas" },
  ];

  return (
    <div style={{ background: "#F4EFE6", minHeight: "calc(100vh - 57px)" }}>
      {/* Sub-nav */}
      <div
        style={{
          background: "#EDE8DF",
          borderBottom: "1px solid #D8CDB8",
          paddingLeft: "clamp(20px,4vw,40px)",
          paddingRight: "clamp(20px,4vw,40px)",
        }}
      >
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto",
            display: "flex",
            alignItems: "flex-end",
            gap: 0,
            overflowX: "auto",
          }}
        >
          {NAV.map(({ key, en, es }) => (
            <button
              key={key}
              onClick={() => setSection(key)}
              style={{
                background: "none",
                border: "none",
                borderBottom: section === key ? "2px solid #BE5A38" : "2px solid transparent",
                color: section === key ? "#BE5A38" : "#5C564D",
                padding: "14px 18px 13px",
                fontSize: 13.5,
                fontWeight: section === key ? 600 : 400,
                cursor: "pointer",
                fontFamily: "inherit",
                flexShrink: 0,
                whiteSpace: "nowrap",
              }}
            >
              {l ? es : en}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: "36px clamp(20px,4vw,40px) 72px",
        }}
      >
        {section === "dashboard" && <Dashboard staff={staff} />}
        {section === "locations" && <LocationsAdmin staff={staff} />}
        {section === "guides"    && <GuideManager />}
        {section === "bookings"  && <AllBookings />}
      </div>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

function Dashboard({ staff }: { staff: StaffUser }) {
  const { locale } = useLocale();
  const l = locale === "es";
  const [stats, setStats]         = useState<Stats | null>(null);
  const [bookings, setBookings]   = useState<Booking[]>([]);
  const [weekBuckets, setWeekBuckets] = useState<WeekBucket[]>([]);
  const [contactRows, setContactRows] = useState<ContactRow[]>([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    (async () => {
      const sb = createClient();
      const weekAgo    = new Date(Date.now() - 7   * 86_400_000).toISOString();
      const eightWeeks = new Date(Date.now() - 56  * 86_400_000).toISOString();

      const [tours, photos, weekly, guides, recent, trendRes, contactRes] = await Promise.all([
        sb.from("tours").select("id", { count: "exact" }).eq("active", true),
        sb.from("gallery_photos").select("id", { count: "exact" }),
        sb.from("bookings").select("id", { count: "exact" }).gte("created_at", weekAgo),
        sb.from("profiles").select("id", { count: "exact" }).eq("role", "guide"),
        sb.from("bookings")
          .select("id, community_slug, guest_name, guest_email, travel_dates, num_guests, notes, status, created_at, tours(title_en, title_es, title)")
          .order("created_at", { ascending: false }).limit(8),
        sb.from("bookings").select("created_at").gte("created_at", eightWeeks),
        sb.from("contact_events").select("community_slug, event_type").gte("created_at", eightWeeks),
      ]);

      // Build 8-week booking buckets (week 0 = oldest, week 7 = current)
      const now = Date.now();
      const buckets = Array.from({ length: 8 }, (_, i) => {
        const weekStart = new Date(now - (7 - i) * 7 * 86_400_000);
        return {
          label: weekStart.toLocaleDateString(l ? "es-ES" : "en-GB", { day: "numeric", month: "short" }),
          count: 0,
        };
      });
      (trendRes.data ?? []).forEach(({ created_at }) => {
        const daysAgo = Math.floor((now - new Date(created_at).getTime()) / 86_400_000);
        const bucket  = 7 - Math.floor(daysAgo / 7);
        if (bucket >= 0 && bucket < 8) buckets[bucket].count++;
      });
      setWeekBuckets(buckets);

      // Build contact event rows per community
      const map = new Map<string, { whatsapp: number; email: number }>();
      (contactRes.data ?? []).forEach(({ community_slug, event_type }) => {
        if (!map.has(community_slug)) map.set(community_slug, { whatsapp: 0, email: 0 });
        const row = map.get(community_slug)!;
        if (event_type === "whatsapp") row.whatsapp++;
        else if (event_type === "email") row.email++;
      });
      const rows: ContactRow[] = Array.from(map.entries())
        .map(([community, { whatsapp, email }]) => ({ community, whatsapp, email }))
        .sort((a, b) => (b.whatsapp + b.email) - (a.whatsapp + a.email));
      setContactRows(rows);

      const totalContacts = (contactRes.data ?? []).length;
      setStats({
        activeTours:    tours.count   ?? 0,
        totalPhotos:    photos.count  ?? 0,
        weeklyBookings: weekly.count  ?? 0,
        totalGuides:    guides.count  ?? 0,
        totalContacts,
      });
      setBookings((recent.data as unknown as Booking[]) ?? []);
      setLoading(false);
    })();
  }, []);

  const statCards = stats
    ? [
        { label: l ? "Tours activos"         : "Active tours",           value: stats.activeTours,    accent: "#BE5A38" },
        { label: l ? "Fotos en galería"      : "Gallery photos",         value: stats.totalPhotos,    accent: "#2F6B4A" },
        { label: l ? "Solicitudes (7 días)"  : "Bookings (7 days)",      value: stats.weeklyBookings, accent: "#B5863A" },
        { label: l ? "Contactos (8 semanas)" : "Contact taps (8 wks)",   value: stats.totalContacts,  accent: "#5C7CA8" },
        { label: l ? "Guías activos"         : "Active guides",          value: stats.totalGuides,    accent: "#5C564D" },
      ]
    : [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
      <div>
        <h2
          style={{
            fontSize: "clamp(22px,2.5vw,30px)",
            fontWeight: 700,
            letterSpacing: "-0.025em",
            margin: "0 0 4px",
            color: "#2A2723",
          }}
        >
          {l
            ? `Bienvenido, ${staff.name || "Admin"}`
            : `Welcome back, ${staff.name || "Admin"}`}
        </h2>
        <p style={{ fontSize: 14, color: "#8C8475", margin: 0 }}>
          {l ? "Panel de administración · Meet the Tribe" : "Admin workspace · Meet the Tribe"}
        </p>
      </div>

      {loading ? (
        <p style={{ color: "#8C8475", fontSize: 14 }}>{l ? "Cargando…" : "Loading…"}</p>
      ) : (
        <>
          {/* Stat cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(172px, 1fr))",
              gap: 14,
            }}
          >
            {statCards.map(({ label, value, accent }) => (
              <div
                key={label}
                style={{
                  background: "#fff",
                  border: "1px solid #E4DBC9",
                  borderRadius: 14,
                  padding: "22px 22px 18px",
                }}
              >
                <div
                  style={{
                    fontSize: 36,
                    fontWeight: 700,
                    color: accent,
                    letterSpacing: "-0.04em",
                    lineHeight: 1,
                  }}
                >
                  {value}
                </div>
                <div style={{ fontSize: 12.5, color: "#8C8475", marginTop: 7 }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Quick links */}
          <div
            style={{
              background: "#fff",
              border: "1px solid #E4DBC9",
              borderRadius: 14,
              padding: "22px 24px",
            }}
          >
            <p
              style={{
                fontSize: 11,
                fontFamily: "var(--font-mono)",
                letterSpacing: ".14em",
                textTransform: "uppercase",
                color: "#8C8475",
                margin: "0 0 14px",
              }}
            >
              {l ? "Accesos rápidos" : "Quick access"}
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {[
                { label: l ? "Gestionar Amazonia" : "Manage Amazonia", hint: l ? "Fotos y tours" : "Photos & tours", color: "#2F6B4A" },
                { label: l ? "Gestionar Kenya" : "Manage Kenya",       hint: l ? "Fotos y tours" : "Photos & tours", color: "#B5863A" },
                { label: l ? "Guías" : "Guides",                        hint: l ? "Accesos y contacto" : "Access & contact", color: "#5C564D" },
                { label: l ? "Reservas" : "Bookings",                   hint: l ? "Ver todas" : "View all", color: "#BE5A38" },
              ].map(({ label, hint, color }) => (
                <div
                  key={label}
                  style={{
                    background: "#F4EFE6",
                    border: "1px solid #E4DBC9",
                    borderRadius: 10,
                    padding: "12px 16px",
                    minWidth: 140,
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color, marginBottom: 2 }}>{label}</div>
                  <div style={{ fontSize: 11.5, color: "#8C8475" }}>{hint}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly booking trend */}
          <div style={{ background: "#fff", border: "1px solid #E4DBC9", borderRadius: 14, padding: "22px 24px" }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: "#2A2723", margin: "0 0 20px", letterSpacing: "-0.01em" }}>
              {l ? "Solicitudes por semana (8 semanas)" : "Bookings per week (last 8 weeks)"}
            </h3>
            {weekBuckets.length === 0 ? (
              <p style={{ color: "#8C8475", fontSize: 14 }}>{l ? "Sin datos." : "No data yet."}</p>
            ) : (() => {
              const maxCount = Math.max(...weekBuckets.map(b => b.count), 1);
              return (
                <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80 }}>
                  {weekBuckets.map((b, i) => (
                    <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%" }}>
                      <div style={{ flex: 1, width: "100%", display: "flex", alignItems: "flex-end" }}>
                        <div style={{
                          width: "100%",
                          height: `${Math.max(4, (b.count / maxCount) * 100)}%`,
                          background: b.count === 0 ? "#E4DBC9" : "#BE5A38",
                          borderRadius: "4px 4px 0 0",
                          transition: "height 0.3s ease",
                          position: "relative",
                        }}>
                          {b.count > 0 && (
                            <span style={{ position: "absolute", top: -18, left: "50%", transform: "translateX(-50%)", fontSize: 11, fontWeight: 600, color: "#BE5A38", whiteSpace: "nowrap" }}>
                              {b.count}
                            </span>
                          )}
                        </div>
                      </div>
                      <span style={{ fontSize: 9.5, color: "#8C8475", whiteSpace: "nowrap", overflow: "hidden", maxWidth: "100%", textAlign: "center" }}>{b.label}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Contact events breakdown */}
          {contactRows.length > 0 && (
            <div style={{ background: "#fff", border: "1px solid #E4DBC9", borderRadius: 14, padding: "22px 24px" }}>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: "#2A2723", margin: "0 0 16px", letterSpacing: "-0.01em" }}>
                {l ? "Clics de contacto por comunidad (8 semanas)" : "Contact taps by community (last 8 weeks)"}
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {contactRows.map((row) => {
                  const total = row.whatsapp + row.email;
                  const wpPct = total > 0 ? Math.round((row.whatsapp / total) * 100) : 0;
                  return (
                    <div key={row.community} style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: "#2A2723", minWidth: 90, textTransform: "capitalize" }}>{row.community}</span>
                      {/* Stacked bar */}
                      <div style={{ flex: 1, minWidth: 120, height: 12, background: "#F0EAE0", borderRadius: 8, overflow: "hidden", display: "flex" }}>
                        <div style={{ width: `${wpPct}%`, background: "#25D366", transition: "width 0.3s" }} />
                        <div style={{ width: `${100 - wpPct}%`, background: "#BE5A38", transition: "width 0.3s" }} />
                      </div>
                      <div style={{ display: "flex", gap: 10, fontSize: 12, color: "#5C564D", whiteSpace: "nowrap" }}>
                        <span style={{ color: "#1EA952" }}>📱 {row.whatsapp}</span>
                        <span style={{ color: "#BE5A38" }}>✉ {row.email}</span>
                        <span style={{ color: "#8C8475", fontWeight: 600 }}>{total} {l ? "total" : "total"}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 16, marginTop: 14, fontSize: 11.5, color: "#8C8475" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ display: "inline-block", width: 10, height: 10, background: "#25D366", borderRadius: 2 }} /> WhatsApp</span>
                <span style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ display: "inline-block", width: 10, height: 10, background: "#BE5A38", borderRadius: 2 }} /> Email</span>
              </div>
            </div>
          )}

          {/* Recent bookings */}
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: "#2A2723", margin: "0 0 16px", letterSpacing: "-0.01em" }}>
              {l ? "Solicitudes recientes" : "Recent booking requests"}
            </h3>
            {bookings.length === 0 ? (
              <p style={{ color: "#8C8475", fontSize: 14 }}>
                {l ? "Aún no hay solicitudes." : "No booking requests yet."}
              </p>
            ) : (
              <BookingTable bookings={bookings} />
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── All bookings ──────────────────────────────────────────────────────────────

function AllBookings() {
  const { locale } = useLocale();
  const l = locale === "es";
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState<"all" | "pending" | "confirmed" | "cancelled">("all");

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await createClient()
      .from("bookings")
      .select("id, community_slug, guest_name, guest_email, travel_dates, num_guests, notes, status, created_at, tours(title_en, title_es, title)")
      .order("created_at", { ascending: false })
      .limit(500);
    setBookings((data as unknown as Booking[]) ?? []);
    setLoading(false);
  }

  async function setStatus(id: string, status: string) {
    await createClient().from("bookings").update({ status }).eq("id", id);
    setBookings((prev) => prev.map((b) => b.id === id ? { ...b, status } : b));
  }

  async function remove(id: string) {
    if (!confirm(l ? "¿Eliminar esta solicitud?" : "Delete this booking request?")) return;
    await createClient().from("bookings").delete().eq("id", id);
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }

  if (loading) return <p style={{ color: "#8C8475", fontSize: 14 }}>{l ? "Cargando…" : "Loading…"}</p>;

  const shown = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);
  const counts = { pending: 0, confirmed: 0, cancelled: 0 };
  bookings.forEach((b) => { if (b.status in counts) counts[b.status as keyof typeof counts]++; });

  return (
    <div>
      <div style={{ marginBottom: 20, display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ fontSize: "clamp(20px,2.2vw,26px)", fontWeight: 700, letterSpacing: "-0.02em", margin: "0 0 4px", color: "#2A2723" }}>
            {l ? "Solicitudes de reserva" : "Booking requests"}
          </h2>
          <p style={{ fontSize: 14, color: "#8C8475", margin: 0 }}>
            {bookings.length} {l ? "en total" : "total"}
          </p>
        </div>
        {/* Status filter tabs */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(["all", "pending", "confirmed", "cancelled"] as const).map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              style={{ fontSize: 12, fontWeight: filter === s ? 700 : 400, borderRadius: 20, padding: "5px 13px", border: "1px solid", cursor: "pointer", fontFamily: "inherit",
                borderColor: filter === s ? "#BE5A38" : "#D8CDB8",
                background: filter === s ? "#BE5A38" : "#fff",
                color: filter === s ? "#fff" : "#5C564D" }}>
              {s === "all" ? (l ? "Todas" : "All") : s} {s !== "all" ? `(${counts[s as keyof typeof counts]})` : `(${bookings.length})`}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p style={{ color: "#8C8475", fontSize: 14 }}>{l ? "Sin resultados." : "No results."}</p>
      ) : (
        <BookingTable bookings={shown} onSetStatus={setStatus} onDelete={remove} />
      )}
    </div>
  );
}

// ── Shared booking table ──────────────────────────────────────────────────────

function BookingTable({
  bookings,
  onSetStatus,
  onDelete,
}: {
  bookings: Booking[];
  onSetStatus?: (id: string, status: string) => void;
  onDelete?: (id: string) => void;
}) {
  const { locale } = useLocale();
  const l = locale === "es";
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {bookings.map((b) => {
        const tourTitle = (l ? b.tours?.title_es : b.tours?.title_en) ?? b.tours?.title ?? "—";
        const sc = STATUS_COLORS[b.status] ?? STATUS_COLORS.pending;
        const date = new Date(b.created_at).toLocaleDateString(l ? "es-ES" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
        const open = expanded === b.id;
        return (
          <div key={b.id} style={{ background: "#fff", border: "1px solid #E4DBC9", borderRadius: 12, overflow: "hidden" }}>
            {/* Summary row */}
            <div
              onClick={() => setExpanded(open ? null : b.id)}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", cursor: "pointer", flexWrap: "wrap" }}
            >
              <div style={{ flex: "1 1 160px", minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#2A2723", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.guest_name || "—"}</div>
                <div style={{ fontSize: 12, color: "#8C8475", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  <span style={{ textTransform: "capitalize" }}>{b.community_slug}</span> · {tourTitle}
                </div>
              </div>
              <div style={{ fontSize: 12, color: "#5C564D", whiteSpace: "nowrap", flexShrink: 0 }}>{b.travel_dates || date}</div>
              <span style={{ fontSize: 11, fontWeight: 700, borderRadius: 20, padding: "3px 10px", background: sc.bg, color: sc.color, textTransform: "capitalize", flexShrink: 0 }}>
                {b.status}
              </span>
              <span style={{ color: "#C8BFB0", fontSize: 14, flexShrink: 0 }}>{open ? "▲" : "▼"}</span>
            </div>

            {/* Expanded detail */}
            {open && (
              <div style={{ borderTop: "1px solid #F0EAE0", padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: 13, color: "#5C564D" }}>
                  {b.num_guests  && <span>👥 {b.num_guests} {l ? "personas" : "guests"}</span>}
                  {b.travel_dates && <span>📅 {b.travel_dates}</span>}
                  <span>🗓 {l ? "Enviado" : "Sent"}: {date}</span>
                  {b.guest_email && <a href={`mailto:${b.guest_email}`} style={{ color: "#BE5A38", textDecoration: "none" }}>{b.guest_email}</a>}
                </div>
                {b.notes && (
                  <div style={{ fontSize: 12.5, color: "#5C564D", background: "#F4EFE6", borderRadius: 7, padding: "8px 11px", lineHeight: 1.55 }}>
                    {b.notes}
                  </div>
                )}
                {/* Actions */}
                {(onSetStatus || onDelete) && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 4 }}>
                    {onSetStatus && b.status !== "confirmed" && (
                      <button onClick={() => onSetStatus(b.id, "confirmed")}
                        style={{ fontSize: 12, background: "#D1FAE5", color: "#065F46", border: "none", borderRadius: 7, padding: "6px 13px", cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }}>
                        {l ? "✓ Confirmar" : "✓ Confirm"}
                      </button>
                    )}
                    {onSetStatus && b.status !== "cancelled" && (
                      <button onClick={() => onSetStatus(b.id, "cancelled")}
                        style={{ fontSize: 12, background: "#FEE2E2", color: "#991B1B", border: "none", borderRadius: 7, padding: "6px 13px", cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }}>
                        {l ? "✕ Cancelar" : "✕ Cancel"}
                      </button>
                    )}
                    {onSetStatus && b.status !== "pending" && (
                      <button onClick={() => onSetStatus(b.id, "pending")}
                        style={{ fontSize: 12, background: "#FEF3C7", color: "#92400E", border: "none", borderRadius: 7, padding: "6px 13px", cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }}>
                        {l ? "↩ Pendiente" : "↩ Pending"}
                      </button>
                    )}
                    {onDelete && (
                      <button onClick={() => onDelete(b.id)}
                        style={{ fontSize: 12, background: "none", color: "#BE5A38", border: "1px solid rgba(190,90,56,.3)", borderRadius: 7, padding: "6px 13px", cursor: "pointer", fontFamily: "inherit", marginLeft: "auto" }}>
                        {l ? "Eliminar" : "Delete"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Shared helpers ────────────────────────────────────────────────────────────

function SectionHead({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 22 }}>
      <span
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          letterSpacing: ".18em",
          textTransform: "uppercase",
          color: "#8C8475",
        }}
      >
        {kicker}
      </span>
      <span style={{ color: "#C8BFB0", fontSize: 11 }}>—</span>
      <span style={{ fontSize: 14, fontWeight: 600, color: "#2A2723" }}>{title}</span>
    </div>
  );
}

