import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { exportTeamsCsv } from "@/app/actions/admin";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const csv = await exportTeamsCsv();
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="teams-export.csv"`,
    },
  });
}
