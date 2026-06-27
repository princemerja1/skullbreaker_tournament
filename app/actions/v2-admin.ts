"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { uploadTeamLogo } from "@/lib/registration";

// 1. Verifications
export async function verifyPayment(formData: FormData) {
  const teamId = formData.get("teamId") as string;
  const action = formData.get("action") as string;
  
  const supabase = createServiceClient();
  const status = action === "approve" ? "verified" : "rejected";

  let roomSlot = null;
  const updateData: any = { payment_status: status };

  if (action === "approve") {
    // Fetch team and tournament info
    const { data: teamData } = await supabase
      .from("tournament_teams")
      .select("registration_id, tournament_id, tournaments(game, slug, registration_seq)")
      .eq("id", teamId)
      .single();

    const tournamentInfo = teamData?.tournaments as any;
    const game = Array.isArray(tournamentInfo) ? tournamentInfo[0]?.game : tournamentInfo?.game;
    const slug = Array.isArray(tournamentInfo) ? tournamentInfo[0]?.slug : tournamentInfo?.slug;
    const seq = Array.isArray(tournamentInfo) ? tournamentInfo[0]?.registration_seq : tournamentInfo?.registration_seq;

    // Generate Final Registration ID if it's currently pending
    if (teamData?.registration_id?.startsWith("PENDING-")) {
      const newSeq = (seq || 0) + 1;
      const finalRegId = `${slug.toUpperCase()}-${newSeq.toString().padStart(4, '0')}`;
      
      // Update seq in tournaments table
      await supabase.from("tournaments").update({ registration_seq: newSeq }).eq("id", teamData.tournament_id);
      
      updateData.registration_id = finalRegId;
    }

    if (game === "BGMI") {
      // Get all existing room slots for this tournament
      const { data: existingTeams } = await supabase
        .from("tournament_teams")
        .select("room_slot")
        .eq("tournament_id", teamData!.tournament_id)
        .not("room_slot", "is", null);

      const usedSlots = new Set(existingTeams?.map(t => t.room_slot) || []);
      let nextSlot = 5; // Start from slot 5
      while (usedSlots.has(nextSlot)) {
        nextSlot++;
      }
      roomSlot = nextSlot;
    }
  }

  if (roomSlot !== null) {
    updateData.room_slot = roomSlot;
  }

  const { error } = await supabase
    .from("tournament_teams")
    .update(updateData)
    .eq("id", teamId);

  if (error) {
    console.error("Failed to verify payment:", error);
    throw new Error("Failed to verify payment");
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/tournaments", "layout");
}

// 2. Tournament CRUD
export async function createTournament(formData: FormData) {
  const supabase = createServiceClient();
  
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
    alive_players: {
      "51408eed-8131-4377-99d7-a99b99f8f8ab": true,
      "65a6d34f-d71d-4ee0-a6c3-ff174a6c91bb": true,
      "7f940da1-8d53-48f8-9079-d059c6ca3799": true,
      "e400409c-3126-4e46-b002-0b02086fe8e2": true,
      "fa5784b6-228f-4806-8081-78283a6fb7fc": true
    },
    overlay_round: "Round 1"
  };

  let tournamentFormat = format;
  let pointSystem = undefined;
  if (game === "BGMI") {
    tournamentFormat = "points";
    pointSystem = bgmiPointsDefault;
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
      max_teams: maxTeams,
      start_date: startDate || null,
      banner_url: bannerUrl || null,
      whatsapp_group_link: whatsappGroupLink || null,
      status: "upcoming",
      ...(pointSystem ? { point_system: pointSystem } : {})
    }])
    .select()
    .single();

  if (error) {
    console.error("Failed to create tournament:", error);
    throw new Error("Failed to create tournament");
  }

  revalidatePath("/admin/tournaments");
  redirect("/admin/tournaments");
}

export async function updateTournament(formData: FormData) {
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
      ...(pointSystem ? { point_system: pointSystem } : {})
    })
    .eq("id", id);

  if (error) {
    console.error("Failed to update tournament:", error);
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

  revalidatePath("/admin", "layout");
  redirect(`/admin/tournaments/${id}`);
}

export async function updateTournamentStatus(formData: FormData) {
  const supabase = createServiceClient();
  const id = formData.get("id") as string;
  const status = formData.get("status") as string;

  const { error } = await supabase
    .from("tournaments")
    .update({ status })
    .eq("id", id);

  if (error) {
    console.error("Failed to update status:", error);
    throw new Error("Failed to update status");
  }

  if (status === "completed") {
    // Automatically set live stream status to inactive when tournament is completed
    await supabase
      .from("cms_content")
      .update({ content: "false" })
      .eq("slug", `tournament-${id}-live-stream-active`);
  }

  revalidatePath("/admin", "layout");
}

export async function generateTournamentMatch(formData: FormData) {
  const supabase = createServiceClient();
  
  const tournamentId = formData.get("tournament_id") as string;
  const roundName = formData.get("round_name") as string;
  const mapName = formData.get("map_name") as string;
  const scheduledTime = formData.get("scheduled_time") as string;

  const { error } = await supabase
    .from("tournament_matches")
    .insert([{
      tournament_id: tournamentId,
      round_name: roundName,
      map_name: mapName,
      scheduled_time: scheduledTime || null,
      status: "pending"
    }]);

  if (error) {
    console.error("Failed to generate match:", error);
    throw new Error("Failed to generate match");
  }

  revalidatePath("/admin", "layout");
}

export async function deleteMatch(formData: FormData) {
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

  revalidatePath(`/admin/tournaments/${tournamentId}`);
}

export async function updateMatchTime(formData: FormData) {
  const supabase = createServiceClient();
  const matchId = formData.get("match_id") as string;
  const tournamentId = formData.get("tournament_id") as string;
  const scheduledTime = formData.get("scheduled_time") as string;

  const { error } = await supabase
    .from("tournament_matches")
    .update({ scheduled_time: scheduledTime || null })
    .eq("id", matchId);

  if (error) {
    console.error("Failed to update match time:", error);
    throw new Error("Failed to update match time");
  }

  revalidatePath(`/admin/tournaments/${tournamentId}`);
}

// 3. Match Management
export async function updateMatchRoom(formData: FormData) {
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
    .select("tournament_id")
    .eq("id", matchId)
    .single();

  if (match) {
    revalidatePath(`/admin/tournaments/${match.tournament_id}`);
    redirect(`/admin/tournaments/${match.tournament_id}?tab=matches`);
  }
}

export async function submitMatchScore(formData: FormData) {
  const supabase = createServiceClient();
  
  const matchId = formData.get("match_id") as string;
  const teamId = formData.get("team_id") as string;
  const kills = parseInt(formData.get("kills") as string) || 0;
  const placement = parseInt(formData.get("placement") as string) || 0;
  const points = parseInt(formData.get("points") as string) || 0;

  // 1. Save Team Result
  const { error: teamError } = await supabase
    .from("match_results")
    .upsert({
      match_id: matchId,
      team_id: teamId,
      kills,
      placement,
      points,
    }, { onConflict: "match_id,team_id" });

  if (teamError) {
    console.error("Failed to submit team score:", teamError);
    throw new Error("Failed to submit team score");
  }

  // 2. Save Player Results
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
      console.error("Failed to submit player scores:", playerError);
      // We don't throw here to avoid failing the whole request if just player stats fail
    }
  }

  const { data: match } = await supabase
    .from("tournament_matches")
    .select("tournament_id")
    .eq("id", matchId)
    .single();

  if (match) {
    revalidatePath(`/admin/tournaments/${match.tournament_id}`);
    redirect(`/admin/tournaments/${match.tournament_id}?tab=matches`);
  }
}

// 4. Content Management System (CMS)
export async function createContent(formData: FormData) {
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

  revalidatePath("/admin/cms");
  redirect("/admin/cms");
}

export async function updateContent(formData: FormData) {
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

  revalidatePath("/admin/cms", "layout");
  redirect("/admin/cms");
}

export async function deleteContent(formData: FormData) {
  const supabase = createServiceClient();
  const id = formData.get("id") as string;

  const { error } = await supabase
    .from("content")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Failed to delete content:", error);
    throw new Error("Failed to delete content");
  }

  revalidatePath("/admin/cms", "layout");
}

export async function createOrgTeam(formData: FormData) {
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
  revalidatePath("/rosters");
  redirect("/admin/cms");
}

export async function createOrgPlayer(formData: FormData) {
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
  revalidatePath("/creators");
  redirect("/admin/cms");
}

export async function updateOrgPlayer(formData: FormData) {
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
  revalidatePath("/rosters", "layout");
  revalidatePath("/creators", "layout");
  redirect("/admin/cms");
}

export async function deleteOrgPlayer(formData: FormData) {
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
  revalidatePath("/rosters", "layout");
  revalidatePath("/creators", "layout");
}

export async function createSponsor(formData: FormData) {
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
  const supabase = createServiceClient();
  const id = formData.get("id") as string;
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
    .select("tournament_id")
    .eq("id", id)
    .single();

  if (match) {
    revalidatePath(`/admin/tournaments/${match.tournament_id}`);
    revalidatePath(`/tournaments/${match.tournament_id}/matches`);
    revalidatePath(`/tournaments/${match.tournament_id}/leaderboard`);
  }
}

export async function bulkSubmitMatchScores(formData: FormData) {
  const supabase = createServiceClient();
  
  const matchId = formData.get("match_id") as string;
  const teamIdsStr = formData.get("team_ids") as string;
  if (!teamIdsStr) return;
  
  const teamIds = teamIdsStr.split(",");

  const resultsToInsert = [];
  const playerKillsToInsert = [];

  for (const teamId of teamIds) {
    const placementStr = formData.get(`placement_${teamId}`);

    const placement = parseInt(placementStr as string) || 0;
    const kills = parseInt(formData.get(`kills_${teamId}`) as string) || 0;
    const points = parseInt(formData.get(`points_${teamId}`) as string) || 0;

    resultsToInsert.push({
      match_id: matchId,
      team_id: teamId,
      kills,
      placement,
      points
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
    const { error: teamError } = await supabase
      .from("match_results")
      .upsert(resultsToInsert, { onConflict: "match_id,team_id" });

    if (teamError) {
      console.error("Failed to save bulk team results:", teamError);
      throw new Error("Failed to save team results");
    }
  }

  if (playerKillsToInsert.length > 0) {
    const { error: playerError } = await supabase
      .from("match_player_results")
      .upsert(playerKillsToInsert, { onConflict: "match_id,player_id" });

    if (playerError) {
      console.error("Failed to save bulk player results:", playerError);
    }
  }

  const { data: match } = await supabase
    .from("tournament_matches")
    .select("tournament_id")
    .eq("id", matchId)
    .single();

  if (match) {
    revalidatePath(`/admin/tournaments/${match.tournament_id}`);
    revalidatePath(`/tournaments/${match.tournament_id}/leaderboard`);
    revalidatePath(`/admin/matches/${matchId}/score`);
  }
}

export async function updateTournamentPrizeDistribution(formData: FormData) {
  const supabase = createServiceClient();
  const id = formData.get("id") as string;
  const prizeDistributionString = formData.get("prize_distribution") as string;
  
  let prize_distribution = {};
  try {
    prize_distribution = JSON.parse(prizeDistributionString);
  } catch (e) {
    throw new Error("Invalid prize distribution JSON");
  }

  const { error } = await supabase
    .from("tournaments")
    .update({ prize_distribution })
    .eq("id", id);

  if (error) {
    console.error("Failed to update prize distribution:", error);
    throw new Error("Failed to update prize distribution");
  }

  revalidatePath(`/admin/tournaments/${id}`);
  revalidatePath(`/tournaments/${id}`);
}

