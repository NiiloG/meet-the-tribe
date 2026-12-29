/**
 * Client-side image compression.
 *
 * Photos arrive straight from phones at 3–5 MB and ~4000px wide, then get
 * stored and served at full size — including as small grid thumbnails. That is
 * the single largest consumer of both Supabase storage and monthly egress.
 *
 * Every upload is resized and re-encoded to WebP in the browser before it
 * leaves the device, producing two files:
 *   full  — 2000px max edge, ~1 MB   → lightbox / hero
 *   thumb —  400px max edge, ~60 KB  → grids, cards, list rows
 *
 * A 2000px WebP at q0.82 is visually identical to the 12 MP original on any
 * screen; the discarded pixels were never displayed.
 */

export const FULL_MAX_EDGE  = 2000;
export const THUMB_MAX_EDGE = 400;
const FULL_QUALITY  = 0.82;
const THUMB_QUALITY = 0.75;

export interface CompressedImage {
  full: Blob;
  thumb: Blob;
  /** File extension to use for both, without the dot. */
  ext: string;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read image")); };
    img.src = url;
  });
}

function drawScaled(img: HTMLImageElement, maxEdge: number): HTMLCanvasElement {
  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width  = Math.round(img.width  * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Encoding failed"))),
      type,
      quality
    );
  });
}

// ── HEIC (iPhone) support ─────────────────────────────────────────────────────
// iPhones save photos as HEIC. Safari decodes it natively, but Chrome, Edge and
// Firefox (Windows, Android) can't, and the storage bucket only accepts
// JPEG/PNG/WebP/AVIF. So HEIC files the browser can't read are converted to
// JPEG first. The converter (libheif compiled to wasm, ~3 MB) is pinned to an
// exact version and only downloaded when such a photo is actually picked.
const HEIC_CONVERTER_URL = "https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/heic-to.js";

type HeicTo = (opts: { blob: Blob; type: string; quality?: number }) => Promise<Blob>;
let heicToPromise: Promise<HeicTo> | null = null;

function loadHeicConverter(): Promise<HeicTo> {
  if (!heicToPromise) {
    heicToPromise = import(/* webpackIgnore: true */ /* turbopackIgnore: true */ HEIC_CONVERTER_URL)
      .then((m: { heicTo: HeicTo }) => m.heicTo);
    heicToPromise.catch(() => { heicToPromise = null; }); // allow a retry
  }
  return heicToPromise;
}

/** HEIC/HEIF by MIME type or extension (Windows often reports an empty type). */
export function isHeicFile(file: File): boolean {
  return /^image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

/** Accepts anything the browser calls an image, plus untyped HEIC files. */
export function isImageFile(file: File): boolean {
  return file.type.startsWith("image/") || isHeicFile(file);
}

/** Shown when a photo can't be read at all (in both site languages). */
export const IMAGE_READ_ERROR =
  "No se pudo leer esta foto. Prueba con JPG o PNG. / " +
  "Couldn't read this photo. Try a JPG or PNG.";

// Formats the storage bucket accepts as-is if the browser can't re-encode them
const STORABLE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

async function decode(file: File): Promise<HTMLImageElement> {
  try {
    return await loadImage(file);
  } catch (e) {
    if (!isHeicFile(file)) throw e;
    // Browser can't read HEIC: convert to JPEG, then decode that
    const heicTo = await loadHeicConverter();
    const jpeg = await heicTo({ blob: file, type: "image/jpeg", quality: 0.92 });
    return loadImage(new File([jpeg], file.name.replace(/\.(heic|heif)$/i, ".jpg"), { type: "image/jpeg" }));
  }
}

/**
 * Compress a picked file into full + thumbnail blobs.
 * HEIC photos are converted when the browser can't read them. Throws an Error
 * with IMAGE_READ_ERROR if the photo can't be read in any supported format —
 * uploading the raw bytes would only be rejected by the storage bucket.
 */
export async function compressImage(file: File): Promise<CompressedImage> {
  let img: HTMLImageElement;
  try {
    img = await decode(file);
  } catch {
    // Still storable as-is (e.g. AVIF on an older browser): upload the original
    if (STORABLE_TYPES.includes(file.type)) {
      return { full: file, thumb: file, ext: file.name.split(".").pop() || "jpg" };
    }
    throw new Error(IMAGE_READ_ERROR);
  }

  try {

    // Safari only gained WebP encoding in 14; fall back to JPEG when absent.
    const canWebp = document
      .createElement("canvas")
      .toDataURL("image/webp")
      .startsWith("data:image/webp");
    const type = canWebp ? "image/webp" : "image/jpeg";
    const ext  = canWebp ? "webp" : "jpg";

    const [full, thumb] = await Promise.all([
      toBlob(drawScaled(img, FULL_MAX_EDGE),  type, FULL_QUALITY),
      toBlob(drawScaled(img, THUMB_MAX_EDGE), type, THUMB_QUALITY),
    ]);

    // If compression somehow made it bigger, keep the original — unless the
    // original is a format the bucket won't store (HEIC).
    if (full.size >= file.size && STORABLE_TYPES.includes(file.type)) {
      return { full: file, thumb, ext: file.name.split(".").pop() || "jpg" };
    }
    return { full, thumb, ext };
  } catch {
    if (STORABLE_TYPES.includes(file.type)) {
      return { full: file, thumb: file, ext: file.name.split(".").pop() || "jpg" };
    }
    throw new Error(IMAGE_READ_ERROR);
  }
}

/** Derives the thumbnail path from a full-image path: a/b.webp → a/b__thumb.webp */
export function thumbPathFor(fullPath: string): string {
  const dot = fullPath.lastIndexOf(".");
  return dot === -1
    ? `${fullPath}__thumb`
    : `${fullPath.slice(0, dot)}__thumb${fullPath.slice(dot)}`;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
