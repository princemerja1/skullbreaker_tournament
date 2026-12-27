"use server";

import { branding } from "@/config/branding";

import { createServiceClient } from "@/lib/supabase/server";
import { getOrgAdminContext } from "@/lib/org-guard";
import { uploadTeamLogo } from "@/lib/registration";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { purgeCacheTag as revalidateTag } from "@/lib/cached-queries";
import { logOrgAudit } from "@/lib/org-audit";
import { hasOrgPermission } from "@/lib/org-permissions";
import { calculateMatchPoints, extractWhatsAppLink, parseDateTimeLocalToISO } from "@/lib/utils";
import { sendRealtimeBroadcast } from "@/lib/realtime-broadcast";

async function findUserByEmail(email: string) {
  const serviceClient = createServiceClient();
  const searchEmail = email.trim().toLowerCase();
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await serviceClient.auth.admin.listUsers({ page, perPage });
    if (error || !data || !data.users || data.users.length === 0) {
      break;
    }

    const found = data.users.find(u => u.email?.toLowerCase() === searchEmail);
    if (found) return found;

    if (data.users.length < perPage) {
      break;
    }
    page++;
  }

  return null;
}

export async function updateOrgBranding(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized: You do not have permission to manage this organization.");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_branding")) {
    throw new Error("Forbidden: Only organization owners can update branding settings.");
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

  // Social Links
  const socialYoutube = (formData.get("social_youtube") as string || "").trim();
  const socialInstagram = (formData.get("social_instagram") as string || "").trim();
  const socialDiscord = (formData.get("social_discord") as string || "").trim();
  const socialTwitter = (formData.get("social_twitter") as string || "").trim();

  const socialLinks: Record<string, string> = {};
  if (socialYoutube) socialLinks.youtube = socialYoutube;
  if (socialInstagram) socialLinks.instagram = socialInstagram;
  if (socialDiscord) socialLinks.discord = socialDiscord;
  if (socialTwitter) socialLinks.twitter = socialTwitter;
  
  let logoUrl = adminCtx.org.logo_url;
  const logoFile = formData.get("logo_file");
  if (logoFile instanceof File && logoFile.size > 0) {
    const uploadRes = await uploadTeamLogo(logoFile, `orgs/${adminCtx.org.id}`);
    if (!("error" in uploadRes)) {
      logoUrl = uploadRes.url;
    }
  }

  let paymentQrUrl = adminCtx.org.payment_qr_url;
  const qrFile = formData.get("payment_qr_file");
  if (qrFile instanceof File && qrFile.size > 0) {
    const qrUploadRes = await uploadTeamLogo(qrFile, `orgs/${adminCtx.org.id}/qr`);
    if (!("error" in qrUploadRes)) {
      paymentQrUrl = qrUploadRes.url;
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
    payment_qr_url: paymentQrUrl || null,
    social_links: socialLinks,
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

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "branding_updated", { fields_changed: Object.keys(updatePayload) });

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

  if (!hasOrgPermission(adminCtx.role, "manage_tournaments")) {
    throw new Error("Forbidden: You do not have permission to create tournaments.");
  }

  const supabase = createServiceClient();

  // Enforce Prepaid Tournament Credits Check
  const { data: wallet } = await supabase
    .from("org_wallets")
    .select("tournament_credits, total_credits_used")
    .eq("org_id", adminCtx.org.id)
    .maybeSingle();

  const availableCredits = wallet?.tournament_credits ?? 0;
  if (availableCredits <= 0) {
    throw new Error("Insufficient tournament credits (0 remaining). Please top up your Prepaid Tournament Credits in the Billing & Credits section before creating a new tournament.");
  }

  const features = (adminCtx.org.features as any) || {};
  const maxTeamsLimit = features.max_teams_per_tournament || 100;

  const name = formData.get("name") as string;
  const game = formData.get("game") as string;
  const format = formData.get("format") as string;
  let slug = (formData.get("slug") as string || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  const description = formData.get("description") as string;
  const entryFee = parseInt(formData.get("entry_fee") as string) || 0;
  const prizePool = formData.get("prize_pool") as string;
  const costOfOrganising = parseFloat(formData.get("cost_of_organising") as string) || 0;
  const rawMaxTeams = parseInt(formData.get("max_teams") as string) || 100;
  const maxTeams = Math.min(rawMaxTeams, maxTeamsLimit);
  const startDate = formData.get("start_date") as string;
  const bannerUrl = formData.get("banner_url") as string;
  const whatsappGroupLink = formData.get("whatsapp_group_link") as string;
  const isMultipleDays = formData.get("is_multiple_days") === "true";
  const autoVerify = formData.get("auto_verify") !== null
    ? (formData.get("auto_verify") === "on" || formData.get("auto_verify") === "true")
    : true;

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
      cost_of_organising: costOfOrganising,
      max_teams: maxTeams,
      start_date: startDate || null,
      banner_url: bannerUrl || null,
      whatsapp_group_link: extractWhatsAppLink(whatsappGroupLink),
      is_multiple_days: isMultipleDays,
      status: "upcoming",
      auto_verify: autoVerify,
      ...(pointSystem ? { point_system: pointSystem } : {})
    }])
    .select()
    .single();

  if (error) {
    console.error("Failed to create org tournament:", error);
    throw new Error(`Failed to create tournament: ${error.message}`);
  }

  // Deduct 1 credit from wallet and log credit transaction
  await supabase
    .from("org_wallets")
    .update({
      tournament_credits: availableCredits - 1,
      total_credits_used: (wallet?.total_credits_used ?? 0) + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("org_id", adminCtx.org.id);

  await supabase.from("org_credit_transactions").insert([{
    org_id: adminCtx.org.id,
    type: "tournament_create",
    credits_delta: -1,
    amount_inr: 0,
    status: "completed",
    notes: `Created tournament: ${name}`,
    tournament_id: data?.id || null,
    performed_by: adminCtx.user?.id || null,
  }]);

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "tournament_created", { tournament_id: data?.id, name, slug });

  if (data?.slug) {
    const urls = [
      `${branding.urls.appUrl}/o/${orgSlug}/tournaments/${data.slug}`,
      `${branding.urls.appUrl}/o/${orgSlug}/tournaments/${data.slug}/register`,
      `${branding.urls.appUrl}/o/${orgSlug}/tournaments`,
      `${branding.urls.appUrl}/o/${orgSlug}`
    ];
    const { notifyGoogleIndexingBatch } = await import("@/lib/googleIndexing");
    notifyGoogleIndexingBatch(urls.map(u => ({ url: u, type: 'URL_UPDATED' }))).catch(err => {
      console.error("[Google Indexing] Failed to submit org tournament URLs in createOrgTournament:", err);
    });
  }

  revalidateTag("tournaments");
  revalidatePath("/tournaments");
  revalidatePath("/");
  revalidatePath(`/o/${orgSlug}`);
  revalidatePath(`/o/${orgSlug}/tournaments`);
  revalidatePath(`/o/${orgSlug}/admin/tournaments`);
  redirect(`/o/${orgSlug}/admin/tournaments`);
}

export async function submitOrgMatchScore(formData: FormData) {
  const supabase = createServiceClient();
  
  const matchId = formData.get("match_id") as string;
  const teamId = formData.get("team_id") as string;
  const kills = parseInt(formData.get("kills") as string) || 0;
  const placement = parseInt(formData.get("placement") as string) || 0;
  const penaltyPoints = parseInt(formData.get("penalty_points") as string) || 0;
  const penaltyReason = (formData.get("penalty_reason") as string) || null;

  const { data: match } = await supabase
    .from("tournament_matches")
    .select("tournament_id, tournaments!inner(id, org_id, slug, point_system, organizations!inner(slug))")
    .eq("id", matchId)
    .single();

  if (!match || !match.tournaments) {
    throw new Error("Match not found");
  }

  const tournament = match.tournaments as any;
  const rawPoints = formData.get("points");
  const points =
    rawPoints !== null && rawPoints !== ""
      ? parseInt(rawPoints as string) || 0
      : calculateMatchPoints(placement, kills, penaltyPoints, tournament.point_system);
  const orgSlug = tournament.organizations?.slug;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org || adminCtx.org.id !== tournament.org_id) {
    throw new Error("Unauthorized: You do not have permission to manage this organization's matches.");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_matches")) {
    throw new Error("Forbidden: You do not have permission to submit match scores.");
  }

  const { data: teamCheck } = await supabase
    .from("tournament_teams")
    .select("is_disqualified, team_name")
    .eq("id", teamId)
    .single();

  if (teamCheck?.is_disqualified) {
    throw new Error(`Cannot submit or update scores for disqualified team "${teamCheck.team_name}".`);
  }

  const { data: existingTeamRes } = await supabase
    .from("match_results")
    .select("id")
    .eq("match_id", matchId)
    .eq("team_id", teamId)
    .maybeSingle();

  const teamPayload = {
    match_id: matchId,
    team_id: teamId,
    kills,
    placement,
    points,
    penalty_points: penaltyPoints,
    penalty_reason: penaltyReason,
  };

  const { error: teamError } = existingTeamRes?.id
    ? await supabase.from("match_results").update(teamPayload).eq("id", existingTeamRes.id)
    : await supabase.from("match_results").insert(teamPayload);

  if (teamError) {
    console.error("Failed to submit org team score:", teamError);
    throw new Error("Failed to submit team score");
  }

  const playerResults: Array<{ match_id: string; team_id: string; player_id: string; kills: number }> = [];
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
    const playerIds = playerResults.map((p) => p.player_id);
    const { data: existingPlayerRows } = await supabase
      .from("match_player_results")
      .select("id, player_id")
      .eq("match_id", matchId)
      .in("player_id", playerIds);

    const existingByPlayer = new Map((existingPlayerRows || []).map((r) => [r.player_id, r.id]));
    const toInsert = [];
    const toUpdate = [];

    for (const pr of playerResults) {
      const recId = existingByPlayer.get(pr.player_id);
      if (recId) {
        toUpdate.push({ id: recId, ...pr });
      } else {
        toInsert.push(pr);
      }
    }

    if (toInsert.length > 0) {
      const { error: playerInsErr } = await supabase.from("match_player_results").insert(toInsert);
      if (playerInsErr) console.error("Failed to insert org player scores:", playerInsErr);
    }
    if (toUpdate.length > 0) {
      const { error: playerUpdErr } = await supabase.from("match_player_results").upsert(toUpdate);
      if (playerUpdErr) console.error("Failed to update org player scores:", playerUpdErr);
    }
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "match_score_submitted", { match_id: matchId, team_id: teamId });

  await Promise.all([
    sendRealtimeBroadcast(`live-leaderboard-${tournament.id}`, "score-update", {
      matchId,
      tournamentId: tournament.id,
      timestamp: Date.now(),
    }),
    sendRealtimeBroadcast("overlay-updates", "update_data", {
      slug: tournament.slug,
      matchId,
      tournamentId: tournament.id,
    }),
  ]);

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

  if (!hasOrgPermission(adminCtx.role, "manage_tournaments")) {
    throw new Error("Forbidden: You do not have permission to update tournaments.");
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
  const costOfOrganising = parseFloat(formData.get("cost_of_organising") as string) || 0;
  const maxTeams = parseInt(formData.get("max_teams") as string) || 100;
  const startDate = formData.get("start_date") as string;
  const bannerUrl = formData.get("banner_url") as string;
  const whatsappGroupLink = formData.get("whatsapp_group_link") as string;
  const pointSystemRaw = formData.get("point_system") as string;
  const isMultipleDays = formData.get("is_multiple_days") === "true";
  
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
      cost_of_organising: costOfOrganising,
      max_teams: maxTeams,
      start_date: parseDateTimeLocalToISO(startDate),
      banner_url: bannerUrl || null,
      whatsapp_group_link: extractWhatsAppLink(whatsappGroupLink),
      is_multiple_days: isMultipleDays,
      auto_verify: formData.get("auto_verify") !== null
        ? (formData.get("auto_verify") === "on" || formData.get("auto_verify") === "true")
        : true,
      ...(pointSystem ? { point_system: pointSystem } : {})
    })
    .eq("id", id)
    .eq("org_id", adminCtx.org.id);

  if (error) {
    console.error("Failed to update org tournament:", error);
    throw new Error("Failed to update tournament");
  }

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

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "tournament_updated", { tournament_id: id, name });

  revalidateTag("tournaments");
  revalidateTag(`tournament_${slug}`);
  revalidateTag(`content_tournament-${id}-live-stream`);
  revalidateTag(`content_tournament-${id}-live-stream-active`);

  revalidatePath("/tournaments");
  revalidatePath("/");
  revalidatePath(`/o/${orgSlug}`);
  revalidatePath(`/o/${orgSlug}/tournaments`);
  if (slug) {
    revalidatePath(`/o/${orgSlug}/tournaments/${slug}`);
  }
  revalidatePath(`/o/${orgSlug}/admin`, "layout");
  redirect(`/o/${orgSlug}/admin/tournaments/${id}`);
}

export async function updateOrgTournamentStatus(formData: FormData) {
  const tournamentId = formData.get("tournament_id") as string;
  const status = formData.get("status") as string;

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, org_id, slug, organizations!inner(slug)")
    .eq("id", tournamentId)
    .single();

  if (!tournament) throw new Error("Tournament not found");
  const orgSlug = (tournament as any).organizations?.slug;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org || adminCtx.org.id !== tournament.org_id) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_tournaments")) {
    throw new Error("Forbidden: Permission denied");
  }

  const { error } = await supabase
    .from("tournaments")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", tournamentId);

  if (error) {
    console.error("Failed to update status:", error);
    throw new Error("Failed to update tournament status");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "tournament_status_updated", { tournament_id: tournamentId, status });

  revalidateTag("tournaments");
  revalidateTag(`tournament_${tournament.slug}`);
  revalidatePath(`/o/${orgSlug}/admin/tournaments/${tournamentId}`);
  revalidatePath(`/o/${orgSlug}/tournaments/${tournament.slug}`);
}

export async function generateOrgTournamentMatch(formData: FormData) {
  const tournamentId = formData.get("tournament_id") as string;
  const roundName = formData.get("round_name") as string;
  const mapName = formData.get("map_name") as string;
  const scheduledTime = formData.get("scheduled_time") as string;
  const matchDay = parseInt(formData.get("match_day") as string) || 1;

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, org_id, organizations!inner(slug)")
    .eq("id", tournamentId)
    .single();

  if (!tournament) throw new Error("Tournament not found");
  const orgSlug = (tournament as any).organizations?.slug;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org || adminCtx.org.id !== tournament.org_id) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_matches")) {
    throw new Error("Forbidden: Permission denied");
  }

  const { data: newMatch, error } = await supabase
    .from("tournament_matches")
    .insert([{
      tournament_id: tournamentId,
      round_name: roundName,
      map_name: mapName,
      scheduled_time: scheduledTime || null,
      match_day: matchDay,
      status: "pending"
    }])
    .select()
    .single();

  if (error) {
    console.error("Failed to generate match:", error);
    throw new Error("Failed to generate match");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "match_created", { match_id: newMatch.id, round_name: roundName });

  revalidateTag(`tournament_matches_${tournamentId}`);
  revalidatePath(`/o/${orgSlug}/admin/tournaments/${tournamentId}`);
}

export async function deleteOrgMatch(formData: FormData) {
  const matchId = formData.get("match_id") as string;
  const tournamentId = formData.get("tournament_id") as string;

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, org_id, organizations!inner(slug)")
    .eq("id", tournamentId)
    .single();

  if (!tournament) throw new Error("Tournament not found");
  const orgSlug = (tournament as any).organizations?.slug;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org || adminCtx.org.id !== tournament.org_id) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_matches")) {
    throw new Error("Forbidden: Permission denied");
  }

  await supabase.from("match_player_results").delete().eq("match_id", matchId);
  await supabase.from("match_results").delete().eq("match_id", matchId);
  const { error } = await supabase.from("tournament_matches").delete().eq("id", matchId);

  if (error) {
    console.error("Failed to delete match:", error);
    throw new Error("Failed to delete match");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "match_deleted", { match_id: matchId });

  revalidateTag(`tournament_matches_${tournamentId}`);
  revalidatePath(`/o/${orgSlug}/admin/tournaments/${tournamentId}`);
}

export async function updateOrgMatchTime(formData: FormData) {
  const matchId = formData.get("match_id") as string;
  const tournamentId = formData.get("tournament_id") as string;
  const scheduledTime = formData.get("scheduled_time") as string;
  const matchDay = parseInt(formData.get("match_day") as string) || 1;

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, org_id, organizations!inner(slug)")
    .eq("id", tournamentId)
    .single();

  if (!tournament) throw new Error("Tournament not found");
  const orgSlug = (tournament as any).organizations?.slug;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org || adminCtx.org.id !== tournament.org_id) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_matches")) {
    throw new Error("Forbidden: Permission denied");
  }

  const { error } = await supabase
    .from("tournament_matches")
    .update({
      scheduled_time: scheduledTime || null,
      match_day: matchDay
    })
    .eq("id", matchId);

  if (error) {
    console.error("Failed to update match time:", error);
    throw new Error("Failed to update match time");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "match_time_updated", { match_id: matchId, scheduledTime });

  revalidateTag(`tournament_matches_${tournamentId}`);
  revalidatePath(`/o/${orgSlug}/admin/tournaments/${tournamentId}`);
}

export async function updateOrgMatchRoom(formData: FormData) {
  const matchId = formData.get("match_id") as string;
  const tournamentId = formData.get("tournament_id") as string;
  const roomId = formData.get("room_id") as string;
  const roomPass = formData.get("room_pass") as string;

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, org_id, organizations!inner(slug)")
    .eq("id", tournamentId)
    .single();

  if (!tournament) throw new Error("Tournament not found");
  const orgSlug = (tournament as any).organizations?.slug;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org || adminCtx.org.id !== tournament.org_id) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_matches")) {
    throw new Error("Forbidden: Permission denied");
  }

  const { error } = await supabase
    .from("tournament_matches")
    .update({ room_id: roomId || null, room_pass: roomPass || null })
    .eq("id", matchId);

  if (error) {
    console.error("Failed to update match room:", error);
    throw new Error("Failed to update match room");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "match_room_updated", { match_id: matchId });

  revalidateTag(`tournament_matches_${tournamentId}`);
  revalidatePath(`/o/${orgSlug}/admin/tournaments/${tournamentId}`);
}

export async function updateOrgTournamentPrizeDistribution(formData: FormData) {
  const tournamentId = formData.get("tournament_id") as string;
  const prizeDistributionRaw = formData.get("prize_distribution") as string;

  let prizeDistribution = {};
  try {
    prizeDistribution = JSON.parse(prizeDistributionRaw || "{}");
  } catch (e) {
    throw new Error("Invalid prize distribution JSON");
  }

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, org_id, organizations!inner(slug)")
    .eq("id", tournamentId)
    .single();

  if (!tournament) throw new Error("Tournament not found");
  const orgSlug = (tournament as any).organizations?.slug;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org || adminCtx.org.id !== tournament.org_id) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_tournaments")) {
    throw new Error("Forbidden: Permission denied");
  }

  const { error } = await supabase
    .from("tournaments")
    .update({ prize_distribution: prizeDistribution })
    .eq("id", tournamentId);

  if (error) {
    console.error("Failed to update prize distribution:", error);
    throw new Error("Failed to update prize distribution");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "prize_distribution_updated", { tournament_id: tournamentId });

  revalidateTag("tournaments");
  revalidatePath(`/o/${orgSlug}/admin/tournaments/${tournamentId}`);
}

export async function deleteOrgTournament(formData: FormData) {
  const tournamentId = formData.get("tournament_id") as string;
  const orgSlug = formData.get("org_slug") as string;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "delete_tournament")) {
    throw new Error("Forbidden: Only organization owners can delete tournaments.");
  }

  const supabase = createServiceClient();

  const { count: verifiedCount } = await supabase
    .from("tournament_teams")
    .select("id", { count: "exact", head: true })
    .eq("tournament_id", tournamentId)
    .eq("payment_status", "verified");

  if (verifiedCount && verifiedCount > 0) {
    throw new Error("Cannot delete a tournament with verified teams. Reject or delete registrations first.");
  }

  const { data: matches } = await supabase.from("tournament_matches").select("id").eq("tournament_id", tournamentId);
  const matchIds = (matches || []).map(m => m.id);

  if (matchIds.length > 0) {
    await supabase.from("match_player_results").delete().in("match_id", matchIds);
    await supabase.from("match_results").delete().in("match_id", matchIds);
    await supabase.from("tournament_matches").delete().eq("tournament_id", tournamentId);
  }

  const { data: teams } = await supabase.from("tournament_teams").select("id").eq("tournament_id", tournamentId);
  const teamIds = (teams || []).map(t => t.id);

  if (teamIds.length > 0) {
    await supabase.from("tournament_players").delete().in("tournament_team_id", teamIds);
    await supabase.from("tournament_teams").delete().eq("tournament_id", tournamentId);
  }

  const { error } = await supabase.from("tournaments").delete().eq("id", tournamentId).eq("org_id", adminCtx.org.id);

  if (error) {
    console.error("Failed to delete org tournament:", error);
    throw new Error("Failed to delete tournament");
  }

  // Refund 1 credit back to org wallet
  const { data: wallet } = await supabase
    .from("org_wallets")
    .select("tournament_credits, total_credits_used")
    .eq("org_id", adminCtx.org.id)
    .maybeSingle();

  if (wallet) {
    await supabase
      .from("org_wallets")
      .update({
        tournament_credits: wallet.tournament_credits + 1,
        total_credits_used: Math.max(0, wallet.total_credits_used - 1),
        updated_at: new Date().toISOString(),
      })
      .eq("org_id", adminCtx.org.id);

    await supabase.from("org_credit_transactions").insert([{
      org_id: adminCtx.org.id,
      type: "tournament_refund",
      credits_delta: 1,
      amount_inr: 0,
      status: "completed",
      notes: `Refunded 1 credit on tournament deletion (ID: ${tournamentId})`,
      tournament_id: null,
      performed_by: adminCtx.user?.id || null,
    }]);
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "tournament_deleted", { tournament_id: tournamentId });

  revalidateTag("tournaments");
  revalidatePath(`/o/${orgSlug}/admin/tournaments`);
  revalidatePath(`/o/${orgSlug}/admin/billing`);
  redirect(`/o/${orgSlug}/admin/tournaments`);
}

export async function inviteOrgAdmin(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const email = (formData.get("email") as string || "").trim();
  const role = (formData.get("role") as string || "org_admin") as any;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_team")) {
    throw new Error("Forbidden: Only organization owners can manage team members.");
  }

  const targetUser = await findUserByEmail(email);
  if (!targetUser) {
    throw new Error(`User with email "${email}" not found. Please ask them to sign up on CHARUSAT SPOURAL first.`);
  }

  const supabase = createServiceClient();
  const { error } = await supabase
    .from("org_admin_roles")
    .upsert([{
      org_id: adminCtx.org.id,
      user_id: targetUser.id,
      role: role,
      invited_by: adminCtx.user?.id
    }], { onConflict: "org_id,user_id" });

  if (error) {
    console.error("Failed to invite org admin:", error);
    throw new Error("Failed to invite team member");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "team_member_invited", { email, role });

  revalidatePath(`/o/${orgSlug}/admin/team`);
}

export async function removeOrgAdmin(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const roleId = formData.get("role_id") as string;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_team")) {
    throw new Error("Forbidden: Only organization owners can remove team members.");
  }

  const supabase = createServiceClient();
  const { data: targetRole } = await supabase
    .from("org_admin_roles")
    .select("user_id")
    .eq("id", roleId)
    .single();

  if (targetRole && targetRole.user_id === adminCtx.user?.id) {
    throw new Error("You cannot remove yourself from the organization.");
  }

  const { error } = await supabase
    .from("org_admin_roles")
    .delete()
    .eq("id", roleId)
    .eq("org_id", adminCtx.org.id);

  if (error) {
    console.error("Failed to remove org admin:", error);
    throw new Error("Failed to remove team member");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "team_member_removed", { role_id: roleId });

  revalidatePath(`/o/${orgSlug}/admin/team`);
}

export async function changeOrgAdminRole(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const roleId = formData.get("role_id") as string;
  const newRole = formData.get("new_role") as string;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_team")) {
    throw new Error("Forbidden: Only organization owners can change member roles.");
  }

  const supabase = createServiceClient();
  const { error } = await supabase
    .from("org_admin_roles")
    .update({ role: newRole })
    .eq("id", roleId)
    .eq("org_id", adminCtx.org.id);

  if (error) {
    console.error("Failed to change org admin role:", error);
    throw new Error("Failed to change member role");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "team_member_role_changed", { role_id: roleId, newRole });

  revalidatePath(`/o/${orgSlug}/admin/team`);
}

export async function updateOrgPolicy(formData: FormData) {
  const orgSlug = formData.get("org_slug") as string;
  const policyType = formData.get("policy_type") as string;
  const useCustom = formData.get("use_custom") === "true";
  const title = (formData.get("title") as string || "").trim();
  const content = (formData.get("content") as string || "").trim();

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org) {
    throw new Error("Unauthorized");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_branding")) {
    throw new Error("Forbidden: Only organization owners can manage policies.");
  }

  const supabase = createServiceClient();
  const { error } = await supabase
    .from("org_policies")
    .upsert({
      org_id: adminCtx.org.id,
      policy_type: policyType,
      use_custom: useCustom,
      title: title || null,
      content: content || null,
      updated_at: new Date().toISOString(),
      updated_by: adminCtx.user?.id,
    }, { onConflict: "org_id,policy_type" });

  if (error) {
    console.error("Failed to update org policy:", error);
    throw new Error(`Failed to update policy: ${error.message}`);
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "policy_updated", { policy_type: policyType, use_custom: useCustom });

  revalidateTag("organizations");
  revalidatePath(`/o/${orgSlug}/admin/policies`);
  revalidatePath(`/o/${orgSlug}/${policyType === 'anti_cheat' ? 'fair-play' : policyType}`);
}

export async function disqualifyOrgTeam(formData: FormData) {
  const teamId = formData.get("team_id") as string;
  const tournamentId = formData.get("tournament_id") as string;
  const reason = (formData.get("reason") as string || "").trim();

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, org_id, slug, organizations!inner(slug)")
    .eq("id", tournamentId)
    .single();

  if (!tournament) throw new Error("Tournament not found");
  const orgSlug = (tournament as any).organizations?.slug;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org || adminCtx.org.id !== tournament.org_id) {
    throw new Error("Unauthorized: You do not have permission to manage this organization.");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_tournaments")) {
    throw new Error("Forbidden: You do not have permission to disqualify teams.");
  }

  const { error } = await supabase
    .from("tournament_teams")
    .update({
      is_disqualified: true,
      disqualification_reason: reason || "Disqualified by organization admin",
    })
    .eq("id", teamId)
    .eq("tournament_id", tournamentId);

  if (error) {
    console.error("Failed to disqualify team:", error);
    throw new Error("Failed to disqualify team");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "team_disqualified", {
    team_id: teamId,
    tournament_id: tournamentId,
    reason: reason || "No reason provided",
  });

  revalidateTag(`tournament_results_${tournamentId}`);
  revalidateTag("tournaments");
  revalidatePath(`/o/${orgSlug}/admin/tournaments/${tournamentId}`);
  revalidatePath(`/o/${orgSlug}/tournaments/${tournament.slug}`);
  revalidatePath(`/o/${orgSlug}/tournaments/${tournament.slug}/leaderboard`);
}

export async function reinstateOrgTeam(formData: FormData) {
  const teamId = formData.get("team_id") as string;
  const tournamentId = formData.get("tournament_id") as string;

  const supabase = createServiceClient();
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("id, org_id, slug, organizations!inner(slug)")
    .eq("id", tournamentId)
    .single();

  if (!tournament) throw new Error("Tournament not found");
  const orgSlug = (tournament as any).organizations?.slug;

  const adminCtx = await getOrgAdminContext(orgSlug);
  if (!adminCtx.allowed || !adminCtx.org || adminCtx.org.id !== tournament.org_id) {
    throw new Error("Unauthorized: You do not have permission to manage this organization.");
  }

  if (!hasOrgPermission(adminCtx.role, "manage_tournaments")) {
    throw new Error("Forbidden: You do not have permission to reinstate teams.");
  }

  const { error } = await supabase
    .from("tournament_teams")
    .update({
      is_disqualified: false,
      disqualification_reason: null,
    })
    .eq("id", teamId)
    .eq("tournament_id", tournamentId);

  if (error) {
    console.error("Failed to reinstate team:", error);
    throw new Error("Failed to reinstate team");
  }

  await logOrgAudit(adminCtx.org.id, adminCtx.user?.id, "team_reinstated", {
    team_id: teamId,
    tournament_id: tournamentId,
  });

  revalidateTag(`tournament_results_${tournamentId}`);
  revalidateTag("tournaments");
  revalidatePath(`/o/${orgSlug}/admin/tournaments/${tournamentId}`);
  revalidatePath(`/o/${orgSlug}/tournaments/${tournament.slug}`);
  revalidatePath(`/o/${orgSlug}/tournaments/${tournament.slug}/leaderboard`);
}
