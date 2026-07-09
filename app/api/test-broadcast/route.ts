import { NextResponse } from "next/server";
import { broadcastNotification } from "@/lib/broadcast-notifications";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  const target = searchParams.get("target") || "user";

  if (target === "user" && !userId) {
    return NextResponse.json(
      { error: "Missing 'userId' parameter. Usage: /api/test-broadcast?userId=your-user-id" },
      { status: 400 }
    );
  }

  try {
    console.log(`Test broadcast triggered. Target: ${target}, User ID: ${userId}`);
    
    await broadcastNotification({
      target: target as "admin" | "user",
      userId: userId || undefined,
      title: `Test Alert (${target.toUpperCase()})`,
      message: "This is a real-time test notification sent from the server.",
      type: target === "admin" ? "verify_team_pending" : "team_approved",
      link: "/profile"
    });

    return NextResponse.json({
      success: true,
      message: `Test notification broadcasted to channel '${target === "admin" ? "admin-broadcast-alerts" : `user-broadcast-alerts-${userId}`}'`
    });
  } catch (err: any) {
    console.error("Test broadcast failed:", err);
    return NextResponse.json({ error: err.message || "Failed to broadcast" }, { status: 500 });
  }
}
