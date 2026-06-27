import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { registrationFormSchema } from "@/lib/validators";
import { createServiceClient } from "@/lib/supabase/server";
import {
  generateRegistrationId,
  uploadPaymentScreenshot,
  uploadTeamLogo,
  createInitialsLogoAndUpload,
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
    const existingLogoUrl = formData.get("existing_logo_url");
    const dataRaw = formData.get("data");
    const userId = formData.get("user_id");
    const tournamentId = formData.get("tournament_id");

    if (typeof dataRaw !== "string" || typeof userId !== "string" || typeof tournamentId !== "string") {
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

    // Fetch tournament details
    const { data: tournament, error: tournamentError } = await supabase
      .from("tournaments")
      .select("*")
      .eq("id", tournamentId)
      .single();

    if (tournamentError || !tournament) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    if (tournament.status !== "registration") {
      return NextResponse.json(
        { error: "Registration is closed" },
        { status: 403 },
      );
    }

    // Get registered teams count
    const { count: registeredCount } = await supabase
      .from("tournament_teams")
      .select("*", { count: "exact", head: true })
      .eq("tournament_id", tournamentId)
      .eq("payment_status", "verified");

    const registered = registeredCount || 0;

    if (registered >= tournament.max_teams) {
      return NextResponse.json(
        { error: "All team slots are filled" },
        { status: 403 },
      );
    }

    // Check if the user already has a registration for this tournament
    const { data: userExistingTeam } = await supabase
      .from("tournament_teams")
      .select("id, payment_status")
      .eq("tournament_id", tournamentId)
      .eq("user_id", userId)
      .not("payment_status", "eq", "rejected")
      .maybeSingle();

    if (userExistingTeam) {
      const statusText = userExistingTeam.payment_status === "verified" ? "a verified" : "a pending";
      return NextResponse.json(
        { error: `You already have ${statusText} registration for this tournament.` },
        { status: 409 },
      );
    }

    // Check if team name taken in this tournament
    const { data: existingTeam } = await supabase
      .from("tournament_teams")
      .select("id")
      .eq("tournament_id", tournamentId)
      .ilike("team_name", data.team_name.trim())
      .maybeSingle();

    if (existingTeam) {
      return NextResponse.json(
        { error: "Team name already taken in this tournament" },
        { status: 409 },
      );
    }

    // Process payment screenshot upload (optional for free tournaments)
    const screenshot = formData.get("screenshot");
    let screenshotUrl: string | null = null;
    if (screenshot && screenshot instanceof File && screenshot.size > 0) {
      const screenshotResult = await uploadPaymentScreenshot(screenshot, "payment-screenshots");
      if ("error" in screenshotResult) {
        return NextResponse.json({ error: screenshotResult.error }, { status: 400 });
      }
      screenshotUrl = screenshotResult.url;
    } else if (tournament.entry_fee > 0) {
      return NextResponse.json({ error: "Transaction screenshot is required" }, { status: 400 });
    }

    let logoResult;
    if (logo instanceof File) {
      logoResult = await uploadTeamLogo(logo, "teams");
    } else if (typeof existingLogoUrl === "string" && existingLogoUrl.startsWith("http")) {
      // Reuse logo from a previous tournament registration
      logoResult = { url: existingLogoUrl };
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

    // We will use generate_tournament_reg_id via RPC later when payment is verified
    // For now, assign a temporary pending ID.
    const tempRegistrationId = `PENDING-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const { data: team, error: teamError } = await supabase
      .from("tournament_teams")
      .insert({
        tournament_id: tournamentId,
        registration_id: tempRegistrationId,
        user_id: userId,
        team_name: data.team_name.trim(),
        logo_url: logoResult.url,
        captain_name: data.captain_name.trim(),
        whatsapp: formatIndianPhone(data.whatsapp),
        payment_status: "pending",
        transaction_id: null,
        payment_screenshot_url: screenshotUrl,
      })
      .select("id")
      .single();

    if (teamError || !team) {
      if (teamError?.code === "23505") {
        return NextResponse.json(
          { error: "Team already registered" },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: teamError?.message ?? "Failed to save team" },
        { status: 500 }
      );
    }

    const playerRows = players.map((p) => ({
      tournament_team_id: team.id,
      player_name: p.player_name,
      is_substitute: p.is_substitute,
    }));

    const { error: playersError } = await supabase.from("tournament_players").insert(playerRows);
    if (playersError) {
      await supabase.from("tournament_teams").delete().eq("id", team.id);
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
  } catch (err: any) {
    console.error("register error:", err?.message || err, err?.stack);
    return NextResponse.json(
      { error: err?.message || "Failed to process registration" },
      { status: 500 },
    );
  }
}
