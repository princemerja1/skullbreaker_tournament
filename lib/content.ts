import { createClient } from "@/lib/supabase/server";

export async function getContentByType(type: "news" | "blog" | "video") {
  const supabase = await createClient();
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
