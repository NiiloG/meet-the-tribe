"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/browser";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useLocale } from "@/context/LocaleContext";
import { compressImage, thumbPathFor, isImageFile, IMAGE_READ_ERROR } from "@/lib/imageUpload";
import { ReorderButtons, moveItem } from "@/components/admin/Reorder";

const TourMap = dynamic(() => import("./TourMap"), { ssr: false });

export interface TourFull {
  id: string;
  title: string | null;
  title_en: string | null;
  title_es: string | null;
  description: string | null;
  description_en: string | null;
  description_es: string | null;
  perfect_for_en: string | null;
  perfect_for_es: string | null;
  schedule: string | null;
  duration_hours: number | null;
  max_guests: number | null;
  price_usd: number | null;
  contact_whatsapp: string | null;
  contact_email: string | null;
  image_path: string | null;
  included_en: string | null;
  included_es: string | null;
  packables_en: string | null;
  packables_es: string | null;
  tour_type: string;
  active: boolean;
  recommended: boolean;
  guide?: { contact_whatsapp: string | null; contact_email: string | null } | null;
}

interface TourPhoto {
  id: string;
  storage_path: string;
  thumb_path?: string | null;
  sort_order: number;
  is_cover: boolean;
}

type ModalMode = "view" | "edit";

interface TourModalProps {
  tour: TourFull | null;
  communitySlug: string;
  communityId: string | null;
  accentColor: string;
  tourType: "day" | "expedition";
  staff?: { id: string; role: string } | null;
  pageGuide?: { contact_whatsapp: string | null; contact_email: string | null } | null;
  guideLocale?: string;
  onClose: () => void;
  onDone: () => Promise<void>;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const imgUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/gallery/${path}`;
const parseLines = (t: string | null | undefined) =>
  t ? t.split("\n").map((s) => s.trim()).filter(Boolean) : [];

const GRADIENTS: Record<string, string> = {
  amazonia: "linear-gradient(160deg,#0c2926,#143f36 38%,#2f6b4a 78%,#8a9b3a 122%)",
  kenya:    "linear-gradient(155deg,#1c2d35,#3a4a28 38%,#8a6828 75%,#c4943e 118%)",
};

export default function TourModal({
  tour, communitySlug, communityId, accentColor, tourType, staff, pageGuide, guideLocale, onClose, onDone,
}: TourModalProps) {
  const [mode, setMode]       = useState<ModalMode>(tour ? "view" : "edit");
  const [photos, setPhotos]   = useState<TourPhoto[]>([]);
  const [heroIdx, setHeroIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const { locale } = useLocale();
  const l = locale === "es";
  const sbRef = useRef<SupabaseClient | null>(null);

  function getSb() {
    if (!sbRef.current) sbRef.current = createClient();
    return sbRef.current;
  }

  async function reloadPhotos() {
    if (!tour?.id) { setPhotos([]); return; }
    const q = (cols: string) => getSb()
      .from("tour_photos")
      .select(cols)
      .eq("tour_id", tour.id)
      .order("sort_order")
      .order("created_at");
    // Retry without thumb_path if migration 025 hasn't run
    type QRes = { data: TourPhoto[] | null; error: unknown };
    let res = (await q("id, storage_path, thumb_path, sort_order, is_cover")) as unknown as QRes;
    if (res.error) res = (await q("id, storage_path, sort_order, is_cover")) as unknown as QRes;
    const data = res.data;
    if (data) {
      setPhotos(data as TourPhoto[]);
      const coverIdx = data.findIndex((p) => p.is_cover);
      setHeroIdx(coverIdx >= 0 ? coverIdx : 0);
    }
  }

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.key === "Escape") { if (lightboxIdx !== null) setLightboxIdx(null); else onClose(); return; }
      if (lightboxIdx !== null) {
        if (e.key === "ArrowLeft"  && lightboxIdx > 0)               setLightboxIdx((i) => i! - 1);
        if (e.key === "ArrowRight" && lightboxIdx < photos.length - 1) setLightboxIdx((i) => i! + 1);
      }
    }
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose, lightboxIdx, photos.length]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  useEffect(() => { reloadPhotos(); }, [tour?.id]); // eslint-disable-line

  const title       = (l ? tour?.title_es   : tour?.title_en) ?? tour?.title ?? "";
  const gradient    = GRADIENTS[communitySlug] ?? GRADIENTS.amazonia;
  // Admins can still flip through photos in the banner; everyone else sees the
  // cover as a fixed banner with the full set in a carousel underneath.
  const isAdmin     = staff?.role === "admin";
  const coverIdx    = Math.max(0, photos.findIndex((p) => p.is_cover));
  const bannerIdx   = isAdmin ? heroIdx : coverIdx;
  const heroPhoto   = photos.length > 0 ? photos[bannerIdx]?.storage_path : (tour?.image_path ?? null);

  // Swipe between photos in the lightbox on touch screens
  const touchX = useRef<number | null>(null);
  function onLbTouchEnd(e: React.TouchEvent) {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) < 40) return;
    setLightboxIdx((i) => i === null ? i : Math.max(0, Math.min(photos.length - 1, i + (dx < 0 ? 1 : -1))));
  }

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, zIndex: 400,
        background: "rgba(10,10,10,.62)", backdropFilter: "blur(6px)",
        display: "flex", alignItems: "flex-start", justifyContent: "center",
        overflowY: "auto", padding: "32px 16px 48px",
      }}
    >
      <div style={{
        background: "#FAF8F4", borderRadius: 20, width: "100%", maxWidth: 980,
        overflow: "hidden", boxShadow: "0 32px 80px rgba(0,0,0,.28)", position: "relative",
      }}>
        {/* ── Hero ── */}
        <div style={{ position: "relative", height: "clamp(180px, 26vw, 300px)", background: gradient, overflow: "hidden" }}>
          {heroPhoto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imgUrl(heroPhoto)}
              alt={title}
              onClick={() => photos.length > 0 && setLightboxIdx(bannerIdx)}
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", cursor: "zoom-in" }}
            />
          )}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,.58) 0%, transparent 55%)" }} />

          {/* Carousel controls */}
          {mode === "view" && isAdmin && photos.length > 1 && (
            <>
              {heroIdx > 0 && (
                <button onClick={() => setHeroIdx((i) => i - 1)} style={heroArrowStyle("left")}>‹</button>
              )}
              {heroIdx < photos.length - 1 && (
                <button onClick={() => setHeroIdx((i) => i + 1)} style={heroArrowStyle("right")}>›</button>
              )}
              {/* Pill dots */}
              <div style={{ position: "absolute", bottom: 52, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 5, zIndex: 3 }}>
                {photos.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setHeroIdx(i)}
                    style={{
                      width: i === heroIdx ? 20 : 6, height: 6, borderRadius: 3, border: "none",
                      background: i === heroIdx ? "#fff" : "rgba(255,255,255,.45)",
                      cursor: "pointer", padding: 0, transition: "width .2s",
                    }}
                  />
                ))}
              </div>
              {/* Photo count */}
              <div style={{ position: "absolute", top: 54, left: 16, background: "rgba(0,0,0,.42)", color: "#fff", fontSize: 11, padding: "3px 9px", borderRadius: 12, fontFamily: "var(--font-mono)", zIndex: 3 }}>
                {heroIdx + 1} / {photos.length}
              </div>
            </>
          )}

          {/* Close */}
          <button
            onClick={onClose}
            style={{
              position: "absolute", top: 16, right: 16, zIndex: 4,
              background: "rgba(255,255,255,.18)", backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,.25)", color: "#fff",
              borderRadius: 8, width: 36, height: 36, display: "flex",
              alignItems: "center", justifyContent: "center",
              fontSize: 18, cursor: "pointer", lineHeight: 1,
            }}
          >×</button>

          {/* Title + price */}
          {mode === "view" && tour && (
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "12px 20px", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, zIndex: 3 }}>
              <div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(244,239,230,.7)", marginBottom: 4 }}>
                  {tourType === "expedition" ? (l ? "Expedición" : "Multi-Day Expedition") : (l ? "Aventura de un día" : "Day Adventure")}
                </div>
                <h2 style={{ fontSize: "clamp(30px,3.5vw,44px)", fontWeight: 800, color: "#fff", margin: 0, letterSpacing: "-0.03em", textShadow: "0 2px 12px rgba(0,0,0,.3)" }}>
                  {title}
                </h2>
              </div>
              {tour.price_usd != null && (
                <div style={{ background: accentColor, color: "#fff", borderRadius: 9, padding: "6px 14px", fontSize: 16, fontWeight: 700, letterSpacing: "-0.02em", flexShrink: 0, boxShadow: "0 4px 14px rgba(0,0,0,.25)" }}>
                  ${tour.price_usd} <span style={{ fontSize: 11, opacity: .8, fontWeight: 400 }}>USD</span>
                </div>
              )}
            </div>
          )}
          {mode === "edit" && (
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "16px 28px", zIndex: 3 }}>
              <h2 style={{ fontSize: 22, fontWeight: 700, color: "#fff", margin: 0 }}>
                {tour ? (l ? "Editar tour" : "Edit tour") : (l ? "Nuevo tour" : "New tour")}
              </h2>
            </div>
          )}
        </div>

        {/* ── Body ── */}
        <div style={{ padding: "0 22px 22px" }}>
          {/* Photo carousel (non-admins) */}
          {mode === "view" && !isAdmin && photos.length > 1 && (
            <PhotoStrip photos={photos} title={title} onOpen={setLightboxIdx} />
          )}

          {/* Chips + staff actions */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "10px 0 12px", borderBottom: "1px solid #E4DBC9" }}>
            {mode === "view" && tour && <>
              {tour.duration_hours != null && (
                <Chip>{tour.duration_hours < 24 ? `${tour.duration_hours}h` : `${Math.round(tour.duration_hours / 24)} ${l ? "días" : "days"}`}</Chip>
              )}
              {tour.schedule && <Chip>{tour.schedule}</Chip>}
              {tour.max_guests != null && <Chip>{l ? `máx ${tour.max_guests}` : `max ${tour.max_guests}`}</Chip>}
              {tour.recommended && <Chip style={{ background: `${accentColor}18`, color: accentColor, border: `1px solid ${accentColor}40`, fontWeight: 700 }}>★ {l ? "Recomendado" : "Recommended"}</Chip>}
              {!tour.active && <Chip style={{ background: "#F0E8D8", color: "#B5863A" }}>{l ? "Oculto" : "Hidden"}</Chip>}
            </>}
            {staff && (
              <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                {mode === "view" && (
                  <button onClick={() => setMode("edit")} style={editBtn(accentColor)}>
                    {l ? "Editar tour" : "Edit tour"}
                  </button>
                )}
                {mode === "edit" && tour && (
                  <button onClick={() => setMode("view")} style={editBtn("#5C564D")}>
                    {l ? "← Ver tour" : "← View tour"}
                  </button>
                )}
              </div>
            )}
          </div>

          {mode === "view" && tour ? (
            <ViewBody tour={tour} communitySlug={communitySlug} accentColor={accentColor} pageGuide={pageGuide} guideLocale={guideLocale ?? "es"} onOpenLightbox={() => photos.length > 0 && setLightboxIdx(bannerIdx)} onClose={onClose} />
          ) : (
            <EditBody
              tour={tour}
              communitySlug={communitySlug}
              communityId={communityId}
              staffId={staff?.id ?? ""}
              tourType={tourType}
              accentColor={accentColor}
              photos={photos}
              onPhotosChange={reloadPhotos}
              onDone={onDone}
              onCancel={onClose}
            />
          )}
        </div>
      </div>

      {/* ── Photo lightbox ── */}
      {lightboxIdx !== null && photos.length > 0 && (
        <div
          onClick={() => setLightboxIdx(null)}
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={onLbTouchEnd}
          style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(0,0,0,.92)", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imgUrl(photos[lightboxIdx].storage_path)}
            alt=""
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "90vw", maxHeight: "88vh", objectFit: "contain", borderRadius: 10, boxShadow: "0 8px 48px rgba(0,0,0,.6)" }}
          />
          {lightboxIdx > 0 && (
            <button onClick={(e) => { e.stopPropagation(); setLightboxIdx((i) => i! - 1); }} style={lbArrow("left")}>‹</button>
          )}
          {lightboxIdx < photos.length - 1 && (
            <button onClick={(e) => { e.stopPropagation(); setLightboxIdx((i) => i! + 1); }} style={lbArrow("right")}>›</button>
          )}
          <button onClick={() => setLightboxIdx(null)} style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,.15)", border: "1px solid rgba(255,255,255,.25)", color: "#fff", width: 40, height: 40, borderRadius: "50%", fontSize: 20, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
          <div style={{ position: "absolute", bottom: 20, left: "50%", transform: "translateX(-50%)", color: "rgba(255,255,255,.6)", fontSize: 13, fontFamily: "var(--font-mono)" }}>
            {lightboxIdx + 1} / {photos.length}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Photo carousel ────────────────────────────────────────────────────────────

function PhotoStrip({ photos, title, onOpen }: {
  photos: TourPhoto[];
  title: string;
  onOpen: (i: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  function update() {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [photos.length]);

  function scroll(dir: -1 | 1) {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <div style={{ position: "relative", marginTop: 14 }}>
      {canPrev && <button aria-label="Previous photos" onClick={() => scroll(-1)} style={stripArrow("left")}>‹</button>}
      <div
        ref={trackRef}
        onScroll={update}
        style={{ display: "flex", gap: 10, overflowX: "auto", overflowY: "hidden", scrollSnapType: "x mandatory", scrollbarWidth: "none" }}
      >
        {photos.map((p, i) => (
          <button
            key={p.id}
            onClick={() => onOpen(i)}
            aria-label={`${title} — ${i + 1} / ${photos.length}`}
            style={{
              flex: "0 0 clamp(140px, 30%, 230px)", aspectRatio: "4/3",
              border: "none", padding: 0, borderRadius: 10, overflow: "hidden",
              cursor: "zoom-in", scrollSnapAlign: "start", background: "#E4DBC9", display: "block",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgUrl(p.thumb_path || p.storage_path)}
              alt=""
              loading="lazy"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          </button>
        ))}
      </div>
      {canNext && <button aria-label="Next photos" onClick={() => scroll(1)} style={stripArrow("right")}>›</button>}
    </div>
  );
}

function stripArrow(side: "left" | "right"): React.CSSProperties {
  return {
    position: "absolute", top: "50%", [side]: 8, transform: "translateY(-50%)", zIndex: 2,
    background: "rgba(42,39,35,.68)", backdropFilter: "blur(8px)", border: "none", color: "#F4EFE6",
    width: 34, height: 34, borderRadius: "50%", fontSize: 24, lineHeight: 1, padding: 0,
    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
  };
}

// ── View body ─────────────────────────────────────────────────────────────────

function trackContact(communitySlug: string, tourId: string, type: "whatsapp" | "email") {
  createClient()
    .from("contact_events")
    .insert({ community_slug: communitySlug, tour_id: tourId, event_type: type })
    .then(() => {});
}

function ViewBody({ tour, communitySlug, accentColor, pageGuide, guideLocale, onOpenLightbox, onClose }: {
  tour: TourFull; communitySlug: string; accentColor: string;
  pageGuide?: { contact_whatsapp: string | null; contact_email: string | null } | null;
  guideLocale: string;
  onOpenLightbox: () => void;
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const l  = locale === "es";    // visitor's language — for UI labels
  const gl = guideLocale === "es"; // guide's language — for message content

  const [checkIn,  setCheckIn]  = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests,   setGuests]   = useState("2");
  const [request,  setRequest]  = useState("");
  const [name,     setName]     = useState("");
  const [mail,     setMail]     = useState("");
  const [phone,    setPhone]    = useState("");

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.trim());
  const phoneOk = phone.replace(/\D/g, "").length >= 7;
  const canSend = name.trim().length > 1 && emailOk && phoneOk;

  const desc       = (l ? tour.description_es : tour.description_en) ?? tour.description ?? "";
  const perfectFor = (l ? tour.perfect_for_es : tour.perfect_for_en) ?? "";
  const included   = parseLines(l ? tour.included_es  : tour.included_en);
  const packables  = parseLines(l ? tour.packables_es : tour.packables_en);
  const title      = (l ? tour.title_es : tour.title_en) ?? tour.title ?? "";

  // Tour contact → assigned guide → page-level guide
  const effectiveWa    = tour.contact_whatsapp    || tour.guide?.contact_whatsapp    || pageGuide?.contact_whatsapp    || null;
  const effectiveEmail = tour.contact_email        || tour.guide?.contact_email        || pageGuide?.contact_email        || null;
  const hasContact     = !!(effectiveWa || effectiveEmail);

  function formatDateRange() {
    if (!checkIn) return "";
    const loc = gl ? "es-CO" : "en-US";
    const opts: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", timeZone: "UTC" };
    const start = new Date(checkIn + "T00:00:00Z").toLocaleDateString(loc, opts);
    if (!checkOut) return start;
    const end = new Date(checkOut + "T00:00:00Z").toLocaleDateString(loc, { ...opts, year: "numeric" });
    return `${start} – ${end}`;
  }

  // Records the enquiry as a pending booking *before* handing off to WhatsApp,
  // so the guide still sees it if the visitor never presses send in WhatsApp.
  async function createBooking(via: "whatsapp" | "email") {
    trackContact(communitySlug, tour.id, via);
    const sb = createClient();

    const notes = [`Tour: ${title}`, request.trim()].filter(Boolean).join("\n");

    const base = {
      community_slug: communitySlug,
      guest_name:     name.trim(),
      guest_email:    mail.trim(),
      guest_phone:    phone.trim(),
      travel_dates:   formatDateRange(),
      start_date:     checkIn  || null,
      end_date:       checkOut || null,
      num_guests:     Number(guests) || 1,
      notes,
      status:         "pending",
    };

    // Degrade to whatever columns the database actually has, so a missing
    // migration loses a field rather than the entire booking.
    const { error } = await sb.from("bookings").insert({ ...base, tour_id: tour.id });
    if (!error) return;

    const { error: e2 } = await sb.from("bookings").insert(base);
    if (!e2) return;

    // Oldest schema: keep the phone by folding it into notes rather than losing it.
    await sb.from("bookings").insert({
      community_slug: base.community_slug,
      guest_name:     base.guest_name,
      guest_email:    base.guest_email,
      travel_dates:   base.travel_dates,
      num_guests:     base.num_guests,
      notes:          [notes, `${gl ? "Teléfono" : "Phone"}: ${phone.trim()}`].join("\n"),
      status:         base.status,
    });
  }

  function buildWaMsg() {
    const dateStr = formatDateRange();
    const lines = [gl ? `Hola, me gustaría reservar: *${title}*` : `Hi! I'd like to book: *${title}*`];
    if (name.trim())  lines.push(`🙋 ${gl ? "Nombre" : "Name"}: ${name.trim()}`);
    if (phone.trim()) lines.push(`📱 ${gl ? "Teléfono" : "Phone"}: ${phone.trim()}`);
    if (dateStr) lines.push(`📅 ${gl ? "Fechas" : "Dates"}: ${dateStr}`);
    if (guests)  lines.push(`👥 ${gl ? "Personas" : "Guests"}: ${guests}`);
    if (request) lines.push(`💬 ${gl ? "Solicitud especial" : "Special request"}: ${request}`);
    lines.push("", gl ? "¿Podría confirmar disponibilidad? ¡Gracias!" : "Could you confirm availability? Thank you!");
    return encodeURIComponent(lines.join("\n"));
  }

  const mailSubj = encodeURIComponent(`${gl ? "Consulta" : "Enquiry"}: ${title}`);
  function buildMailBody() {
    const dateStr = formatDateRange();
    const lines = [gl ? "Hola," : "Hi,", "", gl ? `Me gustaría reservar "${title}".` : `I'm interested in booking "${title}".`];
    if (name.trim())  lines.push(`${gl ? "Nombre" : "Name"}: ${name.trim()}`);
    if (phone.trim()) lines.push(`${gl ? "Teléfono" : "Phone"}: ${phone.trim()}`);
    if (dateStr) lines.push(`${gl ? "Fechas previstas" : "Intended dates"}: ${dateStr}`);
    if (guests)  lines.push(`${gl ? "Número de personas" : "Number of guests"}: ${guests}`);
    if (request) lines.push(`${gl ? "Solicitud especial" : "Special request"}: ${request}`);
    lines.push("", gl ? "¿Podría confirmar disponibilidad? ¡Gracias!" : "Could you confirm availability? Thank you!");
    return encodeURIComponent(lines.join("\n"));
  }

  return (
    <>
      {/* ── Info grid: left = content, right = map ── */}
      <div className="modal-view-grid" style={{ display: "grid", gridTemplateColumns: "1fr 230px", gap: 22, marginTop: 16 }}>
        {/* Left column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {desc && (
            <div>
              <SectionLabel>{l ? "La experiencia" : "The experience"}</SectionLabel>
              <p style={{ fontSize: 14, lineHeight: 1.6, color: "#3A3530", margin: 0 }}>{desc}</p>
            </div>
          )}
          {perfectFor && (
            <div style={{ background: `${accentColor}10`, border: `1px solid ${accentColor}30`, borderRadius: 9, padding: "10px 14px" }}>
              <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: ".14em", textTransform: "uppercase", color: accentColor, marginBottom: 4 }}>
                {l ? "Ideal para" : "Perfect for"}
              </div>
              <p style={{ fontSize: 13.5, color: "#2A2723", margin: 0, lineHeight: 1.5 }}>{perfectFor}</p>
            </div>
          )}
          {/* Included + Packables side by side */}
          {(included.length > 0 || packables.length > 0) && (
            <div className="modal-items-grid" style={{ display: "grid", gridTemplateColumns: included.length > 0 && packables.length > 0 ? "1fr 1fr" : "1fr", gap: 14 }}>
              {included.length > 0 && (
                <div>
                  <SectionLabel color="#2F6B4A">✓ {l ? "Incluido" : "Included"}</SectionLabel>
                  <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 3 }}>
                    {included.map((item) => (
                      <li key={item} style={{ display: "flex", gap: 6, fontSize: 12.5, color: "#2A2723", lineHeight: 1.35 }}>
                        <span style={{ color: "#2F6B4A", fontWeight: 700, flexShrink: 0 }}>·</span>{item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {packables.length > 0 && (
                <div style={{ background: "rgba(181,134,58,.07)", border: "1px solid rgba(181,134,58,.2)", borderRadius: 9, padding: "10px 12px" }}>
                  <SectionLabel color="#B5863A">→ {l ? "Qué traer" : "What to bring"}</SectionLabel>
                  <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 3 }}>
                    {packables.map((item) => (
                      <li key={item} style={{ display: "flex", gap: 6, fontSize: 12.5, color: "#2A2723", lineHeight: 1.35 }}>
                        <span style={{ color: "#B5863A", fontWeight: 700, flexShrink: 0 }}>·</span>{item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column — map only */}
        <div className="modal-map-col">
          <SectionLabel>{l ? "Ubicación" : "Location"}</SectionLabel>
          <TourMap communitySlug={communitySlug} accentColor={accentColor} />
        </div>
      </div>

      {/* ── Booking section — always at the bottom ── */}
      {(hasContact || tour.price_usd != null) && (
        <div style={{ borderTop: "1px solid #E4DBC9", marginTop: 16, paddingTop: 14 }}>
          {tour.price_usd != null && (
            <div style={{ fontSize: 17, fontWeight: 700, color: accentColor, letterSpacing: "-0.025em", marginBottom: 12 }}>
              ${tour.price_usd}
              <span style={{ fontSize: 13, fontWeight: 400, color: "#8C8475", marginLeft: 7 }}>{l ? "USD / persona" : "USD / person"}</span>
            </div>
          )}
          {hasContact && (
            <>
              {/* Name + email are required — the booking row can't be written
                  without them, and they're how the guide follows up. */}
              <div className="modal-booking-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 11, color: "#8C8475", marginBottom: 4 }}>{l ? "Tu nombre" : "Your name"}</div>
                  <input
                    style={miniInp}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={l ? "Nombre completo" : "Full name"}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#8C8475", marginBottom: 4 }}>{l ? "Tu correo" : "Your email"}</div>
                  <input
                    style={miniInp}
                    type="email"
                    value={mail}
                    onChange={(e) => setMail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
              </div>
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11, color: "#8C8475", marginBottom: 4 }}>
                  {l ? "Tu WhatsApp / teléfono" : "Your WhatsApp / phone"}
                </div>
                <input
                  style={miniInp}
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+57 300 000 0000"
                />
              </div>
              <div className="modal-booking-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 120px", gap: 8, marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 11, color: "#8C8475", marginBottom: 4 }}>{l ? "Llegada" : "Check-in"}</div>
                  <input
                    type="date"
                    style={miniInp}
                    value={checkIn}
                    onChange={(e) => { setCheckIn(e.target.value); if (checkOut && e.target.value > checkOut) setCheckOut(""); }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#8C8475", marginBottom: 4 }}>{l ? "Salida" : "Check-out"}</div>
                  <input
                    type="date"
                    style={miniInp}
                    min={checkIn}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#8C8475", marginBottom: 4 }}>{l ? "Personas" : "Guests"}</div>
                  <input
                    style={miniInp}
                    type="number"
                    min="1"
                    max={tour.max_guests ?? 99}
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                  />
                </div>
              </div>
              <textarea
                style={{ ...miniInp, minHeight: 52, resize: "vertical", marginBottom: 14 }}
                placeholder={l ? "Solicitud especial (opcional) — alergias, necesidades…" : "Special request (optional) — allergies, needs…"}
                value={request}
                onChange={(e) => setRequest(e.target.value)}
              />
              {!canSend && (
                <p style={{ fontSize: 11.5, color: "#8C8475", margin: "0 0 10px" }}>
                  {l
                    ? "Añade tu nombre, correo y teléfono para enviar la solicitud."
                    : "Add your name, email and phone to send the request."}
                </p>
              )}
              <div style={{ display: "flex", gap: 10 }}>
                {effectiveWa && (
                  <a
                    onClick={(e) => {
                      if (!canSend) { e.preventDefault(); return; }
                      void createBooking("whatsapp");
                      onClose();
                    }}
                    href={`https://wa.me/${effectiveWa.replace(/\D/g, "")}?text=${buildWaMsg()}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-disabled={!canSend}
                    style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 9, background: "#25D366", color: "#fff", borderRadius: 11, padding: "13px 0", fontSize: 15, fontWeight: 600, textDecoration: "none", opacity: canSend ? 1 : 0.45, cursor: canSend ? "pointer" : "not-allowed" }}
                  >
                    <WhatsAppIcon />{l ? "Enviar por WhatsApp" : "Send via WhatsApp"}
                  </a>
                )}
                {effectiveEmail && (
                  <a
                    onClick={(e) => {
                      if (!canSend) { e.preventDefault(); return; }
                      void createBooking("email");
                      onClose();
                    }}
                    href={`mailto:${effectiveEmail}?subject=${mailSubj}&body=${buildMailBody()}`}
                    aria-disabled={!canSend}
                    style={{ flex: effectiveWa ? "0 0 auto" : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "none", color: "#5C564D", border: "1px solid #D8CDB8", borderRadius: 11, padding: "12px 20px", fontSize: 14, fontWeight: 500, textDecoration: "none", opacity: canSend ? 1 : 0.45, cursor: canSend ? "pointer" : "not-allowed" }}
                  >
                    <EmailIcon />{l ? "Correo" : "Email guide"}
                  </a>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}

// ── Edit body ─────────────────────────────────────────────────────────────────

type Draft = Omit<TourFull, "id" | "active" | "guide">;

const blankDraft = (type: string): Draft => ({
  tour_type: type,
  title: null, title_en: "", title_es: "",
  description: null, description_en: "", description_es: "",
  perfect_for_en: "", perfect_for_es: "",
  schedule: "",
  duration_hours: null, max_guests: null, price_usd: null,
  contact_whatsapp: "", contact_email: "",
  image_path: null, included_en: "", included_es: "", packables_en: "", packables_es: "",
  recommended: false,
});

function EditBody({ tour, communitySlug, communityId, staffId, tourType, accentColor, photos, onPhotosChange, onDone, onCancel }: {
  tour: TourFull | null;
  communitySlug: string;
  communityId: string | null;
  staffId: string;
  tourType: "day" | "expedition";
  accentColor: string;
  photos: TourPhoto[];
  onPhotosChange: () => Promise<void>;
  onDone: () => Promise<void>;
  onCancel: () => void;
}) {
  const [draft, setDraft]         = useState<Draft>(tour ? { ...tour } : blankDraft(tourType));
  const [saving, setSaving]       = useState(false);
  const [deleting, setDeleting]   = useState(false);
  const [error, setError]         = useState("");
  const [imgUploading, setImgUploading] = useState(false);
  const clientRef = useRef<SupabaseClient | null>(null);
  const { locale } = useLocale();
  const l = locale === "es";

  function sb() {
    if (!clientRef.current) clientRef.current = createClient();
    return clientRef.current;
  }

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((p) => ({ ...p, [key]: value }));
  }

  async function handleSave() {
    if (!communityId) return;
    setSaving(true); setError("");
    const commonFields = {
      community_id: communityId, guide_id: staffId || null,
      tour_type: draft.tour_type,
      title: draft.title_en || draft.title_es || "",
      title_en: draft.title_en || "", title_es: draft.title_es || "",
      description: draft.description_en || "",
      description_en: draft.description_en || "", description_es: draft.description_es || "",
      perfect_for_en: draft.perfect_for_en || "", perfect_for_es: draft.perfect_for_es || "",
      schedule: draft.schedule || null,
      duration_hours: draft.duration_hours, max_guests: draft.max_guests, price_usd: draft.price_usd,
      contact_whatsapp: draft.contact_whatsapp || "", contact_email: draft.contact_email || "",
      image_path: draft.image_path,
      included_en: draft.included_en || "", included_es: draft.included_es || "",
      packables_en: draft.packables_en || "", packables_es: draft.packables_es || "",
      recommended: !!draft.recommended,
      active: true,
    };
    const { error: err } = tour?.id
      ? await sb().from("tours").update(commonFields).eq("id", tour.id)
      : await sb().from("tours").insert({ ...commonFields, slug: `${communitySlug}-${Date.now()}` });
    if (err) { setError(err.message); setSaving(false); return; }
    await onDone();
  }

  async function handleDelete() {
    if (!tour?.id || !confirm(l ? "¿Eliminar este tour?" : "Delete this tour?")) return;
    setDeleting(true);

    // Collect the cover *and* every tour_photos file — deleting the row alone
    // orphans them in the bucket permanently.
    const paths: string[] = [];
    if (tour.image_path) paths.push(tour.image_path, thumbPathFor(tour.image_path));
    const { data: tPhotos } = await sb().from("tour_photos").select("storage_path").eq("tour_id", tour.id);
    for (const p of (tPhotos ?? []) as { storage_path: string }[]) {
      paths.push(p.storage_path, thumbPathFor(p.storage_path));
    }
    if (paths.length) await sb().storage.from("gallery").remove(paths);

    await sb().from("tours").delete().eq("id", tour.id);
    await onDone();
  }

  async function handleSingleImage(file: File | undefined) {
    if (!file) return;
    if (!isImageFile(file)) { alert(IMAGE_READ_ERROR); return; }
    if (file.size > 25 * 1024 * 1024) { alert("File too large — maximum 25 MB."); return; }
    setImgUploading(true);
    let full: Blob, thumb: Blob, ext: string;
    try { ({ full, thumb, ext } = await compressImage(file)); }
    catch (e) { alert(e instanceof Error ? e.message : String(e)); setImgUploading(false); return; }
    const path = `tours/${communitySlug}/${crypto.randomUUID()}.${ext}`;
    const { error: err } = await sb().storage.from("gallery").upload(path, full, { cacheControl: "3600", upsert: false });
    if (!err) {
      await sb().storage.from("gallery").upload(thumbPathFor(path), thumb, { cacheControl: "3600", upsert: false });
      if (draft.image_path) await sb().storage.from("gallery").remove([draft.image_path, thumbPathFor(draft.image_path)]);
      set("image_path", path);
    } else {
      alert(`Upload failed: ${err.message}`);
    }
    setImgUploading(false);
  }

  const SUPABASE_URL_LOCAL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 24 }}>
      {/* Titles */}
      <Row>
        <Field label="Title (English)"><input style={inp} value={draft.title_en ?? ""} onChange={(e) => set("title_en", e.target.value)} placeholder="Tour title" /></Field>
        <Field label="Título (español)"><input style={inp} value={draft.title_es ?? ""} onChange={(e) => set("title_es", e.target.value)} placeholder="Nombre del tour" /></Field>
      </Row>

      {/* Description */}
      <Row>
        <Field label="Description (English)"><textarea style={{ ...inp, minHeight: 72, resize: "vertical" }} value={draft.description_en ?? ""} onChange={(e) => set("description_en", e.target.value)} /></Field>
        <Field label="Descripción (español)"><textarea style={{ ...inp, minHeight: 72, resize: "vertical" }} value={draft.description_es ?? ""} onChange={(e) => set("description_es", e.target.value)} /></Field>
      </Row>

      {/* Perfect for */}
      <Row>
        <Field label="Perfect for (English)"><textarea style={{ ...inp, minHeight: 56, resize: "vertical" }} value={draft.perfect_for_en ?? ""} onChange={(e) => set("perfect_for_en", e.target.value)} placeholder="Travelers who want…" /></Field>
        <Field label="Ideal para (español)"><textarea style={{ ...inp, minHeight: 56, resize: "vertical" }} value={draft.perfect_for_es ?? ""} onChange={(e) => set("perfect_for_es", e.target.value)} placeholder="Viajeros que quieran…" /></Field>
      </Row>

      {/* Recommended toggle */}
      <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", userSelect: "none" }}>
        <input
          type="checkbox"
          checked={!!draft.recommended}
          onChange={(e) => set("recommended", e.target.checked)}
          style={{ width: 16, height: 16, accentColor, cursor: "pointer" }}
        />
        <span style={{ fontSize: 13, fontWeight: 600, color: accentColor }}>★ {l ? "Marcar como Recomendado" : "Mark as Recommended"}</span>
        <span style={{ fontSize: 12, color: "#8C8475" }}>({l ? "aparece como destacado" : "shows as featured"})</span>
      </label>

      {/* Photos — multi-photo manager for existing tours; single uploader for new */}
      {tour?.id ? (
        <Field label={l ? "Fotos del tour" : "Tour photos"}>
          <PhotoManager
            tourId={tour.id}
            communitySlug={communitySlug}
            photos={photos}
            accentColor={accentColor}
            onCoverSet={(path) => set("image_path", path)}
            onReload={onPhotosChange}
          />
        </Field>
      ) : (
        <Field label={l ? "Imagen del tour" : "Tour image"}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {draft.image_path && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`${SUPABASE_URL_LOCAL}/storage/v1/object/public/gallery/${draft.image_path}`} alt="" style={{ width: 100, height: 66, objectFit: "cover", borderRadius: 8, border: "1px solid #D8CDB8" }} />
            )}
            <input type="file" accept="image/*" style={{ display: "none" }} id="modal-tour-img" onChange={(e) => handleSingleImage(e.target.files?.[0])} />
            <label htmlFor="modal-tour-img" style={{ display: "inline-block", background: imgUploading ? "#C8B89A" : accentColor, color: "#fff", borderRadius: 7, padding: "8px 14px", fontSize: 13, fontWeight: 600, cursor: imgUploading ? "default" : "pointer" }}>
              {imgUploading ? "Uploading…" : draft.image_path ? (l ? "Cambiar" : "Change image") : (l ? "+ Subir imagen" : "+ Upload image")}
            </label>
            {draft.image_path && (
              <button type="button" onClick={async () => { await sb().storage.from("gallery").remove([draft.image_path!]); set("image_path", null); }}
                style={{ background: "none", border: "1px solid #D8CDB8", color: "#BE5A38", borderRadius: 6, padding: "7px 11px", fontSize: 12, cursor: "pointer" }}>
                {l ? "Quitar" : "Remove"}
              </button>
            )}
          </div>
          <p style={{ fontSize: 11.5, color: "#8C8475", margin: "6px 0 0" }}>
            {l ? "Guarda el tour para añadir más fotos." : "Save the tour first to add more photos."}
          </p>
        </Field>
      )}

      {/* Schedule + meta */}
      <div className="modal-edit-schedule-grid" style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 12 }}>
        <Field label={l ? "Horario (p.ej. 9:00 AM – 4:00 PM)" : "Schedule (e.g. 9:00 AM – 4:00 PM)"}>
          <input style={inp} value={draft.schedule ?? ""} onChange={(e) => set("schedule", e.target.value)} placeholder="9:00 AM – 4:00 PM" />
        </Field>
        <Field label={l ? "Duración (h)" : "Duration (hrs)"}>
          <input style={inp} type="number" min="0" step="0.5" value={draft.duration_hours ?? ""} onChange={(e) => set("duration_hours", e.target.value ? +e.target.value : null)} />
        </Field>
        <Field label={l ? "Máx. personas" : "Max guests"}>
          <input style={inp} type="number" min="1" value={draft.max_guests ?? ""} onChange={(e) => set("max_guests", e.target.value ? +e.target.value : null)} />
        </Field>
        <Field label="Price (USD)">
          <input style={inp} type="number" min="0" value={draft.price_usd ?? ""} onChange={(e) => set("price_usd", e.target.value ? +e.target.value : null)} />
        </Field>
      </div>

      {/* Contact */}
      <Row>
        <Field label="WhatsApp"><input style={inp} value={draft.contact_whatsapp ?? ""} onChange={(e) => set("contact_whatsapp", e.target.value)} placeholder="+573001234567" /></Field>
        <Field label="Email"><input style={inp} type="email" value={draft.contact_email ?? ""} onChange={(e) => set("contact_email", e.target.value)} placeholder="guide@example.com" /></Field>
      </Row>

      {/* Included */}
      <FormBlock color="#2F6B4A" label={l ? "✓ Qué está incluido — un punto por línea" : "✓ What's included — one item per line"}>
        <Row>
          <Field label="English"><textarea style={{ ...inp, minHeight: 110, resize: "vertical" }} value={draft.included_en ?? ""} onChange={(e) => set("included_en", e.target.value)} placeholder={"Guide\nMeals\nTransport"} /></Field>
          <Field label="Español"><textarea style={{ ...inp, minHeight: 110, resize: "vertical" }} value={draft.included_es ?? ""} onChange={(e) => set("included_es", e.target.value)} placeholder={"Guía\nComidas\nTransporte"} /></Field>
        </Row>
      </FormBlock>

      {/* Packables */}
      <FormBlock color="#B5863A" label={l ? "→ Qué traer — un punto por línea" : "→ What to bring — one item per line"}>
        <Row>
          <Field label="English"><textarea style={{ ...inp, minHeight: 110, resize: "vertical" }} value={draft.packables_en ?? ""} onChange={(e) => set("packables_en", e.target.value)} placeholder={"Light clothing\nInsect repellent\nCamera"} /></Field>
          <Field label="Español"><textarea style={{ ...inp, minHeight: 110, resize: "vertical" }} value={draft.packables_es ?? ""} onChange={(e) => set("packables_es", e.target.value)} placeholder={"Ropa ligera\nRepelente\nCámara"} /></Field>
        </Row>
      </FormBlock>

      {error && <p style={{ fontSize: 12.5, color: "#BE5A38", background: "rgba(190,90,56,.07)", border: "1px solid rgba(190,90,56,.2)", borderRadius: 7, padding: "9px 13px", margin: 0 }}>{error}</p>}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 4 }}>
        <button onClick={handleSave} disabled={saving} style={{ background: saving ? "#C8B89A" : accentColor, color: "#fff", border: "none", borderRadius: 8, padding: "10px 22px", fontSize: 14, fontWeight: 600, cursor: saving ? "default" : "pointer", fontFamily: "inherit" }}>
          {saving ? (l ? "Guardando…" : "Saving…") : (l ? "Guardar tour" : "Save tour")}
        </button>
        <button type="button" onClick={onCancel} style={ghostBtn}>{l ? "Cancelar" : "Cancel"}</button>
        {tour?.id && (
          <button onClick={handleDelete} disabled={deleting} style={{ ...ghostBtn, color: "#BE5A38", borderColor: "rgba(190,90,56,.3)", marginLeft: "auto" }}>
            {deleting ? (l ? "Eliminando…" : "Deleting…") : (l ? "Eliminar tour" : "Delete tour")}
          </button>
        )}
      </div>
    </div>
  );
}

// ── Photo manager (multi-upload, cover selection) ────────────────────────────

function PhotoManager({ tourId, communitySlug, photos: propPhotos, accentColor, onCoverSet, onReload }: {
  tourId: string;
  communitySlug: string;
  photos: TourPhoto[];
  accentColor: string;
  onCoverSet: (path: string | null) => void;
  onReload: () => Promise<void>;
}) {
  // Local state so photos appear immediately after upload without waiting for parent re-render
  const [photos, setPhotos] = useState<TourPhoto[]>(propPhotos);
  const [uploading, setUploading] = useState(false);
  const [ordering, setOrdering]   = useState(false);
  const { locale } = useLocale();
  const l = locale === "es";
  const sbRef = useRef<SupabaseClient | null>(null);

  // Sync from parent (e.g. on initial load or external reload)
  useEffect(() => { setPhotos(propPhotos); }, [propPhotos]);

  function getSb() {
    if (!sbRef.current) sbRef.current = createClient();
    return sbRef.current;
  }

  async function handleUpload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    // Use a local mutable copy so sort_order and isCover are accurate across the loop
    let running = [...photos];

    for (const file of Array.from(files)) {
      if (!isImageFile(file)) { alert(`${file.name}: ${IMAGE_READ_ERROR}`); continue; }
      if (file.size > 25 * 1024 * 1024) { alert("File too large — max 25 MB"); continue; }
      let full: Blob, thumb: Blob, ext: string;
      try { ({ full, thumb, ext } = await compressImage(file)); }
      catch (e) { alert(`${file.name}: ${e instanceof Error ? e.message : String(e)}`); continue; }
      const path      = `tours/${communitySlug}/${crypto.randomUUID()}.${ext}`;
      const thumbPath = thumbPathFor(path);

      const { error: upErr } = await getSb().storage.from("gallery").upload(path, full, { cacheControl: "3600", upsert: false });
      if (upErr) { alert(`Storage upload failed: ${upErr.message}`); continue; }
      await getSb().storage.from("gallery").upload(thumbPath, thumb, { cacheControl: "3600", upsert: false });

      const isCover = running.length === 0;
      let { data: inserted, error: dbErr } = await getSb()
        .from("tour_photos")
        .insert({ tour_id: tourId, storage_path: path, thumb_path: thumbPath, sort_order: running.length, is_cover: isCover })
        .select("id, storage_path, sort_order, is_cover")
        .single();

      // Retry without thumb_path if migration 025 hasn't run yet
      if (dbErr) {
        ({ data: inserted, error: dbErr } = await getSb()
          .from("tour_photos")
          .insert({ tour_id: tourId, storage_path: path, sort_order: running.length, is_cover: isCover })
          .select("id, storage_path, sort_order, is_cover")
          .single());
      }

      if (dbErr) {
        const capped = dbErr.message.includes("tour_photo_cap_reached");
        alert(capped
          ? "Maximum 4 photos per tour reached."
          : `Failed to save photo record: ${dbErr.message}\n\nMake sure migrations 013 and 025 have been run in Supabase.`);
        // Clean up the orphaned storage files
        await getSb().storage.from("gallery").remove([path, thumbPath]);
        continue;
      }

      const newPhoto = inserted as TourPhoto;
      running = [...running, newPhoto];
      setPhotos(running); // optimistic — photo appears immediately

      if (isCover) {
        await getSb().from("tours").update({ image_path: path }).eq("id", tourId);
        onCoverSet(path);
      }
    }

    setUploading(false);
    await onReload(); // final server sync to confirm state
  }

  async function setCover(photo: TourPhoto) {
    const sb = getSb();
    await sb.from("tour_photos").update({ is_cover: false }).eq("tour_id", tourId);
    await sb.from("tour_photos").update({ is_cover: true }).eq("id", photo.id);
    await sb.from("tours").update({ image_path: photo.storage_path }).eq("id", tourId);
    onCoverSet(photo.storage_path);
    setPhotos((prev) => prev.map((p) => ({ ...p, is_cover: p.id === photo.id })));
    await onReload();
  }

  async function movePhoto(index: number, dir: -1 | 1) {
    setOrdering(true);
    const next = await moveItem(photos, index, dir, getSb(), "tour_photos");
    if (next) {
      setPhotos(next);
    } else {
      alert(l
        ? "No se pudo guardar el nuevo orden. Solo el administrador o el guía asignado a este tour puede cambiarlo."
        : "Couldn't save the new order. Only an admin or this tour's assigned guide can change it.");
    }
    // Sync the parent so the visitor view and carousel show the saved order
    await onReload();
    setOrdering(false);
  }

  async function deletePhoto(photo: TourPhoto) {
    if (!confirm(l ? "¿Eliminar esta foto?" : "Delete this photo?")) return;
    const sb = getSb();
    await sb.storage.from("gallery").remove([photo.storage_path]);
    await sb.from("tour_photos").delete().eq("id", photo.id);

    const remaining = photos.filter((p) => p.id !== photo.id);
    setPhotos(remaining); // optimistic remove

    if (photo.is_cover && remaining.length > 0) {
      await sb.from("tour_photos").update({ is_cover: true }).eq("id", remaining[0].id);
      await sb.from("tours").update({ image_path: remaining[0].storage_path }).eq("id", tourId);
      onCoverSet(remaining[0].storage_path);
      setPhotos(remaining.map((p, i) => ({ ...p, is_cover: i === 0 })));
    } else if (photo.is_cover) {
      await sb.from("tours").update({ image_path: null }).eq("id", tourId);
      onCoverSet(null);
    }
    await onReload();
  }

  return (
    <div>
    {photos.length > 1 && (
      <p style={{ fontSize: 11.5, color: "#8C8475", margin: "0 0 8px" }}>
        {l
          ? "Usa ← → para cambiar el orden en que los visitantes ven las fotos. La portada siempre aparece como banner."
          : "Use ← → to change the order visitors see the photos in. The cover always shows as the banner."}
      </p>
    )}
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-start" }}>
      {photos.map((photo, i) => (
        <div key={photo.id} style={{ flexShrink: 0, width: 110 }}>
          <div style={{ position: "relative" }}>
            {/* Position in the visitor carousel */}
            <div style={{ position: "absolute", top: 4, right: 4, background: "rgba(0,0,0,.62)", color: "#fff", fontSize: 10, fontWeight: 700, minWidth: 18, height: 18, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 5px", fontFamily: "var(--font-mono)" }}>
              {i + 1}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgUrl(photo.thumb_path || photo.storage_path)}
              alt=""
              style={{ width: 110, height: 74, objectFit: "cover", borderRadius: 8, display: "block", border: photo.is_cover ? `2px solid ${accentColor}` : "2px solid #E4DBC9" }}
            />
            {photo.is_cover && (
              <div style={{ position: "absolute", top: 4, left: 4, background: accentColor, color: "#fff", fontSize: 9, padding: "2px 6px", borderRadius: 4, fontWeight: 700, letterSpacing: ".05em" }}>
                COVER
              </div>
            )}
            <div style={{ position: "absolute", left: 3, bottom: 3 }}>
              <ReorderButtons index={i} count={photos.length} busy={ordering} onMove={(d) => movePhoto(i, d)} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 4, marginTop: 5 }}>
            {!photo.is_cover && (
              <button onClick={() => setCover(photo)}
                style={{ flex: 1, background: "none", border: `1px solid ${accentColor}`, color: accentColor, borderRadius: 5, padding: "3px 0", fontSize: 10, cursor: "pointer", fontFamily: "inherit" }}>
                {l ? "Portada" : "Set cover"}
              </button>
            )}
            <button onClick={() => deletePhoto(photo)}
              style={{ flex: 1, background: "none", border: "1px solid rgba(190,90,56,.3)", color: "#BE5A38", borderRadius: 5, padding: "3px 0", fontSize: 10, cursor: "pointer", fontFamily: "inherit" }}>
              {l ? "Eliminar" : "Delete"}
            </button>
          </div>
        </div>
      ))}

      {/* Upload tile */}
      <label style={{
        width: 110, height: 74, borderRadius: 8,
        border: "2px dashed #C8BFB0",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        cursor: uploading ? "default" : "pointer",
        color: "#8C8475", gap: 3, flexShrink: 0, background: "#F4EFE6",
      }}>
        <input type="file" accept="image/*" multiple style={{ display: "none" }} disabled={uploading} onChange={(e) => handleUpload(e.target.files)} />
        {uploading
          ? <span style={{ fontSize: 11 }}>{l ? "Subiendo…" : "Uploading…"}</span>
          : <><span style={{ fontSize: 22, lineHeight: 1 }}>+</span><span style={{ fontSize: 10 }}>{l ? "Añadir fotos" : "Add photos"}</span></>
        }
      </label>
    </div>
    </div>
  );
}

// ── Tiny helpers ──────────────────────────────────────────────────────────────

function SectionLabel({ children, color = "#8C8475" }: { children: React.ReactNode; color?: string }) {
  return (
    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, letterSpacing: ".15em", textTransform: "uppercase", color, marginBottom: 10 }}>
      {children}
    </div>
  );
}

function Chip({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", fontSize: 12.5, color: "#5C564D", background: "#F4EFE6", border: "1px solid #E4DBC9", borderRadius: 6, padding: "4px 11px", ...style }}>
      {children}
    </span>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="modal-edit-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{children}</div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 11.5, fontWeight: 500, color: "#5C564D" }}>{label}</label>
      {children}
    </div>
  );
}

function FormBlock({ color, label, children }: { color: string; label: string; children: React.ReactNode }) {
  return (
    <div style={{ background: `${color}0d`, border: `1px solid ${color}2a`, borderRadius: 10, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
      <p style={{ fontSize: 12, fontWeight: 600, color, margin: 0 }}>{label}</p>
      {children}
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function heroArrowStyle(side: "left" | "right"): React.CSSProperties {
  return {
    position: "absolute", top: "42%", [side]: 14,
    transform: "translateY(-50%)", zIndex: 3,
    background: "#BE5A38", border: "none", color: "#fff",
    fontSize: 28, width: 40, height: 40, borderRadius: "50%",
    cursor: "pointer", display: "flex", alignItems: "center",
    justifyContent: "center", lineHeight: 1, padding: 0,
    boxShadow: "0 2px 12px rgba(0,0,0,.3)",
  };
}

function lbArrow(side: "left" | "right"): React.CSSProperties {
  return {
    position: "absolute", top: "50%", [side]: 24,
    transform: "translateY(-50%)",
    background: "rgba(255,255,255,.15)", border: "1px solid rgba(255,255,255,.25)",
    color: "#fff", fontSize: 32, width: 48, height: 48, borderRadius: "50%",
    cursor: "pointer", display: "flex", alignItems: "center",
    justifyContent: "center", lineHeight: 1, padding: 0,
  };
}

function editBtn(bg: string): React.CSSProperties {
  return { background: bg, color: "#fff", border: "none", borderRadius: 7, padding: "7px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
}

const inp: React.CSSProperties = { border: "1px solid #C8BFB0", borderRadius: 7, padding: "8px 12px", fontSize: 13, fontFamily: "inherit", color: "#2A2723", background: "#fff", width: "100%", boxSizing: "border-box" };
const miniInp: React.CSSProperties = { border: "1px solid #D8CDB8", borderRadius: 7, padding: "7px 10px", fontSize: 13, fontFamily: "inherit", color: "#2A2723", background: "#EDE8DF", width: "100%", boxSizing: "border-box" };
const ghostBtn: React.CSSProperties = { background: "none", color: "#5C564D", border: "1px solid #C8BFB0", borderRadius: 7, padding: "9px 16px", fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" };
