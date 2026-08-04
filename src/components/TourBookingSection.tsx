"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/browser";
import { useLocale } from "@/context/LocaleContext";
import TourModal, { type TourFull } from "./TourModal";
import { onCardEnter, onCardLeave, CARD_SHADOW_REST, CARD_TRANSITION } from "@/lib/cardHover";

interface Staff {
  id: string;
  role: string;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const imgUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/gallery/${path}`;

const GRADIENTS: Record<string, string> = {
  amazonia: "linear-gradient(160deg,#0c2926,#143f36 38%,#2f6b4a 78%,#8a9b3a 122%)",
  kenya:    "linear-gradient(155deg,#1c2d35,#3a4a28 38%,#8a6828 75%,#c4943e 118%)",
};

// guide contact is a fallback when the tour itself has no contact set
const SELECT_COLS = "id, title, title_en, title_es, description, description_en, description_es, perfect_for_en, perfect_for_es, schedule, duration_hours, max_guests, price_usd, contact_whatsapp, contact_email, image_path, included_en, included_es, packables_en, packables_es, tour_type, active, recommended, guide:profiles!guide_id(contact_whatsapp, contact_email)";

export default function TourBookingSection({
  communitySlug,
  communityId: communityIdProp,
  staff,
}: {
  communitySlug: string;
  communityId?: string | null;
  staff?: Staff | null;
}) {
  const [tours, setTours] = useState<TourFull[]>([]);
  const [communityId, setCommunityId] = useState<string | null>(communityIdProp ?? null);
  const [pageGuide, setPageGuide] = useState<{ contact_whatsapp: string | null; contact_email: string | null; languages: string[] | null } | null>(null);
  // Which tour to show in the modal (null = closed). "new-day" / "new-expedition" = create new.
  const [modalTarget, setModalTarget] = useState<TourFull | "new-day" | "new-expedition" | null>(null);
  const { locale } = useLocale();

  useEffect(() => { loadAll(); }, [communitySlug]); // eslint-disable-line

  async function loadAll() {
    const sb = createClient();

    // Use parent-supplied communityId to skip a round-trip when available
    let resolvedId = communityIdProp ?? null;
    if (!resolvedId) {
      const { data: comm } = await sb.from("communities").select("id").eq("slug", communitySlug).single();
      if (!comm) return;
      resolvedId = comm.id;
    }
    setCommunityId(resolvedId);

    // Sorted by display_order (migration 022) with created_at as the tiebreak.
    // Each fallback drops whatever the DB doesn't have yet — 022 then 017 — so
    // the list still renders on an un-migrated database.
    type QRes = { data: unknown[] | null; error: unknown };
    const sel = (cols: string) => sb.from("tours").select(cols).eq("community_id", resolvedId);

    let res = (await sel(SELECT_COLS).order("display_order").order("created_at")) as QRes;
    if (res.error) res = (await sel(SELECT_COLS).order("created_at")) as QRes;
    if (res.error) res = (await sel(SELECT_COLS.replace(", recommended", "")).order("created_at")) as QRes;
    const toursData = res.data;
    const rows = (toursData ?? []) as unknown as TourFull[];
    setTours(staff ? rows : rows.filter((t) => t.active));

    // Fetch the page-level guide as a community-wide contact fallback
    const { data: perms } = await sb
      .from("page_permissions")
      .select("profile_id")
      .eq("page_slug", communitySlug)
      .limit(1);
    if (perms?.length) {
      const { data: guide } = await sb
        .from("profiles")
        .select("contact_whatsapp, contact_email, languages")
        .eq("id", perms[0].profile_id)
        .maybeSingle();
      setPageGuide(guide as { contact_whatsapp: string | null; contact_email: string | null; languages: string[] | null } | null);
    }
  }

  const l = locale === "es";
  const dayTours  = tours.filter((t) => t.tour_type !== "expedition");
  const expTours  = tours.filter((t) => t.tour_type === "expedition");

  if (!staff && tours.length === 0) return null;

  // Resolve modal props
  const modalTour   = typeof modalTarget === "object" ? modalTarget : null;
  const modalType   = typeof modalTarget === "string"
    ? (modalTarget === "new-expedition" ? "expedition" : "day") as "day" | "expedition"
    : ((modalTour?.tour_type === "expedition" ? "expedition" : "day") as "day" | "expedition");
  const modalColor  = modalType === "expedition" ? "#2F6B4A" : "#BE5A38";

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: 56, marginTop: 40 }}>
        <TourRow
          kicker={l ? "Experiencias" : "Experiences"}
          title={l ? "Aventuras de un día" : "Day Adventures"}
          subtitle={l
            ? "Salidas guiadas de medio o día completo con la comunidad Yagua."
            : "Half- and full-day outings guided by people who know this land."}
          accentColor="#BE5A38"
          tourType="day"
          tours={dayTours}
          communitySlug={communitySlug}
          staff={staff}
          pageGuide={pageGuide}
          onOpenTour={setModalTarget}
          onAddNew={() => setModalTarget("new-day")}
        />

        {(expTours.length > 0 || !!staff) && (
          <TourRow
            kicker={l ? "Expediciones" : "Expeditions"}
            title={l ? "Expediciones de varios días" : "Multi-Day Expeditions"}
            subtitle={l
              ? "Viajes de varios días en la selva, con noches en maloca y guía local."
              : "Multi-day journeys deep into Yagua territory — overnights in the maloca, guided throughout."}
            accentColor="#2F6B4A"
            tourType="expedition"
            tours={expTours}
            communitySlug={communitySlug}
            staff={staff}
            pageGuide={pageGuide}
            onOpenTour={setModalTarget}
            onAddNew={() => setModalTarget("new-expedition")}
          />
        )}
      </div>

      {/* Modal */}
      {modalTarget !== null && (
        <TourModal
          tour={modalTour}
          communitySlug={communitySlug}
          communityId={communityId}
          accentColor={modalColor}
          tourType={modalType}
          staff={staff}
          pageGuide={pageGuide}
          guideLocale={pageGuide?.languages?.[0] ?? "es"}
          onClose={() => setModalTarget(null)}
          onDone={async () => { setModalTarget(null); await loadAll(); }}
        />
      )}
    </>
  );
}

// ── Horizontal scroll row ─────────────────────────────────────────────────────

function TourRow({
  kicker, title, subtitle, accentColor, tourType,
  tours, communitySlug, staff, pageGuide, onOpenTour, onAddNew,
}: {
  kicker: string; title: string; subtitle: string; accentColor: string;
  tourType: "day" | "expedition";
  tours: TourFull[];
  communitySlug: string;
  staff?: Staff | null;
  pageGuide?: { contact_whatsapp: string | null; contact_email: string | null } | null;
  onOpenTour: (t: TourFull) => void;
  onAddNew: () => void;
}) {
  const { locale } = useLocale();
  const l = locale === "es";
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY * 1.2;
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, []);

  return (
    <div>
      {/* Section header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24, gap: 16, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: ".16em", textTransform: "uppercase", color: accentColor, marginBottom: 8 }}>
            {kicker}
          </div>
          <h3 style={{ fontSize: "clamp(20px,2.2vw,28px)", fontWeight: 700, letterSpacing: "-0.025em", margin: "0 0 8px", color: "#2A2723" }}>
            {title}
          </h3>
          <p style={{ fontSize: 15, color: "#8C8475", margin: 0, maxWidth: "52ch", lineHeight: 1.6 }}>
            {subtitle}
          </p>
        </div>
        {staff && (
          <button onClick={onAddNew}
            style={{ background: accentColor, color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
            + {l ? "Nuevo tour" : "Add tour"}
          </button>
        )}
      </div>

      {tours.length === 0 && staff && (
        <p style={{ color: "#8C8475", fontSize: 13.5, fontStyle: "italic" }}>
          {l ? "Aún no hay tours aquí. Haz clic en «+ Nuevo tour» para añadir." : "No tours yet — click \"+ Add tour\" to create one."}
        </p>
      )}

      {/* Horizontal scroll row */}
      {tours.length > 0 && (
        <div style={{ position: "relative" }}>
          <div
            ref={scrollRef}
            className="tour-carousel"
            style={{
              display: "flex",
              gap: 18,
              overflowX: "auto",
              paddingTop: 120,
              marginTop: -110,
              paddingLeft: 40,
              marginLeft: -40,
              paddingBottom: 20,
              /* extend right to viewport edge past section padding */
              marginRight: "calc(-1 * clamp(20px,3vw,48px))",
              paddingRight: "clamp(20px,3vw,48px)",
            }}
          >
            {tours.map((tour) => (
              <TourCard
                key={tour.id}
                tour={tour}
                communitySlug={communitySlug}
                accentColor={accentColor}
                staff={staff}
                onClick={() => onOpenTour(tour)}
              />
            ))}
            {/* trailing spacer (paddingRight inside overflow:auto is clipped by webkit) */}
            <div style={{ width: 40, flexShrink: 0 }} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Card (compact preview, no packables) ──────────────────────────────────────

function TourCard({
  tour, communitySlug, accentColor, staff, onClick,
}: {
  tour: TourFull;
  communitySlug: string;
  accentColor: string;
  staff?: Staff | null;
  onClick: () => void;
}) {
  const { locale } = useLocale();
  const l = locale === "es";

  const title      = (l ? tour.title_es   : tour.title_en)           ?? tour.title ?? "";
  const desc       = (l ? tour.description_es : tour.description_en) ?? tour.description ?? "";
  const perfectFor = (l ? tour.perfect_for_es : tour.perfect_for_en) ?? "";
  const included   = (l ? tour.included_es  : tour.included_en)?.split("\n").map((s) => s.trim()).filter(Boolean) ?? [];
  const gradient   = GRADIENTS[communitySlug] ?? GRADIENTS.amazonia;

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
      style={{
        width: 310,
        flexShrink: 0,
        border: "1px solid",
        borderColor: !tour.active ? "#D8CDB8" : "#E4DBC9",
        borderRadius: 16,
        background: !tour.active ? "#F2EDE4" : "#fff",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        cursor: "pointer",
        opacity: !tour.active ? 0.72 : 1,
        transition: CARD_TRANSITION,
        boxShadow: CARD_SHADOW_REST,
      }}
      onMouseEnter={(e) => onCardEnter(e.currentTarget as HTMLDivElement)}
      onMouseLeave={(e) => onCardLeave(e.currentTarget as HTMLDivElement)}
    >
      {/* Staff hidden badge */}
      {staff && !tour.active && (
        <div style={{ background: "#E8DFD0", borderBottom: "1px solid #D8CDB8", padding: "5px 12px", fontSize: 11, color: "#8C8475", fontStyle: "italic" }}>
          {l ? "Oculto para visitantes" : "Hidden from visitors"}
        </div>
      )}

      {/* Image */}
      <div style={{ aspectRatio: "16 / 10", position: "relative", background: gradient, overflow: "hidden", flexShrink: 0 }}>
        {tour.image_path && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imgUrl(tour.image_path)} alt={title} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        )}
        {tour.recommended && (
          <div style={{ position: "absolute", top: 10, left: 10, background: "rgba(244,239,230,.95)", color: "#2A2723", borderRadius: 7, padding: "4px 9px", fontSize: 11, fontWeight: 700, letterSpacing: ".02em" }}>
            ★ {l ? "Recomendado" : "Recommended"}
          </div>
        )}
        {tour.price_usd != null && (
          <div style={{ position: "absolute", top: 10, right: 10, background: accentColor, color: "#fff", borderRadius: 7, padding: "5px 11px", fontSize: 13.5, fontWeight: 700 }}>
            ${tour.price_usd}
          </div>
        )}
        {/* "Tap to open" hint */}
        <div style={{ position: "absolute", bottom: 8, right: 10, fontSize: 11, color: "rgba(244,239,230,.75)", fontFamily: "var(--font-mono)", letterSpacing: ".06em" }}>
          {l ? "Ver detalles →" : "See details →"}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "16px 16px 14px" }}>
        {/* Chips */}
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 10 }}>
          {tour.duration_hours != null && (
            <SmChip>{tour.duration_hours < 24 ? `${tour.duration_hours}h` : `${Math.round(tour.duration_hours / 24)} ${l ? "días" : "days"}`}</SmChip>
          )}
          {tour.schedule && <SmChip>{tour.schedule}</SmChip>}
          {tour.max_guests != null && <SmChip>{l ? `máx ${tour.max_guests}` : `max ${tour.max_guests}`}</SmChip>}
        </div>

        {/* Title */}
        <h4 style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.02em", color: "#2A2723", margin: "0 0 8px", lineHeight: 1.25 }}>
          {title}
        </h4>

        {/* Description — 3-line clamp */}
        {desc && (
          <p style={{ fontSize: 13, lineHeight: 1.6, color: "#5C564D", margin: "0 0 10px", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {desc}
          </p>
        )}

        {/* Perfect for — 2-line */}
        {perfectFor && (
          <div style={{ background: `${accentColor}0e`, border: `1px solid ${accentColor}25`, borderRadius: 8, padding: "8px 11px", marginBottom: 10 }}>
            <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: ".12em", textTransform: "uppercase", color: accentColor, marginBottom: 3 }}>
              {l ? "Ideal para" : "Perfect for"}
            </div>
            <p style={{ fontSize: 12.5, color: "#3A3530", margin: 0, lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {perfectFor}
            </p>
          </div>
        )}

        {/* Included preview — first 3 only */}
        {included.length > 0 && (
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: ".12em", textTransform: "uppercase", color: "#2F6B4A", marginBottom: 5 }}>
              ✓ {l ? "Incluido" : "Included"}
            </div>
            <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 3 }}>
              {included.slice(0, 3).map((item) => (
                <li key={item} style={{ fontSize: 12.5, color: "#2A2723", display: "flex", gap: 6, lineHeight: 1.35 }}>
                  <span style={{ color: "#2F6B4A", flexShrink: 0 }}>·</span>{item}
                </li>
              ))}
              {included.length > 3 && (
                <li style={{ fontSize: 12, color: "#8C8475" }}>+{included.length - 3} {l ? "más" : "more"}</li>
              )}
            </ul>
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: "auto", paddingTop: 10, borderTop: "1px solid #F0EAE0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {tour.price_usd != null
            ? <span style={{ fontSize: 15, fontWeight: 700, color: accentColor }}>${tour.price_usd} <span style={{ fontSize: 11, fontWeight: 400, color: "#8C8475" }}>USD</span></span>
            : <span style={{ fontSize: 12, color: "#B0A898" }}>{l ? "Precio a consultar" : "Price on request"}</span>
          }
          <span style={{ fontSize: 12, color: accentColor, fontWeight: 600 }}>
            {l ? "Ver más →" : "View →"}
          </span>
        </div>

        {/* Book now — opens the modal with the full booking form */}
        <div style={{ paddingTop: 10 }}>
          <button
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, background: "#BE5A38", color: "#F4EFE6", border: "none", borderRadius: 9, padding: "10px 0", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
          >
            {l ? "Reservar ahora" : "Book now"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SmChip({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", fontSize: 11.5, color: "#5C564D", background: "#F4EFE6", border: "1px solid #E4DBC9", borderRadius: 5, padding: "3px 8px" }}>
      {children}
    </span>
  );
}

