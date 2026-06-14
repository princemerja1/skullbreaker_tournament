"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import {
  createAdminSession,
  destroyAdminSession,
  isAdminAuthenticated,
  verifyAdminPassword,
} from "@/lib/auth";
import { recalculateRanks } from "@/lib/leaderboard";
import { adminLoginSchema, leaderboardUpdateSchema, settingsUpdateSchema } from "@/lib/validators";
import { getPlacementPoints } from "@/lib/utils";

export async function adminLogin(
  formData: FormData
): Promise<{ error: string } | void> {
  const parsed = adminLoginSchema.safeParse({
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Invalid password" };
  }
  if (!verifyAdminPassword(parsed.data.password)) {
    return { error: "Incorrect password" };
  }
  await createAdminSession();
  redirect("/secret-admin");
}

export async function adminLogout() {
  await destroyAdminSession();
  redirect("/secret-admin/login");
}

async function requireAdmin() {
  const ok = await isAdminAuthenticated();
  if (!ok) redirect("/secret-admin/login");
}

export async function deleteTeam(teamId: string) {
  await requireAdmin();
  const supabase = createServiceClient();
  await supabase.from("teams").delete().eq("id", teamId);
  revalidatePath("/");
  revalidatePath("/teams");
  revalidatePath("/leaderboard");
  revalidatePath("/secret-admin");
}

export async function updateLeaderboardScore(formData: FormData) {
  await requireAdmin();

  const parsed = leaderboardUpdateSchema.safeParse({
    team_id: formData.get("team_id"),
    r1_kills: formData.get("r1_kills"),
    r1_rank: formData.get("r1_rank"),
    r2_kills: formData.get("r2_kills"),
    r2_rank: formData.get("r2_rank"),
    r3_kills: formData.get("r3_kills"),
    r3_rank: formData.get("r3_rank"),
  });
  if (!parsed.success) {
    return { error: "Invalid score data" };
  }

  const { team_id, r1_kills, r1_rank, r2_kills, r2_rank, r3_kills, r3_rank } = parsed.data;
  
  const r1_placement = getPlacementPoints(r1_rank);
  const r2_placement = getPlacementPoints(r2_rank);
  const r3_placement = getPlacementPoints(r3_rank);

  const total_kills = r1_kills + r2_kills + r3_kills;
  const total_placement = r1_placement + r2_placement + r3_placement;
  const total_points = total_kills + total_placement;

  const supabase = createServiceClient();

  const { error } = await supabase
    .from("leaderboard")
    .update({
      r1_kills,
      r1_rank,
      r2_kills,
      r2_rank,
      r3_kills,
      r3_rank,
      total_kills,
      total_placement,
      total_points,
      updated_at: new Date().toISOString(),
    })
    .eq("team_id", team_id);

  if (error) return { error: error.message };

  await recalculateRanks();

  revalidatePath("/leaderboard");
  revalidatePath("/secret-admin");
  return { success: true };
}

export async function updateSettings(formData: FormData) {
  await requireAdmin();
  const parsed = settingsUpdateSchema.safeParse({
    tournament_name: formData.get("tournament_name"),
    entry_fee: formData.get("entry_fee"),
    max_teams: formData.get("max_teams"),
    tournament_date: formData.get("tournament_date"),
    banner_url: formData.get("banner_url") || "",
    tournament_status: formData.get("tournament_status"),
    tournament_started: formData.get("tournament_started") === "on",
    r1_map: formData.get("r1_map") || undefined,
    r2_map: formData.get("r2_map") || undefined,
    r3_map: formData.get("r3_map") || undefined,
    r1_room_id: formData.get("r1_room_id")?.toString() || undefined,
    r1_room_pass: formData.get("r1_room_pass")?.toString() || undefined,
    r2_room_id: formData.get("r2_room_id")?.toString() || undefined,
    r2_room_pass: formData.get("r2_room_pass")?.toString() || undefined,
    r3_room_id: formData.get("r3_room_id")?.toString() || undefined,
    r3_room_pass: formData.get("r3_room_pass")?.toString() || undefined,
    whatsapp_group_link: formData.get("whatsapp_group_link")?.toString() || undefined,
    active_round: formData.get("active_round") || undefined,
    prize_1: formData.get("prize_1") || undefined,
    prize_2: formData.get("prize_2") || undefined,
    prize_3: formData.get("prize_3") || undefined,
    prize_4: formData.get("prize_4") || undefined,
  });
  if (!parsed.success) {
    return { error: "Invalid settings" };
  }

  const supabase = createServiceClient();
  const { data: current } = await supabase
    .from("settings")
    .select("*")
    .limit(1)
    .single();

  const row = {
    ...parsed.data,
    tournament_date: new Date(parsed.data.tournament_date).toISOString(),
    banner_url: parsed.data.banner_url || null,
    tournament_started: parsed.data.tournament_started ?? current?.tournament_started ?? false,
    r1_map: parsed.data.r1_map ?? current?.r1_map ?? "Erangel",
    r2_map: parsed.data.r2_map ?? current?.r2_map ?? "Miramar",
    r3_map: parsed.data.r3_map ?? current?.r3_map ?? "Sanhok",
    r1_room_id: (parsed.data.r1_room_id?.trim() || current?.r1_room_id) ?? null,
    r1_room_pass: (parsed.data.r1_room_pass?.trim() || current?.r1_room_pass) ?? null,
    r2_room_id: (parsed.data.r2_room_id?.trim() || current?.r2_room_id) ?? null,
    r2_room_pass: (parsed.data.r2_room_pass?.trim() || current?.r2_room_pass) ?? null,
    r3_room_id: (parsed.data.r3_room_id?.trim() || current?.r3_room_id) ?? null,
    r3_room_pass: (parsed.data.r3_room_pass?.trim() || current?.r3_room_pass) ?? null,
    whatsapp_group_link: (parsed.data.whatsapp_group_link?.trim() || current?.whatsapp_group_link) ?? null,
    active_round: parsed.data.active_round ?? current?.active_round ?? "overall",
    prize_1: parsed.data.prize_1 ?? current?.prize_1 ?? null,
    prize_2: parsed.data.prize_2 ?? current?.prize_2 ?? null,
    prize_3: parsed.data.prize_3 ?? current?.prize_3 ?? null,
    prize_4: parsed.data.prize_4 ?? current?.prize_4 ?? null,
    updated_at: new Date().toISOString(),
  };

  if (current?.id) {
    await supabase.from("settings").update(row).eq("id", current.id);
  } else {
    await supabase.from("settings").insert(row);
  }

  revalidatePath("/");
  revalidatePath("/register");
  revalidatePath("/secret-admin");
  revalidatePath("/leaderboard");
  return { success: true };
}

export async function getAdminTeams() {
  await requireAdmin();
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("teams")
    .select(`
      *,
      players ( id, player_name, is_substitute, r1_kills, r2_kills, r3_kills ),
      leaderboard (
        r1_kills,
        r1_rank,
        r2_kills,
        r2_rank,
        r3_kills,
        r3_rank,
        total_kills,
        total_placement,
        total_points,
        rank
      )
    `)
    .neq("payment_status", "failed")
    .order("created_at", { ascending: true });
  return data ?? [];
}

export async function exportTeamsCsv(): Promise<string> {
  await requireAdmin();
  const teams = await getAdminTeams();
  const headers = [
    "registration_id",
    "team_name",
    "captain_name",
    "whatsapp",
    "payment_status",
    "payment_id",
    "created_at",
  ];
  const rows = teams.map((t) =>
    [
      t.registration_id,
      t.team_name,
      t.captain_name,
      t.whatsapp,
      t.payment_status,
      t.payment_id ?? "",
      t.created_at,
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

export async function updateAllLeaderboardScores(formData: FormData) {
  await requireAdmin();
  const supabase = createServiceClient();
  
  const teamIds = new Set<string>();
  const playerUpdates = new Map<string, any>();
  
  for (const [key, value] of Array.from(formData.entries())) {
    const teamMatch = key.match(/^team_([a-f0-9-]+)_r1_kills$/);
    if (teamMatch) {
      teamIds.add(teamMatch[1]);
    }

    const playerMatch = key.match(/^player_([a-f0-9-]+)_r([123])_kills$/);
    if (playerMatch) {
      const playerId = playerMatch[1];
      const roundNum = playerMatch[2];
      const kills = parseInt(value as string) || 0;
      
      if (!playerUpdates.has(playerId)) {
        playerUpdates.set(playerId, { id: playerId });
      }
      playerUpdates.get(playerId)[`r${roundNum}_kills`] = kills;
    }
  }

  // 1. Update player kills concurrently
  const playerPromises = [];
  for (const player of playerUpdates.values()) {
    const updateData: any = {};
    if (player.r1_kills !== undefined) updateData.r1_kills = player.r1_kills;
    if (player.r2_kills !== undefined) updateData.r2_kills = player.r2_kills;
    if (player.r3_kills !== undefined) updateData.r3_kills = player.r3_kills;

    if (Object.keys(updateData).length > 0) {
      playerPromises.push(
        supabase.from("players").update(updateData).eq("id", player.id)
      );
    }
  }
  await Promise.all(playerPromises);

  // 2. Prepare bulk update for leaderboard
  const leaderboardUpserts = [];
  for (const teamId of teamIds) {
    const r1_kills = parseInt(formData.get(`team_${teamId}_r1_kills`) as string) || 0;
    const r1_rank = parseInt(formData.get(`team_${teamId}_r1_rank`) as string) || 0;
    const r2_kills = parseInt(formData.get(`team_${teamId}_r2_kills`) as string) || 0;
    const r2_rank = parseInt(formData.get(`team_${teamId}_r2_rank`) as string) || 0;
    const r3_kills = parseInt(formData.get(`team_${teamId}_r3_kills`) as string) || 0;
    const r3_rank = parseInt(formData.get(`team_${teamId}_r3_rank`) as string) || 0;

    const r1_placement = getPlacementPoints(r1_rank);
    const r2_placement = getPlacementPoints(r2_rank);
    const r3_placement = getPlacementPoints(r3_rank);

    const total_kills = r1_kills + r2_kills + r3_kills;
    const total_placement = r1_placement + r2_placement + r3_placement;
    const total_points = total_kills + total_placement;

    leaderboardUpserts.push({
      team_id: teamId,
      r1_kills,
      r1_rank,
      r2_kills,
      r2_rank,
      r3_kills,
      r3_rank,
      total_kills,
      total_placement,
      total_points,
      updated_at: new Date().toISOString(),
    });
  }

  // Execute bulk upsert
  if (leaderboardUpserts.length > 0) {
    const { error } = await supabase
      .from("leaderboard")
      .upsert(leaderboardUpserts, { onConflict: "team_id" });

    if (error) {
      console.error(`Error updating leaderboard:`, error.message);
      return { error: `Failed to update leaderboard: ${error.message}` };
    }
  }

  await recalculateRanks();

  revalidatePath("/");
  revalidatePath("/leaderboard");
  revalidatePath("/secret-admin");
  return { success: true };
}

export async function confirmTeamPayment(teamId: string) {
  await requireAdmin();
  const supabase = createServiceClient();

  const { generateRegistrationId } = await import("@/lib/registration");
  const newRegistrationId = await generateRegistrationId();

  const { error } = await supabase
    .from("teams")
    .update({ 
      payment_status: "paid",
      registration_id: newRegistrationId,
    })
    .eq("id", teamId);
    
  if (error) {
    return { error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/teams");
  revalidatePath("/leaderboard");
  revalidatePath("/secret-admin");
  return { success: true };
}
