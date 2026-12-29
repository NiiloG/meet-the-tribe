"use client";

import { useState, useRef, useEffect } from "react";
import { createClient } from "@/lib/supabase/browser";
import { compressImage, thumbPathFor, isImageFile } from "@/lib/imageUpload";
import { ReorderButtons, moveItem } from "./Reorder";
import type { SupabaseClient } from "@supabase/supabase-js";

const PHOTO_CAP = 12;

interface Photo {
  id: string;
  storage_path: string;
  thumb_path?: string | null;
  caption_en: string;
  caption_es: string;
  created_at: string;
}

interface Props {
  pageSlug: string;
  userId: string;
}

export default function GalleryManager({ pageSlug, userId }: Props) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uploading, setUploading] = useState(false);
  const [ordering, setOrdering]   = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [captionEn, setCaptionEn] = useState("");
  const [captionEs, setCaptionEs] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const clientRef = useRef<SupabaseClient | null>(null);

  function getClient() {
    if (!clientRef.current) clientRef.current = createClient();
    return clientRef.current;
  }

  useEffect(() => {
    loadPhotos();
  }, [pageSlug]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadPhotos() {
    const supabase = getClient();
    // Retry without thumb_path if migration 025 hasn't run — a missing column
    // would otherwise blank the whole gallery.
    type QRes = { data: unknown[] | null; error: unknown };
    const q = (cols: string) =>
      supabase.from("gallery_photos").select(cols)
        .eq("page_slug", pageSlug).order("sort_order").order("created_at");

    let res = (await q("id, storage_path, thumb_path, caption_en, caption_es, created_at")) as QRes;
    if (res.error) res = (await q("id, storage_path, caption_en, caption_es, created_at")) as QRes;
    if (res.data) setPhotos(res.data as unknown as Photo[]);
  }

  function publicUrl(path: string) {
    const { data } = getClient().storage.from("gallery").getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleUpload(files: FileList | null) {
    if (!files || !files[0]) return;
    if (photos.length >= PHOTO_CAP) {
      setUploadError(`${PHOTO_CAP}-photo limit reached for this page.`);
      return;
    }
    const file = files[0];
    if (!isImageFile(file)) {
      setUploadError("Only image files are allowed.");
      return;
    }
    // Generous: the file is compressed below before it's uploaded.
    if (file.size > 25 * 1024 * 1024) {
      alert("File too large — maximum 25 MB.");
      return;
    }

    setUploading(true);
    setUploadError("");
    const supabase = getClient();

    // Resize + re-encode before upload, and store a small copy for the grid.
    let full: Blob, thumb: Blob, ext: string;
    try { ({ full, thumb, ext } = await compressImage(file)); }
    catch (e) { setUploadError(e instanceof Error ? e.message : String(e)); setUploading(false); return; }
    const path      = `${pageSlug}/${crypto.randomUUID()}.${ext}`;
    const thumbPath = thumbPathFor(path);

    const { error: storageError } = await supabase.storage
      .from("gallery")
      .upload(path, full, { cacheControl: "3600", upsert: false });

    if (storageError) {
      setUploadError("Upload error: " + storageError.message);
      setUploading(false);
      return;
    }

    // A missing thumbnail is recoverable — the UI falls back to the full image.
    await supabase.storage
      .from("gallery")
      .upload(thumbPath, thumb, { cacheControl: "3600", upsert: false });

    let { error: dbError } = await supabase.from("gallery_photos").insert({
      page_slug: pageSlug,
      storage_path: path,
      thumb_path: thumbPath,
      uploaded_by: userId,
      sort_order: photos.length,
    });

    // Retry without thumb_path if migration 025 hasn't run yet
    if (dbError) {
      ({ error: dbError } = await supabase.from("gallery_photos").insert({
        page_slug: pageSlug,
        storage_path: path,
        uploaded_by: userId,
        sort_order: photos.length,
      }));
    }

    if (dbError) {
      await supabase.storage.from("gallery").remove([path, thumbPath]);
      if (dbError.message.includes("photo_cap_reached")) {
        setUploadError(`${PHOTO_CAP}-photo limit reached for this page.`);
      } else {
        setUploadError("Save error: " + dbError.message);
      }
      setUploading(false);
      return;
    }

    await loadPhotos();
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function movePhoto(index: number, dir: -1 | 1) {
    setOrdering(true);
    const next = await moveItem(photos, index, dir, getClient(), "gallery_photos");
    if (next) setPhotos(next);
    setOrdering(false);
  }

  async function handleDelete(photo: Photo) {
    if (!confirm("Delete this photo?")) return;
    const supabase = getClient();
    await supabase.storage.from("gallery").remove(
      [photo.storage_path, photo.thumb_path ?? thumbPathFor(photo.storage_path)]
    );
    await supabase.from("gallery_photos").delete().eq("id", photo.id);
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
  }

  function startEdit(photo: Photo) {
    setEditingId(photo.id);
    setCaptionEn(photo.caption_en);
    setCaptionEs(photo.caption_es);
  }

  async function saveCaption(id: string) {
    await getClient()
      .from("gallery_photos")
      .update({ caption_en: captionEn, caption_es: captionEs })
      .eq("id", id);
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, caption_en: captionEn, caption_es: captionEs } : p
      )
    );
    setEditingId(null);
  }

  const at = `${photos.length}/${PHOTO_CAP}`;
  const full = photos.length >= PHOTO_CAP;

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <span style={{ fontSize: 13, color: full ? "#BE5A38" : "#5C564D", fontFamily: "var(--font-mono)" }}>
          {at} photos · {full ? "Limit reached" : `${PHOTO_CAP - photos.length} remaining`}
        </span>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            id="photo-upload"
            style={{ display: "none" }}
            onChange={(e) => handleUpload(e.target.files)}
            disabled={uploading || full}
          />
          <label
            htmlFor="photo-upload"
            style={{
              display: "inline-block",
              background: full ? "#C8B89A" : "#BE5A38",
              color: "#fff",
              borderRadius: 8,
              padding: "9px 18px",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: full ? "not-allowed" : "pointer",
              userSelect: "none",
            }}
          >
            {uploading ? "Uploading…" : "+ Upload photo"}
          </label>
        </div>
      </div>

      {uploadError && (
        <p style={{ fontSize: 13, color: "#BE5A38", background: "rgba(190,90,56,.08)", border: "1px solid rgba(190,90,56,.2)", borderRadius: 7, padding: "9px 12px", marginBottom: 16 }}>
          {uploadError}
        </p>
      )}

      {photos.length === 0 && !uploading && (
        <p style={{ color: "#8C8475", fontSize: 14, textAlign: "center", padding: "32px 0" }}>
          No photos yet. Upload the first one using the button above.
        </p>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
        {photos.map((photo, i) => (
          <div key={photo.id} style={{ border: "1px solid #D8CDB8", borderRadius: 10, overflow: "hidden", background: "#F4EFE6" }}>
            <div style={{ aspectRatio: "4/3", overflow: "hidden", position: "relative" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={publicUrl(photo.thumb_path || photo.storage_path)}
                alt={photo.caption_en || ""}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
              <div style={{ position: "absolute", left: 6, bottom: 6 }}>
                <ReorderButtons index={i} count={photos.length} busy={ordering} onMove={(d) => movePhoto(i, d)} />
              </div>
              <div style={{ position: "absolute", right: 6, top: 6, background: "rgba(0,0,0,.62)", color: "#fff", borderRadius: 6, padding: "2px 7px", fontSize: 11, fontWeight: 700 }}>
                {i + 1}
              </div>
            </div>

            {editingId === photo.id ? (
              <div style={{ padding: "10px 10px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
                <input value={captionEn} onChange={(e) => setCaptionEn(e.target.value)} placeholder="Caption (English)" style={inputStyle} />
                <input value={captionEs} onChange={(e) => setCaptionEs(e.target.value)} placeholder="Pie de foto (español)" style={inputStyle} />
                <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                  <button onClick={() => saveCaption(photo.id)} style={btnGreen}>Save</button>
                  <button onClick={() => setEditingId(null)} style={btnGhost}>Cancel</button>
                </div>
              </div>
            ) : (
              <div style={{ padding: "8px 10px 10px", display: "flex", flexDirection: "column", gap: 4 }}>
                {photo.caption_en && (
                  <p style={{ fontSize: 12, color: "#5C564D", margin: 0, lineHeight: 1.4 }}>{photo.caption_en}</p>
                )}
                <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                  <button onClick={() => startEdit(photo)} style={btnGhost}>Edit</button>
                  <button onClick={() => handleDelete(photo)} style={btnDanger}>Delete</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  border: "1px solid #D8CDB8",
  borderRadius: 6,
  padding: "6px 9px",
  fontSize: 12,
  fontFamily: "inherit",
  color: "#2A2723",
  background: "#F4EFE6",
  width: "100%",
  boxSizing: "border-box",
};
const btnGreen: React.CSSProperties = { background: "#2F6B4A", color: "#fff", border: "none", borderRadius: 6, padding: "5px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" };
const btnGhost: React.CSSProperties = { background: "none", color: "#5C564D", border: "1px solid #C8BFB0", borderRadius: 6, padding: "5px 10px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" };
const btnDanger: React.CSSProperties = { background: "none", color: "#BE5A38", border: "1px solid rgba(190,90,56,.25)", borderRadius: 6, padding: "5px 10px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" };
