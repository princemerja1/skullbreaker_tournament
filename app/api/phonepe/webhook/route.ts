import { NextResponse } from "next/server";
import { verifyPhonePeChecksum } from "@/lib/phonepe";
import { confirmRegistration } from "@/lib/registration";

export async function POST(request: Request) {
  const xVerify = request.headers.get("x-verify");
  if (!xVerify) {
    return NextResponse.json({ error: "Missing x-verify signature" }, { status: 400 });
  }

  try {
    const body = await request.json() as { response: string };
    
    // Validate signature
    const valid = verifyPhonePeChecksum(body.response, xVerify);
    if (!valid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
    }

    // Decode base64 payload
    const decodedString = Buffer.from(body.response, "base64").toString("utf-8");
    const payload = JSON.parse(decodedString) as {
      success: boolean;
      code: string;
      data?: {
        merchantTransactionId: string;
        transactionId: string;
      };
    };

    if (payload.success && payload.code === "PAYMENT_SUCCESS" && payload.data) {
      await confirmRegistration(
        payload.data.merchantTransactionId,
        payload.data.transactionId
      );
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("PhonePe webhook error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
