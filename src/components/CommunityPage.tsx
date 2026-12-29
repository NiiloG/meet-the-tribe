"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "@/context/LocaleContext";
import { createClient } from "@/lib/supabase/browser";
import { compressImage } from "@/lib/imageUpload";
import Logo from "@/components/Logo";
import FlagIcon from "@/components/FlagIcon";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import SideNav from "@/components/SideNav";
import Gallery from "@/components/Gallery";
import TourBookingSection from "@/components/TourBookingSection";
import HostsSection from "@/components/HostsSection";
import { useStaffSession, StaffNavArea, StaffPanel } from "@/components/StaffZone";
import AdminPanel from "@/components/admin/AdminPanel";
import { type FlagCode } from "@/components/FlagIcon";
import { onCardEnter, onCardLeave, CARD_SHADOW_REST, CARD_TRANSITION } from "@/lib/cardHover";
import { useIsMobile } from "@/lib/useIsMobile";
import type { CommunityRow } from "@/lib/communityTypes";

interface SectionOverride {
  section_id: string;
  title_en:   string | null;
  title_es:   string | null;
  body_en:    string | null;
  body_es:    string | null;
  image_path: string | null;
  slot:       string | null;
  meta:       string | null;
}

interface NavPill {
  id: string;
  flag: string;
  gradient: string;
  name_en: string;
  name_es: string;
  country_en: string;
  country_es: string;
}

const STANDARD_SECTIONS_EN = [
  { id: "land",    meetHeading: "Meet the Land" },
  { id: "hosts",   meetHeading: "Meet the Hosts" },
  { id: "tours",   meetHeading: "Meet the Adventure" },
  { id: "process", meetHeading: "Meet the Process" },
] as const;

const STANDARD_SECTIONS_ES = [
  { id: "land",    meetHeading: "Conoce la Tierra" },
  { id: "hosts",   meetHeading: "Conoce los Anfitriones" },
  { id: "tours",   meetHeading: "Conoce la Aventura" },
  { id: "process", meetHeading: "Conoce el Proceso" },
] as const;

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const storageUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/gallery/${path}`;

export default function CommunityPage({ slug }: { slug: string }) {
  const isMobile = useIsMobile();
  const { t, locale } = useLocale();
  const router = useRouter();
  const { staff, setStaff, adminOpen, setAdminOpen, signOut, checked } = useStaffSession();

  const [community,      setCommunity]      = useState<CommunityRow | null>(null);
  const [notFound,       setNotFound]       = useState(false);
  const [navPills,       setNavPills]       = useState<NavPill[]>([]);
  const [communityId,    setCommunityId]    = useState<string | null>(null);
  const [overrides,      setOverrides]      = useState<Record<string, SectionOverride>>({});
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editingItem,    setEditingItem]    = useState<{ sectionId: string; index: number } | null>(null);
  const sbRef = useRef(createClient());

  const sections = locale === "es" ? STANDARD_SECTIONS_ES : STANDARD_SECTIONS_EN;
  const navItems = sections.map((s) => ({
    id:    s.id,
    label: s.meetHeading.split(" ").pop() ?? s.meetHeading,
  }));

  useEffect(() => {
    async function load() {
      const sb = sbRef.current;

      // Round 1: fetch this community + nav pills in parallel
      const [communityRes, navRes] = await Promise.all([
        sb.from("communities").select("*").eq("slug", slug).single(),
        sb.from("communities")
          .select("slug, flag_code, hero_gradient, name_en, name_es, country_en, country_es, visible, display_order")
          .eq("visible", true)
          .order("display_order"),
      ]);

      if (!communityRes.data) { setNotFound(true); return; }

      const row = communityRes.data as CommunityRow;
      setCommunity(row);
      setCommunityId(row.id);

      setNavPills(
        (navRes.data ?? []).map((c) => ({
          id:         c.slug,
          flag:       c.flag_code,
          gradient:   c.hero_gradient,
          name_en:    c.name_en,
          name_es:    c.name_es,
          country_en: c.country_en,
          country_es: c.country_es,
        }))
      );

      // Round 2: fetch page sections (needs community id from round 1)
      const { data: secs } = await sb.from("page_sections").select("*").eq("community_id", row.id);
      if (secs) {
        const map: Record<string, SectionOverride> = {};
        (secs as SectionOverride[]).forEach((r) => { map[r.section_id] = r; });
        setOverrides(map);
      }
    }
    load();
  }, [slug]);

  function getDisplay(sectionId: string) {
    const ov = overrides[sectionId];
    return {
      title:   locale === "en" ? (ov?.title_en ?? "") : (ov?.title_es ?? ""),
      body:    locale === "en" ? (ov?.body_en  ?? "") : (ov?.body_es  ?? ""),
      enTitle: ov?.title_en ?? "",
      esTitle: ov?.title_es ?? "",
      enBody:  ov?.body_en  ?? "",
      esBody:  ov?.body_es  ?? "",
    };
  }

  function getItemDisplay(sectionId: string, index: number) {
    const key = `${sectionId}-item-${index}`;
    const ov  = overrides[key];
    return {
      name:      locale === "en" ? (ov?.title_en ?? "") : (ov?.title_es ?? ""),
      desc:      locale === "en" ? (ov?.body_en  ?? "") : (ov?.body_es  ?? ""),
      meta:      ov?.meta ?? "",
      slot:      ov?.slot ?? "",
      enName:    ov?.title_en ?? "",
      esName:    ov?.title_es ?? "",
      enDesc:    ov?.body_en  ?? "",
      esDesc:    ov?.body_es  ?? "",
      imagePath: ov?.image_path ?? null,
    };
  }

  function setItemImage(sectionId: string, index: number, path: string) {
    const key = `${sectionId}-item-${index}`;
    setOverrides((prev) => ({
      ...prev,
      [key]: { section_id: key, title_en: prev[key]?.title_en ?? null, title_es: prev[key]?.title_es ?? null, body_en: prev[key]?.body_en ?? null, body_es: prev[key]?.body_es ?? null, image_path: path, slot: prev[key]?.slot ?? null, meta: prev[key]?.meta ?? null },
    }));
  }

  async function saveItemOverride(sectionId: string, index: number, data: { nameEn: string; nameEs: string; descEn: string; descEs: string; slot: string; meta: string }) {
    if (!communityId) return;
    const sb = createClient();
    const section_id = `${sectionId}-item-${index}`;
    await sb.from("page_sections").upsert({
      community_id: communityId, section_id,
      title_en: data.nameEn, title_es: data.nameEs,
      body_en:  data.descEn, body_es:  data.descEs,
      slot: data.slot, meta: data.meta,
      updated_at: new Date().toISOString(),
    }, { onConflict: "community_id,section_id" });
    setOverrides((prev) => ({
      ...prev,
      [section_id]: { section_id, title_en: data.nameEn, title_es: data.nameEs, body_en: data.descEn, body_es: data.descEs, image_path: prev[section_id]?.image_path ?? null, slot: data.slot, meta: data.meta },
    }));
    setEditingItem(null);
  }

  function setSectionImage(sectionId: string, path: string) {
    setOverrides((prev) => ({
      ...prev,
      [sectionId]: { section_id: sectionId, title_en: prev[sectionId]?.title_en ?? null, title_es: prev[sectionId]?.title_es ?? null, body_en: prev[sectionId]?.body_en ?? null, body_es: prev[sectionId]?.body_es ?? null, image_path: path, slot: prev[sectionId]?.slot ?? null, meta: prev[sectionId]?.meta ?? null },
    }));
  }

  const accent = community?.accent_color ?? "#BE5A38";

  if (!community && !notFound) {
    return (
      <div id="mtt-scroll" style={{ height: "100vh", overflowY: "auto", background: "#F4EFE6" }}>
        {/* Nav skeleton */}
        <div style={{ position: "sticky", top: 0, zIndex: 30, background: "rgba(244,239,230,.88)", backdropFilter: "blur(14px)", borderBottom: "1px solid #E4DBC9", height: 57 }} />
        {/* Hero skeleton */}
        <div className="skeleton" style={{ width: "100%", height: "clamp(280px,42vw,540px)", borderRadius: 0 }} />
        {/* Content skeleton */}
        <div style={{ maxWidth: 860, margin: "0 auto", padding: "48px clamp(20px,4vw,40px) 80px", display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="skeleton" style={{ height: 14, width: "30%" }} />
          <div className="skeleton" style={{ height: 36, width: "60%" }} />
          <div className="skeleton" style={{ height: 16, width: "80%" }} />
          <div className="skeleton" style={{ height: 16, width: "70%" }} />
          <div className="skeleton" style={{ height: 16, width: "55%" }} />
          <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
            {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 160, flex: 1, borderRadius: 12 }} />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="mtt-scroll" style={{ height: "100vh", overflowY: "auto", position: "relative", background: "#F4EFE6" }}>

      {/* ── Sticky nav ─────────────────────────────────────────────────────── */}
      <div style={{
        position: "sticky", top: 0, zIndex: 30,
        background: "rgba(244,239,230,.88)",
        backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
        borderBottom: "1px solid #E4DBC9",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: 12, padding: "4px clamp(16px,3vw,28px)", flexWrap: "wrap",
      }}>
        <button onClick={() => router.push("/")}
          style={{ display: "flex", alignItems: "center", gap: 11, cursor: "pointer", flexShrink: 0, background: "none", border: "none", padding: 0, fontFamily: "inherit" }}>
          <Logo style={{ fontSize: 16, color: "#2A2723", fontWeight: 500 }} />
        </button>

        <div className="nav-pills-row" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {navPills.map((pill) => {
            const active     = pill.id === slug;
            const pillName   = locale === "es" ? pill.name_es : pill.name_en;
            const pillCountry = locale === "es" ? pill.country_es : pill.country_en;
            return (
              <Link key={pill.id} href={`/${pill.id}`} style={{
                position: "relative", width: 130, height: 44,
                borderRadius: 10, overflow: "hidden", display: "block", flexShrink: 0,
                textDecoration: "none",
                transition: "opacity .2s, transform .2s, box-shadow .2s",
                opacity: active ? 1 : 0.55,
                transform: active ? "scale(1.03)" : "scale(1)",
                boxShadow: active ? "0 4px 14px rgba(0,0,0,.3)" : "0 1px 4px rgba(0,0,0,.15)",
                outline: active ? "2px solid rgba(244,239,230,.7)" : "none",
                outlineOffset: 2,
              }}
              onMouseEnter={(e) => { if (!active) { (e.currentTarget as HTMLAnchorElement).style.opacity = "0.82"; (e.currentTarget as HTMLAnchorElement).style.transform = "scale(1.02)"; } }}
              onMouseLeave={(e) => { if (!active) { (e.currentTarget as HTMLAnchorElement).style.opacity = "0.55"; (e.currentTarget as HTMLAnchorElement).style.transform = "scale(1)"; } }}
              >
                <div style={{ position: "absolute", inset: 0, background: pill.gradient }} />
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg,rgba(0,0,0,.06),rgba(0,0,0,.5))" }} />
                <div style={{ position: "absolute", inset: 0, padding: "6px 9px", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 2 }}>
                    <span style={{ width: 14, height: 9, borderRadius: 2, overflow: "hidden", display: "block", boxShadow: "0 0 0 1px rgba(255,255,255,.25)", flexShrink: 0 }}>
                      <FlagIcon code={pill.flag as FlagCode} style={{ width: "100%", height: "100%", display: "block" }} />
                    </span>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 8, letterSpacing: ".1em", textTransform: "uppercase", color: "rgba(244,239,230,.7)" }}>
                      {pillCountry}
                    </span>
                  </div>
                  <span style={{ color: "#F4EFE6", fontSize: 13, fontWeight: 800, letterSpacing: "-0.025em", lineHeight: 1 }}>{pillName}</span>
                </div>
              </Link>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 16, alignItems: "center", flexShrink: 0, flexWrap: "wrap" }}>
          <Link href="/about" style={{ fontWeight: 600, fontSize: 15, letterSpacing: "-0.025em", color: "#5C564D", textDecoration: "none", lineHeight: 1 }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "#2A2723"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = "#5C564D"; }}
          >
            {t.nav.about}
          </Link>
          <LanguageSwitcher dark />
          <StaffNavArea staff={staff} checked={checked} adminOpen={adminOpen}
            onToggleAdmin={() => setAdminOpen((p) => !p)} onLogin={setStaff} onSignOut={signOut} />
        </div>
      </div>

      {adminOpen && staff?.role === "admin" ? (
        <AdminPanel staff={staff} />
      ) : notFound ? (
        <div style={{ height: "calc(100vh - 57px)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 }}>
          <div style={{ fontSize: "clamp(48px,8vw,80px)", fontWeight: 800, color: "#E4DBC9", letterSpacing: "-0.04em", lineHeight: 1 }}>404</div>
          <div style={{ fontSize: 18, fontWeight: 600, color: "#2A2723", letterSpacing: "-0.02em" }}>Community not found</div>
          <p style={{ fontSize: 14, color: "#8C8475", margin: 0, textAlign: "center", maxWidth: "36ch", lineHeight: 1.6 }}>
            We couldn&apos;t find a community at <span style={{ fontFamily: "var(--font-mono)", color: "#5C564D" }}>/{slug}</span>. Try returning home and choosing one.
          </p>
          <button
            onClick={() => router.push("/")}
            style={{ marginTop: 6, background: "#BE5A38", color: "#F4EFE6", border: "none", borderRadius: 9, padding: "11px 24px", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", letterSpacing: "-0.01em" }}
          >
            ← Back to home
          </button>
        </div>
      ) : !community ? (
        <div style={{ height: "calc(100vh - 57px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ color: "#8C8475", fontSize: 14, fontFamily: "var(--font-mono)", letterSpacing: ".1em" }}>Loading…</div>
        </div>
      ) : (<>

        {/* ── Hero ────────────────────────────────────────────────────────── */}
        <HeroSection
          community={community}
          locale={locale}
          communityId={communityId}
          heroImagePath={overrides["hero"]?.image_path ?? null}
          staff={staff}
          onHeroUploaded={(path) =>
            setOverrides((prev) => ({
              ...prev,
              hero: { section_id: "hero", title_en: null, title_es: null, body_en: null, body_es: null, image_path: path, slot: null, meta: null },
            }))
          }
        />

        {staff && <StaffPanel staff={staff} pageSlug={slug} />}

        {/* ── Gallery ─────────────────────────────────────────────────────── */}
        <div style={{ maxWidth: 1480, margin: "0 auto", padding: "clamp(24px,3.5vw,48px) clamp(20px,4vw,40px) 0" }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: ".16em", textTransform: "uppercase", color: "#8C8475", marginBottom: 14 }}>
            {locale === "es" ? "Galería" : "Gallery"}
          </div>
          <Gallery pageSlug={slug} themeColor={accent} staff={staff} />
        </div>

        {/* ── Aside + Main ────────────────────────────────────────────────── */}
        <div style={{ display: "flex", alignItems: "flex-start", maxWidth: 1480, margin: "0 auto" }}>
          {!isMobile && <SideNav items={navItems} accentColor={accent} />}

          <main style={{ flex: 1, minWidth: 0, paddingRight: "clamp(16px,3vw,32px)", paddingBottom: 60, position: "relative", zIndex: 1 }}>
            {sections.map((s) => {
              const { title, body, enTitle, esTitle, enBody, esBody } = getDisplay(s.id);
              const words     = s.meetHeading.trim().split(" ");
              const prefix    = words[0];
              const subject   = words.length > 1 ? words[words.length - 1] : "";
              const connector = words.length > 2 ? words.slice(1, -1).join(" ") : (words[1] ?? "");
              const hasCards  = s.id === "process" || s.id === "tours" || s.id === "hosts";
              const imgPath   = overrides[s.id]?.image_path ?? null;
              const imgSrc    = imgPath ? storageUrl(imgPath) : null;
              const showPhoto = !!(imgSrc || staff);

              return (
                <section key={s.id} id={s.id} style={{ borderBottom: "1px solid #E4DBC9" }}>

                  {/* ── Top: heading + text on left, photo on right ── */}
                  <div className="section-top" style={{ position: "relative", minHeight: showPhoto ? 300 : "auto", padding: `48px clamp(20px,3vw,48px) ${s.id === "hosts" ? "5px" : hasCards ? "28px" : "48px"}` }}>

                    {showPhoto && imgSrc && (
                      <div className="section-photo-panel" style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "50%", overflow: "hidden", zIndex: 0 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imgSrc} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        <div className="photo-fade" style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, #F4EFE6 0%, rgba(244,239,230,.5) 28%, rgba(244,239,230,0) 55%)" }} />
                        {staff && (
                          <SectionImageUploader sectionId={s.id} communityId={communityId} communitySlug={slug} currentPath={imgPath} onUploaded={(path) => setSectionImage(s.id, path)} />
                        )}
                      </div>
                    )}
                    {showPhoto && !imgSrc && staff && (
                      <div className="section-photo-panel" style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "50%", overflow: "hidden", zIndex: 0 }}>
                        <div style={{ width: "100%", height: "100%", background: "repeating-linear-gradient(135deg,#E8DFD0 0 14px,#EEE6DA 14px 28px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "#B0A898", letterSpacing: ".1em" }}>section photo</span>
                        </div>
                        <SectionImageUploader sectionId={s.id} communityId={communityId} communitySlug={slug} currentPath={imgPath} onUploaded={(path) => setSectionImage(s.id, path)} />
                      </div>
                    )}

                    {/* While editing, sit above the card row below: its hover-room
                        padding (marginTop −110) overlaps the bottom of this block
                        and would otherwise swallow clicks on Save / Cancel. */}
                    <div className="section-left-content" style={{ position: "relative", zIndex: editingSection === s.id ? 2 : 1, maxWidth: showPhoto ? "62%" : "72ch", minWidth: 0 }}>
                      <div style={{ marginBottom: 22 }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.06em", letterSpacing: "-0.025em", lineHeight: 1, fontSize: "clamp(20px,2vw,28px)", fontWeight: 600, color: "#2A2723" }}>
                          <span>{prefix}</span>
                          {connector && (
                            <span style={{ fontFamily: "var(--font-caveat), cursive", fontWeight: 400, fontSize: "0.82em", color: accent, position: "relative", top: 3, left: 4 }}>
                              {connector}
                            </span>
                          )}
                        </div>
                        <div style={{ color: "#2A2723", fontWeight: 800, fontSize: "clamp(44px,6vw,84px)", lineHeight: 0.88, letterSpacing: "-0.04em", display: "block" }}>
                          {subject || prefix}
                        </div>
                      </div>

                      {editingSection === s.id ? (
                        <SectionEditor
                          sectionId={s.id}
                          communityId={communityId}
                          defaultTitleEn={enTitle}
                          defaultTitleEs={esTitle}
                          defaultBodyEn={enBody}
                          defaultBodyEs={esBody}
                          onClose={() => setEditingSection(null)}
                          onSaved={(ov) => {
                            setOverrides((prev) => ({
                              ...prev,
                              [s.id]: { section_id: s.id, image_path: prev[s.id]?.image_path ?? null, slot: prev[s.id]?.slot ?? null, meta: prev[s.id]?.meta ?? null, ...ov },
                            }));
                            setEditingSection(null);
                          }}
                        />
                      ) : (
                        <div style={{ background: "rgba(244,239,230,.92)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", borderRadius: 14, padding: "18px 22px", border: "1px solid rgba(228,219,201,.65)", position: "relative" }}>
                          {staff && (
                            <button
                              onClick={() => setEditingSection(s.id)}
                              style={{ position: "absolute", top: 10, right: 12, background: "#F0EAE0", border: "1px solid #D8CDB8", borderRadius: 7, padding: "4px 10px", fontSize: 12, color: "#8C8475", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.4 }}
                            >
                              ✏ {locale === "es" ? "Editar" : "Edit"}
                            </button>
                          )}
                          {title && (
                            <p style={{ fontSize: "clamp(14px,1.1vw,16px)", fontWeight: 700, color: "#2A2723", margin: "0 0 10px", lineHeight: 1.45, paddingRight: staff ? 72 : 0 }}>
                              {title}
                            </p>
                          )}
                          <p style={{ fontSize: "clamp(14px,1.1vw,16.5px)", lineHeight: 1.72, color: "#5C564D", margin: 0, paddingRight: staff ? 72 : 0 }}>
                            {body}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ── Cards / tours / hosts ── */}
                  {hasCards && (
                    <div style={{ padding: "0 clamp(20px,3vw,48px) 48px", position: "relative", zIndex: 1 }}>
                      {s.id === "process" && (
                        <div className="tour-carousel" style={{ display: "flex", gap: 18, overflowX: "auto", paddingTop: 120, marginTop: -110, paddingLeft: 40, marginLeft: -40, paddingRight: 40, paddingBottom: 40, scrollbarWidth: "thin", scrollbarColor: "#C8BFB0 transparent" }}>
                          {[0, 1, 2, 3].map((idx) => {
                            const item      = getItemDisplay(s.id, idx);
                            const visible   = !!(staff || item.name || item.desc);
                            if (!visible) return null;
                            const isEditing = editingItem?.sectionId === s.id && editingItem.index === idx;
                            return (
                              <ProcessCard
                                key={idx}
                                item={item}
                                accentColor={accent}
                                staff={staff}
                                isEditing={isEditing}
                                locale={locale}
                                communityId={communityId}
                                communitySlug={slug}
                                sectionId={s.id}
                                itemIndex={idx}
                                onEditClick={() => setEditingItem(isEditing ? null : { sectionId: s.id, index: idx })}
                                onSave={(data) => saveItemOverride(s.id, idx, data)}
                                onCancel={() => setEditingItem(null)}
                                onImageUploaded={(path) => setItemImage(s.id, idx, path)}
                              />
                            );
                          })}
                          <div style={{ width: 1, flexShrink: 0 }} />
                        </div>
                      )}
                      {s.id === "tours" && <TourBookingSection communitySlug={slug} communityId={communityId} staff={staff} />}
                      {s.id === "hosts" && <HostsSection communitySlug={slug} communityId={communityId} staff={staff} />}
                    </div>
                  )}
                </section>
              );
            })}
          </main>
        </div>
      </>)}
    </div>
  );
}

// ── Hero section ──────────────────────────────────────────────────────────────

const MAX_HERO_BYTES = 25 * 1024 * 1024;

function HeroSection({ community, locale, communityId, heroImagePath, staff, onHeroUploaded }: {
  community: CommunityRow;
  locale: string;
  communityId: string | null;
  heroImagePath: string | null;
  staff?: { id: string; role: string } | null;
  onHeroUploaded: (path: string) => void;
}) {
  const fileRef  = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const tribe   = locale === "es" ? community.tribe_name_es : community.tribe_name_en;
  const tagline = locale === "es" ? community.tagline_es    : community.tagline_en;
  const country = locale === "es" ? community.country_es    : community.country_en;

  const heroSrc = heroImagePath
    ? `${SUPABASE_URL}/storage/v1/object/public/gallery/${heroImagePath}`
    : null;

  async function handleFile(file: File) {
    if (file.size > MAX_HERO_BYTES) { alert("File too large — maximum 25 MB."); return; }
    if (!communityId) return;
    setUploading(true);
    const sb  = createClient();
    let full: Blob, ext: string;
    try { ({ full, ext } = await compressImage(file)); }
    catch (e) { alert(e instanceof Error ? e.message : String(e)); setUploading(false); return; }
    const path = `sections/${community.slug}/hero/${crypto.randomUUID()}.${ext}`;
    const { error: storErr } = await sb.storage.from("gallery").upload(path, full);
    if (storErr) { alert("Upload failed: " + storErr.message); setUploading(false); return; }
    await sb.from("page_sections").upsert({ community_id: communityId, section_id: "hero", image_path: path, updated_at: new Date().toISOString() }, { onConflict: "community_id,section_id" });
    onHeroUploaded(path);
    setUploading(false);
  }

  return (
    <div style={{ position: "relative", height: "72vh", minHeight: 420, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        {heroSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={heroSrc} alt="" fetchPriority="high" decoding="sync" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        ) : (
          <div style={{ position: "absolute", inset: "-7%", background: community.hero_gradient, animation: "kb 34s ease-in-out infinite alternate" }} />
        )}
        <div style={{ position: "absolute", inset: 0, background: heroSrc ? "linear-gradient(180deg,rgba(0,0,0,.18) 0%,rgba(0,0,0,.55) 100%)" : community.hero_overlay }} />
      </div>

      {staff && (
        <div style={{ position: "absolute", top: 16, right: 16, zIndex: 10, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
          <button onClick={() => fileRef.current?.click()} disabled={uploading}
            style={{ background: "rgba(244,239,230,.88)", backdropFilter: "blur(8px)", border: "1px solid rgba(228,219,201,.7)", borderRadius: 9, padding: "8px 14px", fontSize: 12.5, color: "#2A2723", cursor: uploading ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6, opacity: uploading ? 0.7 : 1, lineHeight: 1.3 }}>
            📷 {uploading ? "Uploading…" : heroSrc ? "Change hero photo" : "Add hero photo"}
          </button>
        </div>
      )}

      <div style={{ position: "relative", zIndex: 3, height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "clamp(28px,4vw,64px)", maxWidth: 1280, margin: "0 auto", width: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, opacity: 0.8 }}>
          <span style={{ width: 26, height: 18, borderRadius: 3, overflow: "hidden", display: "block", boxShadow: "0 0 0 1px rgba(244,239,230,.3)" }}>
            <FlagIcon code={community.flag_code as FlagCode} style={{ width: "100%", height: "100%", display: "block" }} />
          </span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(244,239,230,.85)" }}>{country}</span>
        </div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.08em", letterSpacing: "-0.025em", lineHeight: 1, fontSize: "clamp(24px,2.4vw,33px)", fontWeight: 600, color: "#F4EFE6", marginBottom: 8 }}>
          <span>Meet</span>
          <span style={{ fontFamily: "var(--font-caveat), cursive", fontWeight: 400, fontSize: "0.72em", color: community.accent_color, position: "relative", top: 4, left: 3 }}>the</span>
        </div>
        <div style={{ color: "#F4EFE6", fontWeight: 800, fontSize: "clamp(58px,8vw,112px)", lineHeight: 0.92, letterSpacing: "-0.04em", display: "block" }}>
          {tribe}
        </div>
        <p style={{ color: "rgba(244,239,230,.72)", fontSize: "clamp(14px,1.2vw,17px)", lineHeight: 1.65, maxWidth: "46ch", margin: "28px 0 0" }}>
          {tagline}
        </p>
      </div>
    </div>
  );
}

// ── Section image uploader ────────────────────────────────────────────────────

function SectionImageUploader({ sectionId, communityId, communitySlug, currentPath, onUploaded }: {
  sectionId: string; communityId: string | null; communitySlug: string; currentPath: string | null; onUploaded: (path: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    if (file.size > 25 * 1024 * 1024) { alert("File too large — maximum 25 MB."); return; }
    if (!communityId) return;
    setUploading(true);
    const sb  = createClient();
    let full: Blob, ext: string;
    try { ({ full, ext } = await compressImage(file)); }
    catch (e) { alert(e instanceof Error ? e.message : String(e)); setUploading(false); return; }
    const path = `sections/${communitySlug}/${sectionId}/${crypto.randomUUID()}.${ext}`;
    const { error: storErr } = await sb.storage.from("gallery").upload(path, full);
    if (storErr) { alert("Upload failed: " + storErr.message); setUploading(false); return; }
    await sb.from("page_sections").upsert({ community_id: communityId, section_id: sectionId, image_path: path, updated_at: new Date().toISOString() }, { onConflict: "community_id,section_id" });
    onUploaded(path);
    setUploading(false);
  }

  return (
    <>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
      <button onClick={() => fileRef.current?.click()} disabled={uploading}
        style={{ position: "absolute", top: 10, right: 10, zIndex: 2, background: "rgba(244,239,230,.88)", backdropFilter: "blur(6px)", border: "1px solid rgba(228,219,201,.8)", borderRadius: 8, padding: "6px 12px", fontSize: 11.5, color: "#5C564D", cursor: uploading ? "not-allowed" : "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 5, opacity: uploading ? 0.7 : 1, lineHeight: 1.3 }}>
        📷 {uploading ? "Uploading…" : currentPath ? "Change photo" : "Add photo"}
      </button>
    </>
  );
}

// ── Process card ──────────────────────────────────────────────────────────────

function ProcessCard({
  item, accentColor, staff, isEditing, locale,
  communityId, communitySlug, sectionId, itemIndex,
  onEditClick, onSave, onCancel, onImageUploaded,
}: {
  item: { name: string; desc: string; meta: string; slot: string; enName: string; esName: string; enDesc: string; esDesc: string; imagePath: string | null };
  accentColor: string; staff?: { id: string; role: string } | null; isEditing: boolean; locale: string;
  communityId: string | null; communitySlug: string; sectionId: string; itemIndex: number;
  onEditClick: () => void; onSave: (data: { nameEn: string; nameEs: string; descEn: string; descEs: string; slot: string; meta: string }) => Promise<void>; onCancel: () => void; onImageUploaded: (path: string) => void;
}) {
  const [nameEn, setNameEn] = useState(item.enName);
  const [nameEs, setNameEs] = useState(item.esName);
  const [descEn, setDescEn] = useState(item.enDesc);
  const [descEs, setDescEs] = useState(item.esDesc);
  const [slot,   setSlot]   = useState(item.slot);
  const [meta,   setMeta]   = useState(item.meta);
  const [saving, setSaving] = useState(false);
  const fileRef2 = useRef<HTMLInputElement>(null);
  const [uploading2, setUploading2] = useState(false);

  useEffect(() => {
    if (isEditing) {
      setNameEn(item.enName); setNameEs(item.esName);
      setDescEn(item.enDesc); setDescEs(item.esDesc);
      setSlot(item.slot);     setMeta(item.meta);
    }
  }, [isEditing]); // eslint-disable-line

  async function handleSave() { setSaving(true); await onSave({ nameEn, nameEs, descEn, descEs, slot, meta }); setSaving(false); }

  const inp: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "7px 10px", border: "1px solid #D8CDB8", borderRadius: 6, background: "#fff", fontFamily: "inherit", fontSize: 13, color: "#2A2723", outline: "none" };
  const lbl: React.CSSProperties = { display: "block", fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", marginBottom: 3 };

  if (isEditing) {
    return (
      <div style={{ width: 300, flexShrink: 0, border: "1px solid #D8CDB8", borderRadius: 16, background: "#F0EAE0", padding: "16px 16px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="modal-edit-schedule-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <label><span style={lbl}>Icon / emoji</span><input value={slot.replace(/[\[\]]/g, "").trim()} onChange={(e) => setSlot(e.target.value)} style={{ ...inp, fontSize: 22, textAlign: "center", padding: "4px 8px" }} /></label>
          <label><span style={lbl}>Cost / timing</span><input value={meta} onChange={(e) => setMeta(e.target.value)} style={inp} /></label>
        </div>
        <label><span style={lbl}>Name (EN)</span><input value={nameEn} onChange={(e) => setNameEn(e.target.value)} style={inp} /></label>
        <label><span style={lbl}>Nombre (ES)</span><input value={nameEs} onChange={(e) => setNameEs(e.target.value)} style={inp} /></label>
        <label><span style={lbl}>Description (EN)</span><textarea value={descEn} onChange={(e) => setDescEn(e.target.value)} rows={3} style={{ ...inp, resize: "vertical" }} /></label>
        <label><span style={lbl}>Descripción (ES)</span><textarea value={descEs} onChange={(e) => setDescEs(e.target.value)} rows={3} style={{ ...inp, resize: "vertical" }} /></label>
        <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
          <button onClick={handleSave} disabled={saving} style={{ flex: 1, background: accentColor, color: "#fff", border: "none", borderRadius: 7, padding: "8px 0", fontSize: 12, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: saving ? 0.7 : 1 }}>
            {saving ? "Saving…" : "Save"}
          </button>
          <button onClick={onCancel} style={{ background: "none", border: "1px solid #D8CDB8", borderRadius: 7, padding: "8px 12px", fontSize: 12, color: "#2A2723", cursor: "pointer", fontFamily: "inherit" }}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const imgSrc = item.imagePath ? `${SUPABASE_URL}/storage/v1/object/public/gallery/${item.imagePath}` : null;

  async function handleCardPhoto(file: File) {
    if (file.size > 25 * 1024 * 1024) { alert("File too large — maximum 25 MB."); return; }
    if (!communityId) return;
    setUploading2(true);
    const sb  = createClient();
    let full: Blob, ext: string;
    try { ({ full, ext } = await compressImage(file)); }
    catch (e) { alert(e instanceof Error ? e.message : String(e)); setUploading2(false); return; }
    const path = `sections/${communitySlug}/${sectionId}-item-${itemIndex}/${crypto.randomUUID()}.${ext}`;
    const { error } = await sb.storage.from("gallery").upload(path, full);
    if (!error) {
      await sb.from("page_sections").upsert({ community_id: communityId, section_id: `${sectionId}-item-${itemIndex}`, image_path: path, updated_at: new Date().toISOString() }, { onConflict: "community_id,section_id" });
      onImageUploaded(path);
    } else {
      alert("Upload failed: " + error.message);
    }
    setUploading2(false);
  }

  return (
    <div
      style={{ width: 260, flexShrink: 0, border: "1px solid #E4DBC9", borderRadius: 16, background: "#fff", overflow: "hidden", display: "flex", flexDirection: "column", transition: CARD_TRANSITION, boxShadow: CARD_SHADOW_REST, position: "relative" }}
      onMouseEnter={(e) => onCardEnter(e.currentTarget as HTMLDivElement)}
      onMouseLeave={(e) => onCardLeave(e.currentTarget as HTMLDivElement)}
    >
      {imgSrc ? (
        <div style={{ position: "relative", height: 148, flexShrink: 0, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imgSrc} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,transparent 50%,rgba(0,0,0,.38) 100%)" }} />
          <div style={{ position: "absolute", bottom: 10, left: 12, fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".12em", textTransform: "uppercase", color: "rgba(255,255,255,.82)" }}>{item.meta}</div>
          {staff && (
            <>
              <input ref={fileRef2} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCardPhoto(f); }} />
              <button onClick={(e) => { e.stopPropagation(); fileRef2.current?.click(); }} disabled={uploading2} style={{ position: "absolute", top: 8, right: 8, background: "rgba(244,239,230,.88)", border: "1px solid rgba(228,219,201,.8)", borderRadius: 7, padding: "4px 9px", fontSize: 10.5, color: "#5C564D", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.3 }}>
                {uploading2 ? "…" : "📷"}
              </button>
            </>
          )}
        </div>
      ) : (
        <div style={{ background: `linear-gradient(135deg,${accentColor}20,${accentColor}40)`, padding: "20px 18px 16px", borderBottom: "1px solid #E4DBC9", flexShrink: 0, position: "relative" }}>
          <div style={{ fontSize: 32, lineHeight: 1, marginBottom: 10 }}>{item.slot.replace(/[\[\]]/g, "").trim()}</div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".12em", textTransform: "uppercase", color: accentColor }}>{item.meta}</div>
          {staff && (
            <>
              <input ref={fileRef2} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCardPhoto(f); }} />
              <button onClick={(e) => { e.stopPropagation(); fileRef2.current?.click(); }} disabled={uploading2} style={{ position: "absolute", top: 8, right: 8, background: "rgba(244,239,230,.88)", border: "1px solid rgba(228,219,201,.8)", borderRadius: 7, padding: "4px 9px", fontSize: 10.5, color: "#5C564D", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.3 }}>
                {uploading2 ? "…" : "📷 Add photo"}
              </button>
            </>
          )}
        </div>
      )}
      <div style={{ flex: 1, padding: "14px 16px 16px", display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#2A2723", marginBottom: 8, letterSpacing: "-0.015em", lineHeight: 1.25 }}>{item.name}</div>
        <p style={{ fontSize: 13, lineHeight: 1.6, color: "#5C564D", margin: 0 }}>{item.desc}</p>
      </div>
      {staff && (
        <button onClick={(e) => { e.stopPropagation(); onEditClick(); }} style={{ position: "absolute", bottom: 10, right: 10, background: "rgba(244,239,230,.9)", border: "1px solid #D8CDB8", borderRadius: 6, padding: "3px 8px", fontSize: 11, color: "#8C8475", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.4 }}>
          ✏ {locale === "es" ? "Editar" : "Edit"}
        </button>
      )}
    </div>
  );
}

// ── Section text editor ───────────────────────────────────────────────────────

function SectionEditor({ sectionId, communityId, defaultTitleEn, defaultTitleEs, defaultBodyEn, defaultBodyEs, onClose, onSaved }: {
  sectionId: string; communityId: string | null;
  defaultTitleEn: string; defaultTitleEs: string; defaultBodyEn: string; defaultBodyEs: string;
  onClose: () => void; onSaved: (ov: { title_en: string; title_es: string; body_en: string; body_es: string }) => void;
}) {
  const [titleEn, setTitleEn] = useState(defaultTitleEn);
  const [titleEs, setTitleEs] = useState(defaultTitleEs);
  const [bodyEn,  setBodyEn]  = useState(defaultBodyEn);
  const [bodyEs,  setBodyEs]  = useState(defaultBodyEs);
  const [saving,  setSaving]  = useState(false);
  const [errMsg,  setErrMsg]  = useState<string | null>(null);

  async function save() {
    setErrMsg(null);
    if (!communityId) { setErrMsg("Community not loaded yet — try again in a moment."); return; }
    setSaving(true);
    try {
      const { error } = await createClient().from("page_sections").upsert({
        community_id: communityId, section_id: sectionId,
        title_en: titleEn, title_es: titleEs, body_en: bodyEn, body_es: bodyEs,
        updated_at: new Date().toISOString(),
      }, { onConflict: "community_id,section_id" });
      if (error) { setErrMsg(error.message); setSaving(false); return; }
    } catch (e: unknown) {
      setErrMsg(e instanceof Error ? e.message : "Unknown error");
      setSaving(false);
      return;
    }
    setSaving(false);
    onSaved({ title_en: titleEn, title_es: titleEs, body_en: bodyEn, body_es: bodyEs });
  }

  const inp: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "8px 11px", border: "1px solid #D8CDB8", borderRadius: 7, background: "#fff", fontFamily: "inherit", fontSize: 14, color: "#2A2723", outline: "none" };
  const lbl: React.CSSProperties = { display: "block", fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", marginBottom: 4 };

  return (
    <div style={{ background: "#F0EAE0", border: "1px solid #D8CDB8", borderRadius: 12, padding: "18px 20px" }}>
      <div className="section-editor-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 20px" }}>
        <label style={{ display: "block", marginBottom: 12 }}><span style={lbl}>Subtitle (EN)</span><input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} style={inp} /></label>
        <label style={{ display: "block", marginBottom: 12 }}><span style={lbl}>Subtítulo (ES)</span><input value={titleEs} onChange={(e) => setTitleEs(e.target.value)} style={inp} /></label>
        <label style={{ display: "block", marginBottom: 12 }}><span style={lbl}>Body text (EN)</span><textarea value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} rows={4} style={{ ...inp, resize: "vertical" }} /></label>
        <label style={{ display: "block", marginBottom: 12 }}><span style={lbl}>Texto cuerpo (ES)</span><textarea value={bodyEs} onChange={(e) => setBodyEs(e.target.value)} rows={4} style={{ ...inp, resize: "vertical" }} /></label>
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button onClick={save} disabled={saving} style={{ background: "#BE5A38", color: "#fff", border: "none", borderRadius: 7, padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: saving ? 0.7 : 1 }}>
          {saving ? "Saving…" : "Save"}
        </button>
        <button onClick={onClose} style={{ background: "none", border: "1px solid #D8CDB8", borderRadius: 7, padding: "8px 14px", fontSize: 13, color: "#2A2723", cursor: "pointer", fontFamily: "inherit" }}>
          Cancel
        </button>
        {errMsg && <span style={{ fontSize: 12, color: "#BE3A18", fontFamily: "var(--font-mono)" }}>{errMsg}</span>}
      </div>
    </div>
  );
}
