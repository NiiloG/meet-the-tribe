"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/browser";
import { useLocale } from "@/context/LocaleContext";
import GalleryManager from "./admin/GalleryManager";

export interface StaffUser {
  id: string;
  role: "admin" | "guide";
  name: string;
  managedPages: string[];
}

// ── Session hook ─────────────────────────────────────────────────────────────

export function useStaffSession() {
  const [staff, setStaff] = useState<StaffUser | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("id, full_name, role")
          .eq("id", user.id)
          .maybeSingle();
        if (profile) {
          let managedPages: string[] = [];
          if (profile.role === "guide") {
            const { data: perms } = await supabase
              .from("page_permissions")
              .select("page_slug")
              .eq("profile_id", profile.id);
            managedPages = perms?.map((p) => p.page_slug) ?? [];
          }
          setStaff({
            id: profile.id,
            role: profile.role as "admin" | "guide",
            name: profile.full_name ?? "",
            managedPages,
          });
        }
      }
      setChecked(true);
    })();
  }, []);

  async function signOut() {
    await createClient().auth.signOut();
    setStaff(null);
    setAdminOpen(false);
  }

  return { staff, setStaff, adminOpen, setAdminOpen, signOut, checked };
}

// ── Nav area ─────────────────────────────────────────────────────────────────

interface NavAreaProps {
  staff: StaffUser | null;
  checked: boolean;
  adminOpen: boolean;
  onToggleAdmin: () => void;
  onLogin: (u: StaffUser) => void;
  onSignOut: () => void;
}

export function StaffNavArea({
  staff, checked, adminOpen, onToggleAdmin, onLogin, onSignOut,
}: NavAreaProps) {
  const { locale } = useLocale();
  const [loginOpen, setLoginOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loginOpen) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setLoginOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [loginOpen]);

  if (!checked) return <div style={{ width: 102, height: 38 }} />;

  if (staff) {
    const statusLabel =
      staff.role === "admin"
        ? locale === "es" ? "Administrador" : "Administrator"
        : staff.managedPages.length > 0
        ? (locale === "es" ? "Gestionando: " : "Managing: ") +
          staff.managedPages
            .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
            .join(", ")
        : locale === "es" ? "Guía" : "Guide";

    return (
      <div style={{ display: "flex", gap: 7, alignItems: "center", flexWrap: "wrap" }}>
        {/* Logged-in status pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            background: "rgba(47,107,74,.08)",
            border: "1px solid rgba(47,107,74,.2)",
            borderRadius: 22,
            padding: "6px 13px",
            flexShrink: 0,
          }}
        >
          <span style={{ color: "#2F6B4A", fontSize: 13 }}>✓</span>
          <span style={{ fontSize: 12.5, color: "#2A2723", fontWeight: 600 }}>
            {staff.name || (locale === "es" ? "Personal" : "Staff")}
          </span>
          <span style={{ color: "#C8BFB0", fontSize: 12 }}>·</span>
          <span style={{ fontSize: 12, color: "#5C564D" }}>{statusLabel}</span>
        </div>

        {/* Admin panel toggle — admin role only */}
        {staff.role === "admin" && (
          <button
            onClick={onToggleAdmin}
            style={{
              background: adminOpen ? "#2A2723" : "none",
              color: adminOpen ? "#F4EFE6" : "#5C564D",
              border: "1px solid",
              borderColor: adminOpen ? "#2A2723" : "#D8CDB8",
              borderRadius: 7,
              padding: "8px 14px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {locale === "es" ? "Panel admin" : "Admin panel"}
          </button>
        )}

        {/* Sign out */}
        <button
          onClick={onSignOut}
          style={{
            background: "none",
            border: "1px solid #E4DBC9",
            color: "#8C8475",
            borderRadius: 7,
            padding: "8px 11px",
            fontSize: 12.5,
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          {locale === "es" ? "Salir" : "Sign out"}
        </button>
      </div>
    );
  }

  return (
    <div ref={ref} style={{ position: "relative", flexShrink: 0 }}>
      <button
        onClick={() => setLoginOpen((p) => !p)}
        style={{
          background: "#BE5A38",
          color: "#F4EFE6",
          border: "none",
          padding: "10px 18px",
          borderRadius: 7,
          fontWeight: 500,
          fontSize: 14,
          cursor: "pointer",
          fontFamily: "inherit",
        }}
      >
        {locale === "es" ? "Anfitriones" : "Host login"}
      </button>
      {loginOpen && (
        <LoginPopover
          onLogin={(u) => { onLogin(u); setLoginOpen(false); }}
          onClose={() => setLoginOpen(false)}
        />
      )}
    </div>
  );
}

// ── Inline management panel (guides — both sections stacked, no tabs) ─────────

interface PanelProps {
  staff: StaffUser;
  pageSlug: string;
}

export function StaffPanel({ staff, pageSlug }: PanelProps) {
  const { locale } = useLocale();
  const loc = pageSlug.charAt(0).toUpperCase() + pageSlug.slice(1);
  const l = locale === "es";

  return (
    <div style={{ background: "#EDE8DF", borderTop: "1px solid #D8CDB8", borderBottom: "1px solid #D8CDB8" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "32px clamp(20px,4vw,40px) 40px", display: "flex", flexDirection: "column", gap: 44 }}>
        {/* Calendar */}
        <section>
          <SectionHead kicker={l ? "Panel de personal" : "Staff panel"} title={`${loc} — ${l ? "Calendario" : "Calendar"}`} />
          <GuideCalendar pageSlug={pageSlug} />
        </section>

        {/* Booking requests */}
        <section>
          <SectionHead kicker={l ? "Panel de personal" : "Staff panel"} title={`${loc} — ${l ? "Solicitudes de reserva" : "Booking requests"}`} />
          <GuideBookings pageSlug={pageSlug} />
        </section>

        {/* Photos */}
        <section>
          <SectionHead kicker={l ? "Panel de personal" : "Staff panel"} title={`${loc} — ${l ? "Fotos" : "Photos"}`} />
          <GalleryManager pageSlug={pageSlug} userId={staff.id} />
        </section>
      </div>
    </div>
  );
}

// ── Guide calendar ────────────────────────────────────────────────────────────

function buildGrid(year: number, month: number): (Date | null)[][] {
  const first  = new Date(year, month, 1);
  const last   = new Date(year, month + 1, 0);
  const offset = (first.getDay() + 6) % 7;
  const grid: (Date | null)[][] = [];
  let row: (Date | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= last.getDate(); d++) {
    row.push(new Date(year, month, d));
    if (row.length === 7) { grid.push(row); row = []; }
  }
  if (row.length > 0) {
    while (row.length < 7) row.push(null);
    grid.push(row);
  }
  return grid;
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function GuideCalendar({ pageSlug }: { pageSlug: string }) {
  const { locale } = useLocale();
  const l          = locale === "es";
  const today      = new Date();
  const [viewYear,  setViewYear]  = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [bookings,  setBookings]  = useState<BookingRow[]>([]);
  const [selected,  setSelected]  = useState<string | null>(null); // dayKey
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await createClient()
        .from("bookings")
        .select("id, guest_name, guest_email, travel_dates, start_date, end_date, num_guests, notes, status, created_at, tours(title_en, title_es, title)")
        .eq("community_slug", pageSlug)
        .not("start_date", "is", null)
        .in("status", ["confirmed", "pending"])
        .order("start_date", { ascending: true });
      setBookings((data as unknown as BookingRow[]) ?? []);
      setLoading(false);
    })();
  }, [pageSlug]);

  // Build a map: dayKey -> BookingRow (confirmed takes priority over pending)
  const dayMap = new Map<string, BookingRow>();
  bookings.forEach((b) => {
    if (!b.start_date || !b.end_date) return;
    const s = new Date(b.start_date);
    const e = new Date(b.end_date);
    const cur = new Date(s);
    while (cur <= e) {
      const k = dayKey(cur);
      const existing = dayMap.get(k);
      if (!existing || existing.status === "pending") dayMap.set(k, b);
      cur.setDate(cur.getDate() + 1);
    }
  });

  function prevMonth() {
    if (viewMonth === 0) { setViewYear((y) => y - 1); setViewMonth(11); }
    else setViewMonth((m) => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewYear((y) => y + 1); setViewMonth(0); }
    else setViewMonth((m) => m + 1);
  }

  const grid     = buildGrid(viewYear, viewMonth);
  const dayLbls  = l ? ["L", "M", "X", "J", "V", "S", "D"] : ["M", "T", "W", "T", "F", "S", "S"];
  const monthStr = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    l ? "es-ES" : "en-GB",
    { month: "long", year: "numeric" }
  );

  // Upcoming confirmed bookings from today forward
  const upcoming = bookings
    .filter((b) => b.status === "confirmed" && b.end_date && new Date(b.end_date) >= today)
    .slice(0, 10);

  const selectedBooking = selected
    ? bookings.find((b) => {
        if (!b.start_date || !b.end_date) return false;
        const s = new Date(b.start_date);
        const e = new Date(b.end_date);
        const cur = new Date(s);
        while (cur <= e) { if (dayKey(cur) === selected) return true; cur.setDate(cur.getDate() + 1); }
        return false;
      })
    : null;

  if (loading) return <p style={{ color: "#8C8475", fontSize: 13 }}>{l ? "Cargando…" : "Loading…"}</p>;

  return (
    <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}>
      {/* Calendar grid */}
      <div style={{ background: "#fff", border: "1px solid #E4DBC9", borderRadius: 14, padding: 16, minWidth: 280, flex: "0 0 auto" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <button type="button" onClick={prevMonth} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#5C564D", padding: "2px 8px", lineHeight: 1 }}>‹</button>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#2A2723", textTransform: "capitalize" }}>{monthStr}</span>
          <button type="button" onClick={nextMonth} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#5C564D", padding: "2px 8px", lineHeight: 1 }}>›</button>
        </div>

        {/* Day headers */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 4 }}>
          {dayLbls.map((d, i) => (
            <div key={i} style={{ textAlign: "center", fontSize: 10, fontWeight: 600, color: "#8C8475", padding: "2px 0" }}>{d}</div>
          ))}
        </div>

        {/* Weeks */}
        {grid.map((row, ri) => (
          <div key={ri} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
            {row.map((day, ci) => {
              if (!day) return <div key={ci} />;
              const k       = dayKey(day);
              const booking = dayMap.get(k);
              const isToday = dayKey(day) === dayKey(today);
              const isSel   = selected === k;

              let bg    = "transparent";
              let color = "#2A2723";
              if (isSel)                          { bg = "#BE5A38";  color = "#fff"; }
              else if (booking?.status === "confirmed") { bg = "#D1FAE5";  color = "#065F46"; }
              else if (booking?.status === "pending")   { bg = "#FEF3C7";  color = "#92400E"; }

              return (
                <div
                  key={ci}
                  onClick={() => setSelected(booking ? (isSel ? null : k) : null)}
                  style={{
                    textAlign: "center",
                    padding: "6px 0",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: booking ? 600 : 400,
                    cursor: booking ? "pointer" : "default",
                    background: bg,
                    color,
                    border: isToday && !isSel ? "1.5px solid #D8CDB8" : "1.5px solid transparent",
                    transition: "background 0.1s",
                  }}
                >
                  {day.getDate()}
                </div>
              );
            })}
          </div>
        ))}

        {/* Legend */}
        <div style={{ marginTop: 12, display: "flex", gap: 14, fontSize: 10.5, color: "#8C8475" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ display: "inline-block", width: 9, height: 9, background: "#D1FAE5", border: "1px solid #A7F3D0", borderRadius: 2 }} />
            {l ? "Confirmado" : "Confirmed"}
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ display: "inline-block", width: 9, height: 9, background: "#FEF3C7", border: "1px solid #FDE68A", borderRadius: 2 }} />
            {l ? "Pendiente" : "Pending"}
          </span>
        </div>
      </div>

      {/* Right panel: selected booking detail or upcoming list */}
      <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: 12 }}>
        {selectedBooking ? (
          <div style={{ background: "#fff", border: "1px solid #E4DBC9", borderRadius: 12, padding: "16px 18px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#2A2723" }}>{selectedBooking.guest_name}</div>
                <div style={{ fontSize: 12, color: "#8C8475", marginTop: 2 }}>
                  {(l ? selectedBooking.tours?.title_es : selectedBooking.tours?.title_en) ?? selectedBooking.tours?.title ?? ""}
                </div>
              </div>
              <span style={{
                fontSize: 11, fontWeight: 700, borderRadius: 20, padding: "3px 10px",
                background: selectedBooking.status === "confirmed" ? "#D1FAE5" : "#FEF3C7",
                color:      selectedBooking.status === "confirmed" ? "#065F46" : "#92400E",
                textTransform: "capitalize",
              }}>
                {selectedBooking.status}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 13, color: "#5C564D" }}>
              {selectedBooking.start_date && selectedBooking.end_date && (
                <span>📅 {selectedBooking.start_date} → {selectedBooking.end_date}</span>
              )}
              {selectedBooking.num_guests && <span>👥 {selectedBooking.num_guests} {l ? "personas" : "guests"}</span>}
              {selectedBooking.guest_email && (
                <a href={`mailto:${selectedBooking.guest_email}`} style={{ color: "#BE5A38", textDecoration: "none" }}>
                  {selectedBooking.guest_email}
                </a>
              )}
            </div>
            {selectedBooking.notes && (
              <div style={{ marginTop: 10, fontSize: 12.5, color: "#5C564D", background: "#F4EFE6", borderRadius: 7, padding: "7px 10px", lineHeight: 1.5 }}>
                {selectedBooking.notes}
              </div>
            )}
            <button type="button" onClick={() => setSelected(null)} style={{ marginTop: 10, fontSize: 11, color: "#8C8475", background: "none", border: "none", cursor: "pointer", padding: 0, fontFamily: "inherit" }}>
              {l ? "← Cerrar" : "← Close"}
            </button>
          </div>
        ) : (
          <>
            <p style={{ fontSize: 11.5, fontWeight: 600, color: "#8C8475", textTransform: "uppercase", letterSpacing: ".08em", margin: 0 }}>
              {l ? "Próximas confirmadas" : "Upcoming confirmed"}
            </p>
            {upcoming.length === 0 ? (
              <p style={{ fontSize: 13, color: "#8C8475", fontStyle: "italic" }}>
                {l ? "Sin reservas confirmadas próximas." : "No upcoming confirmed bookings."}
              </p>
            ) : upcoming.map((b) => (
              <div key={b.id} style={{ background: "#fff", border: "1px solid #E4DBC9", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "#2A2723" }}>{b.guest_name}</div>
                <div style={{ fontSize: 12, color: "#5C564D", marginTop: 3 }}>
                  {b.start_date} → {b.end_date}
                </div>
                {b.num_guests && (
                  <div style={{ fontSize: 11.5, color: "#8C8475", marginTop: 2 }}>👥 {b.num_guests}</div>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

// ── Guide bookings ────────────────────────────────────────────────────────────

interface BookingRow {
  id: string;
  guest_name: string;
  guest_email: string | null;
  guest_phone?: string | null;
  travel_dates: string | null;
  start_date: string | null;
  end_date: string | null;
  num_guests: number | null;
  notes: string | null;
  status: string;
  created_at: string;
  tours: { title_en: string | null; title_es: string | null; title: string | null } | null;
}

const STATUS_META: Record<string, {
  bg: string; color: string; bar: string; icon: string;
  es: string; en: string; hintEs: string; hintEn: string;
}> = {
  pending: {
    bg: "#FEF3C7", color: "#92400E", bar: "#F59E0B", icon: "⏳",
    es: "PENDIENTE",  en: "PENDING",
    hintEs: "Esperando tu respuesta", hintEn: "Waiting for your answer",
  },
  confirmed: {
    bg: "#D1FAE5", color: "#065F46", bar: "#10B981", icon: "✓",
    es: "CONFIRMADA", en: "CONFIRMED",
    hintEs: "Fechas reservadas — contacta al huésped tú mismo",
    hintEn: "Dates reserved — contact the guest yourself",
  },
  cancelled: {
    bg: "#FEE2E2", color: "#991B1B", bar: "#EF4444", icon: "✕",
    es: "RECHAZADA",  en: "DECLINED",
    hintEs: "Rechazaste esta reserva", hintEn: "You declined this booking",
  },
};

// Solid and clearly pressable, but sized down from the first pass. 42px still
// clears a comfortable touch target without dominating the card.
const bigBtn = (bg: string): React.CSSProperties => ({
  flex: 1, minHeight: 42,
  background: bg, color: "#fff",
  border: "none", borderRadius: 9,
  padding: "9px 12px",
  fontSize: 14.5, fontWeight: 700,
  cursor: "pointer", fontFamily: "inherit",
  display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
  boxShadow: "0 2px 0 rgba(0,0,0,.16)",
});

const undoBtn: React.CSSProperties = {
  background: "none", border: "1.5px solid #C8BFB0", borderRadius: 8,
  padding: "8px 14px", fontSize: 13, fontWeight: 600,
  color: "#5C564D", cursor: "pointer", fontFamily: "inherit", minHeight: 36,
};

function GuideBookings({ pageSlug }: { pageSlug: string }) {
  const { locale } = useLocale();
  const l = locale === "es";
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => { load(); }, [pageSlug]); // eslint-disable-line

  async function load() {
    setLoading(true);
    const sb = createClient();
    const COLS = "id, guest_name, guest_email, travel_dates, start_date, end_date, num_guests, notes, status, created_at, tours(title_en, title_es, title)";

    // Retry without guest_phone if migration 024 hasn't run — otherwise a
    // missing column would blank the entire booking list.
    type QRes = { data: unknown[] | null; error: unknown };
    const query = (cols: string) =>
      sb.from("bookings")
        .select(cols)
        .eq("community_slug", pageSlug)
        .order("created_at", { ascending: false })
        .limit(100);

    let res = (await query(`${COLS}, guest_phone`)) as QRes;
    if (res.error) res = (await query(COLS)) as QRes;

    setBookings((res.data as unknown as BookingRow[]) ?? []);
    setLoading(false);
  }

  async function setStatus(id: string, status: string) {
    await createClient().from("bookings").update({ status }).eq("id", id);
    setBookings((prev) => prev.map((b) => b.id === id ? { ...b, status } : b));
  }

  // Declining is consequential and hard to notice if mis-tapped, so it asks first.
  async function reject(id: string) {
    if (!confirm(l ? "¿Seguro que quieres rechazar esta reserva?" : "Are you sure you want to decline this booking?")) return;
    await setStatus(id, "cancelled");
  }

  async function remove(id: string) {
    if (!confirm(l ? "¿Eliminar esta solicitud?" : "Delete this booking request?")) return;
    await createClient().from("bookings").delete().eq("id", id);
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }

  if (loading) return <p style={{ color: "#8C8475", fontSize: 13 }}>{l ? "Cargando…" : "Loading…"}</p>;

  if (bookings.length === 0) return (
    <p style={{ color: "#8C8475", fontSize: 13.5, fontStyle: "italic" }}>
      {l ? "Aún no hay solicitudes de reserva." : "No booking requests yet."}
    </p>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {bookings.map((b) => {
        // Parenthesised: `??` binds tighter than `?:`, so without these brackets
        // the whole coalesce chain became the ternary condition and the tour
        // title never showed.
        const tourTitle =
          (l ? b.tours?.title_es : b.tours?.title_en) ??
          b.tours?.title ??
          (l ? "Sin tour" : "No tour");
        const m = STATUS_META[b.status] ?? STATUS_META.pending;
        const date = new Date(b.created_at).toLocaleDateString(l ? "es-ES" : "en-GB", { day: "numeric", month: "short" });

        return (
          <div key={b.id} style={{ background: "#fff", border: "1px solid #E4DBC9", borderLeft: `7px solid ${m.bar}`, borderRadius: 12, overflow: "hidden" }}>

            {/* Status banner — full width, icon + word + plain-language hint */}
            <div style={{ background: m.bg, color: m.color, padding: "11px 16px", display: "flex", alignItems: "center", gap: 11 }}>
              <span style={{ fontSize: 22, lineHeight: 1 }}>{m.icon}</span>
              <div>
                <div style={{ fontSize: 15.5, fontWeight: 800, letterSpacing: ".03em" }}>{l ? m.es : m.en}</div>
                <div style={{ fontSize: 12.5, opacity: 0.85 }}>{l ? m.hintEs : m.hintEn}</div>
              </div>
            </div>

            {/* Details */}
            <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 9 }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, color: "#2A2723" }}>{b.guest_name || "—"}</div>
                <div style={{ fontSize: 13, color: "#8C8475" }}>{tourTitle} · {date}</div>
              </div>
              <div style={{ display: "flex", gap: 18, flexWrap: "wrap", fontSize: 15, color: "#3A3530" }}>
                {b.travel_dates && <span>📅 {b.travel_dates}</span>}
                {b.num_guests   && <span>👥 {b.num_guests}</span>}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {b.guest_phone && (
                  <a
                    href={`https://wa.me/${b.guest_phone.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: 14.5, color: "#128C4A", textDecoration: "none", fontWeight: 600 }}
                  >
                    📱 {b.guest_phone} · {l ? "escribir por WhatsApp" : "message on WhatsApp"}
                  </a>
                )}
                {b.guest_email && (
                  <a href={`mailto:${b.guest_email}`} style={{ fontSize: 14.5, color: "#BE5A38", textDecoration: "none" }}>
                    ✉ {b.guest_email}
                  </a>
                )}
              </div>
              {b.notes && (
                <div style={{ fontSize: 13, color: "#5C564D", background: "#F4EFE6", borderRadius: 7, padding: "8px 11px", lineHeight: 1.5 }}>
                  {b.notes}
                </div>
              )}
            </div>

            {/* Actions — one clear decision, phrased as a question */}
            <div style={{ borderTop: "1px solid #F0EAE0", padding: "13px 16px 15px" }}>
              {b.status === "pending" && (
                <>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#2A2723", marginBottom: 4 }}>
                    {l ? "¿Aceptas esta reserva?" : "Do you accept this booking?"}
                  </div>
                  {/* The system sends nothing to the guest — say so plainly, or
                      a guide will assume accepting notified them. */}
                  <div style={{ fontSize: 12.5, color: "#8C8475", marginBottom: 10, lineHeight: 1.45 }}>
                    {l
                      ? "Aceptar solo aparta las fechas en tu calendario. El huésped no recibe ningún mensaje — debes escribirle tú."
                      : "Accepting only reserves the dates on your calendar. The guest is not notified — you must contact them yourself."}
                  </div>
                  <div style={{ display: "flex", gap: 9 }}>
                    <button onClick={() => setStatus(b.id, "confirmed")} style={bigBtn("#10B981")}>
                      <span style={{ fontSize: 16 }}>✓</span>{l ? "Sí, aceptar" : "Yes, accept"}
                    </button>
                    <button onClick={() => reject(b.id)} style={bigBtn("#EF4444")}>
                      <span style={{ fontSize: 16 }}>✕</span>{l ? "No, rechazar" : "No, decline"}
                    </button>
                  </div>
                </>
              )}

              {b.status === "confirmed" && (
                <>
                  <div style={{ fontSize: 12.5, color: "#8C8475", marginBottom: 9, lineHeight: 1.45 }}>
                    {l
                      ? "Las fechas están apartadas en tu calendario. Recuerda: el huésped no ha recibido ninguna confirmación nuestra."
                      : "The dates are held on your calendar. Remember: the guest has not received any confirmation from us."}
                  </div>
                  <button onClick={() => reject(b.id)} style={undoBtn}>
                    {l ? "Cancelar esta reserva" : "Cancel this booking"}
                  </button>
                </>
              )}

              {b.status === "cancelled" && (
                <button onClick={() => setStatus(b.id, "confirmed")} style={undoBtn}>
                  {l ? "Aceptar después de todo" : "Accept after all"}
                </button>
              )}

              {/* Destructive, so kept small and away from the main choice */}
              <div style={{ textAlign: "right", marginTop: 12 }}>
                <button
                  onClick={() => remove(b.id)}
                  style={{ background: "none", border: "none", color: "#A89F8F", fontSize: 12.5, cursor: "pointer", fontFamily: "inherit", textDecoration: "underline", padding: 4 }}
                >
                  {l ? "Eliminar" : "Delete"}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SectionHead({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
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
      <span style={{ fontSize: 13.5, fontWeight: 600, color: "#2A2723" }}>{title}</span>
    </div>
  );
}

// ── Login popover ─────────────────────────────────────────────────────────────

function LoginPopover({
  onLogin,
  onClose,
}: {
  onLogin: (u: StaffUser) => void;
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const supabase = createClient();
    const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password });

    if (authErr || !data.user) {
      setError(locale === "es" ? "Correo o contraseña incorrectos." : "Incorrect email or password.");
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!profile) {
      setError(locale === "es" ? "Perfil no encontrado." : "Profile not found.");
      setLoading(false);
      return;
    }

    let managedPages: string[] = [];
    if (profile.role === "guide") {
      const { data: perms } = await supabase
        .from("page_permissions")
        .select("page_slug")
        .eq("profile_id", profile.id);
      managedPages = perms?.map((p) => p.page_slug) ?? [];
    }

    onLogin({
      id: profile.id,
      role: profile.role as "admin" | "guide",
      name: profile.full_name ?? "",
      managedPages,
    });
  }

  return (
    <div
      style={{
        position: "absolute",
        top: "calc(100% + 8px)",
        right: 0,
        width: 284,
        background: "#FAF8F4",
        border: "1px solid #D8CDB8",
        borderRadius: 12,
        padding: "20px 20px 18px",
        boxShadow: "0 8px 32px rgba(42,39,35,.14)",
        zIndex: 100,
      }}
    >
      <p style={{ fontSize: 13.5, fontWeight: 600, color: "#2A2723", margin: "0 0 14px" }}>
        {locale === "es" ? "Acceso de personal" : "Staff access"}
      </p>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        <input
          type="email"
          required
          autoFocus
          placeholder={locale === "es" ? "Correo electrónico" : "Email"}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inp}
        />
        <input
          type="password"
          required
          placeholder={locale === "es" ? "Contraseña" : "Password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={inp}
        />

        {error && <p style={{ fontSize: 12, color: "#BE5A38", margin: 0 }}>{error}</p>}

        <div style={{ display: "flex", gap: 8, marginTop: 3 }}>
          <button
            type="submit"
            disabled={loading}
            style={{
              flex: 1,
              background: loading ? "#C8B89A" : "#BE5A38",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              padding: "9px 0",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: loading ? "default" : "pointer",
              fontFamily: "inherit",
            }}
          >
            {loading
              ? locale === "es" ? "Entrando…" : "Signing in…"
              : locale === "es" ? "Entrar" : "Sign in"}
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "1px solid #D8CDB8",
              color: "#5C564D",
              borderRadius: 7,
              padding: "9px 13px",
              fontSize: 13,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {locale === "es" ? "Cancelar" : "Cancel"}
          </button>
        </div>
      </form>
    </div>
  );
}

const inp: React.CSSProperties = {
  border: "1px solid #D8CDB8",
  borderRadius: 7,
  padding: "8px 11px",
  fontSize: 13,
  fontFamily: "inherit",
  color: "#2A2723",
  background: "#fff",
  width: "100%",
  boxSizing: "border-box",
};
