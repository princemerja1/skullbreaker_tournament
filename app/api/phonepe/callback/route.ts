import { NextResponse } from "next/server";
import { checkPhonePeStatus } from "@/lib/phonepe";
import { confirmRegistration } from "@/lib/registration";

export async function POST(request: Request) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  try {
    const formData = await request.formData();
    const responseCode = formData.get("code") as string;
    const transactionId = formData.get("transactionId") as string;

    if (responseCode === "PAYMENT_SUCCESS" && transactionId) {
      // Perform server-to-server check to verify payment integrity
      const statusRes = await checkPhonePeStatus(transactionId);
      if (statusRes.success && statusRes.paymentId) {
        const result = await confirmRegistration(transactionId, statusRes.paymentId);
        if (result.success) {
          const params = new URLSearchParams({
            registration_id: result.registrationId,
            team_name: result.teamName,
            payment_id: statusRes.paymentId,
          });
          return NextResponse.redirect(`${appUrl}/success?${params.toString()}`, 303);
        }
      }
    }

    return NextResponse.redirect(
      `${appUrl}/register?error=Payment failed or was cancelled`,
      303
    );
  } catch (err) {
    console.error("PhonePe callback error:", err);
    return NextResponse.redirect(
      `${appUrl}/register?error=Verification error occurred`,
      303
    );
  }
}
