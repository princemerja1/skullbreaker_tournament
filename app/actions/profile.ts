"use server";

import { getUserProfileTeam } from "@/lib/tournament";

export async function getTeamProfile(userId: string) {
  return await getUserProfileTeam(userId);
}
