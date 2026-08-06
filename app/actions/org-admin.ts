"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { getOrgAdminContext } from "@/lib/org-guard";
import { uploadTeamLogo } from "@/lib/registration";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { purgeCacheTag as revalidateTag } from "@/lib/cached-queries";

export async function updateOrgBranding(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized: You do not have permission to manage this organization.");
  }

  const supabase = createServiceClient();
  const name = (formData.get("name") as string || "").trim();
  const tagline = (formData.get("tagline") as string || "").trim();
  const primaryColor = (formData.get("primary_color") as string || "#ef4444").trim();
  const accentColor = (formData.get("accent_color") as string || "#f97316").trim();
  const contactEmail = (formData.get("contact_email") as string || "").trim();
  const contactPhone = (formData.get("contact_phone") as string || "").trim();
  const websiteUrl = (formData.get("website_url") as string || "").trim();
  const paymentUpiId = (formData.get("payment_upi_id") as string || "").trim();
  const bannerUrl = (formData.get("banner_url") as string || "").trim();
  
  let logoUrl = adminCtx.org.logo_url;
  const logoFile = formData.get("logo_file");
  if (logoFile instanceof File && logoFile.size > 0) {
    const uploadRes = await uploadTeamLogo(logoFile, `orgs/${adminCtx.org.id}`);
    if (!("error" in uploadRes)) {
      logoUrl = uploadRes.url;
    }
  }

  const updatePayload: Record<string, any> = {
    name: name || adminCtx.org.name,
    tagline: tagline || null,
    primary_color: primaryColor,
    accent_color: accentColor,
    contact_email: contactEmail || null,
    contact_phone: contactPhone || null,
    website_url: websiteUrl || null,
    banner_url: bannerUrl || null,
    logo_url: logoUrl,
    updated_at: new Date().toISOString(),
  };

  if (paymentUpiId) {
    updatePayload.payment_upi_id = paymentUpiId;
  }

  let { error } = await supabase
    .from("organizations")
    .update(updatePayload)
    .eq("id", adminCtx.org.id);

  if (error && (error.message?.includes("payment_upi_id") || error.code === "PGRST204")) {
    delete updatePayload.payment_upi_id;
    const retry = await supabase
      .from("organizations")
      .update(updatePayload)
      .eq("id", adminCtx.org.id);
    error = retry.error;
  }

  if (error) {
    console.error("Failed to update org branding:", error);
    throw new Error(`Failed to update organization branding: ${error.message || JSON.stringify(error)}`);
  }

  revalidateTag("organizations");
  revalidatePath(`/o/${orgSlug}`);
  revalidatePath(`/o/${orgSlug}/admin`);
  revalidatePath(`/o/${orgSlug}/admin/branding`);
}

export async function createOrgTournament(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized: You do not have permission to manage this organization.");
  }

  const supabase = createServiceClient();

  const name = formData.get("name") as string;
  const game = formData.get("game") as string;
  const format = formData.get("format") as string;
  let slug = (formData.get("slug") as string || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  const description = formData.get("description") as string;
  const entryFee = parseInt(formData.get("entry_fee") as string) || 0;
  const prizePool = formData.get("prize_pool") as string;
  const maxTeams = parseInt(formData.get("max_teams") as string) || 100;
  const startDate = formData.get("start_date") as string;
  const bannerUrl = formData.get("banner_url") as string;
  const whatsappGroupLink = formData.get("whatsapp_group_link") as string;
  const isMultipleDays = formData.get("is_multiple_days") === "true";
  // Org tournaments do NOT have AI auto-verification; all registrations require manual verification by org admin
  const autoVerify = false;

  // Prefix org slug to tournament slug if not already prefixed to avoid collisions
  if (!slug.startsWith(`${orgSlug}-`)) {
    slug = `${orgSlug}-${slug}`;
  }

  const bgmiPointsDefault = {
    placement: { "1": 10, "2": 6, "3": 5, "4": 4, "5": 3, "6": 2, "7": 1, "8": 1, "9": 0, "10": 0, "11": 0, "12": 0 },
    kill_points: 1,
  };

  const freeFirePointsDefault = {
    placement: { "1": 12, "2": 9, "3": 8, "4": 7, "5": 6, "6": 5, "7": 4, "8": 3, "9": 2, "10": 1, "11": 0, "12": 0 },
    kill_points: 1,
  };

  let tournamentFormat = format;
  let pointSystem = undefined;
  if (game?.toLowerCase()?.includes("bgmi")) {
    tournamentFormat = "points";
    pointSystem = bgmiPointsDefault;
  } else if (game?.toLowerCase()?.includes("free fire")) {
    tournamentFormat = "points";
    pointSystem = freeFirePointsDefault;
  }

  const { data, error } = await supabase
    .from("tournaments")
    .insert([{
      org_id: adminCtx.org.id,
      name,
      game,
      format: tournamentFormat,
      slug,
      description,
      entry_fee: entryFee,
      prize_pool: prizePool || null,
      max_teams: maxTeams,
      start_date: startDate || null,
      banner_url: bannerUrl || null,
      whatsapp_group_link: whatsappGroupLink || null,
      is_multiple_days: isMultipleDays,
      status: "upcoming",
      auto_verify: autoVerify,
      ...(pointSystem ? { point_system: pointSystem } : {})
    }])
    .select()
    .single();

  if (data?.slug) {
    const urls = [
      `https://www.skullbreaker.in/o/${orgSlug}/tournaments/${data.slug}`,
      `https://www.skullbreaker.in/o/${orgSlug}/tournaments/${data.slug}/register`,
      `https://www.skullbreaker.in/o/${orgSlug}/tournaments`,
      `https://www.skullbreaker.in/o/${orgSlug}`
    ];
    const { notifyGoogleIndexingBatch } = await import("@/lib/googleIndexing");
    notifyGoogleIndexingBatch(urls.map(u => ({ url: u, type: 'URL_UPDATED' }))).catch(err => {
      console.error("[Google Indexing] Failed to submit org tournament URLs in createOrgTournament:", err);
    });
  }

  revalidateTag("tournaments");
  revalidatePath(`/o/${orgSlug}/admin/tournaments`);
  redirect(`/o/${orgSlug}/admin/tournaments`);
}

export async function submitOrgMatchScore(formData: FormData) {
  const supabase = createServiceClient();
  
  const matchId = formData.get("match_id") as string;
  const teamId = formData.get("team_id") as string;
  const kills = parseInt(formData.get("kills") as string) || 0;
  const placement = parseInt(formData.get("placement") as string) || 0;
  const points = parseInt(formData.get("points") as string) || 0;
  const penaltyPoints = parseInt(formData.get("penalty_points") as string) || 0;
  const penaltyReason = (formData.get("penalty_reason") as string) || null;

  // 1. Verify match & organization ownership
  const { data: match } = await supabase
    .from("tournament_matches")
    .select("tournament_id, tournaments!inner(id, org_id, slug, organizations!inner(slug))")
    .eq("id", matchId)
    .single();

  if (!match || !match.tournaments) {
    throw new Error("Match not found");
  }

  const tournament = match.tournaments as any;
  const orgSlug = tournament.organizations?.slug;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || adminCtx.org?.id !== tournament.org_id) {
    throw new Error("Unauthorized: You do not have permission to manage this organization's matches.");
  }

  // 2. Safeguard: Check if team is disqualified
  const { data: teamCheck } = await supabase
    .from("tournament_teams")
    .select("is_disqualified, team_name")
    .eq("id", teamId)
    .single();

  if (teamCheck?.is_disqualified) {
    throw new Error(`Cannot submit or update scores for disqualified team "${teamCheck.team_name}".`);
  }

  // 3. Save Team Result
  const { error: teamError } = await supabase
    .from("match_results")
    .upsert({
      match_id: matchId,
      team_id: teamId,
      kills,
      placement,
      points,
      penalty_points: penaltyPoints,
      penalty_reason: penaltyReason,
    }, { onConflict: "match_id,team_id" });

  if (teamError) {
    console.error("Failed to submit org team score:", teamError);
    throw new Error("Failed to submit team score");
  }

  // 4. Save Player Results
  const playerResults = [];
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("player_kill_")) {
      const playerId = key.replace("player_kill_", "");
      const playerKills = parseInt(value as string) || 0;
      playerResults.push({
        match_id: matchId,
        team_id: teamId,
        player_id: playerId,
        kills: playerKills
      });
    }
  }

  if (playerResults.length > 0) {
    const { error: playerError } = await supabase
      .from("match_player_results")
      .upsert(playerResults, { onConflict: "match_id,player_id" });

    if (playerError) {
      console.error("Failed to submit org player scores:", playerError);
    }
  }

  revalidateTag(`tournament_matches_${tournament.id}`);
  revalidateTag(`tournament_results_${tournament.id}`);
  revalidatePath(`/o/${orgSlug}/admin/tournaments/${tournament.id}`);
  revalidatePath(`/o/${orgSlug}/tournaments/${tournament.slug}`);
  revalidatePath(`/o/${orgSlug}/tournaments/${tournament.slug}/leaderboard`);

  redirect(`/o/${orgSlug}/admin/tournaments/${tournament.id}?tab=matches`);
}

export async function updateOrgTournament(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized: You do not have permission to manage this organization.");
  }

  const supabase = createServiceClient();
  
  const id = formData.get("id") as string;
  const name = formData.get("name") as string;
  const game = formData.get("game") as string;
  const format = formData.get("format") as string;
  const slug = formData.get("slug") as string;
  const description = formData.get("description") as string;
  const entryFee = parseInt(formData.get("entry_fee") as string) || 0;
  const prizePool = formData.get("prize_pool") as string;
  const maxTeams = parseInt(formData.get("max_teams") as string) || 100;
  const startDate = formData.get("start_date") as string;
  const bannerUrl = formData.get("banner_url") as string;
  const whatsappGroupLink = formData.get("whatsapp_group_link") as string;
  const pointSystemRaw = formData.get("point_system") as string;
  const isMultipleDays = formData.get("is_multiple_days") === "true";
  // External organization tournaments always use manual verification queue
  const autoVerify = false;
  
  const liveStreamUrl = formData.get("live_stream_url") as string;
  const isLiveStreamActive = formData.get("is_live_stream_active") === "on";
  
  let pointSystem = undefined;
  if (pointSystemRaw) {
    try {
      pointSystem = JSON.parse(pointSystemRaw);
    } catch (e) {
      console.error("Invalid JSON for point system");
      throw new Error("Invalid Point System JSON");
    }
  }

  const { error } = await supabase
    .from("tournaments")
    .update({
      name,
      game,
      format,
      slug,
      description,
      entry_fee: entryFee,
      prize_pool: prizePool || null,
      max_teams: maxTeams,
      start_date: startDate || null,
      banner_url: bannerUrl || null,
      whatsapp_group_link: whatsappGroupLink || null,
      is_multiple_days: isMultipleDays,
      auto_verify: false,
      ...(pointSystem ? { point_system: pointSystem } : {})
    })
    .eq("id", id)
    .eq("org_id", adminCtx.org.id);

  if (error) {
    console.error("Failed to update org tournament:", error);
    throw new Error("Failed to update tournament");
  }

  // Save live stream settings
  await supabase.from("content").upsert([
    {
      slug: `tournament-${id}-live-stream`,
      type: 'video',
      title: 'Tournament Live Stream',
      content: liveStreamUrl || ''
    },
    {
      slug: `tournament-${id}-live-stream-active`,
      type: 'video',
      title: 'Tournament Live Stream Active',
      content: isLiveStreamActive ? 'true' : 'false'
    }
  ], { onConflict: 'slug' });

  revalidateTag("tournaments");
  revalidateTag(`tournament_${slug}`);
  revalidateTag(`content_tournament-${id}-live-stream`);
  revalidateTag(`content_tournament-${id}-live-stream-active`);

  revalidatePath(`/o/${orgSlug}/admin`, "layout");
  redirect(`/o/${orgSlug}/admin/tournaments/${id}`);
}

