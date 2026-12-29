"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLocale } from "@/context/LocaleContext";
import { createClient } from "@/lib/supabase/browser";
import { compressImage } from "@/lib/imageUpload";
import Logo from "@/components/Logo";
import FlagIcon from "@/components/FlagIcon";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import SideNav from "@/components/SideNav";
import { useStaffSession, StaffNavArea, StaffPanel } from "@/components/StaffZone";
import AdminPanel from "@/components/admin/AdminPanel";
import { type FlagCode } from "@/components/FlagIcon";
import { useIsMobile } from "@/lib/useIsMobile";

const ACCENT = "#BE5A38";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const storageUrl = (path: string) =>
  `${SUPABASE_URL}/storage/v1/object/public/gallery/${path}`;

interface SectionData {
  section_id: string;
  title_en:   string | null;
  title_es:   string | null;
  body_en:    string | null;
  body_es:    string | null;
  image_path: string | null;
}

const SECTIONS = [
  {
    id: "makers",
    meetHeading: "Meet the Makers",
    defaultEn: "We are a small team of travelers and technologists who believe that the best tourism is the kind that puts money directly in the hands of the communities who make it worth visiting. Meet the Tribe was built to remove every layer between you and your host — no booking fees, no agency markup, no middleman. Just a direct connection to the people and places that matter.",
    defaultEs: "Somos un pequeño equipo de viajeros y tecnólogos que creemos que el mejor turismo es el que pone el dinero directamente en manos de las comunidades que hacen que valga la pena visitarlas. Meet the Tribe fue creado para eliminar cada capa entre tú y tu anfitrión: sin tarifas de reserva, sin margen de agencia, sin intermediarios. Solo una conexión directa con las personas y los lugares que importan.",
  },
  {
    id: "mission",
    meetHeading: "Meet the Mission",
    defaultEn: "Most travel platforms take 20–30% of every booking. We take nothing. Every payment you make goes directly to the host family, the guide, or the community — in full, immediately. We exist because we believe travel should give back to the places it visits, not extract from them. Indigenous communities have been hosting visitors for generations. They deserve the full value of that relationship.",
    defaultEs: "La mayoría de las plataformas de viajes se quedan con entre el 20 y el 30% de cada reserva. Nosotros no tomamos nada. Cada pago que realizas va directamente a la familia anfitriona, el guía o la comunidad — íntegro, de inmediato. Existimos porque creemos que los viajes deben devolver a los lugares que visita, no extraer de ellos. Las comunidades indígenas han recibido visitantes durante generaciones. Merecen el valor completo de esa relación.",
  },
  {
    id: "process",
    meetHeading: "Meet the Process",
    defaultEn: "There is no agency here. You find a tour or stay that speaks to you, fill in the enquiry form, and your message goes straight to the guide or host family via WhatsApp or email. They reply directly. There may be some back and forth — that is the point. You are not clicking through a checkout flow. You are starting a conversation with a real person, in a real place, about a trip that will actually belong to them as much as it does to you. That is what makes this different.",
    defaultEs: "No hay agencia aquí. Encuentras un tour o alojamiento que te llama la atención, rellenas el formulario de consulta y tu mensaje llega directamente al guía o a la familia anfitriona por WhatsApp o correo electrónico. Ellos responden directamente. Puede haber algo de ida y vuelta: ese es el punto. No estás haciendo clic en un proceso de pago. Estás iniciando una conversación con una persona real, en un lugar real, sobre un viaje que les pertenecerá a ellos tanto como a ti.",
  },
];

interface NavPill {
  id: string;
  label: string;
  region: string;
  flag: FlagCode;
  gradient: string;
}

export default function AboutPage({ staff: _serverStaff }: { staff: { id: string; role: string } | null }) {
  const isMobile = useIsMobile();
  const { locale } = useLocale();
  const router = useRouter();
  const { staff, setStaff, adminOpen, setAdminOpen, signOut, checked } = useStaffSession();
  const [overrides,      setOverrides]      = useState<Record<string, SectionData>>({});
  const [navPills,       setNavPills]       = useState<NavPill[]>([]);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const sbRef = useRef(createClient());

  const navItems = SECTIONS.map((s) => ({
    id:    s.id,
    label: s.meetHeading.split(" ").pop() ?? s.meetHeading,
  }));

  useEffect(() => {
    async function load() {
      const sb = sbRef.current;
      const [sectionsRes, commRes] = await Promise.all([
        sb.from("static_sections").select("*").eq("page", "about"),
        sb.from("communities")
          .select("slug, name_en, country_en, flag_code, hero_gradient")
          .eq("visible", true)
          .order("display_order"),
      ]);
      if (sectionsRes.data) {
        const map: Record<string, SectionData> = {};
        (sectionsRes.data as SectionData[]).forEach((row) => { map[row.section_id] = row; });
        setOverrides(map);
      }
      if (commRes.data) {
        setNavPills(commRes.data.map((c) => ({
          id:       c.slug,
          label:    c.name_en,
          region:   c.country_en,
          flag:     c.flag_code as FlagCode,
          gradient: c.hero_gradient,
        })));
      }
    }
    load();
  }, []);

  function getDisplay(sectionId: string) {
    const ov  = overrides[sectionId];
    const sec = SECTIONS.find((s) => s.id === sectionId)!;
    return {
      title:   locale === "en" ? (ov?.title_en ?? null)         : (ov?.title_es ?? null),
      body:    locale === "en" ? (ov?.body_en  ?? sec.defaultEn) : (ov?.body_es  ?? sec.defaultEs),
      enTitle: ov?.title_en ?? "",
      esTitle: ov?.title_es ?? "",
      enBody:  ov?.body_en  ?? sec.defaultEn,
      esBody:  ov?.body_es  ?? sec.defaultEs,
    };
  }

  function setSectionImage(sectionId: string, path: string) {
    setOverrides((prev) => ({
      ...prev,
      [sectionId]: {
        section_id: sectionId,
        title_en:   prev[sectionId]?.title_en   ?? null,
        title_es:   prev[sectionId]?.title_es   ?? null,
        body_en:    prev[sectionId]?.body_en    ?? null,
        body_es:    prev[sectionId]?.body_es    ?? null,
        image_path: path,
      },
    }));
  }

  return (
    <div id="mtt-scroll" style={{ height: "100vh", overflowY: "auto", position: "relative", background: "#F4EFE6" }}>

      {/* ── Sticky nav ──────────────────────────────────────────────────────── */}
      <div style={{
        position: "sticky", top: 0, zIndex: 30,
        background: "rgba(244,239,230,.88)",
        backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
        borderBottom: "1px solid #E4DBC9",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: 16, padding: "4px clamp(16px,3vw,28px)", flexWrap: "wrap",
      }}>
        <button onClick={() => router.push("/")}
          style={{ display: "flex", alignItems: "center", gap: 11, cursor: "pointer", flexShrink: 0, background: "none", border: "none", padding: 0, fontFamily: "inherit" }}>
          <Logo style={{ fontSize: 16, color: "#2A2723", fontWeight: 500 }} />
        </button>

        <div className="nav-pills-row" style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {navPills.map((pill) => (
            <Link key={pill.id} href={`/${pill.id}`} style={{
              position: "relative", width: 130, height: 44,
              borderRadius: 10, overflow: "hidden", display: "block", flexShrink: 0,
              textDecoration: "none",
              transition: "opacity .2s, transform .2s, box-shadow .2s",
              opacity: 0.55,
              transform: "scale(1)",
              boxShadow: "0 2px 6px rgba(0,0,0,.15)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.opacity = "0.82";
              (e.currentTarget as HTMLAnchorElement).style.transform = "scale(1.03)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLAnchorElement).style.opacity = "0.55";
              (e.currentTarget as HTMLAnchorElement).style.transform = "scale(1)";
            }}
            >
              <div style={{ position: "absolute", inset: 0, background: pill.gradient }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg,rgba(0,0,0,.06),rgba(0,0,0,.5))" }} />
              <div style={{ position: "absolute", inset: 0, padding: "6px 9px", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 2 }}>
                  <span style={{ width: 14, height: 9, borderRadius: 2, overflow: "hidden", display: "block", boxShadow: "0 0 0 1px rgba(255,255,255,.25)", flexShrink: 0 }}>
                    <FlagIcon code={pill.flag} style={{ width: "100%", height: "100%", display: "block" }} />
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 8, letterSpacing: ".12em", textTransform: "uppercase", color: "rgba(244,239,230,.7)" }}>
                    {pill.region}
                  </span>
                </div>
                <span style={{ color: "#F4EFE6", fontSize: 13, fontWeight: 800, letterSpacing: "-0.025em", lineHeight: 1 }}>{pill.label}</span>
              </div>
            </Link>
          ))}
        </div>

        <div style={{ display: "flex", gap: 9, alignItems: "center", flexShrink: 0, flexWrap: "wrap" }}>
          <LanguageSwitcher dark />
          <StaffNavArea staff={staff} checked={checked} adminOpen={adminOpen}
            onToggleAdmin={() => setAdminOpen((p) => !p)} onLogin={setStaff} onSignOut={signOut} />
        </div>
      </div>

      {adminOpen && staff?.role === "admin" ? (
        <AdminPanel staff={staff} />
      ) : (<>

        {staff && <StaffPanel staff={staff} pageSlug="about" />}

        {/* ── Aside + Main ────────────────────────────────────────────────── */}
        <div style={{ display: "flex", alignItems: "flex-start", maxWidth: 1480, margin: "0 auto" }}>
          {!isMobile && <SideNav items={navItems} accentColor={ACCENT} />}

          <main style={{ flex: 1, minWidth: 0, paddingRight: "clamp(16px,3vw,32px)", paddingBottom: 60, position: "relative", zIndex: 1 }}>
            {SECTIONS.map((s) => {
              const { title, body, enTitle, esTitle, enBody, esBody } = getDisplay(s.id);
              const words     = s.meetHeading.trim().split(" ");
              const prefix    = words[0];
              const subject   = words.length > 1 ? words[words.length - 1] : "";
              const connector = words.length > 2 ? words.slice(1, -1).join(" ") : (words[1] ?? "");
              const imgPath   = overrides[s.id]?.image_path ?? null;
              const imgSrc    = imgPath ? storageUrl(imgPath) : null;
              const showPhoto = !!(imgSrc || staff);

              return (
                <section key={s.id} id={s.id} style={{ borderBottom: "1px solid #E4DBC9" }}>

                  {/* ── Top: heading + text card on left, photo on right ── */}
                  <div className="section-top" style={{ position: "relative", minHeight: showPhoto ? 300 : "auto", padding: `48px clamp(20px,3vw,48px) 48px` }}>

                    {/* Right photo panel — absolute on desktop, stacked on mobile */}
                    {showPhoto && imgSrc && (
                      <div className="section-photo-panel" style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "50%", overflow: "hidden", zIndex: 0 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imgSrc} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        <div className="photo-fade" style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, #F4EFE6 0%, rgba(244,239,230,.5) 28%, rgba(244,239,230,0) 55%)" }} />
                        {staff && (
                          <AboutImageUploader
                            sectionId={s.id}
                            currentPath={imgPath}
                            onUploaded={(path) => setSectionImage(s.id, path)}
                          />
                        )}
                      </div>
                    )}
                    {showPhoto && !imgSrc && staff && (
                      <div className="section-photo-panel" style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "50%", overflow: "hidden", zIndex: 0 }}>
                        <div style={{ width: "100%", height: "100%", background: "repeating-linear-gradient(135deg,#E8DFD0 0 14px,#EEE6DA 14px 28px)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "#B0A898", letterSpacing: ".1em" }}>section photo</span>
                        </div>
                        <AboutImageUploader sectionId={s.id} currentPath={imgPath} onUploaded={(path) => setSectionImage(s.id, path)} />
                      </div>
                    )}

                    {/* Left content: max-width 62% so card bleeds into photo */}
                    <div className="section-left-content" style={{ position: "relative", zIndex: 1, maxWidth: showPhoto ? "62%" : "72ch", minWidth: 0 }}>

                      {/* Heading — 50% bigger than before */}
                      <div style={{ marginBottom: 22 }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.06em", letterSpacing: "-0.025em", lineHeight: 1, fontSize: "clamp(20px,2vw,28px)", fontWeight: 600, color: "#2A2723" }}>
                          <span>{prefix}</span>
                          {connector && (
                            <span style={{ fontFamily: "var(--font-caveat), cursive", fontWeight: 400, fontSize: "0.82em", color: ACCENT, position: "relative", top: 3, left: 4 }}>
                              {connector}
                            </span>
                          )}
                        </div>
                        <div style={{ color: "#2A2723", fontWeight: 800, fontSize: "clamp(44px,6vw,84px)", lineHeight: 0.88, letterSpacing: "-0.04em", display: "block" }}>
                          {subject || prefix}
                        </div>
                      </div>

                      {/* Text card — frosted so it reads over the photo */}
                      {editingSection === s.id ? (
                        <AboutSectionEditor
                          sectionId={s.id}
                          defaultTitleEn={enTitle}
                          defaultTitleEs={esTitle}
                          defaultBodyEn={enBody}
                          defaultBodyEs={esBody}
                          onClose={() => setEditingSection(null)}
                          onSaved={(ov) => {
                            setOverrides((prev) => ({
                              ...prev,
                              [s.id]: { section_id: s.id, image_path: prev[s.id]?.image_path ?? null, ...ov },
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
                </section>
              );
            })}

            {/* ── Contact section ─────────────────────────────────────── */}
            <section id="contact" style={{ borderBottom: "1px solid #E4DBC9" }}>
              <div style={{ padding: `48px clamp(20px,3vw,48px) 48px` }}>
                <div style={{ maxWidth: "72ch", minWidth: 240 }}>
                  <div style={{ marginBottom: 22 }}>
                    <div style={{ letterSpacing: "-0.025em", lineHeight: 1, fontSize: "clamp(20px,2vw,28px)", fontWeight: 600, color: "#2A2723" }}>
                      Let&apos;s
                    </div>
                    <div style={{ color: "#2A2723", fontWeight: 800, fontSize: "clamp(44px,6vw,84px)", lineHeight: 0.88, letterSpacing: "-0.04em", display: "block" }}>
                      Connect
                    </div>
                  </div>
                  <ContactForm locale={locale} />
                </div>
              </div>
            </section>
          </main>
        </div>
      </>)}
    </div>
  );
}

// ── Section image uploader ────────────────────────────────────────────────────

function AboutImageUploader({ sectionId, currentPath, onUploaded }: {
  sectionId:   string;
  currentPath: string | null;
  onUploaded:  (path: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    if (file.size > 25 * 1024 * 1024) { alert("File too large — maximum 25 MB."); return; }
    setUploading(true);
    const sb = createClient();
    let full: Blob, ext: string;
    try { ({ full, ext } = await compressImage(file)); }
    catch (e) { alert(e instanceof Error ? e.message : String(e)); setUploading(false); return; }
    const path = `sections/about/${sectionId}/${crypto.randomUUID()}.${ext}`;
    const { error: storErr } = await sb.storage.from("gallery").upload(path, full);
    if (storErr) { alert("Upload failed: " + storErr.message); setUploading(false); return; }
    await sb.from("static_sections").upsert({
      page: "about", section_id: sectionId,
      image_path: path, updated_at: new Date().toISOString(),
    }, { onConflict: "page,section_id" });
    onUploaded(path);
    setUploading(false);
  }

  return (
    <>
      <input
        ref={fileRef} type="file" accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        style={{
          position: "absolute", top: 10, right: 10, zIndex: 2,
          background: "rgba(244,239,230,.88)", backdropFilter: "blur(6px)",
          border: "1px solid rgba(228,219,201,.8)", borderRadius: 8,
          padding: "6px 12px", fontSize: 11.5, color: "#5C564D",
          cursor: uploading ? "not-allowed" : "pointer", fontFamily: "inherit",
          display: "flex", alignItems: "center", gap: 5,
          opacity: uploading ? 0.7 : 1, lineHeight: 1.3,
        }}
      >
        📷 {uploading ? "Uploading…" : currentPath ? "Change photo" : "Add photo"}
      </button>
    </>
  );
}

// ── Section text editor ───────────────────────────────────────────────────────

function AboutSectionEditor({
  sectionId,
  defaultTitleEn, defaultTitleEs, defaultBodyEn, defaultBodyEs,
  onClose, onSaved,
}: {
  sectionId:      string;
  defaultTitleEn: string; defaultTitleEs: string;
  defaultBodyEn:  string; defaultBodyEs:  string;
  onClose:  () => void;
  onSaved:  (ov: { title_en: string; title_es: string; body_en: string; body_es: string }) => void;
}) {
  const [titleEn, setTitleEn] = useState(defaultTitleEn);
  const [titleEs, setTitleEs] = useState(defaultTitleEs);
  const [bodyEn,  setBodyEn]  = useState(defaultBodyEn);
  const [bodyEs,  setBodyEs]  = useState(defaultBodyEs);
  const [saving,  setSaving]  = useState(false);

  async function save() {
    setSaving(true);
    const sb = createClient();
    await sb.from("static_sections").upsert({
      page: "about", section_id: sectionId,
      title_en: titleEn, title_es: titleEs,
      body_en:  bodyEn,  body_es:  bodyEs,
      updated_at: new Date().toISOString(),
    }, { onConflict: "page,section_id" });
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
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={save} disabled={saving} style={{ background: ACCENT, color: "#fff", border: "none", borderRadius: 7, padding: "8px 18px", fontSize: 13, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: saving ? 0.7 : 1 }}>
          {saving ? "Saving…" : "Save"}
        </button>
        <button onClick={onClose} style={{ background: "none", border: "1px solid #D8CDB8", borderRadius: 7, padding: "8px 14px", fontSize: 13, color: "#2A2723", cursor: "pointer", fontFamily: "inherit" }}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Contact form ──────────────────────────────────────────────────────────────

function ContactForm({ locale }: { locale: string }) {
  const [name,    setName]    = useState("");
  const [email,   setEmail]   = useState("");
  const [subject, setSubject] = useState("technical");
  const [message, setMessage] = useState("");
  const [status,  setStatus]  = useState<"idle" | "sending" | "sent" | "error">("idle");

  const es = locale === "es";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setStatus("sending");
    const sb = createClient();
    const { error } = await sb.from("contact_inquiries").insert({
      name: name.trim(),
      email: email.trim(),
      subject,
      message: message.trim(),
    });
    setStatus(error ? "error" : "sent");
  }

  const inp: React.CSSProperties = {
    width: "100%", boxSizing: "border-box", padding: "10px 13px",
    border: "1px solid rgba(228,219,201,.8)", borderRadius: 8,
    background: "rgba(255,255,255,.7)", fontFamily: "inherit",
    fontSize: 14, color: "#2A2723", outline: "none",
  };
  const lbl: React.CSSProperties = {
    display: "block", fontSize: 10, fontFamily: "var(--font-mono)",
    letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", marginBottom: 5,
  };

  if (status === "sent") {
    return (
      <div style={{ background: "rgba(244,239,230,.92)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", borderRadius: 14, padding: "28px 28px", border: "1px solid rgba(228,219,201,.65)" }}>
        <p style={{ fontSize: 16, fontWeight: 700, color: "#2A2723", margin: "0 0 8px" }}>
          {es ? "¡Mensaje enviado!" : "Message sent!"}
        </p>
        <p style={{ fontSize: 14, lineHeight: 1.65, color: "#5C564D", margin: 0 }}>
          {es
            ? "Gracias por ponerte en contacto. Nos pondremos en contacto pronto."
            : "Thanks for getting in touch. We'll get back to you soon."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ background: "rgba(244,239,230,.92)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", borderRadius: 14, padding: "22px 24px", border: "1px solid rgba(228,219,201,.65)", display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="contact-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <label style={{ display: "block" }}>
          <span style={lbl}>{es ? "Nombre" : "Name"}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required style={inp} placeholder={es ? "Tu nombre" : "Your name"} />
        </label>
        <label style={{ display: "block" }}>
          <span style={lbl}>{es ? "Correo" : "Email"}</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={inp} placeholder="you@example.com" />
        </label>
      </div>
      <label style={{ display: "block" }}>
        <span style={lbl}>{es ? "Asunto" : "Subject"}</span>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} style={{ ...inp, cursor: "pointer" }}>
          <option value="technical">{es ? "Pregunta técnica" : "Technical question"}</option>
          <option value="host">{es ? "Quiero alojar con vosotros" : "I want to host with you"}</option>
          <option value="other">{es ? "Otro" : "Other"}</option>
        </select>
      </label>
      <label style={{ display: "block" }}>
        <span style={lbl}>{es ? "Mensaje" : "Message"}</span>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} required rows={5} style={{ ...inp, resize: "vertical" }} placeholder={es ? "Escribe aquí tu mensaje…" : "Write your message here…"} />
      </label>
      {status === "error" && (
        <p style={{ fontSize: 13, color: "#BE5A38", margin: 0 }}>
          {es ? "Algo salió mal. Por favor inténtalo de nuevo." : "Something went wrong. Please try again."}
        </p>
      )}
      <button
        type="submit"
        disabled={status === "sending"}
        style={{ alignSelf: "flex-start", background: ACCENT, color: "#fff", border: "none", borderRadius: 9, padding: "11px 24px", fontSize: 14, fontWeight: 600, cursor: status === "sending" ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: status === "sending" ? 0.7 : 1, letterSpacing: "-0.01em" }}
      >
        {status === "sending" ? (es ? "Enviando…" : "Sending…") : (es ? "Enviar mensaje" : "Send message")}
      </button>
    </form>
  );
}
