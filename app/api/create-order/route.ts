import { NextResponse } from "next/server";
import { registrationFormSchema } from "@/lib/validators";
import { getRazorpayInstance } from "@/lib/razorpay";
import { createPhonePePayment } from "@/lib/phonepe";
import { createServiceClient } from "@/lib/supabase/server";
import { getSettings, hasAvailableSlots, isTeamNameTaken } from "@/lib/tournament";
import { uploadTeamLogo } from "@/lib/registration";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { formatIndianPhone } from "@/lib/utils";
import type { RegistrationPayload } from "@/types";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = rateLimit(ip);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const logo = formData.get("logo");
    const dataRaw = formData.get("data");

    if (!(logo instanceof File) || typeof dataRaw !== "string") {
      return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
    }

    const parsed = registrationFormSchema.safeParse(JSON.parse(dataRaw));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Validation failed" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const settings = await getSettings();

    if (settings.tournament_status !== "open") {
      return NextResponse.json({ error: "Registration is closed" }, { status: 403 });
    }

    if (!(await hasAvailableSlots())) {
      return NextResponse.json({ error: "All team slots are filled" }, { status: 403 });
    }

    if (await isTeamNameTaken(data.team_name)) {
      return NextResponse.json({ error: "Team name already taken" }, { status: 409 });
    }

    const logoResult = await uploadTeamLogo(logo, "pending");
    if ("error" in logoResult) {
      return NextResponse.json({ error: logoResult.error }, { status: 400 });
    }

    const players = data.players.map((p, i) => ({
      player_name: i === 0 ? data.captain_name : p.player_name,
      bgmi_id: i === 0 ? data.captain_bgmi_id : p.bgmi_id,
      is_substitute: false,
    }));

    if (data.substitute_name?.trim() && data.substitute_bgmi_id?.trim()) {
      players.push({
        player_name: data.substitute_name.trim(),
        bgmi_id: data.substitute_bgmi_id.trim(),
        is_substitute: true,
      });
    }

    const gateway = data.gateway || "razorpay";
    const payload: RegistrationPayload = {
      team_name: data.team_name.trim(),
      logo_url: logoResult.url,
      captain_name: data.captain_name.trim(),
      captain_bgmi_id: data.captain_bgmi_id.trim(),
      whatsapp: formatIndianPhone(data.whatsapp),
      players,
      gateway,
    };

    const amountPaise = settings.entry_fee * 100;
    let orderId = "";
    let redirectUrl = "";
    let razorpayAmount = 0;
    let razorpayCurrency = "INR";

    if (gateway === "phonepe") {
      const transactionId = `TXN${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
      const phonepeRes = await createPhonePePayment(
        amountPaise,
        transactionId,
        payload.team_name,
        payload.whatsapp
      );

      if (!phonepeRes.success || !phonepeRes.url) {
        return NextResponse.json(
          { error: phonepeRes.error || "Failed to create PhonePe payment" },
          { status: 500 }
        );
      }

      orderId = transactionId;
      redirectUrl = phonepeRes.url;
    } else {
      const razorpay = getRazorpayInstance();
      const order = await razorpay.orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt: `reg_${Date.now()}`,
        notes: {
          team_name: payload.team_name,
        },
      });
      orderId = order.id;
      razorpayAmount = order.amount;
      razorpayCurrency = order.currency;
    }

    const supabase = createServiceClient();
    const { error: pendingError } = await supabase.from("pending_registrations").insert({
      razorpay_order_id: orderId,
      team_name: payload.team_name,
      payload,
      logo_url: logoResult.url,
    });

    if (pendingError) {
      return NextResponse.json(
        { error: "Could not reserve registration. Try again." },
        { status: 500 }
      );
    }

    if (gateway === "phonepe") {
      return NextResponse.json({
        gateway: "phonepe",
        url: redirectUrl,
        orderId,
      });
    }

    return NextResponse.json({
      gateway: "razorpay",
      orderId,
      amount: razorpayAmount,
      currency: razorpayCurrency,
    });
  } catch (err) {
    console.error("create-order:", err);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
