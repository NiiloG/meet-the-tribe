import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import CommunityPage from "@/components/CommunityPage";

interface Props {
  params: Promise<{ community: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { community: slug } = await params;
  const sb = await createClient();
  const { data } = await sb
    .from("communities")
    .select("name_en, tribe_name_en, country_en, tagline_en, poster_path")
    .eq("slug", slug)
    .single();

  if (!data) {
    return { title: "Community not found — Meet the Tribe" };
  }

  const title = `Meet the ${data.tribe_name_en} — ${data.name_en}, ${data.country_en} | Meet the Tribe`;
  const description = data.tagline_en;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const ogImage = data.poster_path
    ? `${supabaseUrl}/storage/v1/object/public/gallery/${data.poster_path}`
    : undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      ...(ogImage && { images: [{ url: ogImage, width: 1200, height: 630, alt: title }] }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(ogImage && { images: [ogImage] }),
    },
  };
}

export default async function DynamicCommunityPage({ params }: Props) {
  const { community } = await params;
  return <CommunityPage slug={community} />;
}
