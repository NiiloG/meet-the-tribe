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

/**
 * Compress a picked file into full + thumbnail blobs.
 * Falls back to the original bytes if the browser can't decode it (e.g. HEIC on
 * some desktops) so an upload never hard-fails on an unsupported format.
 */
export async function compressImage(file: File): Promise<CompressedImage> {
  try {
    const img = await loadImage(file);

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

    // If compression somehow made it bigger, keep the original.
    if (full.size >= file.size) {
      return { full: file, thumb, ext: file.name.split(".").pop() || "jpg" };
    }
    return { full, thumb, ext };
  } catch {
    return { full: file, thumb: file, ext: file.name.split(".").pop() || "jpg" };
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
