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

    const transactionId = data.transaction_id.trim();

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

    // Connect to IMAP to verify payment INSTANTLY
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;
    if (!emailUser || !emailPass) {
      return NextResponse.json({ error: "Email verification is not configured on the server." }, { status: 500 });
    }

    const client = new ImapFlow({
      host: "imap.gmail.com",
      port: 993,
      secure: true,
      auth: { user: emailUser, pass: emailPass },
      logger: false,
    });

    let paymentVerified = false;
    try {
      await client.connect();
      const lock = await client.getMailboxLock("INBOX");
      try {
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
        const searchCriteria = { unseen: true, since: twoDaysAgo };
        
        let allEmailsText = "";
        for await (const message of client.fetch(searchCriteria, { source: true })) {
          if (!message.source) continue;
          const parsed = await simpleParser(message.source);
          allEmailsText += `${parsed.subject} ${parsed.text}\n`;
        }

        if (allEmailsText.toUpperCase().includes(transactionId.toUpperCase())) {
          paymentVerified = true;
        }
      } finally {
        lock.release();
      }
    } catch (err) {
      console.error("IMAP check failed during registration:", err);
      return NextResponse.json({ error: "Failed to connect to verification server. Please try again." }, { status: 500 });
    } finally {
      await client.logout();
    }

    if (!paymentVerified) {
      return NextResponse.json(
        { error: "Payment not found! If you just paid, please wait 30 seconds for the receipt to process and click Register again." },
        { status: 400 },
      );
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

    const registrationId = await generateRegistrationId();

    const { data: team, error: teamError } = await supabase
      .from("teams")
      .insert({
        registration_id: registrationId,
        user_id: userId,
        team_name: data.team_name.trim(),
        logo_url: logoResult.url,
        captain_name: data.captain_name.trim(),
        whatsapp: formatIndianPhone(data.whatsapp),
        payment_status: "paid",
        payment_id: transactionId,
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
      registrationId,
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
