import { NextResponse } from "next/server";
import { registrationFormSchema } from "@/lib/validators";
import { getRazorpayInstance } from "@/lib/razorpay";
import { createServiceClient } from "@/lib/supabase/server";
import {
  getSettings,
  getConfirmedTeamCount,
  isTeamNameTaken,
} from "@/lib/tournament";
import {
  uploadTeamLogo,
  createInitialsLogoAndUpload,
} from "@/lib/registration";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { formatIndianPhone } from "@/lib/utils";
import type { RegistrationPayload } from "@/types";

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

    // Clear any previous cancelled attempts by this user to free up the team name
    // Delete all pending registrations for this user (expired or not)
    await supabase
      .from("pending_registrations")
      .delete()
      .filter("payload->>user_id", "eq", userId);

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

    let logoResult;
    if (logo instanceof File) {
      logoResult = await uploadTeamLogo(logo, "pending");
    } else {
      logoResult = await createInitialsLogoAndUpload(data.team_name, "pending");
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

    const payload: RegistrationPayload = {
      user_id: userId,
      team_name: data.team_name.trim(),
      logo_url: logoResult.url,
      captain_name: data.captain_name.trim(),
      whatsapp: formatIndianPhone(data.whatsapp),
      players,
      accepted_rules: data.accepted_rules ?? true,
    };

    const amountPaise = settings.entry_fee * 100;
    const razorpay = getRazorpayInstance();
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `reg_${Date.now()}`,
      notes: {
        team_name: payload.team_name,
      },
    });

    const { error: pendingError } = await supabase
      .from("pending_registrations")
      .insert({
        razorpay_order_id: order.id,
        team_name: payload.team_name,
        payload,
        logo_url: logoResult.url,
      });

    if (pendingError) {
      return NextResponse.json(
        { error: "Could not reserve registration. Try again." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err) {
    console.error("create-order:", err);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 },
    );
  }
}
