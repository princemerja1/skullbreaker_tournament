import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { confirmRegistration } from "@/lib/registration";

export async function POST(request: Request) {
  console.log("=== WEBHOOK HIT ===");
  const signature = request.headers.get("x-razorpay-signature");
  console.log("Signature present:", !!signature);

  if (!signature) {
    console.log("❌ Missing signature");
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const body = await request.text();
  const isSignatureValid = verifyWebhookSignature(body, signature);
  console.log("Signature valid:", isSignatureValid);

  if (!isSignatureValid) {
    console.log("❌ Invalid webhook signature. Check RAZORPAY_WEBHOOK_SECRET");
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  try {
    const event = JSON.parse(body) as {
      event: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            status?: string;
          };
        };
      };
    };

    if (event.event === "payment.captured") {
      const payment = event.payload?.payment?.entity;
      if (payment?.order_id && payment?.id && payment.status === "captured") {
        await confirmRegistration(payment.order_id, payment.id);
      }
    }
    console.log("✅ WEBHOOK RECEIVED AND PROCESSED FOR ORDER:", event.payload?.payment?.entity?.order_id);

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("webhook:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
