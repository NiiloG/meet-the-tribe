"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/browser";
import { useLocale } from "@/context/LocaleContext";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ReorderButtons, moveItem } from "@/components/admin/Reorder";

type GalleryItem =
  | { kind: "photo"; id: string; storage_path: string; thumb_path?: string | null; caption_en: string; caption_es: string }
  | { kind: "video"; id: string; youtube_id: string; caption_en: string; caption_es: string };

interface Props {
  pageSlug:   string;
  themeColor?: string;
  staff?:      { id: string; role: string } | null;
}

const CARD_W = 300;
const GAP    = 10;

function ytThumb(id: string) {
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

function ytEmbed(id: string) {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
}

function extractYouTubeId(input: string): string | null {
  const clean = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(clean)) return clean;
  const m = clean.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export default function Gallery({ pageSlug, themeColor, staff }: Props) {
  const [items,      setItems]      = useState<GalleryItem[]>([]);
  const [ordering,   setOrdering]   = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [addingVideo, setAddingVideo] = useState(false);
  const [videoInput,  setVideoInput]  = useState("");
  const [saving,      setSaving]      = useState(false);
  const { locale } = useLocale();
  const clientRef   = useRef<SupabaseClient | null>(null);
  const trackRef    = useRef<HTMLDivElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [idx, setIdx] = useState(0);

  function getClient() {
    if (!clientRef.current) clientRef.current = createClient();
    return clientRef.current;
  }

  useEffect(() => {
    async function load() {
      const sb = getClient();
      // Retry without thumb_path if migration 025 hasn't run
      type QRes = { data: unknown[] | null; error: unknown };
      const photoQ = (cols: string) =>
        sb.from("gallery_photos").select(cols)
          .eq("page_slug", pageSlug).order("sort_order").order("created_at");

      let photoRes = (await photoQ("id, storage_path, thumb_path, caption_en, caption_es")) as QRes;
      if (photoRes.error) photoRes = (await photoQ("id, storage_path, caption_en, caption_es")) as QRes;

      const { data: videos } = await sb.from("gallery_videos")
        .select("id, youtube_id, caption_en, caption_es")
        .eq("page_slug", pageSlug)
        .order("sort_order").order("created_at");

      const photos = photoRes.data as { id: string; storage_path: string; thumb_path?: string | null; caption_en: string; caption_es: string }[] | null;
      const merged: GalleryItem[] = [
        ...(photos ?? []).map((p) => ({ kind: "photo" as const, ...p })),
        ...(videos ?? []).map((v) => ({ kind: "video" as const, ...v })),
      ];
      setItems(merged);
    }
    load();
  }, [pageSlug]); // eslint-disable-line

  if (items.length === 0 && !staff) return null;

  function publicUrl(path: string) {
    const { data } = getClient().storage.from("gallery").getPublicUrl(path);
    return data.publicUrl;
  }

  function scrollTo(n: number) {
    const clamped = Math.max(0, Math.min(items.length - 1, n));
    setIdx(clamped);
    trackRef.current?.scrollTo({ left: clamped * (CARD_W + GAP), behavior: "smooth" });
  }

  function onScroll() {
    const el = trackRef.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / (CARD_W + GAP));
    setIdx(Math.max(0, Math.min(items.length - 1, i)));
  }

  async function addVideo() {
    const youtube_id = extractYouTubeId(videoInput);
    if (!youtube_id) { alert("Paste a valid YouTube URL or video ID"); return; }
    setSaving(true);
    const sb = getClient();
    const { data, error } = await sb.from("gallery_videos").insert({
      page_slug: pageSlug,
      youtube_id,
      caption_en: "",
      caption_es: "",
      sort_order: items.filter((i) => i.kind === "video").length,
    }).select("id, youtube_id, caption_en, caption_es").single();
    setSaving(false);
    if (error) { alert("Failed to save: " + error.message); return; }
    setItems((prev) => [...prev, { kind: "video", id: data.id, youtube_id: data.youtube_id, caption_en: "", caption_es: "" }]);
    setVideoInput("");
    setAddingVideo(false);
  }

  async function moveGalleryItem(item: GalleryItem, dir: -1 | 1) {
    setOrdering(true);
    const table = item.kind === "photo" ? "gallery_photos" : "gallery_videos";
    const sameKind = items.filter((x) => x.kind === item.kind);
    const idx = sameKind.findIndex((x) => x.id === item.id);

    const next = await moveItem(sameKind, idx, dir, getClient(), table);
    if (next) {
      // Merged list always renders photos first, then videos
      const photos = item.kind === "photo" ? next : items.filter((x) => x.kind === "photo");
      const videos = item.kind === "video" ? next : items.filter((x) => x.kind === "video");
      setItems([...photos, ...videos]);
    }
    setOrdering(false);
  }

  async function deleteVideo(id: string) {
    await getClient().from("gallery_videos").delete().eq("id", id);
    setItems((prev) => prev.filter((i) => i.id !== id));
    if (lightboxIdx !== null) setLightboxIdx(null);
  }

  const active = lightboxIdx !== null ? items[lightboxIdx] : null;

  return (
    <>
      {/* ── Carousel ── */}
      <div style={{ position: "relative", background: themeColor ? `${themeColor}30` : undefined, borderRadius: 16, padding: "14px 20px", margin: "0 -20px" }}>
        {/* Arrow: prev */}
        {idx > 0 && (
          <button onClick={() => scrollTo(idx - 1)} style={arrowStyle("left")}>‹</button>
        )}

        {/* Scroll track */}
        <div
          ref={trackRef}
          onScroll={onScroll}
          style={{
            display: "flex",
            gap: GAP,
            overflowX: "auto",
            overflowY: "hidden",
            scrollSnapType: "x mandatory",
            scrollbarWidth: "none",
            paddingBottom: 4,
          }}
        >
          {items.map((item, i) => {
            const caption = locale === "es" ? item.caption_es : item.caption_en;
            const isVideo = item.kind === "video";
            return (
              <div key={item.id} style={{ flex: `0 0 ${CARD_W}px`, position: "relative", scrollSnapAlign: "start" }}>
                <button
                  onClick={() => setLightboxIdx(i)}
                  style={{
                    width: "100%",
                    aspectRatio: "4/3",
                    border: "none",
                    padding: 0,
                    background: "none",
                    cursor: "pointer",
                    borderRadius: 12,
                    overflow: "hidden",
                    position: "relative",
                    display: "block",
                    transition: "opacity .2s",
                    opacity: i === idx ? 1 : 0.72,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={isVideo
                      ? ytThumb((item as { kind: "video"; youtube_id: string }).youtube_id)
                      // Grid uses the small copy; the lightbox still loads full size.
                      : publicUrl(
                          (item as { kind: "photo"; thumb_path?: string | null }).thumb_path ||
                          (item as { kind: "photo"; storage_path: string }).storage_path
                        )}
                    alt={caption || ""}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                  {/* Play button overlay for videos */}
                  {isVideo && (
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,.22)" }}>
                      <div style={{ width: 52, height: 52, background: "rgba(255,255,255,.92)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 12px rgba(0,0,0,.35)" }}>
                        <span style={{ fontSize: 20, marginLeft: 4, color: "#2A2723" }}>▶</span>
                      </div>
                    </div>
                  )}
                  {caption && (
                    <div style={{
                      position: "absolute", bottom: 0, left: 0, right: 0,
                      background: "linear-gradient(transparent,rgba(0,0,0,.6))",
                      color: "#fff", fontSize: 12, lineHeight: 1.35,
                      padding: "28px 10px 10px", textAlign: "left",
                    }}>
                      {caption}
                    </div>
                  )}
                </button>
                {/* Staff: reorder within its own kind — photos and videos keep
                    separate sort_order sequences in separate tables. */}
                {staff && (
                  <div style={{ position: "absolute", left: 6, bottom: 6, zIndex: 2 }}>
                    <ReorderButtons
                      index={items.filter((x) => x.kind === item.kind).findIndex((x) => x.id === item.id)}
                      count={items.filter((x) => x.kind === item.kind).length}
                      busy={ordering}
                      onMove={(d) => moveGalleryItem(item, d)}
                    />
                  </div>
                )}
                {/* Staff: delete video button */}
                {staff && isVideo && (
                  <button
                    onClick={() => deleteVideo(item.id)}
                    style={{ position: "absolute", top: 6, right: 6, zIndex: 2, background: "rgba(190,90,56,.88)", border: "none", color: "#fff", borderRadius: 6, padding: "3px 8px", fontSize: 11, cursor: "pointer", fontFamily: "inherit", lineHeight: 1.3 }}
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}

          {/* Staff: add video tile */}
          {staff && (
            <div style={{ flex: `0 0 ${CARD_W}px`, scrollSnapAlign: "start", aspectRatio: "4/3", borderRadius: 12, border: "2px dashed rgba(140,132,117,.45)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, background: "rgba(244,239,230,.6)", boxSizing: "border-box" }}>
              {addingVideo ? (
                <>
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".1em", textTransform: "uppercase", color: "#8C8475", margin: 0, textAlign: "center" }}>YouTube URL or video ID</p>
                  <input
                    ref={videoInputRef}
                    value={videoInput}
                    onChange={(e) => setVideoInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") addVideo(); if (e.key === "Escape") setAddingVideo(false); }}
                    placeholder="youtube.com/watch?v=… or ID"
                    autoFocus
                    style={{ width: "100%", boxSizing: "border-box", padding: "7px 10px", border: "1px solid #D8CDB8", borderRadius: 7, fontSize: 12, fontFamily: "inherit", color: "#2A2723", outline: "none", background: "#fff" }}
                  />
                  <div style={{ display: "flex", gap: 7, width: "100%" }}>
                    <button onClick={addVideo} disabled={saving} style={{ flex: 1, background: "#2A2723", color: "#F4EFE6", border: "none", borderRadius: 7, padding: "7px 0", fontSize: 12, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", opacity: saving ? 0.7 : 1 }}>
                      {saving ? "Saving…" : "Add"}
                    </button>
                    <button onClick={() => { setAddingVideo(false); setVideoInput(""); }} style={{ background: "none", border: "1px solid #D8CDB8", borderRadius: 7, padding: "7px 10px", fontSize: 12, color: "#5C564D", cursor: "pointer", fontFamily: "inherit" }}>
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <button
                  onClick={() => setAddingVideo(true)}
                  style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, fontFamily: "inherit" }}
                >
                  <span style={{ fontSize: 28, opacity: 0.5 }}>▶</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".12em", textTransform: "uppercase", color: "#8C8475" }}>Add YouTube video</span>
                </button>
              )}
            </div>
          )}

          {/* Trailing spacer */}
          <div style={{ flex: `0 0 4px` }} />
        </div>

        {/* Arrow: next */}
        {idx < items.length - 1 && (
          <button onClick={() => scrollTo(idx + 1)} style={arrowStyle("right")}>›</button>
        )}

        {/* Counter */}
        {items.length > 0 && (
          <div style={{
            position: "absolute", bottom: 12, right: 12,
            background: "rgba(42,39,35,.55)", color: "#F4EFE6",
            fontSize: 11, padding: "3px 9px", borderRadius: 20,
            fontFamily: "var(--font-mono)", letterSpacing: ".06em",
            pointerEvents: "none",
          }}>
            {idx + 1} / {items.length}
          </div>
        )}
      </div>

      {/* ── Lightbox ── */}
      {active && (
        <div
          onClick={() => setLightboxIdx(null)}
          style={{
            position: "fixed", inset: 0, zIndex: 200,
            background: "rgba(0,0,0,.92)",
            display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
          }}
        >
          <button
            onClick={(e) => { e.stopPropagation(); setLightboxIdx((i) => Math.max(0, (i ?? 0) - 1)); }}
            style={lbArrow}
            disabled={lightboxIdx === 0}
          >‹</button>

          <div
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "min(90vw,960px)", width: "100%", display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}
          >
            {active.kind === "video" ? (
              <div style={{ width: "100%", aspectRatio: "16/9", borderRadius: 8, overflow: "hidden" }}>
                <iframe
                  src={ytEmbed(active.youtube_id)}
                  style={{ width: "100%", height: "100%", border: "none" }}
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={publicUrl(active.storage_path)}
                alt={(locale === "es" ? active.caption_es : active.caption_en) || ""}
                style={{ maxWidth: "100%", maxHeight: "80vh", objectFit: "contain", borderRadius: 8, display: "block" }}
              />
            )}
            {(locale === "es" ? active.caption_es : active.caption_en) && (
              <p style={{ color: "rgba(255,255,255,.8)", fontSize: 13, margin: 0, textAlign: "center" }}>
                {locale === "es" ? active.caption_es : active.caption_en}
              </p>
            )}
            <p style={{ color: "rgba(255,255,255,.35)", fontSize: 12, margin: 0 }}>
              {(lightboxIdx ?? 0) + 1} / {items.length}
            </p>
          </div>

          <button
            onClick={(e) => { e.stopPropagation(); setLightboxIdx((i) => Math.min(items.length - 1, (i ?? 0) + 1)); }}
            style={lbArrow}
            disabled={lightboxIdx === items.length - 1}
          >›</button>

          <button
            onClick={() => setLightboxIdx(null)}
            style={{
              position: "fixed", top: 20, right: 20,
              background: "rgba(255,255,255,.12)", border: "none", color: "#fff",
              width: 38, height: 38, borderRadius: "50%", fontSize: 20,
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >×</button>
        </div>
      )}
    </>
  );
}

function arrowStyle(side: "left" | "right"): React.CSSProperties {
  return {
    position: "absolute",
    top: "50%",
    [side]: 8,
    transform: "translateY(-50%)",
    zIndex: 10,
    background: "rgba(42,39,35,.68)",
    border: "none",
    color: "#F4EFE6",
    fontSize: 28,
    width: 40,
    height: 40,
    borderRadius: "50%",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    lineHeight: 1,
    padding: 0,
    backdropFilter: "blur(8px)",
  };
}

const lbArrow: React.CSSProperties = {
  background: "rgba(255,255,255,.1)",
  border: "none",
  color: "#fff",
  fontSize: 36,
  width: 48,
  height: 48,
  borderRadius: "50%",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  lineHeight: 1,
  padding: 0,
};
