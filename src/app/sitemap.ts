import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/siteUrl";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;

  const sb = await createClient();
  const { data: communities } = await sb
    .from("communities")
    .select("slug")
    .eq("visible", true)
    .order("display_order");

  const communityEntries: MetadataRoute.Sitemap = (communities ?? []).map((c) => ({
    url: `${base}/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [
    { url: base,          lastModified: new Date(), changeFrequency: "weekly",  priority: 1.0 },
    { url: `${base}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    ...communityEntries,
  ];
}
