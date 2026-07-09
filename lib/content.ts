import { createStaticClient } from "@/lib/supabase/server";

export async function getContentByType(type: "news" | "blog" | "video") {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("content")
    .select("*")
    .eq("type", type)
    .order("published_at", { ascending: false });

  if (error) {
    console.error(`Error fetching content of type ${type}:`, error);
    return [];
  }

  return data;
}

export async function getNews() {
  return getContentByType("news");
}

export async function getVideos() {
  return getContentByType("video");
}

export async function getContentBySlug(slug: string) {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("content")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    console.error(`Error fetching content by slug ${slug}:`, error);
    return null;
  }

  return data;
}
