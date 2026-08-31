"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { notifyGoogleIndexing } from "@/lib/googleIndexing";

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

  // Google Indexing submission for updated home page (fire-and-forget)
  notifyGoogleIndexing('https://www.skullbreaker.in', 'URL_UPDATED').catch(err => {
    console.error("[Google Indexing] Failed in updateLiveStreamLink:", err);
  });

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

  // Google Indexing submission for updated home page (fire-and-forget)
  notifyGoogleIndexing('https://www.skullbreaker.in', 'URL_UPDATED').catch(err => {
    console.error("[Google Indexing] Failed in updateHeroVideoLink:", err);
  });

  revalidatePath("/");
  revalidatePath("/admin");
  return { success: true };
}

export async function updatePlatformUpiId(upiId: string) {
  const supabase = createServiceClient();
  const cleanUpi = (upiId || "").trim();

  if (!cleanUpi) {
    throw new Error("UPI ID cannot be empty.");
  }

  const { error } = await supabase
    .from("content")
    .upsert(
      {
        slug: "platform-upi-id",
        type: "news",
        title: "Platform Payment UPI ID",
        content: cleanUpi,
      },
      { onConflict: "slug" }
    );

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/settings");
  revalidatePath("/tournaments");

  return { success: true };
}

export async function updatePlatformWhatsApp(phone: string) {
  const supabase = createServiceClient();
  const cleanPhone = (phone || "").replace(/[^0-9]/g, "").trim();

  if (!cleanPhone) {
    throw new Error("WhatsApp number cannot be empty.");
  }

  const { error } = await supabase
    .from("content")
    .upsert(
      {
        slug: "platform-whatsapp-number",
        type: "news",
        title: "Platform WhatsApp Support Number",
        content: cleanPhone,
      },
      { onConflict: "slug" }
    );

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/org");
  revalidatePath("/admin");
  revalidatePath("/admin/settings");

  return { success: true };
}

