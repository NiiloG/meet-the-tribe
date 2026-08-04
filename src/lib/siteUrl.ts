/**
 * Canonical public origin, used for sitemap, robots and Open Graph URLs.
 *
 * Set NEXT_PUBLIC_SITE_URL once the real domain is live (e.g.
 * https://meetthetribe.com). Until then it falls back to the Vercel-assigned
 * deployment URL so sitemap/robots/OG tags still resolve to a working host
 * rather than a domain that isn't registered yet.
 */
function resolve(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");

  // Set automatically by Vercel — the stable production hostname.
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;

  return "http://localhost:3000";
}

export const SITE_URL = resolve();
