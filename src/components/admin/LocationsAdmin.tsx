"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/browser";
import type { StaffUser } from "@/components/StaffZone";
import type { CommunityRow } from "@/lib/communityTypes";
import GalleryManager from "./GalleryManager";
import TourManager from "./TourManager";

type EditTab = "identity" | "visual" | "media" | "content";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

export default function LocationsAdmin({ staff }: { staff: StaffUser }) {
  const [locations,    setLocations]    = useState<CommunityRow[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [saving,       setSaving]       = useState<string | null>(null);
  const [toggleErr,    setToggleErr]    = useState<string | null>(null);

  useEffect(() => {
    loadLocations();
  }, []);

  async function loadLocations() {
    setLoading(true);
    const { data } = await createClient().from("communities").select("*").order("display_order");
    setLocations((data as CommunityRow[]) ?? []);
    setLoading(false);
  }

  async function toggleVisible(loc: CommunityRow) {
    setToggleErr(null);
    setSaving(loc.slug);
    const { error } = await createClient().from("communities").update({ visible: !loc.visible }).eq("id", loc.id);
    if (error) {
      setToggleErr(`${loc.slug}: ${error.message}`);
      setSaving(null);
      return;
    }
    setLocations((prev) => prev.map((l) => l.id === loc.id ? { ...l, visible: !l.visible } : l));
    setSaving(null);
  }

  function handleSaved(updated: CommunityRow) {
    setLocations((prev) => prev.map((l) => l.id === updated.id ? updated : l));
  }

  if (loading) return <p style={{ color: "#8C8475", fontSize: 14 }}>Loading locations…</p>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: "clamp(20px,2.2vw,26px)", fontWeight: 700, letterSpacing: "-0.02em", margin: "0 0 4px", color: "#2A2723" }}>
          Locations
        </h2>
        <p style={{ fontSize: 14, color: "#8C8475", margin: 0 }}>
          Toggle visibility, edit content and upload media for each location. Hidden locations are not shown on the homepage or nav.
        </p>
        {toggleErr && (
          <p style={{ marginTop: 10, fontSize: 12, color: "#BE3A18", fontFamily: "var(--font-mono)" }}>
            Error: {toggleErr}
          </p>
        )}
      </div>

      {locations.map((loc) => (
        <div key={loc.id} style={{ borderBottom: "1px solid #E4DBC9" }}>
          {/* ── Location row ── */}
          <div style={{
            display: "flex", alignItems: "center", gap: 14,
            padding: "16px 0",
            cursor: "pointer",
          }}
            onClick={() => setExpandedSlug(expandedSlug === loc.slug ? null : loc.slug)}
          >
            {/* Color swatch */}
            <div style={{ width: 36, height: 36, borderRadius: 9, background: loc.hero_gradient, flexShrink: 0, boxShadow: "0 2px 8px rgba(0,0,0,.18)" }} />

            {/* Name + slug */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 15, color: "#2A2723", letterSpacing: "-0.01em" }}>
                {loc.tribe_name_en || loc.name_en || loc.slug}
                <span style={{ color: "#C8BFB0", fontWeight: 400, marginLeft: 6 }}>·</span>
                <span style={{ color: "#8C8475", fontWeight: 400, marginLeft: 6, fontSize: 13 }}>{loc.name_en}</span>
              </div>
              <div style={{ fontSize: 12, color: "#8C8475", fontFamily: "var(--font-mono)", letterSpacing: ".05em" }}>
                /{loc.slug}
                {loc.country_en && <span style={{ marginLeft: 8, color: "#C8BFB0" }}>· {loc.country_en}</span>}
              </div>
            </div>

            {/* Visibility toggle */}
            <div onClick={(e) => { e.stopPropagation(); toggleVisible(loc); }} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "4px 0" }}>
              <span style={{ fontSize: 12, color: loc.visible ? "#2F6B4A" : "#8C8475", fontFamily: "var(--font-mono)", letterSpacing: ".05em" }}>
                {saving === loc.slug ? "…" : loc.visible ? "Visible" : "Hidden"}
              </span>
              <div style={{
                width: 42, height: 24, borderRadius: 12,
                background: loc.visible ? loc.accent_color : "#C8BFB0",
                position: "relative", transition: "background .2s",
                flexShrink: 0,
              }}>
                <div style={{
                  position: "absolute", top: 3, left: loc.visible ? 21 : 3,
                  width: 18, height: 18, borderRadius: "50%", background: "#fff",
                  boxShadow: "0 1px 4px rgba(0,0,0,.18)", transition: "left .2s",
                }} />
              </div>
            </div>

            {/* Expand chevron */}
            <div style={{ fontSize: 12, color: "#8C8475", transform: expandedSlug === loc.slug ? "rotate(90deg)" : "none", transition: "transform .2s", flexShrink: 0 }}>▶</div>
          </div>

          {/* ── Expanded editor ── */}
          {expandedSlug === loc.slug && (
            <LocationEditor
              loc={loc}
              staff={staff}
              onSaved={handleSaved}
              onCollapse={() => setExpandedSlug(null)}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ── Single location editor ────────────────────────────────────────────────────

function LocationEditor({ loc, staff, onSaved, onCollapse }: {
  loc: CommunityRow;
  staff: StaffUser;
  onSaved: (updated: CommunityRow) => void;
  onCollapse: () => void;
}) {
  const [tab, setTab] = useState<EditTab>("identity");
  const [draft, setDraft] = useState<CommunityRow>(loc);
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);

  useEffect(() => { setDraft(loc); }, [loc.id]); // eslint-disable-line

  function set<K extends keyof CommunityRow>(key: K, val: CommunityRow[K]) {
    setDraft((prev) => ({ ...prev, [key]: val }));
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    const { data, error } = await createClient()
      .from("communities")
      .update({
        display_order:  draft.display_order,
        full_featured:  draft.full_featured,
        name_en:        draft.name_en,
        name_es:        draft.name_es,
        tribe_name_en:  draft.tribe_name_en,
        tribe_name_es:  draft.tribe_name_es,
        country_en:     draft.country_en,
        country_es:     draft.country_es,
        tagline_en:     draft.tagline_en,
        tagline_es:     draft.tagline_es,
        ecosystem_en:   draft.ecosystem_en,
        ecosystem_es:   draft.ecosystem_es,
        tag_en:         draft.tag_en,
        tag_es:         draft.tag_es,
        activities_en:  draft.activities_en,
        activities_es:  draft.activities_es,
        lat:            draft.lat,
        lon:            draft.lon,
        flag_code:      draft.flag_code,
        accent_color:   draft.accent_color,
        tribe_color:    draft.tribe_color,
        hero_gradient:  draft.hero_gradient,
        hero_overlay:   draft.hero_overlay,
        card_bg:        draft.card_bg,
        scene_gradient: draft.scene_gradient,
        scene_mask:     draft.scene_mask,
      })
      .eq("id", loc.id)
      .select("*")
      .single();
    setSaving(false);
    if (!error && data) { onSaved(data as CommunityRow); setSaved(true); }
  }

  const TABS: { key: EditTab; label: string }[] = [
    { key: "identity", label: "Identity" },
    { key: "visual",   label: "Visual" },
    { key: "media",    label: "Media" },
    { key: "content",  label: "Gallery & Tours" },
  ];

  const inp: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "8px 10px", border: "1px solid #D8CDB8", borderRadius: 7, background: "#fff", fontFamily: "inherit", fontSize: 13, color: "#2A2723", outline: "none" };
  const ta:  React.CSSProperties = { ...inp, resize: "vertical" };
  const lbl: React.CSSProperties = { display: "block", fontSize: 9, fontFamily: "var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", marginBottom: 3 };
  const row: React.CSSProperties = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px", marginBottom: 12 };

  return (
    <div style={{ background: "#F0EAE0", borderRadius: 14, padding: "20px 22px 22px", marginBottom: 14 }}>

      {/* Sub-tabs */}
      <div style={{ display: "flex", gap: 0, marginBottom: 20, borderBottom: "1px solid #D8CDB8" }}>
        {TABS.map(({ key, label }) => (
          <button key={key} onClick={() => setTab(key)} style={{
            background: "none", border: "none",
            borderBottom: tab === key ? "2px solid #BE5A38" : "2px solid transparent",
            color: tab === key ? "#BE5A38" : "#5C564D",
            padding: "9px 14px 8px",
            fontSize: 13, fontWeight: tab === key ? 600 : 400,
            cursor: "pointer", fontFamily: "inherit",
          }}>
            {label}
          </button>
        ))}
      </div>

      {/* ── Identity tab ── */}
      {tab === "identity" && (
        <div>
          <div style={row}>
            <label><span style={lbl}>Tribe name (EN)</span><input value={draft.tribe_name_en} onChange={(e) => set("tribe_name_en", e.target.value)} style={inp} /></label>
            <label><span style={lbl}>Nombre de la tribu (ES)</span><input value={draft.tribe_name_es} onChange={(e) => set("tribe_name_es", e.target.value)} style={inp} /></label>
          </div>
          <div style={row}>
            <label><span style={lbl}>Location display name (EN)</span><input value={draft.name_en} onChange={(e) => set("name_en", e.target.value)} style={inp} /></label>
            <label><span style={lbl}>Nombre de ubicación (ES)</span><input value={draft.name_es} onChange={(e) => set("name_es", e.target.value)} style={inp} /></label>
          </div>
          <div style={row}>
            <label><span style={lbl}>Country (EN)</span><input value={draft.country_en} onChange={(e) => set("country_en", e.target.value)} style={inp} /></label>
            <label><span style={lbl}>País (ES)</span><input value={draft.country_es} onChange={(e) => set("country_es", e.target.value)} style={inp} /></label>
          </div>
          <div style={row}>
            <label><span style={lbl}>Ecosystem / badge label (EN)</span><input value={draft.ecosystem_en} onChange={(e) => set("ecosystem_en", e.target.value)} style={inp} /></label>
            <label><span style={lbl}>Ecosistema / etiqueta (ES)</span><input value={draft.ecosystem_es} onChange={(e) => set("ecosystem_es", e.target.value)} style={inp} /></label>
          </div>
          <div style={row}>
            <label><span style={lbl}>Status tag (EN)</span><input value={draft.tag_en} onChange={(e) => set("tag_en", e.target.value)} style={inp} placeholder="Ready, Coming soon…" /></label>
            <label><span style={lbl}>Etiqueta de estado (ES)</span><input value={draft.tag_es} onChange={(e) => set("tag_es", e.target.value)} style={inp} /></label>
          </div>
          <div style={row}>
            <label><span style={lbl}>Tagline (EN)</span><textarea value={draft.tagline_en} onChange={(e) => set("tagline_en", e.target.value)} rows={2} style={ta} /></label>
            <label><span style={lbl}>Descripción corta (ES)</span><textarea value={draft.tagline_es} onChange={(e) => set("tagline_es", e.target.value)} rows={2} style={ta} /></label>
          </div>
          <div style={row}>
            <label>
              <span style={lbl}>Activities (EN) — one per line</span>
              <textarea
                value={(draft.activities_en ?? []).join("\n")}
                onChange={(e) => set("activities_en", e.target.value.split("\n").filter(Boolean))}
                rows={5} style={ta}
              />
            </label>
            <label>
              <span style={lbl}>Actividades (ES) — una por línea</span>
              <textarea
                value={(draft.activities_es ?? []).join("\n")}
                onChange={(e) => set("activities_es", e.target.value.split("\n").filter(Boolean))}
                rows={5} style={ta}
              />
            </label>
          </div>
          <div style={row}>
            <label><span style={lbl}>Latitude</span><input type="number" step="0.001" value={draft.lat} onChange={(e) => set("lat", parseFloat(e.target.value) || 0)} style={inp} /></label>
            <label><span style={lbl}>Longitude</span><input type="number" step="0.001" value={draft.lon} onChange={(e) => set("lon", parseFloat(e.target.value) || 0)} style={inp} /></label>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px 16px", marginBottom: 12 }}>
            <label><span style={lbl}>Flag code (ISO 2)</span><input value={draft.flag_code} onChange={(e) => set("flag_code", e.target.value)} style={inp} placeholder="co, ke, un…" /></label>
            <label><span style={lbl}>Display order</span><input type="number" value={draft.display_order} onChange={(e) => set("display_order", parseInt(e.target.value) || 99)} style={inp} /></label>
            <div style={{ display: "flex", alignItems: "center", gap: 10, paddingTop: 18 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 7, cursor: "pointer" }}>
                <input type="checkbox" checked={draft.full_featured} onChange={(e) => set("full_featured", e.target.checked)} style={{ width: 15, height: 15, accentColor: "#BE5A38" }} />
                <span style={{ fontSize: 13, color: "#2A2723" }}>Full featured</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ── Visual tab ── */}
      {tab === "visual" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px", marginBottom: 12 }}>
            <label>
              <span style={lbl}>Accent color</span>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="color" value={draft.accent_color} onChange={(e) => set("accent_color", e.target.value)} style={{ width: 44, height: 38, border: "1px solid #D8CDB8", borderRadius: 7, padding: 3, cursor: "pointer" }} />
                <input value={draft.accent_color} onChange={(e) => set("accent_color", e.target.value)} style={{ ...inp, flex: 1 }} placeholder="#56BE8C" />
              </div>
            </label>
            <label>
              <span style={lbl}>Tribe color (card name text)</span>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="color" value={draft.tribe_color} onChange={(e) => set("tribe_color", e.target.value)} style={{ width: 44, height: 38, border: "1px solid #D8CDB8", borderRadius: 7, padding: 3, cursor: "pointer" }} />
                <input value={draft.tribe_color} onChange={(e) => set("tribe_color", e.target.value)} style={{ ...inp, flex: 1 }} placeholder="#86D4A8" />
              </div>
            </label>
          </div>
          <label style={{ display: "block", marginBottom: 12 }}>
            <span style={lbl}>Hero gradient (CSS background)</span>
            <input value={draft.hero_gradient} onChange={(e) => set("hero_gradient", e.target.value)} style={inp} />
            <div style={{ marginTop: 4, height: 24, borderRadius: 6, background: draft.hero_gradient }} />
          </label>
          <label style={{ display: "block", marginBottom: 12 }}>
            <span style={lbl}>Hero overlay (gradient over photo/gradient)</span>
            <input value={draft.hero_overlay} onChange={(e) => set("hero_overlay", e.target.value)} style={inp} />
          </label>
          <label style={{ display: "block", marginBottom: 12 }}>
            <span style={lbl}>Card background gradient (homepage card)</span>
            <input value={draft.card_bg} onChange={(e) => set("card_bg", e.target.value)} style={inp} />
            <div style={{ marginTop: 4, height: 24, borderRadius: 6, background: draft.card_bg }} />
          </label>
          <label style={{ display: "block", marginBottom: 12 }}>
            <span style={lbl}>Scene gradient (hover scene on homepage)</span>
            <input value={draft.scene_gradient} onChange={(e) => set("scene_gradient", e.target.value)} style={inp} />
            <div style={{ marginTop: 4, height: 24, borderRadius: 6, background: draft.scene_gradient }} />
          </label>
          <label style={{ display: "block", marginBottom: 12 }}>
            <span style={lbl}>Scene mask (radial vignette over scene)</span>
            <input value={draft.scene_mask} onChange={(e) => set("scene_mask", e.target.value)} style={inp} />
          </label>

          {/* Live preview */}
          <div style={{ marginTop: 16, padding: 14, background: "#fff", borderRadius: 10, border: "1px solid #E4DBC9" }}>
            <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", marginBottom: 10 }}>
              Card preview
            </div>
            <div style={{ borderRadius: 12, padding: "14px 16px 14px 18px", background: draft.card_bg, border: `1.5px solid ${draft.accent_color}33`, position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: draft.accent_color, borderRadius: "12px 0 0 12px" }} />
              <div style={{ color: draft.tribe_color, fontWeight: 800, fontSize: 28, letterSpacing: "-0.03em" }}>{draft.tribe_name_en || "Tribe"}</div>
              <div style={{ color: "rgba(244,239,230,.5)", fontSize: 13, marginTop: 2 }}>{draft.country_en || "Country"}</div>
            </div>
          </div>
        </div>
      )}

      {/* ── Media tab ── */}
      {tab === "media" && (
        <MediaTab loc={loc} draft={draft} onVideoUpdated={(path) => set("video_path", path)} onPosterUpdated={(path) => set("poster_path", path)} />
      )}

      {/* ── Content tab ── */}
      {tab === "content" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
          <section>
            <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: ".14em", textTransform: "uppercase", color: "#8C8475", marginBottom: 14 }}>
              {loc.name_en || loc.slug} — Photos
            </div>
            <GalleryManager pageSlug={loc.slug} userId={staff.id} />
          </section>
          <div style={{ height: 1, background: "#D8CDB8" }} />
          <section>
            <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: ".14em", textTransform: "uppercase", color: "#8C8475", marginBottom: 14 }}>
              {loc.name_en || loc.slug} — Tours & experiences
            </div>
            <TourManager pageSlug={loc.slug} userId={staff.id} />
          </section>
        </div>
      )}

      {/* Save footer (identity + visual + media tabs) */}
      {tab !== "content" && (
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 16, paddingTop: 16, borderTop: "1px solid #D8CDB8" }}>
          <button onClick={save} disabled={saving} style={{ background: "#BE5A38", color: "#fff", border: "none", borderRadius: 8, padding: "9px 20px", fontSize: 13, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: saving ? 0.7 : 1 }}>
            {saving ? "Saving…" : "Save changes"}
          </button>
          {saved && <span style={{ fontSize: 12, color: "#2F6B4A", fontFamily: "var(--font-mono)" }}>✓ Saved</span>}
          <button onClick={onCollapse} style={{ marginLeft: "auto", background: "none", border: "1px solid #D8CDB8", borderRadius: 8, padding: "9px 14px", fontSize: 13, color: "#5C564D", cursor: "pointer", fontFamily: "inherit" }}>
            Collapse
          </button>
        </div>
      )}
    </div>
  );
}

// ── Media upload tab ──────────────────────────────────────────────────────────

function MediaTab({ loc, draft, onVideoUpdated, onPosterUpdated }: {
  loc: CommunityRow;
  draft: CommunityRow;
  onVideoUpdated:  (path: string | null) => void;
  onPosterUpdated: (path: string | null) => void;
}) {
  const videoRef  = useRef<HTMLInputElement>(null);
  const posterRef = useRef<HTMLInputElement>(null);
  const [uploadingVideo,  setUploadingVideo]  = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);

  const videoSrc  = resolvePreview(draft.video_path);
  const posterSrc = resolvePreview(draft.poster_path);

  function resolvePreview(path: string | null): string | null {
    if (!path) return null;
    if (path.startsWith("/") || path.startsWith("http")) return path;
    return `${SUPABASE_URL}/storage/v1/object/public/gallery/${path}`;
  }

  async function uploadVideo(file: File) {
    setUploadingVideo(true);
    const sb  = createClient();
    const ext  = file.name.split(".").pop();
    const path = `community-media/${loc.slug}/hero-video.${ext}`;
    const { error } = await sb.storage.from("gallery").upload(path, file, { upsert: true });
    if (error) { alert("Upload failed: " + error.message); setUploadingVideo(false); return; }
    await sb.from("communities").update({ video_path: path }).eq("id", loc.id);
    onVideoUpdated(path);
    setUploadingVideo(false);
  }

  async function uploadPoster(file: File) {
    setUploadingPoster(true);
    const sb  = createClient();
    const ext  = file.name.split(".").pop();
    const path = `community-media/${loc.slug}/hero-poster.${ext}`;
    const { error } = await sb.storage.from("gallery").upload(path, file, { upsert: true });
    if (error) { alert("Upload failed: " + error.message); setUploadingPoster(false); return; }
    await sb.from("communities").update({ poster_path: path }).eq("id", loc.id);
    onPosterUpdated(path);
    setUploadingPoster(false);
  }

  async function clearVideo() {
    await createClient().from("communities").update({ video_path: null }).eq("id", loc.id);
    onVideoUpdated(null);
  }

  async function clearPoster() {
    await createClient().from("communities").update({ poster_path: null }).eq("id", loc.id);
    onPosterUpdated(null);
  }

  const btnStyle: React.CSSProperties = {
    background: "#F4EFE6", border: "1px solid #D8CDB8", borderRadius: 8,
    padding: "8px 14px", fontSize: 12.5, color: "#2A2723",
    cursor: "pointer", fontFamily: "inherit", lineHeight: 1.3,
    display: "inline-flex", alignItems: "center", gap: 6,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Hero background video */}
      <div style={{ background: "#fff", border: "1px solid #E4DBC9", borderRadius: 12, padding: "18px 20px" }}>
        <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", marginBottom: 10 }}>
          Homepage background video
        </div>
        <p style={{ fontSize: 13, color: "#5C564D", margin: "0 0 14px", lineHeight: 1.5 }}>
          Shown when a visitor hovers over this location card. WebM or MP4, max 50 MB. Displayed on desktop only.
        </p>
        {videoSrc && (
          <div style={{ marginBottom: 12, position: "relative" }}>
            <video src={videoSrc} muted loop playsInline controls style={{ width: "100%", maxHeight: 200, borderRadius: 8, background: "#0a1e14" }} />
            <div style={{ fontSize: 11, color: "#8C8475", fontFamily: "var(--font-mono)", marginTop: 4 }}>{draft.video_path}</div>
          </div>
        )}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input ref={videoRef} type="file" accept="video/webm,video/mp4,video/*" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadVideo(f); }} />
          <button onClick={() => videoRef.current?.click()} disabled={uploadingVideo} style={{ ...btnStyle, opacity: uploadingVideo ? 0.7 : 1 }}>
            🎬 {uploadingVideo ? "Uploading…" : videoSrc ? "Replace video" : "Upload video"}
          </button>
          {videoSrc && (
            <button onClick={clearVideo} style={{ ...btnStyle, color: "#BE5A38", borderColor: "#f0c4b4" }}>
              Remove video
            </button>
          )}
        </div>
      </div>

      {/* Hero poster / mobile image */}
      <div style={{ background: "#fff", border: "1px solid #E4DBC9", borderRadius: 12, padding: "18px 20px" }}>
        <div style={{ fontSize: 10, fontFamily: "var(--font-mono)", letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", marginBottom: 10 }}>
          Poster / mobile background image
        </div>
        <p style={{ fontSize: 13, color: "#5C564D", margin: "0 0 14px", lineHeight: 1.5 }}>
          Used as the video poster frame, and as the mobile homepage background for this location. JPEG or WebP, max 5 MB.
        </p>
        {posterSrc && (
          <div style={{ marginBottom: 12 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={posterSrc} alt="" style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 8 }} />
            <div style={{ fontSize: 11, color: "#8C8475", fontFamily: "var(--font-mono)", marginTop: 4 }}>{draft.poster_path}</div>
          </div>
        )}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input ref={posterRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPoster(f); }} />
          <button onClick={() => posterRef.current?.click()} disabled={uploadingPoster} style={{ ...btnStyle, opacity: uploadingPoster ? 0.7 : 1 }}>
            📷 {uploadingPoster ? "Uploading…" : posterSrc ? "Replace poster" : "Upload poster"}
          </button>
          {posterSrc && (
            <button onClick={clearPoster} style={{ ...btnStyle, color: "#BE5A38", borderColor: "#f0c4b4" }}>
              Remove poster
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
