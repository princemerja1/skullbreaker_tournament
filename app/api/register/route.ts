import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { registrationFormSchema } from "@/lib/validators";
import { createServiceClient } from "@/lib/supabase/server";
import {
  getSettings,
  getConfirmedTeamCount,
  isTeamNameTaken,
} from "@/lib/tournament";
import {
  uploadTeamLogo,
  createInitialsLogoAndUpload,
  generateRegistrationId,
  uploadPaymentScreenshot,
} from "@/lib/registration";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { formatIndianPhone } from "@/lib/utils";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = rateLimit(ip);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute." },
      { status: 429 },
    );
  }

  try {
    const formData = await request.formData();
    const logo = formData.get("logo");
    const dataRaw = formData.get("data");
    const userId = formData.get("user_id");

    if (typeof dataRaw !== "string" || typeof userId !== "string") {
      return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
    }

    const parsed = registrationFormSchema.safeParse(JSON.parse(dataRaw));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Validation failed" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const supabase = createServiceClient();

    const [settings, registered, nameTaken] = await Promise.all([
      getSettings(),
      getConfirmedTeamCount(),
      isTeamNameTaken(data.team_name),
    ]);

    if (settings.tournament_status !== "open") {
      return NextResponse.json(
        { error: "Registration is closed" },
        { status: 403 },
      );
    }

    if (registered >= settings.max_teams) {
      return NextResponse.json(
        { error: "All team slots are filled" },
        { status: 403 },
      );
    }

    if (nameTaken) {
      return NextResponse.json(
        { error: "Team name already taken" },
        { status: 409 },
      );
    }

    const transactionId = data.transaction_id?.trim() || "";

    if (transactionId) {
      // Check if Transaction ID is already used
      const { data: existingPayment } = await supabase
        .from("teams")
        .select("id")
        .eq("payment_id", transactionId)
        .maybeSingle();

      if (existingPayment) {
        return NextResponse.json(
          { error: "This Transaction ID has already been used for another team." },
          { status: 400 },
        );
      }
    }

    // Process payment screenshot upload
    const screenshot = formData.get("screenshot");
    if (!screenshot || !(screenshot instanceof File)) {
      return NextResponse.json({ error: "Transaction screenshot is required" }, { status: 400 });
    }
    const screenshotResult = await uploadPaymentScreenshot(screenshot, "payment-screenshots");
    if ("error" in screenshotResult) {
      return NextResponse.json({ error: screenshotResult.error }, { status: 400 });
    }

    let logoResult;
    if (logo instanceof File) {
      logoResult = await uploadTeamLogo(logo, "teams");
    } else {
      logoResult = await createInitialsLogoAndUpload(data.team_name, "teams");
    }
    if ("error" in logoResult) {
      return NextResponse.json({ error: logoResult.error }, { status: 400 });
    }

    const players = data.players.map((p) => ({
      player_name: p.player_name,
      is_substitute: false,
    }));

    if (data.substitute_name?.trim()) {
      players.push({
        player_name: data.substitute_name.trim(),
        is_substitute: true,
      });
    }

    // Generate temporary registration ID for pending registrations
    const tempRegistrationId = `PENDING-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const { data: team, error: teamError } = await supabase
      .from("teams")
      .insert({
        registration_id: tempRegistrationId,
        user_id: userId,
        team_name: data.team_name.trim(),
        logo_url: logoResult.url,
        captain_name: data.captain_name.trim(),
        whatsapp: formatIndianPhone(data.whatsapp),
        payment_status: "pending",
        payment_id: transactionId || null,
        payment_screenshot_url: screenshotResult.url,
      })
      .select("id")
      .single();

    if (teamError || !team) {
      if (teamError?.code === "23505") {
        return NextResponse.json(
          { error: "Team name already registered" },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: teamError?.message ?? "Failed to save team" },
        { status: 500 }
      );
    }

    const playerRows = players.map((p) => ({
      team_id: team.id,
      player_name: p.player_name,
      is_substitute: p.is_substitute,
    }));

    const { error: playersError } = await supabase.from("players").insert(playerRows);
    if (playersError) {
      await supabase.from("teams").delete().eq("id", team.id);
      return NextResponse.json(
        { error: "Failed to save players" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      registrationId: tempRegistrationId,
      teamName: data.team_name.trim(),
    });
  } catch (err) {
    console.error("register error:", err);
    return NextResponse.json(
      { error: "Failed to process registration" },
      { status: 500 },
    );
  }
}
