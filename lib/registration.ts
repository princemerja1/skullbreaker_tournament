import { createServiceClient } from "@/lib/supabase/server";
import type { RegistrationPayload } from "@/types";
import sharp from "sharp";

export async function generateRegistrationId(): Promise<string> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("generate_registration_id");
  if (!error && data) return data as string;

  const { data: teams } = await supabase
    .from("teams")
    .select("registration_id")
    .like("registration_id", "CTX-BGMI-%");

  const existingIds = new Set(teams?.map((t) => t.registration_id) || []);
  let next = 1;
  while (true) {
    const candidate = `CTX-BGMI-${String(next).padStart(3, "0")}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
    next++;
  }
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
      user_id: payload.user_id,
      team_name: payload.team_name,
      logo_url: pending.logo_url,
      captain_name: payload.captain_name,
      whatsapp: payload.whatsapp,
      payment_status: "paid",
      payment_id: paymentId,
      razorpay_order_id: orderId,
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
  file: File | null,
  prefix: string
): Promise<{ url: string } | { error: string }> {
  const supabase = createServiceClient();
  if (!file) return { error: "No file provided" };

  const allowed = ["image/png", "image/jpeg", "image/webp"];
  if (!allowed.includes(file.type)) {
    return { error: "Logo must be PNG, JPG or WEBP format" };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { error: "Logo must be under 5 MB" };
  }

  let ext = "png";
  if (file.type === "image/jpeg") ext = "jpg";
  if (file.type === "image/webp") ext = "webp";

  let buffer = Buffer.from(await file.arrayBuffer());
  let contentType = file.type;

  if (file.type === "image/png") {
    buffer = await sharp(buffer).jpeg().toBuffer();
    ext = "jpg";
    contentType = "image/jpeg";
  }

  const path = `${prefix}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from("team-logos")
    .upload(path, buffer, {
      contentType: contentType,
      upsert: false,
    });

  if (error) return { error: error.message };

  const { data } = supabase.storage.from("team-logos").getPublicUrl(path);
  return { url: data.publicUrl };
}

export async function createInitialsLogoAndUpload(
  teamName: string,
  prefix: string
): Promise<{ url: string } | { error: string }> {
  const supabase = createServiceClient();

  const words = (teamName || "").trim().split(/\s+/).filter(Boolean);
  let initials = "";
  if (words.length === 0) initials = "TE";
  else if (words.length === 1) initials = words[0].slice(0, 2).toUpperCase();
  else initials = (words[0][0] + words[1][0]).toUpperCase();

  const bg = "#111827"; // dark background
  const fg = "#ffffff";
  const size = 512;
  const fontSize = 200;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'>` +
    `<rect width='100%' height='100%' fill='${bg}' rx='48'/>` +
    `<text x='50%' y='50%' dy='0.35em' text-anchor='middle' font-family='Inter, system-ui, Arial, sans-serif' font-weight='700' font-size='${fontSize}' fill='${fg}'>${initials}</text>` +
    `</svg>`;

  const path = `${prefix}/${crypto.randomUUID()}.svg`;
  const buffer = Buffer.from(svg, "utf8");

  const { error } = await supabase.storage.from("team-logos").upload(path, buffer, {
    contentType: "image/svg+xml",
    upsert: false,
  });

  if (error) return { error: error.message };

  const { data } = supabase.storage.from("team-logos").getPublicUrl(path);
  return { url: data.publicUrl };
}

export async function uploadPaymentScreenshot(
  file: File | null,
  prefix: string
): Promise<{ url: string } | { error: string }> {
  const supabase = createServiceClient();
  if (!file) return { error: "No screenshot file provided" };

  const allowed = ["image/png", "image/jpeg", "image/webp"];
  if (!allowed.includes(file.type)) {
    return { error: "Screenshot must be PNG, JPG or WEBP format" };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { error: "Screenshot must be under 5 MB" };
  }

  let ext = "png";
  if (file.type === "image/jpeg") ext = "jpg";
  if (file.type === "image/webp") ext = "webp";

  let buffer = Buffer.from(await file.arrayBuffer());
  let contentType = file.type;

  if (file.type === "image/png") {
    buffer = await sharp(buffer).jpeg().toBuffer();
    ext = "jpg";
    contentType = "image/jpeg";
  }

  const path = `${prefix}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from("team-logos")
    .upload(path, buffer, {
      contentType: contentType,
      upsert: false,
    });

  if (error) return { error: error.message };

  const { data } = supabase.storage.from("team-logos").getPublicUrl(path);
  return { url: data.publicUrl };
}

