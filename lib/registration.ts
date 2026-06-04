import { createServiceClient } from "@/lib/supabase/server";
import type { RegistrationPayload } from "@/types";

export async function generateRegistrationId(): Promise<string> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("generate_registration_id");
  if (!error && data) return data as string;

  const { data: teams } = await supabase
    .from("teams")
    .select("registration_id")
    .like("registration_id", "CTX-BGMI-%")
    .order("registration_id", { ascending: false })
    .limit(1);

  let next = 1;
  if (teams?.[0]?.registration_id) {
    const match = teams[0].registration_id.match(/CTX-BGMI-(\d+)/);
    if (match) next = parseInt(match[1], 10) + 1;
  }
  return `CTX-BGMI-${String(next).padStart(3, "0")}`;
}

export async function confirmRegistration(
  orderId: string,
  paymentId: string
): Promise<{ success: true; registrationId: string; teamName: string } | { success: false; error: string }> {
  const supabase = createServiceClient();

  const { data: existing } = await supabase
    .from("teams")
    .select("registration_id, team_name")
    .eq("razorpay_order_id", orderId)
    .eq("payment_status", "paid")
    .maybeSingle();

  if (existing) {
    return {
      success: true,
      registrationId: existing.registration_id,
      teamName: existing.team_name,
    };
  }

  const { data: pending, error: pendingError } = await supabase
    .from("pending_registrations")
    .select("*")
    .eq("razorpay_order_id", orderId)
    .single();

  if (pendingError || !pending) {
    return { success: false, error: "Pending registration not found" };
  }

  const payload = pending.payload as RegistrationPayload;
  const registrationId = await generateRegistrationId();

  const { data: team, error: teamError } = await supabase
    .from("teams")
    .insert({
      registration_id: registrationId,
      team_name: payload.team_name,
      logo_url: pending.logo_url,
      captain_name: payload.captain_name,
      captain_bgmi_id: payload.captain_bgmi_id,
      whatsapp: payload.whatsapp,
      payment_status: "paid",
      payment_id: paymentId,
      razorpay_order_id: orderId,
      payment_gateway: payload.gateway ?? "razorpay",
    })
    .select("id")
    .single();

  if (teamError || !team) {
    if (teamError?.code === "23505") {
      return { success: false, error: "Team name already registered" };
    }
    return { success: false, error: teamError?.message ?? "Failed to save team" };
  }

  const playerRows = payload.players.map((p) => ({
    team_id: team.id,
    player_name: p.player_name,
    bgmi_id: p.bgmi_id,
    is_substitute: p.is_substitute,
  }));

  const { error: playersError } = await supabase.from("players").insert(playerRows);
  if (playersError) {
    await supabase.from("teams").delete().eq("id", team.id);
    return { success: false, error: "Failed to save players" };
  }

  await supabase
    .from("pending_registrations")
    .delete()
    .eq("razorpay_order_id", orderId);

  return { success: true, registrationId, teamName: payload.team_name };
}

export async function uploadTeamLogo(
  file: File,
  prefix: string
): Promise<{ url: string } | { error: string }> {
  const supabase = createServiceClient();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
  if (ext !== "png") {
    return { error: "Logo must be PNG format" };
  }
  if (file.size > 1024 * 1024) {
    return { error: "Logo must be under 1 MB" };
  }

  const path = `${prefix}/${crypto.randomUUID()}.png`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage
    .from("team-logos")
    .upload(path, buffer, {
      contentType: "image/png",
      upsert: false,
    });

  if (error) return { error: error.message };

  const { data } = supabase.storage.from("team-logos").getPublicUrl(path);
  return { url: data.publicUrl };
}
