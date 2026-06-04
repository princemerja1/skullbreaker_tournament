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
    kills: formData.get("kills"),
    placement_points: formData.get("placement_points"),
  });
  if (!parsed.success) {
    return { error: "Invalid score data" };
  }

  const { team_id, kills, placement_points } = parsed.data;
  const total_points = kills + placement_points;
  const supabase = createServiceClient();

  const { error } = await supabase
    .from("leaderboard")
    .upsert(
      {
        team_id,
        kills,
        placement_points,
        total_points,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "team_id" }
    );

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
  });
  if (!parsed.success) {
    return { error: "Invalid settings" };
  }

  const supabase = createServiceClient();
  const { data: current } = await supabase
    .from("settings")
    .select("id")
    .limit(1)
    .single();

  const row = {
    ...parsed.data,
    tournament_date: new Date(parsed.data.tournament_date).toISOString(),
    banner_url: parsed.data.banner_url || null,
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
  return { success: true };
}

export async function getAdminTeams() {
  await requireAdmin();
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("teams")
    .select(`
      *,
      players ( player_name, bgmi_id, is_substitute ),
      leaderboard ( kills, placement_points, total_points, rank )
    `)
    .eq("payment_status", "paid")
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
    "captain_bgmi_id",
    "whatsapp",
    "payment_gateway",
    "payment_id",
    "created_at",
  ];
  const rows = teams.map((t) =>
    [
      t.registration_id,
      t.team_name,
      t.captain_name,
      t.captain_bgmi_id,
      t.whatsapp,
      t.payment_gateway,
      t.payment_id ?? "",
      t.created_at,
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}
