"use server";

import { getSettings, getUserProfileTeam } from "@/lib/tournament";

export async function getTeamProfile(userId: string) {
  const team = await getUserProfileTeam(userId);
  if (!team) return null;

  if (team.payment_status === "paid") {
    const settings = await getSettings();
    return { team, settings };
  }

  return { team, settings: null };
}
