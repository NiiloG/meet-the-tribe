"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/browser";
import { compressImage, thumbPathFor, isImageFile } from "@/lib/imageUpload";
import type { SupabaseClient } from "@supabase/supabase-js";

interface Tour {
  id: string;
  slug: string;
  title_en: string | null;
  title_es: string | null;
  description_en: string | null;
  description_es: string | null;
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
  active: boolean;
  display_order: number;
}

interface Profile {
  contact_whatsapp: string | null;
  contact_email: string | null;
}

interface Props {
  pageSlug: string;
  userId: string;
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

function imageUrl(path: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/gallery/${path}`;
}

const emptyTour: Omit<Tour, "id" | "active" | "display_order"> = {
  slug: "",
  title_en: "", title_es: "",
  description_en: "", description_es: "",
  duration_hours: null, max_guests: null, price_usd: null,
  contact_whatsapp: "", contact_email: "",
  image_path: null,
  included_en: "", included_es: "",
  packables_en: "", packables_es: "",
};

export default function TourManager({ pageSlug, userId }: Props) {
  const [tours, setTours] = useState<Tour[]>([]);
  const [communityId, setCommunityId] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [editing, setEditing] = useState<Partial<Tour> | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [moving, setMoving] = useState(false);
  const clientRef = useRef<SupabaseClient | null>(null);

  function getClient() {
    if (!clientRef.current) clientRef.current = createClient();
    return clientRef.current;
  }

  useEffect(() => { loadData(); }, [pageSlug]); // eslint-disable-line

  async function loadData() {
    const sb = getClient();
    const [commRes, profileRes] = await Promise.all([
      sb.from("communities").select("id").eq("slug", pageSlug).single(),
      sb.from("profiles").select("contact_whatsapp, contact_email").eq("id", userId).single(),
    ]);

    if (commRes.data) {
      setCommunityId(commRes.data.id);
      const { data } = await sb
        .from("tours")
        .select("id, slug, title_en, title_es, description_en, description_es, duration_hours, max_guests, price_usd, contact_whatsapp, contact_email, image_path, included_en, included_es, packables_en, packables_es, active, display_order")
        .eq("community_id", commRes.data.id)
        .order("display_order")
        .order("created_at");
      if (data) setTours(data);
    }
    if (profileRes.data) setProfile(profileRes.data);
  }

  function startCreate() {
    setEditing({
      ...emptyTour,
      contact_whatsapp: profile?.contact_whatsapp ?? "",
      contact_email: profile?.contact_email ?? "",
      active: true,
    });
    setSaveError("");
  }

  function startEdit(tour: Tour) {
    setEditing({ ...tour });
    setSaveError("");
  }

  async function handleSave() {
    if (!editing || !communityId) return;
    setSaving(true);
    setSaveError("");
    const sb = getClient();

    const payload = {
      community_id:    communityId,
      slug:            editing.slug || `${pageSlug}-${Date.now()}`,
      title:           editing.title_en || editing.title_es || "",
      title_en:        editing.title_en || "",
      title_es:        editing.title_es || "",
      description:     editing.description_en || "",
      description_en:  editing.description_en || "",
      description_es:  editing.description_es || "",
      duration_hours:  editing.duration_hours ?? null,
      max_guests:      editing.max_guests ?? null,
      price_usd:       editing.price_usd ?? null,
      contact_whatsapp: editing.contact_whatsapp || "",
      contact_email:   editing.contact_email || "",
      image_path:      editing.image_path ?? null,
      included_en:     editing.included_en || "",
      included_es:     editing.included_es || "",
      packables_en:    editing.packables_en || "",
      packables_es:    editing.packables_es || "",
      guide_id:        userId,
      active:          editing.active ?? true,
    };

    let error;
    if (editing.id) {
      ({ error } = await sb.from("tours").update(payload).eq("id", editing.id));
    } else {
      // New tours land at the bottom of the list
      ({ error } = await sb.from("tours").insert({ ...payload, display_order: tours.length + 1 }));
    }

    if (error) {
      setSaveError("Save error: " + error.message);
      setSaving(false);
      return;
    }

    await loadData();
    setEditing(null);
    setSaving(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this tour?")) return;
    const sb = getClient();

    // Free the storage first — deleting only the row leaves the cover image and
    // every tour_photos file orphaned in the bucket forever.
    const tour = tours.find((t) => t.id === id);
    const paths: string[] = [];
    if (tour?.image_path) paths.push(tour.image_path, thumbPathFor(tour.image_path));

    const { data: tPhotos } = await sb.from("tour_photos").select("storage_path").eq("tour_id", id);
    for (const p of (tPhotos ?? []) as { storage_path: string }[]) {
      paths.push(p.storage_path, thumbPathFor(p.storage_path));
    }
    if (paths.length) await sb.storage.from("gallery").remove(paths);

    await sb.from("tours").delete().eq("id", id);
    setTours((prev) => prev.filter((t) => t.id !== id));
  }

  async function toggleActive(tour: Tour) {
    await getClient().from("tours").update({ active: !tour.active }).eq("id", tour.id);
    setTours((prev) => prev.map((t) => (t.id === tour.id ? { ...t, active: !t.active } : t)));
  }

  async function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= tours.length || moving) return;

    const swapped = [...tours];
    [swapped[index], swapped[target]] = [swapped[target], swapped[index]];

    // Renumber the whole list rather than swapping two values — older rows can
    // share a display_order (all default 0 before the backfill), and swapping
    // equal numbers would leave the order unchanged.
    const renumbered = swapped.map((t, i) => ({ ...t, display_order: i + 1 }));
    setTours(renumbered);
    setMoving(true);

    const sb = getClient();
    await Promise.all(
      renumbered.map((t) =>
        sb.from("tours").update({ display_order: t.display_order }).eq("id", t.id)
      )
    );
    setMoving(false);
  }

  // ── Edit form ────────────────────────────────────────────────────────────────

  if (editing !== null) {
    return (
      <div style={{ maxWidth: 640 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, margin: "0 0 24px", color: "#2A2723" }}>
          {editing.id ? "Edit tour" : "New tour"}
        </h3>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Titles */}
          <Row label="Title (English)">
            <input style={inp} value={editing.title_en ?? ""} onChange={(e) => setEditing((p) => ({ ...p, title_en: e.target.value }))} placeholder="Tour title in English" />
          </Row>
          <Row label="Title (Spanish)">
            <input style={inp} value={editing.title_es ?? ""} onChange={(e) => setEditing((p) => ({ ...p, title_es: e.target.value }))} placeholder="Nombre del tour en español" />
          </Row>

          {/* Descriptions */}
          <Row label="Description (English)">
            <textarea style={{ ...inp, minHeight: 80, resize: "vertical" }} value={editing.description_en ?? ""} onChange={(e) => setEditing((p) => ({ ...p, description_en: e.target.value }))} placeholder="Description in English" />
          </Row>
          <Row label="Description (Spanish)">
            <textarea style={{ ...inp, minHeight: 80, resize: "vertical" }} value={editing.description_es ?? ""} onChange={(e) => setEditing((p) => ({ ...p, description_es: e.target.value }))} placeholder="Descripción en español" />
          </Row>

          {/* Tour image */}
          <Row label="Tour image">
            <TourImageUpload
              pageSlug={pageSlug}
              tourId={editing.id ?? null}
              currentPath={editing.image_path ?? null}
              getClient={getClient}
              onChange={(path) => setEditing((p) => ({ ...p, image_path: path }))}
            />
          </Row>

          {/* Meta */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <div>
              <label style={lbl}>Duration (hrs)</label>
              <input style={inp} type="number" min="0" step="0.5" value={editing.duration_hours ?? ""} onChange={(e) => setEditing((p) => ({ ...p, duration_hours: e.target.value ? +e.target.value : null }))} />
            </div>
            <div>
              <label style={lbl}>Max guests</label>
              <input style={inp} type="number" min="1" value={editing.max_guests ?? ""} onChange={(e) => setEditing((p) => ({ ...p, max_guests: e.target.value ? +e.target.value : null }))} />
            </div>
            <div>
              <label style={lbl}>Price (USD)</label>
              <input style={inp} type="number" min="0" step="1" value={editing.price_usd ?? ""} onChange={(e) => setEditing((p) => ({ ...p, price_usd: e.target.value ? +e.target.value : null }))} />
            </div>
          </div>

          {/* Contact */}
          <Row label="WhatsApp contact">
            <input style={inp} value={editing.contact_whatsapp ?? ""} onChange={(e) => setEditing((p) => ({ ...p, contact_whatsapp: e.target.value }))} placeholder="+57300000000" />
          </Row>
          <Row label="Contact email">
            <input style={inp} type="email" value={editing.contact_email ?? ""} onChange={(e) => setEditing((p) => ({ ...p, contact_email: e.target.value }))} placeholder="guide@example.com" />
          </Row>

          {/* Included */}
          <div
            style={{
              background: "rgba(47,107,74,.05)",
              border: "1px solid rgba(47,107,74,.15)",
              borderRadius: 10,
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <p style={{ fontSize: 12, fontWeight: 600, color: "#2F6B4A", margin: 0 }}>
              ✓ What's included — one item per line
            </p>
            <Row label="English">
              <textarea style={{ ...inp, minHeight: 90, resize: "vertical" }} value={editing.included_en ?? ""} onChange={(e) => setEditing((p) => ({ ...p, included_en: e.target.value }))} placeholder={"Canoe & paddle\nLocal guide\nBreakfast"} />
            </Row>
            <Row label="Spanish">
              <textarea style={{ ...inp, minHeight: 90, resize: "vertical" }} value={editing.included_es ?? ""} onChange={(e) => setEditing((p) => ({ ...p, included_es: e.target.value }))} placeholder={"Canoa y remo\nGuía local\nDesayuno"} />
            </Row>
          </div>

          {/* Packables */}
          <div
            style={{
              background: "rgba(181,134,58,.05)",
              border: "1px solid rgba(181,134,58,.18)",
              borderRadius: 10,
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <p style={{ fontSize: 12, fontWeight: 600, color: "#B5863A", margin: 0 }}>
              → What to bring — one item per line
            </p>
            <Row label="English">
              <textarea style={{ ...inp, minHeight: 90, resize: "vertical" }} value={editing.packables_en ?? ""} onChange={(e) => setEditing((p) => ({ ...p, packables_en: e.target.value }))} placeholder={"Light clothing\nInsect repellent\nCamera"} />
            </Row>
            <Row label="Spanish">
              <textarea style={{ ...inp, minHeight: 90, resize: "vertical" }} value={editing.packables_es ?? ""} onChange={(e) => setEditing((p) => ({ ...p, packables_es: e.target.value }))} placeholder={"Ropa ligera\nRepelente de insectos\nCámara"} />
            </Row>
          </div>

          {saveError && (
            <p style={{ fontSize: 13, color: "#BE5A38", background: "rgba(190,90,56,.08)", border: "1px solid rgba(190,90,56,.2)", borderRadius: 7, padding: "9px 12px", margin: 0 }}>
              {saveError}
            </p>
          )}

          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <button onClick={handleSave} disabled={saving} style={btnPrimary}>
              {saving ? "Saving…" : "Save tour"}
            </button>
            <button onClick={() => setEditing(null)} style={btnGhost}>Cancel</button>
          </div>
        </div>
      </div>
    );
  }

  // ── List view ────────────────────────────────────────────────────────────────

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
        <button onClick={startCreate} style={btnPrimary}>+ New tour</button>
      </div>

      {tours.length === 0 && (
        <p style={{ color: "#8C8475", fontSize: 14, textAlign: "center", padding: "32px 0" }}>
          No tours yet. Create the first one above.
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {tours.map((tour, i) => (
          <div
            key={tour.id}
            style={{
              border: "1px solid #D8CDB8",
              borderRadius: 12,
              background: tour.active ? "#F4EFE6" : "#E8E2D8",
              display: "flex",
              gap: 12,
              alignItems: "flex-start",
              overflow: "hidden",
            }}
          >
            {/* Thumbnail */}
            {tour.image_path ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl(tour.image_path)}
                alt=""
                style={{ width: 80, height: 72, objectFit: "cover", flexShrink: 0 }}
              />
            ) : (
              <div
                style={{
                  width: 80,
                  height: 72,
                  background: "linear-gradient(135deg,#2f6b4a,#8a9b3a)",
                  flexShrink: 0,
                }}
              />
            )}

            <div style={{ flex: 1, minWidth: 0, padding: "12px 0 12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 600, fontSize: 14, color: "#2A2723" }}>
                  {tour.title_en || tour.title_es || "(no title)"}
                </span>
                {!tour.active && (
                  <span style={{ fontSize: 11, background: "#EDE8DF", border: "1px solid #C8BFB0", borderRadius: 4, padding: "2px 7px", color: "#8C8475" }}>
                    Hidden
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12, color: "#5C564D", marginTop: 4, display: "flex", gap: 12, flexWrap: "wrap" }}>
                {tour.duration_hours != null && <span>{tour.duration_hours}h</span>}
                {tour.max_guests != null && <span>max. {tour.max_guests}</span>}
                {tour.price_usd != null && <span>${tour.price_usd} USD</span>}
              </div>
            </div>

            {/* Reorder — swaps with the neighbour and renumbers the list */}
            <div style={{ display: "flex", flexDirection: "column", gap: 3, flexShrink: 0, padding: "12px 0 12px 0", justifyContent: "center" }}>
              <button
                onClick={() => move(i, -1)}
                disabled={i === 0 || moving}
                title="Move up"
                style={btnArrow(i === 0 || moving)}
              >↑</button>
              <button
                onClick={() => move(i, 1)}
                disabled={i === tours.length - 1 || moving}
                title="Move down"
                style={btnArrow(i === tours.length - 1 || moving)}
              >↓</button>
            </div>

            <div style={{ display: "flex", gap: 6, flexShrink: 0, padding: "12px 14px 12px 0" }}>
              <button onClick={() => toggleActive(tour)} style={btnGhost}>
                {tour.active ? "Hide" : "Publish"}
              </button>
              <button onClick={() => startEdit(tour)} style={btnGhost}>Edit</button>
              <button onClick={() => handleDelete(tour.id)} style={btnDanger}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Tour image upload ─────────────────────────────────────────────────────────

function TourImageUpload({
  pageSlug,
  tourId,
  currentPath,
  getClient,
  onChange,
}: {
  pageSlug: string;
  tourId: string | null;
  currentPath: string | null;
  getClient: () => SupabaseClient;
  onChange: (path: string | null) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!isImageFile(file)) { setError("Images only."); return; }
    if (file.size > 25 * 1024 * 1024) { alert("File too large — maximum 25 MB."); return; }
    setUploading(true);
    setError("");
    const sb = getClient();
    let full: Blob, thumb: Blob, ext: string;
    try { ({ full, thumb, ext } = await compressImage(file)); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); setUploading(false); return; }
    const path = `tours/${pageSlug}/${crypto.randomUUID()}.${ext}`;
    const { error: storErr } = await sb.storage.from("gallery").upload(path, full, { cacheControl: "3600", upsert: false });
    if (storErr) { setError("Upload error: " + storErr.message); setUploading(false); return; }
    await sb.storage.from("gallery").upload(thumbPathFor(path), thumb, { cacheControl: "3600", upsert: false });
    // Remove old image from storage (best-effort)
    if (currentPath) await sb.storage.from("gallery").remove([currentPath, thumbPathFor(currentPath)]);
    onChange(path);
    setUploading(false);
  }

  async function handleRemove() {
    if (!currentPath) return;
    await getClient().storage.from("gallery").remove([currentPath]);
    onChange(null);
  }

  return (
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
      {currentPath && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl(currentPath)}
          alt="tour"
          style={{ width: 100, height: 70, objectFit: "cover", borderRadius: 7, border: "1px solid #D8CDB8", flexShrink: 0 }}
        />
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          id="tour-img-upload"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <label
          htmlFor="tour-img-upload"
          style={{
            display: "inline-block",
            background: uploading ? "#C8B89A" : "#BE5A38",
            color: "#fff",
            borderRadius: 7,
            padding: "8px 16px",
            fontSize: 13,
            fontWeight: 600,
            cursor: uploading ? "default" : "pointer",
            userSelect: "none",
          }}
        >
          {uploading ? "Uploading…" : currentPath ? "Replace image" : "+ Upload image"}
        </label>
        {currentPath && (
          <button type="button" onClick={handleRemove} style={btnDanger}>
            Remove image
          </button>
        )}
        {!currentPath && (
          <p style={{ fontSize: 12, color: "#8C8475", margin: 0 }}>
            Shown as the tour card background image (4:3 or wider works best).
          </p>
        )}
        {error && <p style={{ fontSize: 12, color: "#BE5A38", margin: 0 }}>{error}</p>}
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={lbl}>{label}</label>
      {children}
    </div>
  );
}

const inp: React.CSSProperties = {
  border: "1px solid #C8BFB0",
  borderRadius: 8,
  padding: "9px 12px",
  fontSize: 14,
  fontFamily: "inherit",
  color: "#2A2723",
  background: "#F4EFE6",
  width: "100%",
  boxSizing: "border-box",
};
const lbl: React.CSSProperties = { fontSize: 12, fontWeight: 500, color: "#5C564D" };
const btnPrimary: React.CSSProperties  = { background: "#BE5A38", color: "#fff", border: "none", borderRadius: 8, padding: "9px 18px", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
const btnGhost: React.CSSProperties   = { background: "none", color: "#5C564D", border: "1px solid #C8BFB0", borderRadius: 7, padding: "7px 12px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
const btnArrow = (disabled: boolean): React.CSSProperties => ({
  background: "none",
  color: disabled ? "#C8BFB0" : "#5C564D",
  border: "1px solid",
  borderColor: disabled ? "#E4DBC9" : "#C8BFB0",
  borderRadius: 6, width: 26, height: 21, padding: 0,
  fontSize: 12, lineHeight: 1,
  cursor: disabled ? "default" : "pointer",
  fontFamily: "inherit",
  display: "flex", alignItems: "center", justifyContent: "center",
});
const btnDanger: React.CSSProperties  = { background: "none", color: "#BE5A38", border: "1px solid rgba(190,90,56,.25)", borderRadius: 7, padding: "7px 12px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" };
