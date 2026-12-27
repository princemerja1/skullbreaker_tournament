"use server";

import { branding } from "@/config/branding";
import {
  DEFAULT_SPOURAL_TOURNAMENT_NAME,
  DEFAULT_SPOURAL_TOURNAMENT_SLUG,
  SPOURAL_BRAND_SCOPE,
  filterSpouralTournaments,
} from "@/lib/tournament-scope";

import { createServiceClient } from "@/lib/supabase/server";
import { requirePlatformAdmin, requireTournamentManager } from "@/lib/admin-guard";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { uploadTeamLogo } from "@/lib/registration";
import { notifyGoogleIndexing, notifyGoogleIndexingBatch } from "@/lib/googleIndexing";
import { purgeCacheTag as revalidateTag } from "@/lib/cached-queries";
import { calculateMatchPoints, extractWhatsAppLink, getPlacementPoints, parseDateTimeLocalToISO } from "@/lib/utils";
import { aggregateGroupScores } from "@/lib/qualifier-engine";
import { logAuditEvent } from "@/lib/audit-log";
import { sendRealtimeBroadcast } from "@/lib/realtime-broadcast";
import { computeTeamStandings } from "@/lib/standings";

// 1. Verifications
export async function verifyPayment(formData: FormData) {
  await requirePlatformAdmin();
  const teamId = formData.get("teamId") as string;
  const action = formData.get("action") as string;
  
  const supabase = createServiceClient();
  const status = action === "approve" ? "verified" : "rejected";

  let roomSlot = null;
  const updateData: any = { payment_status: status };

  // Fetch team info
  const { data: teamData } = await supabase
    .from("tournament_teams")
    .select("registration_id, tournament_id, user_id, team_name, room_slot")
    .eq("id", teamId)
    .single();

  if (!teamData) {
    throw new Error("Team not found");
  }

  // Fetch tournament info directly
  const { data: tourney } = await supabase
    .from("tournaments")
    .select("game, slug, name, registration_seq, is_multi_stage")
    .eq("id", teamData.tournament_id)
    .single();

  const game = tourney?.game || "";
  const slug = tourney?.slug || "TB";
  const name = tourney?.name || "Tournament";
  const seq = tourney?.registration_seq || 0;
  const isMultiStage = Boolean(tourney?.is_multi_stage);

  if (action === "approve") {
    // Generate Final Registration ID if it's currently pending
    const isPendingReg = !teamData.registration_id || teamData.registration_id.toUpperCase().includes("PENDING");
    if (isPendingReg) {
      const newSeq = seq + 1;
      const finalRegId = `${slug.toUpperCase()}-${newSeq.toString().padStart(4, '0')}`;
      
      // Update seq in tournaments table
      await supabase.from("tournaments").update({ registration_seq: newSeq }).eq("id", teamData.tournament_id);
      
      updateData.registration_id = finalRegId;
    }

    // In multi-stage / qualifier tournaments, room slots are group-specific seeds (e.g. Group A Slot 5..20),
    // and are assigned during the Group Draw phase, NOT upon registration/payment verification.
    if (isMultiStage) {
      updateData.room_slot = null;
    } else if (teamData.room_slot) {
      updateData.room_slot = teamData.room_slot;
    } else {
      // Get all existing room slots for this tournament (only verified teams count)
      const { data: existingTeams } = await supabase
        .from("tournament_teams")
        .select("room_slot")
        .eq("tournament_id", teamData.tournament_id)
        .eq("payment_status", "verified")
        .not("room_slot", "is", null);

      const usedSlots = new Set(existingTeams?.map(t => t.room_slot) || []);
      let nextSlot = game.toLowerCase().includes("free fire") ? 1 : 5;
      while (usedSlots.has(nextSlot)) {
        nextSlot++;
      }
      updateData.room_slot = nextSlot;
    }
  } else {
    // Release the room slot on rejection
    updateData.room_slot = null;
  }

  const { error } = await supabase
    .from("tournament_teams")
    .update(updateData)
    .eq("id", teamId);

  if (error) {
    console.error("Failed to verify payment:", error);
    throw new Error("Failed to verify payment");
  }

  // Handle notifications after database update is successful
  try {
    const { broadcastNotification } = await import("@/lib/broadcast-notifications");
    
    const userId = teamData?.user_id;
    const teamName = teamData?.team_name;
    const tournamentName = name || "Tournament";

    if (action === "approve") {
      if (userId) {
        await broadcastNotification({
          target: "user",
          userId: userId,
          title: "Team Approved!",
          message: `Your team "${teamName}" has been approved for "${tournamentName}".`,
          type: "team_approved",
          link: `/profile`
        });
      }
    } else {
      if (userId) {
        await broadcastNotification({
          target: "user",
          userId: userId,
          title: "Registration Rejected",
          message: `Your team "${teamName}" registration for "${tournamentName}" was rejected by the admin.`,
          type: "team_rejected",
          link: `/profile`
        });
      }
    }
  } catch (notifErr) {
    console.error("Failed to broadcast manual verification notifications:", notifErr);
  }

  if (teamData?.tournament_id) {
    revalidateTag(`tournament_teams_${teamData.tournament_id}`);
    revalidateTag(`tournament_players_${teamData.tournament_id}`);
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/tournaments", "layout");
}

// 2. Tournament CRUD
export async function createTournament(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  // Enforce single-tournament rule for SPOURAL'27
  const { data: existingAll } = await supabase
    .from("tournaments")
    .select("id, name, slug, point_system");
  if (filterSpouralTournaments(existingAll || []).length > 0) {
    throw new Error("SPOURAL'27 tournament already exists. Please edit the existing tournament.");
  }
  
  const rawName = (formData.get("name") as string)?.trim();
  const name = rawName || DEFAULT_SPOURAL_TOURNAMENT_NAME;
  const game = formData.get("game") as string;
  const format = formData.get("format") as string;
  const rawSlug = formData.get("slug") as string;
  const slug = (rawSlug && rawSlug.trim().length > 0)
    ? rawSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "")
    : DEFAULT_SPOURAL_TOURNAMENT_SLUG;
  const description = formData.get("description") as string;
  const entryFee = parseInt(formData.get("entry_fee") as string) || 0;
  const prizePool = formData.get("prize_pool") as string;
  const costOfOrganising = parseFloat(formData.get("cost_of_organising") as string) || 0;
  const registrationType = (formData.get("registration_type") as string) || "finite";
  const rawMaxTeams = formData.get("max_teams") as string;
  const maxTeams = registrationType === "unlimited" ? null : (parseInt(rawMaxTeams) || 100);
  const startDate = formData.get("start_date") as string;
  const bannerUrl = formData.get("banner_url") as string;
  const whatsappGroupLink = formData.get("whatsapp_group_link") as string;
  const isMultipleDays = formData.get("is_multiple_days") === "true";
  const autoVerify = formData.get("auto_verify") === "on";
  const isMultiStage = formData.get("is_multi_stage") === "true";
  const groupSize = parseInt(formData.get("group_size") as string) || 16;

  const bgmiPointsDefault = {
    placement: {
      "1": 10,
      "2": 6,
      "3": 5,
      "4": 4,
      "5": 3,
      "6": 2,
      "7": 1,
      "8": 1,
      "9": 0,
      "10": 0,
      "11": 0,
      "12": 0
    },
    kill_points: 1,
  };

  const freeFirePointsDefault = {
    placement: {
      "1": 12,
      "2": 9,
      "3": 8,
      "4": 7,
      "5": 6,
      "6": 5,
      "7": 4,
      "8": 3,
      "9": 2,
      "10": 1,
      "11": 0,
      "12": 0
    },
    kill_points: 1,
  };

  let tournamentFormat = format;
  let pointSystem: Record<string, any> = { brand_scope: SPOURAL_BRAND_SCOPE };
  if (game?.toLowerCase()?.includes("bgmi")) {
    tournamentFormat = "points";
    pointSystem = { ...bgmiPointsDefault, brand_scope: SPOURAL_BRAND_SCOPE };
  } else if (game?.toLowerCase()?.includes("free fire")) {
    tournamentFormat = "points";
    pointSystem = { ...freeFirePointsDefault, brand_scope: SPOURAL_BRAND_SCOPE };
  }

  const { data, error } = await supabase
    .from("tournaments")
    .insert([{
      name,
      game,
      format: tournamentFormat,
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
      is_multi_stage: isMultiStage,
      group_size: groupSize,
      registration_type: registrationType,
      status: "upcoming",
      auto_verify: autoVerify,
      ...(pointSystem ? { point_system: pointSystem } : {})
    }])
    .select()
    .single();

  if (error) {
    console.error("Failed to create tournament:", error);
    throw new Error(`Failed to create tournament: ${error.message} (${error.details || error.hint || error.code})`);
  }

  // Google Indexing submission for created tournament URLs (fire-and-forget)
  if (data?.slug) {
    const urls = [
      `${branding.urls.appUrl}/tournaments/${data.slug}`,
      `${branding.urls.appUrl}/tournaments/${data.slug}/matches`,
      `${branding.urls.appUrl}/tournaments/${data.slug}/leaderboard`,
      `${branding.urls.appUrl}/tournaments/${data.slug}/register`,
      `${branding.urls.appUrl}` // Home page is updated with upcoming tournament
    ];
    notifyGoogleIndexingBatch(urls.map(u => ({ url: u, type: 'URL_UPDATED' }))).catch(err => {
      console.error("[Google Indexing] Failed to submit tournament URLs in createTournament:", err);
    });
  }

  // Insert announcement news article if provided
  const newsTitle = formData.get("news_title") as string;
  const newsContent = formData.get("news_content") as string;
  if (newsTitle && newsContent) {
    const newsSlug = `${newsTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${Date.now()}`;
    const { error: newsError } = await supabase
      .from("content")
      .insert({
        title: newsTitle,
        slug: newsSlug,
        thumbnail_url: bannerUrl || "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&q=80&w=1000",
        content: newsContent,
        type: "news",
        author: "SPOURAL Admin",
        published_at: new Date().toISOString()
      });

    if (newsError) {
      console.error("Failed to insert news article on tournament creation:", newsError);
    }
  }

  revalidateTag("tournaments");
  revalidateTag("news");

  revalidatePath("/tournaments");
  revalidatePath("/");
  revalidatePath("/admin/tournaments");
  redirect("/admin/tournaments");
}

export async function updateTournament(formData: FormData) {
  await requirePlatformAdmin();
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
  const registrationType = (formData.get("registration_type") as string) || "finite";
  const rawMaxTeams = formData.get("max_teams") as string;
  const maxTeams = registrationType === "unlimited" ? null : (parseInt(rawMaxTeams) || 100);
  const startDate = formData.get("start_date") as string;
  const bannerUrl = formData.get("banner_url") as string;
  const whatsappGroupLink = formData.get("whatsapp_group_link") as string;
  const pointSystemRaw = formData.get("point_system") as string;
  const isMultipleDays = formData.get("is_multiple_days") === "true";
  const autoVerify = formData.get("auto_verify") === "on";
  const isMultiStage = formData.get("is_multi_stage") === "true";
  const groupSize = parseInt(formData.get("group_size") as string) || 16;
  
  const liveStreamUrl = formData.get("live_stream_url") as string;
  const isLiveStreamActive = formData.get("is_live_stream_active") === "on";
  
  let pointSystem = undefined;
  if (pointSystemRaw) {
    try {
      pointSystem = { ...JSON.parse(pointSystemRaw), brand_scope: SPOURAL_BRAND_SCOPE };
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
      is_multi_stage: isMultiStage,
      group_size: groupSize,
      registration_type: registrationType,
      auto_verify: autoVerify,
      ...(pointSystem ? { point_system: pointSystem } : {})
    })
    .eq("id", id);

  if (error) {
    console.error("Failed to update tournament:", error);
    throw new Error("Failed to update tournament");
  }

  // Google Indexing submission for updated tournament URLs (fire-and-forget)
  if (slug) {
    const urls = [
      `${branding.urls.appUrl}/tournaments/${slug}`,
      `${branding.urls.appUrl}/tournaments/${slug}/matches`,
      `${branding.urls.appUrl}/tournaments/${slug}/leaderboard`,
      `${branding.urls.appUrl}/tournaments/${slug}/register`,
      `${branding.urls.appUrl}` // Homepage displays active tournaments
    ];
    notifyGoogleIndexingBatch(urls.map(u => ({ url: u, type: 'URL_UPDATED' }))).catch(err => {
      console.error("[Google Indexing] Failed to submit tournament URLs in updateTournament:", err);
    });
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

  revalidatePath("/tournaments");
  revalidatePath("/");
  if (slug) {
    revalidatePath(`/tournaments/${slug}`);
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/tournaments/${id}`);
}

export async function deleteTournament(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  const tournamentId = formData.get("tournament_id") as string;
  const allowWithVerifiedTeams = formData.get("force_delete") === "true";

  if (!tournamentId) throw new Error("Tournament ID is required.");

  const { data: tournament, error: tourneyError } = await supabase
    .from("tournaments")
    .select("id, name, slug, org_id")
    .eq("id", tournamentId)
    .single();

  if (tourneyError || !tournament) {
    throw new Error("Tournament not found.");
  }

  // Check verified registrations count
  const { count: verifiedCount } = await supabase
    .from("tournament_teams")
    .select("id", { count: "exact", head: true })
    .eq("tournament_id", tournamentId)
    .eq("payment_status", "verified");

  if (verifiedCount && verifiedCount > 0 && !allowWithVerifiedTeams) {
    throw new Error(`Cannot delete tournament with ${verifiedCount} verified teams. Please reject registrations first or confirm force delete.`);
  }

  // Clean up matches and results
  const { data: matches } = await supabase.from("tournament_matches").select("id").eq("tournament_id", tournamentId);
  const matchIds = (matches || []).map((m) => m.id);

  if (matchIds.length > 0) {
    await supabase.from("match_player_results").delete().in("match_id", matchIds);
    await supabase.from("match_results").delete().in("match_id", matchIds);
    await supabase.from("tournament_matches").delete().eq("tournament_id", tournamentId);
  }

  // Clean up players and teams
  const { data: teams } = await supabase.from("tournament_teams").select("id").eq("tournament_id", tournamentId);
  const teamIds = (teams || []).map((t) => t.id);

  if (teamIds.length > 0) {
    await supabase.from("tournament_players").delete().in("tournament_team_id", teamIds);
    await supabase.from("tournament_teams").delete().eq("tournament_id", tournamentId);
  }

  // Delete live stream content items
  await supabase.from("content").delete().in("slug", [
    `tournament-${tournamentId}-live-stream`,
    `tournament-${tournamentId}-live-stream-active`
  ]);

  // Delete tournament
  const { error: delError } = await supabase.from("tournaments").delete().eq("id", tournamentId);
  if (delError) {
    console.error("Failed to delete tournament:", delError);
    throw new Error(`Failed to delete tournament: ${delError.message}`);
  }

  // If this tournament belonged to an external org, refund 1 credit
  if (tournament.org_id) {
    const { data: wallet } = await supabase
      .from("org_wallets")
      .select("tournament_credits, total_credits_used")
      .eq("org_id", tournament.org_id)
      .maybeSingle();

    if (wallet) {
      await supabase
        .from("org_wallets")
        .update({
          tournament_credits: wallet.tournament_credits + 1,
          total_credits_used: Math.max(0, wallet.total_credits_used - 1),
          updated_at: new Date().toISOString(),
        })
        .eq("org_id", tournament.org_id);

      await supabase.from("org_credit_transactions").insert([{
        org_id: tournament.org_id,
        type: "tournament_refund",
        credits_delta: 1,
        amount_inr: 0,
        status: "completed",
        notes: `Super Admin refunded 1 credit on tournament deletion (ID: ${tournamentId})`,
        tournament_id: null,
      }]);
    }
  }

  // Google Indexing removal
  if (tournament.slug) {
    const urls = [
      `${branding.urls.appUrl}/tournaments/${tournament.slug}`,
      `${branding.urls.appUrl}/tournaments/${tournament.slug}/matches`,
      `${branding.urls.appUrl}/tournaments/${tournament.slug}/leaderboard`,
      `${branding.urls.appUrl}/tournaments/${tournament.slug}/register`,
    ];
    notifyGoogleIndexingBatch(urls.map((u) => ({ url: u, type: "URL_DELETED" }))).catch((err) => {
      console.error("[Google Indexing] Failed to submit tournament URLs in deleteTournament:", err);
    });
  }

  revalidateTag("tournaments");
  revalidateTag(`tournament_${tournament.slug}`);
  revalidatePath("/admin/tournaments");
  revalidatePath("/tournaments");
  redirect("/admin/tournaments");
}

export async function updateTournamentStatus(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  const id = formData.get("id") as string;
  const status = formData.get("status") as string;

  const { data: updatedData, error } = await supabase
    .from("tournaments")
    .update({ status })
    .eq("id", id)
    .select("slug")
    .single();

  if (error) {
    console.error("Failed to update status:", error);
    throw new Error("Failed to update status");
  }

  // Google Indexing submission for updated status (fire-and-forget)
  if (updatedData?.slug) {
    const urls = [
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}`,
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}/matches`,
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}/leaderboard`,
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}/register`,
      `${branding.urls.appUrl}`
    ];
    notifyGoogleIndexingBatch(urls.map(u => ({ url: u, type: 'URL_UPDATED' }))).catch(err => {
      console.error("[Google Indexing] Failed to submit tournament URLs in updateTournamentStatus:", err);
    });
  }

  if (status === "completed") {
    // Automatically set live stream status to inactive when tournament is completed
    await supabase
      .from("content")
      .update({ content: "false" })
      .eq("slug", `tournament-${id}-live-stream-active`);

    // Dynamic News Generation Trigger (Only for main CHARUSAT SPOURAL tournaments)
    try {
      const { data: tournament } = await supabase
        .from("tournaments")
        .select("name, game, prize_distribution, org_id, point_system, is_multi_stage")
        .eq("id", id)
        .single();

      if (tournament && !tournament.org_id) {
        const { data: matches } = await supabase
          .from("tournament_matches")
          .select("id, round_name, status, stage_id, stage_group_id")
          .eq("tournament_id", id);
          
        const matchIds = matches?.map(m => m.id) || [];
        
        if (matchIds.length > 0) {
          const [
            { data: teams },
            { data: results },
            { data: stages }
          ] = await Promise.all([
            supabase
              .from("tournament_teams")
              .select("id, team_name, captain_name, is_disqualified")
              .eq("tournament_id", id)
              .eq("payment_status", "verified"),
            supabase
              .from("match_results")
              .select("match_id, team_id, kills, points, placement, penalty_points")
              .in("match_id", matchIds),
            tournament.is_multi_stage
              ? supabase
                  .from("tournament_stages")
                  .select(`
                    id, stage_order, stage_name, stage_type, status, points_carry_forward,
                    stage_groups ( id, stage_group_teams ( id, team_id, is_bye, is_qualified ) )
                  `)
                  .eq("tournament_id", id)
                  .order("stage_order", { ascending: true })
              : Promise.resolve({ data: [] as any[] })
          ]);

          const sortedWinners = computeTeamStandings({
            teams: teams || [],
            matches: matches || [],
            matchResults: results || [],
            pointSystem: tournament.point_system,
            round: "Overall",
            stages: stages || [],
            excludeDisqualified: true,
            preferFinalStageForOverall: true,
          }).filter((t: any) => t.total_points > 0 || t.total_kills > 0);

          // Parse prize distribution
          let prizeDistribution = tournament.prize_distribution;
          if (typeof prizeDistribution === "string") {
            try {
              prizeDistribution = JSON.parse(prizeDistribution);
            } catch {}
          }

          const prizeWinners = sortedWinners.map((w, idx) => {
            const rank = idx + 1;
            let prize = null;
            if (prizeDistribution) {
              const config = (prizeDistribution as any)[String(rank)];
              if (config) {
                if (typeof config === "object") {
                  prize = config.free_slot ? "Free Slot in Upcoming Tournament" : `₹${config.amount}`;
                } else {
                  prize = `₹${config}`;
                }
              }
            }

            return {
              team_name: w.team_name,
              captain_name: w.captain_name,
              position: rank,
              prize: prize
            };
          }).filter(w => w.prize !== null);

          if (prizeWinners.length > 0) {
            await generateAndPostNews(tournament.name, tournament.game, prizeWinners);
          }
        }
      }
    } catch (newsErr) {
      console.error("Failed to automatically generate news article:", newsErr);
    }
  }

  if (updatedData?.slug) {
    revalidateTag(`tournament_${updatedData.slug}`);
  }
  revalidateTag("tournaments");
  revalidateTag("news");
  revalidateTag(`content_tournament-${id}-live-stream-active`);

  revalidatePath("/admin", "layout");
}

export async function generateTournamentMatch(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  
  const tournamentId = formData.get("tournament_id") as string;
  const roundName = formData.get("round_name") as string;
  const mapName = formData.get("map_name") as string;
  const scheduledTime = formData.get("scheduled_time") as string;
  const matchDay = formData.get("match_day") ? parseInt(formData.get("match_day") as string) : 1;
  const stageId = (formData.get("stage_id") as string) || null;
  const stageGroupId = (formData.get("stage_group_id") as string) || null;

  const { error } = await supabase
    .from("tournament_matches")
    .insert([{
      tournament_id: tournamentId,
      round_name: roundName,
      map_name: mapName,
      scheduled_time: scheduledTime || null,
      match_day: matchDay,
      stage_id: stageId || null,
      stage_group_id: stageGroupId || null,
      status: "pending"
    }]);

  if (error) {
    console.error("Failed to generate match:", error);
    throw new Error("Failed to generate match");
  }

  // Find tournament slug to revalidate public matches page
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("slug")
    .eq("id", tournamentId)
    .single();

  revalidateTag(`tournament_matches_${tournamentId}`);

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  if (tournament) {
    revalidatePath(`/tournaments/${tournament.slug}/matches`);
  }
  revalidatePath("/admin", "layout");
}

export async function deleteMatch(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  const matchId = formData.get("match_id") as string;
  const tournamentId = formData.get("tournament_id") as string;

  const { error } = await supabase
    .from("tournament_matches")
    .delete()
    .eq("id", matchId);

  if (error) {
    console.error("Failed to delete match:", error);
    throw new Error("Failed to delete match");
  }

  revalidateTag(`tournament_matches_${tournamentId}`);
  revalidatePath(`/admin/tournaments/${tournamentId}`);
}

export async function updateMatchTime(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  const matchId = formData.get("match_id") as string;
  const tournamentId = formData.get("tournament_id") as string;
  const scheduledTime = formData.get("scheduled_time") as string;
  const matchDayRaw = formData.get("match_day");

  const updateData: any = { scheduled_time: scheduledTime || null };
  if (matchDayRaw !== null && matchDayRaw !== undefined) {
    updateData.match_day = parseInt(matchDayRaw as string) || 1;
  }

  const { error } = await supabase
    .from("tournament_matches")
    .update(updateData)
    .eq("id", matchId);

  if (error) {
    console.error("Failed to update match time:", error);
    throw new Error("Failed to update match time");
  }

  // Find tournament slug to revalidate public matches page
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("slug")
    .eq("id", tournamentId)
    .single();

  revalidateTag(`tournament_matches_${tournamentId}`);

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  if (tournament) {
    revalidatePath(`/tournaments/${tournament.slug}/matches`);
  }
}

// 3. Match Management
export async function updateMatchRoom(formData: FormData) {
  await requirePlatformAdmin();
  const matchId = formData.get("match_id") as string;
  const roomId = formData.get("room_id") as string;
  const roomPass = formData.get("room_pass") as string;

  const supabase = createServiceClient();

  const { error } = await supabase
    .from("tournament_matches")
    .update({ 
      room_id: roomId, 
      room_pass: roomPass,
      status: "active" 
    })
    .eq("id", matchId);

  if (error) {
    console.error("Failed to update match room:", error);
    throw new Error("Failed to update match room");
  }

  const { data: match } = await supabase
    .from("tournament_matches")
    .select("tournament_id, round_name")
    .eq("id", matchId)
    .single();

  if (match) {
    // Broadcast room credentials to all verified team captains
    try {
      const { broadcastNotification } = await import("@/lib/broadcast-notifications");

      // Fetch tournament name for the notification
      const { data: tourney } = await supabase
        .from("tournaments")
        .select("name, slug")
        .eq("id", match.tournament_id)
        .single();

      const tournamentName = tourney?.name || "Tournament";
      const roundLabel = match.round_name || "Match";

      // Fetch all verified team captains for this tournament
      const { data: verifiedTeams } = await supabase
        .from("tournament_teams")
        .select("user_id")
        .eq("tournament_id", match.tournament_id)
        .eq("payment_status", "verified");

      if (verifiedTeams && verifiedTeams.length > 0) {
        const uniqueUserIds = [...new Set(verifiedTeams.map((t) => t.user_id).filter(Boolean))];

        // Send to each captain individually
        const notifPromises = uniqueUserIds.map((uid) =>
          broadcastNotification({
            target: "user",
            userId: uid,
            title: `🎮 Room ID & Password Published!`,
            message: `${tournamentName} — ${roundLabel}: Room credentials are now available. Check your profile for details.`,
            type: "room_credentials",
            link: "/profile",
          }).catch(() => {})
        );

        // Fire-and-forget, don't block the redirect
        Promise.allSettled(notifPromises).catch(() => {});
      }
    } catch (notifErr) {
      console.error("Failed to broadcast room credentials notification:", notifErr);
    }

    revalidateTag(`tournament_matches_${match.tournament_id}`);
    revalidatePath(`/admin/tournaments/${match.tournament_id}`);
    redirect(`/admin/tournaments/${match.tournament_id}?tab=matches`);
  }
}

export async function submitMatchScore(formData: FormData) {
  const matchId = formData.get("match_id") as string;
  await requireTournamentManager({ matchId, permission: "manage_matches" });
  const supabase = createServiceClient();
  
  const teamId = formData.get("team_id") as string;
  const kills = parseInt(formData.get("kills") as string) || 0;
  const placement = parseInt(formData.get("placement") as string) || 0;
  const penaltyPoints = parseInt(formData.get("penalty_points") as string) || 0;
  const penaltyReason = (formData.get("penalty_reason") as string) || null;

  const { data: match } = await supabase
    .from("tournament_matches")
    .select("tournament_id, stage_group_id, tournaments(slug, point_system)")
    .eq("id", matchId)
    .single();

  const tourneyInfo = Array.isArray(match?.tournaments) ? match?.tournaments[0] : (match?.tournaments as any);
  const rawPoints = formData.get("points");
  const points =
    rawPoints !== null && rawPoints !== ""
      ? parseInt(rawPoints as string) || 0
      : calculateMatchPoints(placement, kills, penaltyPoints, tourneyInfo?.point_system);

  // Safeguard: Check if team is disqualified
  const { data: teamCheck } = await supabase
    .from("tournament_teams")
    .select("is_disqualified, team_name")
    .eq("id", teamId)
    .single();

  if (teamCheck?.is_disqualified) {
    throw new Error(`Cannot submit or update scores for disqualified team "${teamCheck.team_name}".`);
  }

  // 1. Save Team Result (manual lookup-then-insert/update compatible without UNIQUE constraint)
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
    console.error("Failed to submit team score:", teamError);
    throw new Error("Failed to submit team score");
  }

  // 2. Save Player Results (manual lookup-then-insert/update compatible without UNIQUE constraint)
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
      if (playerInsErr) console.error("Failed to insert player scores:", playerInsErr);
    }
    if (toUpdate.length > 0) {
      const { error: playerUpdErr } = await supabase.from("match_player_results").upsert(toUpdate);
      if (playerUpdErr) console.error("Failed to update player scores:", playerUpdErr);
    }
  }

  if (match) {
    if (match.stage_group_id) {
      await aggregateGroupScores(supabase, match.stage_group_id).catch(() => {});
    }

    await Promise.all([
      sendRealtimeBroadcast(`live-leaderboard-${match.tournament_id}`, "score-update", {
        matchId,
        tournamentId: match.tournament_id,
        timestamp: Date.now(),
      }),
      sendRealtimeBroadcast("overlay-updates", "update_data", {
        slug: tourneyInfo?.slug,
        matchId,
        tournamentId: match.tournament_id,
      }),
    ]);

    revalidateTag(`tournament_matches_${match.tournament_id}`);
    revalidateTag(`tournament_results_${match.tournament_id}`);
    revalidatePath(`/admin/tournaments/${match.tournament_id}`);
    if (tourneyInfo?.slug) {
      revalidatePath(`/tournaments/${tourneyInfo.slug}/leaderboard`);
    }
    redirect(`/admin/tournaments/${match.tournament_id}?tab=matches`);
  }
}

// 4. Content Management System (CMS)
export async function createContent(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  
  const type = formData.get("type") as string;
  const title = formData.get("title") as string;
  const slug = formData.get("slug") as string;
  const content = formData.get("content") as string;
  let thumbnailUrl = formData.get("thumbnail_url") as string;
  const author = formData.get("author") as string;
  const thumbnailFile = formData.get("thumbnail_file");

  if (thumbnailFile instanceof File && thumbnailFile.size > 0) {
    const result = await uploadTeamLogo(thumbnailFile, "content");
    if (!("error" in result)) thumbnailUrl = result.url;
  }

  const { error } = await supabase
    .from("content")
    .insert([{
      type,
      title,
      slug,
      content: content || null,
      thumbnail_url: thumbnailUrl || null,
      author: author || null,
      published_at: new Date().toISOString()
    }]);

  if (error) {
    console.error("Failed to create content:", error);
    throw new Error("Failed to create content");
  }

  if (type === 'news') {
    revalidateTag("news");
  }
  if (slug) {
    revalidateTag(`content_${slug}`);
  }

  revalidatePath("/admin/cms");
  redirect("/admin/cms");
}

export async function updateContent(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  
  const id = formData.get("id") as string;
  const type = formData.get("type") as string;
  const title = formData.get("title") as string;
  const slug = formData.get("slug") as string;
  const content = formData.get("content") as string;
  let thumbnailUrl = formData.get("thumbnail_url") as string;
  const author = formData.get("author") as string;
  const thumbnailFile = formData.get("thumbnail_file");

  if (thumbnailFile instanceof File && thumbnailFile.size > 0) {
    const result = await uploadTeamLogo(thumbnailFile, "content");
    if (!("error" in result)) thumbnailUrl = result.url;
  }

  const { error } = await supabase
    .from("content")
    .update({
      type,
      title,
      slug,
      content: content || null,
      thumbnail_url: thumbnailUrl || null,
      author: author || null,
    })
    .eq("id", id);

  if (error) {
    console.error("Failed to update content:", error);
    throw new Error("Failed to update content");
  }

  if (type === 'news') {
    revalidateTag("news");
  }
  if (slug) {
    revalidateTag(`content_${slug}`);
  }

  revalidatePath("/admin/cms", "layout");
  redirect("/admin/cms");
}

export async function deleteContent(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  const id = formData.get("id") as string;

  // Retrieve content type and slug before deletion to notify Google Indexing
  const { data: contentData } = await supabase
    .from("content")
    .select("type, slug")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("content")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Failed to delete content:", error);
    throw new Error("Failed to delete content");
  }

  revalidateTag("news");
  if (contentData?.slug) {
    revalidateTag(`content_${contentData.slug}`);
  }

  revalidatePath("/admin/cms", "layout");
}

export async function createOrgTeam(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  
  const name = formData.get("name") as string;
  const game = formData.get("game") as string;
  const description = formData.get("description") as string;
  let coverImageUrl = formData.get("cover_image_url") as string;
  const coverImageFile = formData.get("cover_image_file");

  if (coverImageFile instanceof File && coverImageFile.size > 0) {
    const result = await uploadTeamLogo(coverImageFile, "teams");
    if (!("error" in result)) coverImageUrl = result.url;
  }

  const { error } = await supabase
    .from("org_teams")
    .insert([{
      name,
      game,
      description: description || null,
      cover_image_url: coverImageUrl || null
    }]);

  if (error) {
    console.error("Failed to create org team:", error);
    throw new Error("Failed to create org team");
  }

  revalidatePath("/admin/cms");
  redirect("/admin/cms");
}

export async function createOrgPlayer(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  
  const ign = formData.get("ign") as string;
  const realName = formData.get("real_name") as string;
  const role = formData.get("role") as string;
  let photoUrl = formData.get("photo_url") as string;
  const teamId = formData.get("team_id") as string;
  const photoFile = formData.get("photo_file");

  if (photoFile instanceof File && photoFile.size > 0) {
    const result = await uploadTeamLogo(photoFile, "players");
    if (!("error" in result)) photoUrl = result.url;
  }
  
  const twitch = formData.get("social_twitch") as string;
  const youtube = formData.get("social_youtube") as string;
  const instagram = formData.get("social_instagram") as string;

  const socialLinks = {
    ...(twitch ? { twitch } : {}),
    ...(youtube ? { youtube } : {}),
    ...(instagram ? { instagram } : {}),
  };

  const { error } = await supabase
    .from("org_players")
    .insert([{
      ign,
      real_name: realName || null,
      role: role || null,
      photo_url: photoUrl || null,
      team_id: teamId || null,
      social_links: socialLinks
    }]);

  if (error) {
    console.error("Failed to add player/creator:", error);
    throw new Error("Failed to add player/creator");
  }

  revalidatePath("/admin/cms");
  redirect("/admin/cms");
}

export async function updateOrgPlayer(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  
  const id = formData.get("id") as string;
  const ign = formData.get("ign") as string;
  const realName = formData.get("real_name") as string;
  const role = formData.get("role") as string;
  let photoUrl = formData.get("photo_url") as string;
  const teamId = formData.get("team_id") as string;
  const photoFile = formData.get("photo_file");

  if (photoFile instanceof File && photoFile.size > 0) {
    const result = await uploadTeamLogo(photoFile, "players");
    if (!("error" in result)) photoUrl = result.url;
  }
  
  const socialYoutube = formData.get("social_youtube") as string;
  const socialTwitch = formData.get("social_twitch") as string;
  const socialInstagram = formData.get("social_instagram") as string;

  const socialLinks = {
    ...(socialTwitch ? { twitch: socialTwitch } : {}),
    ...(socialYoutube ? { youtube: socialYoutube } : {}),
    ...(socialInstagram ? { instagram: socialInstagram } : {}),
  };

  const { error } = await supabase
    .from("org_players")
    .update({
      ign,
      real_name: realName || null,
      role: role || null,
      photo_url: photoUrl || null,
      team_id: teamId || null,
      social_links: socialLinks,
    })
    .eq("id", id);

  if (error) {
    console.error("Failed to update org player:", error);
    throw new Error("Failed to update organization player");
  }

  revalidatePath("/admin/cms", "layout");
  redirect("/admin/cms");
}

export async function deleteOrgPlayer(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  
  const id = formData.get("id") as string;

  const { error } = await supabase
    .from("org_players")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Failed to delete org player:", error);
    throw new Error("Failed to delete organization player");
  }

  revalidatePath("/admin/cms", "layout");
}

export async function createSponsor(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  
  const name = formData.get("name") as string;
  const websiteUrl = formData.get("website_url") as string;
  const logoUrl = formData.get("logo_url") as string;
  const tier = formData.get("tier") as string;

  const { error } = await supabase
    .from("sponsors")
    .insert([{
      name,
      website_url: websiteUrl || null,
      logo_url: logoUrl || null,
      tier: tier || "partner",
      is_active: true
    }]);

  if (error) {
    console.error("Failed to add sponsor:", error);
    throw new Error("Failed to add sponsor");
  }

  revalidatePath("/admin/cms");
  revalidatePath("/sponsors");
  redirect("/admin/cms");
}

export async function updateMatchStatus(formData: FormData) {
  const id = formData.get("id") as string;
  await requireTournamentManager({ matchId: id, permission: "manage_matches" });
  const supabase = createServiceClient();
  const status = formData.get("status") as string;

  const { error } = await supabase
    .from("tournament_matches")
    .update({ status })
    .eq("id", id);

  if (error) {
    console.error("Failed to update match status:", error);
    throw new Error("Failed to update match status");
  }

  const { data: match } = await supabase
    .from("tournament_matches")
    .select("tournament_id, tournaments(slug, organizations(slug))")
    .eq("id", id)
    .single();

  if (match) {
    const tInfo = Array.isArray(match.tournaments) ? match.tournaments[0] : (match.tournaments as any);
    const orgObj = Array.isArray(tInfo?.organizations) ? tInfo?.organizations[0] : tInfo?.organizations;

    await Promise.all([
      sendRealtimeBroadcast(`live-leaderboard-${match.tournament_id}`, "score-update", {
        matchId: id,
        tournamentId: match.tournament_id,
        timestamp: Date.now(),
      }),
      sendRealtimeBroadcast("overlay-updates", "update_data", {
        slug: tInfo?.slug,
        matchId: id,
        tournamentId: match.tournament_id,
      }),
    ]);

    revalidateTag(`tournament_matches_${match.tournament_id}`);
    revalidateTag(`tournament_results_${match.tournament_id}`);
    revalidatePath(`/admin/tournaments/${match.tournament_id}`);
    if (tInfo?.slug) {
      revalidatePath(`/tournaments/${tInfo.slug}/matches`);
      revalidatePath(`/tournaments/${tInfo.slug}/leaderboard`);
      if (orgObj?.slug) {
        revalidatePath(`/o/${orgObj.slug}/tournaments/${tInfo.slug}/matches`);
        revalidatePath(`/o/${orgObj.slug}/tournaments/${tInfo.slug}/leaderboard`);
        revalidatePath(`/o/${orgObj.slug}/admin/matches/${id}/score`);
      }
    }
  }
}

export async function getOcrSyncConfig(matchId: string) {
  await requireTournamentManager({ matchId, permission: "manage_matches" });
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
  return {
    webhook_url: `${baseUrl}/api/match-update?match_id=${matchId}`,
    api_key: process.env.OCR_API_KEY,
  };
}

export async function bulkSubmitMatchScores(formData: FormData) {
  const matchId = formData.get("match_id") as string;
  const admin = await requireTournamentManager({ matchId, permission: "manage_matches" });
  const supabase = createServiceClient();
  const adminUser = admin.user;
  
  const teamIdsStr = formData.get("team_ids") as string;
  if (!teamIdsStr) return;
  
  const teamIds = teamIdsStr.split(",").filter(Boolean);

  // Fetch match and tournament point_system up front so missing points_<teamId> fields
  // (e.g. submitted from Qualifier Cockpit EmbeddedScorekeeper) are computed accurately.
  const { data: matchMeta } = await supabase
    .from("tournament_matches")
    .select("tournament_id, stage_id, stage_group_id, status, tournaments(id, slug, point_system, org_id, organizations(slug))")
    .eq("id", matchId)
    .single();

  const tourneyMeta = Array.isArray(matchMeta?.tournaments)
    ? matchMeta?.tournaments[0]
    : (matchMeta?.tournaments as any);
  const tourneyPointSystem = tourneyMeta?.point_system;

  // Fetch list of disqualified teams to ensure no scores can be submitted for them
  const { data: dqTeams } = await supabase
    .from("tournament_teams")
    .select("id")
    .in("id", teamIds)
    .eq("is_disqualified", true);

  const dqTeamSet = new Set(dqTeams?.map((t) => t.id) || []);

  const resultsToInsert = [];
  const playerKillsToInsert = [];

  for (const teamId of teamIds) {
    if (dqTeamSet.has(teamId)) {
      continue; // Skip disqualified teams
    }

    const placementStr = formData.get(`placement_${teamId}`);

    const placement = parseInt(placementStr as string) || 0;
    const kills = parseInt(formData.get(`kills_${teamId}`) as string) || 0;
    const penaltyPoints = parseInt(formData.get(`penalty_points_${teamId}`) as string) || 0;
    const penaltyReason = (formData.get(`penalty_reason_${teamId}`) as string) || null;

    const rawPoints = formData.get(`points_${teamId}`);
    const points =
      rawPoints !== null && rawPoints !== ""
        ? parseInt(rawPoints as string) || 0
        : calculateMatchPoints(placement, kills, penaltyPoints, tourneyPointSystem);

    resultsToInsert.push({
      match_id: matchId,
      team_id: teamId,
      kills,
      placement,
      points,
      penalty_points: penaltyPoints,
      penalty_reason: penaltyReason
    });

    // Extract player kills
    for (const [key, value] of formData.entries()) {
      if (key.startsWith(`player_kill_${teamId}_`)) {
        const playerId = key.replace(`player_kill_${teamId}_`, "");
        const pKills = parseInt(value as string) || 0;
        playerKillsToInsert.push({
          match_id: matchId,
          team_id: teamId,
          player_id: playerId,
          kills: pKills
        });
      }
    }
  }

  if (resultsToInsert.length > 0) {
    const teamIdsToQuery = resultsToInsert.map(r => r.team_id);
    const { data: existingTeamResults } = await supabase
      .from("match_results")
      .select("id, team_id")
      .eq("match_id", matchId)
      .in("team_id", teamIdsToQuery);

    const existingTeamMap = new Map<string, string>(); // team_id -> record_id
    existingTeamResults?.forEach(r => {
      existingTeamMap.set(r.team_id, r.id);
    });

    const teamUpdates = [];
    const teamInserts = [];

    for (const r of resultsToInsert) {
      const recordId = existingTeamMap.get(r.team_id);
      if (recordId) {
        teamUpdates.push({
          id: recordId,
          match_id: matchId,
          team_id: r.team_id,
          kills: r.kills,
          placement: r.placement,
          points: r.points,
          penalty_points: r.penalty_points,
          penalty_reason: r.penalty_reason
        });
      } else {
        teamInserts.push({
          match_id: matchId,
          team_id: r.team_id,
          kills: r.kills,
          placement: r.placement,
          points: r.points,
          penalty_points: r.penalty_points,
          penalty_reason: r.penalty_reason
        });
      }
    }

    if (teamInserts.length > 0) {
      const { error: teamInsertError } = await supabase.from("match_results").insert(teamInserts);
      if (teamInsertError) {
        console.error("Failed to insert bulk team results:", teamInsertError);
        throw new Error("Failed to save team results");
      }
    }

    if (teamUpdates.length > 0) {
      const { error: teamUpdateError } = await supabase.from("match_results").upsert(teamUpdates);
      if (teamUpdateError) {
        console.error("Failed to update bulk team results:", teamUpdateError);
        throw new Error("Failed to save team results");
      }
    }
  }

  if (playerKillsToInsert.length > 0) {
    const playerIds = playerKillsToInsert.map(p => p.player_id);
    const { data: existingPlayerResults } = await supabase
      .from("match_player_results")
      .select("id, player_id, kills")
      .eq("match_id", matchId)
      .in("player_id", playerIds);

    const existingPlayerMap = new Map<string, { id: string; kills: number }>(); // player_id -> { id, kills }
    existingPlayerResults?.forEach(r => {
      existingPlayerMap.set(r.player_id, { id: r.id, kills: r.kills || 0 });
    });

    const playerUpdates = [];
    const playerInserts = [];

    for (const p of playerKillsToInsert) {
      const existing = existingPlayerMap.get(p.player_id);
      if (existing) {
        // Only update if the new kills value is higher or different
        if (p.kills !== existing.kills) {
          playerUpdates.push({
            id: existing.id,
            match_id: matchId,
            team_id: p.team_id,
            player_id: p.player_id,
            kills: p.kills
          });
        }
      } else {
        playerInserts.push({
          match_id: matchId,
          team_id: p.team_id,
          player_id: p.player_id,
          kills: p.kills
        });
      }
    }

    if (playerInserts.length > 0) {
      const { error: playerInsertError } = await supabase.from("match_player_results").insert(playerInserts);
      if (playerInsertError) {
        console.error("Failed to insert bulk player results:", playerInsertError);
      }
    }

    if (playerUpdates.length > 0) {
      const { error: playerUpdateError } = await supabase.from("match_player_results").upsert(playerUpdates);
      if (playerUpdateError) {
        console.error("Failed to update bulk player results:", playerUpdateError);
      }
    }
  }

  const { data: match } = await supabase
    .from("tournament_matches")
    .select("tournament_id, stage_id, stage_group_id, status")
    .eq("id", matchId)
    .single();

  if (match) {
    // If match was pending or active, mark it as completed now that scores have been submitted
    if (match.status !== "completed") {
      await supabase
        .from("tournament_matches")
        .update({ status: "completed" })
        .eq("id", matchId);
    }

    // If this match belongs to a qualifier group, auto-aggregate group standings
    if (match.stage_group_id) {
      try {
        await aggregateGroupScores(supabase, match.stage_group_id);
      } catch (aggErr) {
        console.error("Auto score aggregation failed:", aggErr);
      }
    }

    // Record audit event for score recording
    await logAuditEvent({
      actor_id: adminUser?.id || "system",
      actor_email: adminUser?.email || null,
      action: "match_scores_saved",
      entity_type: "match",
      entity_id: matchId,
      tournament_id: match.tournament_id,
      metadata: {
        results_count: resultsToInsert.length,
        player_kills_count: playerKillsToInsert.length,
        stage_group_id: match.stage_group_id || null,
        stage_id: match.stage_id || null,
      },
    });

    await Promise.all([
      sendRealtimeBroadcast(`live-leaderboard-${match.tournament_id}`, "score-update", {
        matchId,
        tournamentId: match.tournament_id,
        timestamp: Date.now(),
      }),
      sendRealtimeBroadcast("overlay-updates", "update_data", {
        slug: tourneyMeta?.slug,
        matchId,
        tournamentId: match.tournament_id,
        timestamp: Date.now(),
      }),
    ]);

    const orgMeta = Array.isArray(tourneyMeta?.organizations)
      ? tourneyMeta?.organizations[0]
      : tourneyMeta?.organizations;

    revalidateTag(`tournament_matches_${match.tournament_id}`);
    revalidateTag(`tournament_results_${match.tournament_id}`);
    if (match.stage_id) {
      revalidateTag(`tournament_${match.tournament_id}_stages`);
    }
    revalidatePath(`/admin/tournaments/${match.tournament_id}`);
    if (tourneyMeta?.slug) {
      revalidatePath(`/tournaments/${tourneyMeta.slug}`);
      revalidatePath(`/tournaments/${tourneyMeta.slug}/leaderboard`);
      if (orgMeta?.slug) {
        revalidatePath(`/o/${orgMeta.slug}/tournaments/${tourneyMeta.slug}`);
        revalidatePath(`/o/${orgMeta.slug}/tournaments/${tourneyMeta.slug}/leaderboard`);
        revalidatePath(`/o/${orgMeta.slug}/admin/matches/${matchId}/score`);
      }
    }
    revalidatePath(`/admin/matches/${matchId}/score`);
  }
}

export async function updateTournamentPrizeDistribution(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  const id = formData.get("id") as string;
  const prizeDistributionString = formData.get("prize_distribution") as string;
  
  let prize_distribution = {};
  try {
    prize_distribution = JSON.parse(prizeDistributionString);
  } catch (e) {
    throw new Error("Invalid prize distribution JSON");
  }

  const { data: updatedData, error } = await supabase
    .from("tournaments")
    .update({ prize_distribution })
    .eq("id", id)
    .select("slug")
    .single();

  if (error) {
    console.error("Failed to update prize distribution:", error);
    throw new Error("Failed to update prize distribution");
  }

  // Google Indexing submission for updated prize distribution (fire-and-forget)
  if (updatedData?.slug) {
    const urls = [
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}`,
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}/matches`,
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}/leaderboard`,
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}/register`
    ];
    notifyGoogleIndexingBatch(urls.map(u => ({ url: u, type: 'URL_UPDATED' }))).catch(err => {
      console.error("[Google Indexing] Failed to submit tournament URLs in updateTournamentPrizeDistribution:", err);
    });
  }

  revalidatePath(`/admin/tournaments/${id}`);
  revalidatePath(`/tournaments/${id}`);
}

async function generateAndPostNews(
  tournamentName: string, 
  game: string, 
  prizeWinners: Array<{ team_name: string; captain_name: string; position: number; prize: string | null }>
) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.warn("GROQ_API_KEY is not configured. Skipping automated news generation.");
      return;
    }

    const winnersListText = prizeWinners.map(w => 
      `- Rank ${w.position}: Team ${w.team_name} (Captain: ${w.captain_name}) - Prize: ${w.prize}`
    ).join("\n");

    const prompt = `You are a professional esports journalist writing for ${branding.appName}. 
Write a short, engaging, hype-filled news article celebrating the winners of our latest tournament.

Tournament Name: ${tournamentName}
Game: ${game}

Here is the list of teams that placed on the podium and won prizes from the prize pool:
${winnersListText}

The team placed in Rank 1 is the overall Champion.

Output format:
Return JSON only with two keys:
"title": "A short, catchy, action-packed esports news headline celebrating the tournament champion"
"content": "A 3-paragraph news article. Hype up the champion team, describe their dominance, and congratulate the other prize winners as well. Describe the intensity of the competition. Keep it under 250 words, professional yet exciting."

Do not wrap in markdown code blocks. Do not explain. Return raw JSON.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      throw new Error(`Groq request failed: ${await response.text()}`);
    }

    const data = await response.json();
    const resultText = data?.choices?.[0]?.message?.content;
    const { title, content } = JSON.parse(resultText);

    if (!title || !content) {
      throw new Error("Missing title or content in generated news");
    }

    const imageUrl = await fetchSteamGridImage(game);

    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${Date.now()}`;

    const supabase = createServiceClient();
    const { error } = await supabase
      .from("content")
      .insert({
        title,
        slug,
        thumbnail_url: imageUrl,
        content,
        type: "news",
        author: "SB Admin AI",
        published_at: new Date().toISOString()
      });

    if (error) throw error;
    console.log(`Successfully generated and posted news article for tournament ${tournamentName}`);
  } catch (err) {
    console.error("Error generating/posting news:", err);
  }
}

async function fetchSteamGridImage(gameName: string): Promise<string> {
  const defaultImage = "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&q=80&w=1000";
  try {
    const apiKey = process.env.STEAMGRIDDB_API_KEY;
    if (!apiKey) {
      // Local fallback mapping if SteamGridDB API key is missing
      const lower = gameName.toLowerCase();
      if (lower.includes("bgmi") || lower.includes("pubg")) {
        return "https://images.unsplash.com/photo-1627856013091-fed6e4e30025?auto=format&fit=crop&q=80&w=1000";
      } else if (lower.includes("valorant")) {
        return "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&q=80&w=1000";
      } else if (lower.includes("free fire") || lower.includes("freefire")) {
        return "https://images.unsplash.com/photo-1553481187-be93c21490a9?auto=format&fit=crop&q=80&w=1000";
      }
      return defaultImage;
    }

    // 1. Search for game on SteamGridDB
    let searchGame = gameName;
    if (gameName.toLowerCase().trim() === "bgmi") {
      searchGame = "PUBG: Battlegrounds";
    }

    const searchUrl = `https://www.steamgriddb.com/api/v2/search/autocomplete/${encodeURIComponent(searchGame)}`;
    const searchRes = await fetch(searchUrl, {
      headers: {
        "Authorization": `Bearer ${apiKey}`
      }
    });

    if (!searchRes.ok) return defaultImage;
    const searchData = await searchRes.json();
    if (!searchData.success || !searchData.data || searchData.data.length === 0) return defaultImage;

    const gameId = searchData.data[0].id;

    // 2. Fetch both heroes (banners) and grids (capsules) in parallel
    const [heroesRes, gridsRes] = await Promise.all([
      fetch(`https://www.steamgriddb.com/api/v2/heroes/game/${gameId}`, {
        headers: { "Authorization": `Bearer ${apiKey}` }
      }),
      fetch(`https://www.steamgriddb.com/api/v2/grids/game/${gameId}`, {
        headers: { "Authorization": `Bearer ${apiKey}` }
      })
    ]);

    let imagesList: any[] = [];

    if (heroesRes.ok) {
      const heroesData = await heroesRes.json();
      if (heroesData.success && heroesData.data) {
        imagesList = imagesList.concat(heroesData.data);
      }
    }

    if (gridsRes.ok) {
      const gridsData = await gridsRes.json();
      if (gridsData.success && gridsData.data) {
        imagesList = imagesList.concat(gridsData.data);
      }
    }

    if (imagesList.length === 0) return defaultImage;

    // Return a random image URL from the list
    const randomIndex = Math.floor(Math.random() * imagesList.length);
    return imagesList[randomIndex].url;
  } catch (err) {
    console.error("Error in fetchSteamGridImage:", err);
    return defaultImage;
  }
}

export async function completeTournamentWithNews(formData: FormData) {
  await requirePlatformAdmin();
  const supabase = createServiceClient();
  const id = formData.get("id") as string;
  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  const imageUrl = formData.get("imageUrl") as string;

  // 1. Update tournament status
  const { data: updatedData, error: statusError } = await supabase
    .from("tournaments")
    .update({ status: "completed" })
    .eq("id", id)
    .select("slug")
    .single();

  if (statusError) {
    console.error("Failed to complete tournament status:", statusError);
    throw new Error("Failed to complete tournament");
  }

  // Google Indexing submission for completed tournament (fire-and-forget)
  if (updatedData?.slug) {
    const urls = [
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}`,
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}/matches`,
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}/leaderboard`,
      `${branding.urls.appUrl}/tournaments/${updatedData.slug}/register`
    ];
    notifyGoogleIndexingBatch(urls.map(u => ({ url: u, type: 'URL_UPDATED' }))).catch(err => {
      console.error("[Google Indexing] Failed to submit tournament URLs in completeTournamentWithNews:", err);
    });
  }

  // 2. Automatically set live stream status to inactive
  await supabase
    .from("content")
    .update({ content: "false" })
    .eq("slug", `tournament-${id}-live-stream-active`);

  // 3. Insert news article if provided
  if (title && content) {
    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${Date.now()}`;
    const { error: newsError } = await supabase
      .from("content")
      .insert({
        title,
        slug,
        thumbnail_url: imageUrl || "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&q=80&w=1000",
        content,
        type: "news",
        author: "SB Admin AI",
        published_at: new Date().toISOString()
      });

    if (newsError) {
      console.error("Failed to insert news article on completion:", newsError);
    }
  }

  if (updatedData?.slug) {
    revalidateTag(`tournament_${updatedData.slug}`);
  }
  revalidateTag("tournaments");
  revalidateTag("news");
  revalidateTag(`content_tournament-${id}-live-stream-active`);

  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/tournaments/${id}`);
  revalidatePath(`/tournaments/${id}`);
}

export async function realignTournamentSlots(formData: FormData) {
  await requirePlatformAdmin();
  const tournamentId = formData.get("tournamentId") as string;
  const supabase = createServiceClient();

  // Fetch tournament info
  const { data: tournament } = await supabase
    .from("tournaments")
    .select("game, is_multi_stage")
    .eq("id", tournamentId)
    .single();

  if (!tournament) throw new Error("Tournament not found");
  if (tournament.is_multi_stage) {
    // Multi-stage tournaments assign slots per group stage, not globally on tournament_teams
    return;
  }

  const game = tournament.game;

  // Clear slots for all non-verified teams to avoid conflicts
  await supabase
    .from("tournament_teams")
    .update({ room_slot: null })
    .eq("tournament_id", tournamentId)
    .neq("payment_status", "verified");

  // Fetch all verified teams ordered by current slot, then by creation date
  const { data: verifiedTeams } = await supabase
    .from("tournament_teams")
    .select("id, room_slot")
    .eq("tournament_id", tournamentId)
    .eq("payment_status", "verified")
    .order("room_slot", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });

  if (!verifiedTeams || verifiedTeams.length === 0) return;

  const startingSlot = game === "Free Fire" ? 1 : 5;
  
  // Re-sequence slots sequentially without gaps
  for (let i = 0; i < verifiedTeams.length; i++) {
    const expectedSlot = startingSlot + i;
    if (verifiedTeams[i].room_slot !== expectedSlot) {
      await supabase
        .from("tournament_teams")
        .update({ room_slot: expectedSlot })
        .eq("id", verifiedTeams[i].id);
    }
  }

  revalidateTag(`tournament_teams_${tournamentId}`);

  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/tournaments/${tournamentId}`);
}

// ----------------------------------------------------
// DISQUALIFICATION & BAN SYSTEM ACTIONS
// ----------------------------------------------------

export async function disqualifyTeam(formData: FormData) {
  await requirePlatformAdmin();
  const tournamentId = formData.get("tournamentId") as string;
  const teamId = formData.get("teamId") as string;
  const reason = (formData.get("reason") as string) || "Rule Violation";
  const escalateBan = formData.get("escalateBan") === "true";
  const banType = (formData.get("banType") as string) || "permanent";
  const durationDays = parseInt((formData.get("durationDays") as string) || "30", 10);
  const evidenceUrl = (formData.get("evidenceUrl") as string) || null;

  const supabase = createServiceClient();
  const now = new Date().toISOString();

  // Fetch team and player info
  const { data: team, error: teamErr } = await supabase
    .from("tournament_teams")
    .select("id, user_id, team_name, whatsapp, tournament_id")
    .eq("id", teamId)
    .single();

  if (teamErr || !team) {
    throw new Error(`Team not found (ID: ${teamId}): ${teamErr?.message || "No matching team record"}`);
  }

  // Safely fetch tournament name if present
  let tourneyName = "Tournament";
  if (team.tournament_id || tournamentId) {
    const { data: tourney } = await supabase
      .from("tournaments")
      .select("name")
      .eq("id", team.tournament_id || tournamentId)
      .single();
    if (tourney?.name) tourneyName = tourney.name;
  }

  const { data: players } = await supabase
    .from("tournament_players")
    .select("id, player_name")
    .eq("tournament_team_id", teamId);

  // Update team to disqualified & release room_slot
  const { error: updateTeamErr } = await supabase
    .from("tournament_teams")
    .update({
      is_disqualified: true,
      disqualification_reason: reason,
      disqualified_at: now,
      room_slot: null,
    })
    .eq("id", teamId);

  if (updateTeamErr) throw new Error("Failed to disqualify team: " + updateTeamErr.message);

  // Update players associated with team
  await supabase
    .from("tournament_players")
    .update({
      is_disqualified: true,
      disqualification_reason: reason,
      disqualified_at: now,
    })
    .eq("tournament_team_id", teamId);

  // Escalate to Global Ban if selected
  if (escalateBan) {
    let expiresAt: string | null = null;
    if (banType === "temporary") {
      const expDate = new Date();
      expDate.setDate(expDate.getDate() + durationDays);
      expiresAt = expDate.toISOString();
    }

    const banEntries: any[] = [];

    // Ban User Account if exists
    if (team.user_id) {
      banEntries.push({
        entity_type: "user_id",
        entity_value: team.user_id,
        reason: `Disqualified from tournament: ${reason}`,
        evidence_url: evidenceUrl,
        ban_type: banType,
        expires_at: expiresAt,
        is_active: true,
      });
    }

    // Ban WhatsApp Number
    if (team.whatsapp) {
      banEntries.push({
        entity_type: "whatsapp",
        entity_value: team.whatsapp,
        reason: `Disqualified from tournament: ${reason}`,
        evidence_url: evidenceUrl,
        ban_type: banType,
        expires_at: expiresAt,
        is_active: true,
      });
    }

    // Ban Team Name
    if (team.team_name) {
      banEntries.push({
        entity_type: "team_name",
        entity_value: team.team_name,
        reason: `Disqualified from tournament: ${reason}`,
        evidence_url: evidenceUrl,
        ban_type: banType,
        expires_at: expiresAt,
        is_active: true,
      });
    }

    // Ban Player IGNs
    if (players && players.length > 0) {
      for (const player of players) {
        if (player.player_name) {
          banEntries.push({
            entity_type: "player_ign",
            entity_value: player.player_name,
            reason: `Disqualified from tournament: ${reason}`,
            evidence_url: evidenceUrl,
            ban_type: banType,
            expires_at: expiresAt,
            is_active: true,
          });
        }
      }
    }

    if (banEntries.length > 0) {
      await supabase.from("banned_entities").insert(banEntries);
    }
  }

  // Notify team captain
  if (team.user_id) {
    try {
      const { broadcastNotification } = await import("@/lib/broadcast-notifications");
      await broadcastNotification({
        target: "user",
        userId: team.user_id,
        title: "Team Disqualified",
        message: `Your team "${team.team_name}" was disqualified from "${tourneyName}". Reason: ${reason}`,
        type: "team_rejected",
        link: "/profile",
      });
    } catch (notifErr) {
      console.error("Failed to broadcast DQ notification:", notifErr);
    }
  }

  // If team is currently in an active stage group, immediately recalculate group scores
  try {
    const { data: sgtRows } = await supabase
      .from("stage_group_teams")
      .select("stage_group_id")
      .eq("team_id", teamId);

    if (sgtRows && sgtRows.length > 0) {
      const { aggregateGroupScores } = await import("@/lib/qualifier-engine");
      for (const row of sgtRows) {
        await aggregateGroupScores(supabase, row.stage_group_id);
      }
    }
  } catch (aggErr) {
    console.error("Failed to auto-recalculate group scores after DQ:", aggErr);
  }

  const targetTourneyId = tournamentId || team.tournament_id;
  if (targetTourneyId) {
    revalidateTag(`tournament_teams_${targetTourneyId}`);
    revalidateTag(`tournament_players_${targetTourneyId}`);
    revalidatePath(`/admin/tournaments/${targetTourneyId}`);
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/bans");
}

export async function reinstateTeam(formData: FormData) {
  await requirePlatformAdmin();
  const tournamentId = formData.get("tournamentId") as string;
  const teamId = formData.get("teamId") as string;
  const liftGlobalBans = formData.get("liftGlobalBans") === "true";

  const supabase = createServiceClient();

  // Fetch team details for lifting global bans if requested
  const { data: team } = await supabase
    .from("tournament_teams")
    .select("user_id, team_name, whatsapp")
    .eq("id", teamId)
    .single();

  const { data: players } = await supabase
    .from("tournament_players")
    .select("player_name")
    .eq("tournament_team_id", teamId);

  // Reset team disqualification status
  const { error: teamErr } = await supabase
    .from("tournament_teams")
    .update({
      is_disqualified: false,
      disqualification_reason: null,
      disqualified_at: null,
    })
    .eq("id", teamId);

  if (teamErr) throw new Error("Failed to reinstate team: " + teamErr.message);

  // Reset players in tournament
  await supabase
    .from("tournament_players")
    .update({
      is_disqualified: false,
      disqualification_reason: null,
      disqualified_at: null,
    })
    .eq("tournament_team_id", teamId);

  // Lift associated global bans if requested
  if (liftGlobalBans && team) {
    const valuesToUnban: string[] = [];
    if (team.user_id) valuesToUnban.push(team.user_id);
    if (team.whatsapp) valuesToUnban.push(team.whatsapp);
    if (team.team_name) valuesToUnban.push(team.team_name);
    if (players && players.length > 0) {
      players.forEach((p) => {
        if (p.player_name) valuesToUnban.push(p.player_name);
      });
    }

    if (valuesToUnban.length > 0) {
      await supabase
        .from("banned_entities")
        .update({ is_active: false })
        .in("entity_value", valuesToUnban);
    }
  }

  // If team is in a stage group, recalculate group scores immediately
  try {
    const { data: sgtRows } = await supabase
      .from("stage_group_teams")
      .select("stage_group_id")
      .eq("team_id", teamId);

    if (sgtRows && sgtRows.length > 0) {
      const { aggregateGroupScores } = await import("@/lib/qualifier-engine");
      for (const row of sgtRows) {
        await aggregateGroupScores(supabase, row.stage_group_id);
      }
    }
  } catch (aggErr) {
    console.error("Failed to auto-recalculate group scores after reinstatement:", aggErr);
  }

  revalidateTag(`tournament_teams_${tournamentId}`);
  revalidateTag(`tournament_players_${tournamentId}`);

  revalidatePath("/admin", "layout");
  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/admin/bans");
}

export async function disqualifyPlayer(formData: FormData) {
  await requirePlatformAdmin();
  const tournamentId = formData.get("tournamentId") as string;
  const playerId = formData.get("playerId") as string;
  const reason = (formData.get("reason") as string) || "Individual Violation";
  const escalateBan = formData.get("escalateBan") === "true";
  const banType = (formData.get("banType") as string) || "permanent";
  const durationDays = parseInt((formData.get("durationDays") as string) || "30", 10);

  const supabase = createServiceClient();
  const now = new Date().toISOString();

  const { data: player } = await supabase
    .from("tournament_players")
    .select("player_name")
    .eq("id", playerId)
    .single();

  if (!player) throw new Error("Player not found");

  await supabase
    .from("tournament_players")
    .update({
      is_disqualified: true,
      disqualification_reason: reason,
      disqualified_at: now,
    })
    .eq("id", playerId);

  if (escalateBan && player.player_name) {
    let expiresAt: string | null = null;
    if (banType === "temporary") {
      const expDate = new Date();
      expDate.setDate(expDate.getDate() + durationDays);
      expiresAt = expDate.toISOString();
    }

    await supabase.from("banned_entities").insert({
      entity_type: "player_ign",
      entity_value: player.player_name,
      reason: `Player Disqualified: ${reason}`,
      ban_type: banType,
      expires_at: expiresAt,
      is_active: true,
    });
  }

  revalidateTag(`tournament_players_${tournamentId}`);
  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/admin/bans");
}

export async function reinstatePlayer(formData: FormData) {
  await requirePlatformAdmin();
  const tournamentId = formData.get("tournamentId") as string;
  const playerId = formData.get("playerId") as string;

  const supabase = createServiceClient();

  await supabase
    .from("tournament_players")
    .update({
      is_disqualified: false,
      disqualification_reason: null,
      disqualified_at: null,
    })
    .eq("id", playerId);

  revalidateTag(`tournament_players_${tournamentId}`);
  revalidatePath(`/admin/tournaments/${tournamentId}`);
}

export async function createGlobalBan(formData: FormData) {
  await requirePlatformAdmin();
  const entityType = formData.get("entityType") as string;
  const entityValue = (formData.get("entityValue") as string)?.trim();
  const reason = (formData.get("reason") as string)?.trim();
  const game = (formData.get("game") as string) || "ALL";
  const banType = (formData.get("banType") as string) || "permanent";
  const durationDays = parseInt((formData.get("durationDays") as string) || "30", 10);
  const evidenceUrl = (formData.get("evidenceUrl") as string)?.trim() || null;

  if (!entityType || !entityValue || !reason) {
    throw new Error("Missing required fields for ban creation");
  }

  const supabase = createServiceClient();

  let expiresAt: string | null = null;
  if (banType === "temporary") {
    const expDate = new Date();
    expDate.setDate(expDate.getDate() + durationDays);
    expiresAt = expDate.toISOString();
  }

  const { error } = await supabase.from("banned_entities").insert({
    entity_type: entityType,
    entity_value: entityValue,
    reason,
    game,
    evidence_url: evidenceUrl,
    ban_type: banType,
    expires_at: expiresAt,
    is_active: true,
  });

  if (error) throw new Error("Failed to create ban: " + error.message);

  revalidatePath("/admin/bans");
}

export async function revokeGlobalBan(formData: FormData) {
  await requirePlatformAdmin();
  const banId = formData.get("banId") as string;
  const supabase = createServiceClient();

  const { error } = await supabase
    .from("banned_entities")
    .update({ is_active: false })
    .eq("id", banId);

  if (error) throw new Error("Failed to revoke ban: " + error.message);

  revalidatePath("/admin/bans");
}

export async function reactivateGlobalBan(formData: FormData) {
  await requirePlatformAdmin();
  const banId = formData.get("banId") as string;
  const supabase = createServiceClient();

  const { error } = await supabase
    .from("banned_entities")
    .update({ is_active: true })
    .eq("id", banId);

  if (error) throw new Error("Failed to reactivate ban: " + error.message);

  revalidatePath("/admin/bans");
}

