"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateLiveStreamLink(link: string, isActive: boolean) {
  const supabase = createServiceClient();
  
  const { error } = await supabase
    .from('content')
    .upsert([
      { 
        slug: 'home-live-stream',
        type: 'video',
        title: 'Live Stream',
        content: link
      },
      {
        slug: 'home-live-stream-active',
        type: 'video',
        title: 'Live Stream Active',
        content: isActive ? 'true' : 'false'
      }
    ], { onConflict: 'slug' });

  if (error) {
    throw new Error(error.message);
  }

  // Revalidate the homepage and the admin page to reflect the new link
  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}

export async function updateHeroVideoLink(link: string) {
  const supabase = createServiceClient();
  
  const { error } = await supabase
    .from('content')
    .upsert({ 
      slug: 'home-hero-video',
      type: 'video',
      title: 'Hero Background Video',
      content: link
    }, { onConflict: 'slug' });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}
